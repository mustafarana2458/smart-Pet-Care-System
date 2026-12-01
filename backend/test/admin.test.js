/**
 * Admin Panel tests: role checks on every admin route (report NFR-11), user management,
 * breed / health topic editing and deleting (FR-13, FR-14), diet rule versions and restore
 * (FR-15), seeding that keeps admin changes, and the FR-1.6 password policy.
 * Uses a throwaway in-memory MongoDB. Run: npm test (backend)
 */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo; let app; let request; let uploadDir; let disconnect;
let User; let seedAdmin; let seedBreeds; let seedHealthGuides;
const ADMIN = { email: 'admin@smartpetcare.test', password: 'Admin@1234' };
const agent = () => request.agent(app);

before(async () => {
  mongo = await MongoMemoryServer.create();
  uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'spc-admin-test-'));
  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGO_URI: mongo.getUri('spc_admin_test'),
    JWT_SECRET: 'test-secret-test-secret-test-secret-1234',
    UPLOAD_DIR: uploadDir,
    AI_SERVICE_URL: 'http://127.0.0.1:1',
    GOOGLE_MAPS_API_KEY: '', GOOGLE_PLACES_API_KEY: '',
    SMTP_USER: '', SMTP_PASS: '',
    ADMIN_EMAIL: ADMIN.email, ADMIN_PASSWORD: ADMIN.password, ADMIN_NAME: 'Test Admin',
  });
  const { connectDB, disconnectDB } = await import('../src/config/db.js');
  ({ createApp: app } = await import('../src/app.js'));
  ({ User } = await import('../src/models/User.js'));
  ({ seedAdmin } = await import('../src/seed/admin.js'));
  ({ seedBreeds } = await import('../src/seed/seedBreeds.js'));
  ({ seedHealthGuides } = await import('../src/seed/seedHealthGuides.js'));
  await connectDB();
  await Promise.all([seedHealthGuides(), seedBreeds()]);
  await seedAdmin();
  disconnect = disconnectDB;
  app = app();
  request = (await import('supertest')).default;
});

after(async () => {
  await disconnect?.();
  await mongo?.stop();
  await fs.rm(uploadDir, { recursive: true, force: true });
});

async function signUp(a, email, password = 'Secret@123') {
  const res = await a.post('/api/auth/register').send({ name: 'Pet Owner', email, password });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.user;
}
async function signInAdmin() {
  const a = agent();
  const res = await a.post('/api/auth/login').send(ADMIN);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.user.role, 'admin');
  return a;
}

// Every admin endpoint, with a valid body where one is needed
const BREED_BODY = {
  name: 'Labrador Retriever', overview: 'Edited overview.', sizeGroup: 'large',
  weightKg: { male: { min: 29, max: 36 }, female: { min: 25, max: 32 } }, lifeExpectancyYears: { min: 11, max: 13 },
  weightNote: '', healthIssues: [], care: { coat: '', exercise: '', heatTolerance: null, heatNote: '' },
  dietNotes: [], generalGuidanceOnly: false, note: '', sources: [], reviewedBy: '',
};
const ROUTES = [
  ['get', '/api/admin/overview'],
  ['get', '/api/admin/users'],
  ['get', '/api/admin/users/000000000000000000000000'],
  ['delete', '/api/admin/users/000000000000000000000000'],
  ['get', '/api/admin/breeds'],
  ['get', '/api/admin/breeds/labrador-retriever'],
  ['put', '/api/admin/breeds/labrador-retriever', BREED_BODY],
  ['delete', '/api/admin/breeds/labrador-retriever'],
  ['get', '/api/admin/health-guides'],
  ['get', '/api/admin/health-guides/heat-stroke'],
  ['put', '/api/admin/health-guides/heat-stroke', { title: 'x' }],
  ['delete', '/api/admin/health-guides/heat-stroke'],
  ['get', '/api/admin/diet-rules'],
  ['put', '/api/admin/diet-rules', { rules: {} }],
  ['post', '/api/admin/diet-rules/restore', { version: 0 }],
];

describe('role checks (NFR-11)', () => {
  test('every admin route: 401 when signed out, 403 for an ordinary user', async () => {
    const owner = agent();
    await signUp(owner, 'owner@test.com');
    for (const [method, url, body] of ROUTES) {
      const anon = await request(app)[method](url).send(body);
      assert.equal(anon.status, 401, `${method.toUpperCase()} ${url} signed out → ${anon.status}`);
      const user = await owner[method](url).send(body);
      assert.equal(user.status, 403, `${method.toUpperCase()} ${url} as user → ${user.status}`);
    }
    // Nothing was changed by those attempts
    assert.equal((await owner.get('/api/breeds/labrador-retriever')).status, 200);
    assert.equal((await owner.get('/api/health-guides/heat-stroke')).status, 200);
  });

  test('the admin role is on the account and the admin gets in', async () => {
    const a = await signInAdmin();
    assert.equal((await a.get('/api/auth/me')).body.user.role, 'admin');
    assert.equal((await a.get('/api/admin/overview')).status, 200);
    const owner = agent();
    await signUp(owner, 'plain@test.com');
    assert.equal((await owner.get('/api/auth/me')).body.user.role, 'user');
  });

  test('sign-up cannot make itself an admin', async () => {
    const a = agent();
    const res = await a.post('/api/auth/register').send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'Secret@123', role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'user');
    assert.equal((await a.get('/api/admin/overview')).status, 403);
  });

  test('admin seed: re-running resets the password; an ordinary account is never promoted', async () => {
    await User.updateOne({ email: ADMIN.email }, { passwordHash: await User.hashPassword('Other@9999') });
    await seedAdmin();
    assert.equal((await agent().post('/api/auth/login').send(ADMIN)).status, 200);

    const { env } = await import('../src/config/env.js');
    const saved = env.ADMIN_EMAIL;
    env.ADMIN_EMAIL = 'owner@test.com'; // an existing ordinary account
    try {
      await assert.rejects(seedAdmin(), /ordinary account/);
      assert.equal((await User.findOne({ email: 'owner@test.com' })).role, 'user');
    } finally { env.ADMIN_EMAIL = saved; }
  });
});

describe('system reports and users', () => {
  test('overview counts; list, search, view and delete a user with their data', async () => {
    const admin = await signInAdmin();
    const owner = agent();
    const u = await signUp(owner, 'delete-me@test.com');
    const pet = await owner.post('/api/pets').field('name', 'Moti').field('type', 'dog').field('breedSlug', 'labrador-retriever');
    assert.equal(pet.status, 201);

    const ov = (await admin.get('/api/admin/overview')).body;
    assert.ok(ov.totals.users >= 2 && ov.totals.pets >= 1 && ov.totals.admins === 1);
    assert.ok(ov.last30Days.users >= 1);

    const found = (await admin.get('/api/admin/users?q=delete-me')).body;
    assert.equal(found.total, 1);
    assert.equal(found.users[0].pets, 1);
    assert.equal(found.users[0].email, 'delete-me@test.com');
    const regexSafe = await admin.get('/api/admin/users?q=' + encodeURIComponent('(.*'));
    assert.equal(regexSafe.status, 200); // typed characters are not treated as a pattern

    const detail = (await admin.get(`/api/admin/users/${u.id}`)).body;
    assert.equal(detail.pets[0].name, 'Moti');

    const del = await admin.delete(`/api/admin/users/${u.id}`);
    assert.equal(del.status, 200, JSON.stringify(del.body));
    assert.equal((await admin.get(`/api/admin/users/${u.id}`)).status, 404);
    assert.equal((await owner.get('/api/auth/me')).status, 401); // signed out everywhere
    const { Pet } = await import('../src/models/Pet.js');
    assert.equal(await Pet.countDocuments({ owner: u.id }), 0);
  });

  test('the admin cannot delete their own (or another admin) account', async () => {
    const admin = await signInAdmin();
    const me = (await admin.get('/api/auth/me')).body.user;
    const res = await admin.delete(`/api/admin/users/${me.id}`);
    assert.equal(res.status, 409);
  });
});

describe('breed information (FR-13)', () => {
  test('edit shows in the app, field errors point at the field, delete hides it', async () => {
    const admin = await signInAdmin();
    const owner = agent();
    await signUp(owner, 'breedfan@test.com');

    const form = (await admin.get('/api/admin/breeds/beagle')).body;
    assert.ok(form.topics.length > 10, 'health topics offered for linking');
    const body = { ...BREED_BODY, ...form.breed, overview: 'Admin-edited beagle overview.' };
    for (const k of ['slug', 'species', 'tier', 'isMixed', 'detectable', 'issueCount', 'aliases', 'adminEditedAt', 'editedBy', 'lastReviewed', 'required', 'sourcesCount', 'reviewed']) delete body[k];
    const saved = await admin.put('/api/admin/breeds/beagle').send(body);
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal((await owner.get('/api/breeds/beagle')).body.breed.overview, 'Admin-edited beagle overview.');

    const bad = await admin.put('/api/admin/breeds/beagle').send({
      ...body, weightKg: { male: { min: 20, max: 10 }, female: { min: null, max: null } },
      healthIssues: [{ name: '', explanation: 'x' }],
    });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors['weightKg.male.max']);
    assert.ok(bad.body.errors['healthIssues.0.name']);

    assert.equal((await admin.delete('/api/admin/breeds/beagle')).status, 200);
    assert.equal((await owner.get('/api/breeds/beagle')).status, 404);
    assert.ok(!(await owner.get('/api/breeds?q=beagle')).body.breeds.some((b) => b.slug === 'beagle'));
    assert.equal((await admin.get('/api/admin/breeds/beagle')).status, 404);

    const required = await admin.delete('/api/admin/breeds/mixed-dog');
    assert.equal(required.status, 409);
  });

  test('npm run seed keeps admin edits and deletes; --reset restores the files', async () => {
    const admin = await signInAdmin();
    const form = (await admin.get('/api/admin/breeds/pug')).body.breed;
    const body = { ...BREED_BODY, name: form.name, overview: 'Kept by the seed.', sizeGroup: form.sizeGroup, weightKg: form.weightKg ?? BREED_BODY.weightKg };
    assert.equal((await admin.put('/api/admin/breeds/pug').send(body)).status, 200);
    assert.equal((await admin.delete('/api/admin/breeds/rottweiler')).status, 200);

    const r = await seedBreeds();
    assert.ok(r.kept >= 2, JSON.stringify(r));
    assert.equal((await admin.get('/api/breeds/pug')).body.breed.overview, 'Kept by the seed.');
    assert.equal((await admin.get('/api/breeds/rottweiler')).status, 404);

    await seedBreeds({ reset: true });
    assert.notEqual((await admin.get('/api/breeds/pug')).body.breed.overview, 'Kept by the seed.');
    assert.equal((await admin.get('/api/breeds/rottweiler')).status, 200);
    assert.equal((await admin.get('/api/breeds/beagle')).status, 200); // deleted in the test above, back again
  });
});

describe('health guidance (FR-14)', () => {
  test('edit a topic; removing it hides it and breed pages stop linking to it', async () => {
    const admin = await signInAdmin();
    const g = (await admin.get('/api/admin/health-guides/hip-and-elbow-dysplasia')).body;
    assert.ok(g.linkedBreeds > 0, 'some breeds link to hip dysplasia');
    const { guide } = g;
    const body = {
      title: guide.title, summary: 'Admin-edited summary.', species: guide.species, category: guide.category, severity: guide.severity,
      symptoms: guide.symptoms, causes: guide.causes, prevention: guide.prevention, vetCare: guide.vetCare, firstAid: guide.firstAid,
      tips: guide.tips, urgentSigns: guide.urgentSigns, pakistanNote: guide.pakistanNote || '', zoonotic: !!guide.zoonotic,
      zoonoticNote: guide.zoonoticNote || '', tags: guide.tags || [], sources: guide.sources, reviewedBy: 'Dr. Test, DVM',
    };
    const saved = await admin.put('/api/admin/health-guides/hip-and-elbow-dysplasia').send(body);
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    const pub = (await admin.get('/api/health-guides/hip-and-elbow-dysplasia')).body.guide;
    assert.equal(pub.summary, 'Admin-edited summary.');
    assert.equal(pub.reviewedBy, 'Dr. Test, DVM');

    const bad = await admin.put('/api/admin/health-guides/hip-and-elbow-dysplasia').send({ ...body, species: [], category: 'nope' });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.species && bad.body.errors.category);

    assert.equal((await admin.delete('/api/admin/health-guides/hip-and-elbow-dysplasia')).status, 200);
    assert.equal((await admin.get('/api/health-guides/hip-and-elbow-dysplasia')).status, 404);
    const lab = (await admin.get('/api/breeds/labrador-retriever')).body.breed;
    assert.ok(lab.healthIssues.length > 0);
    assert.ok(lab.healthIssues.every((i) => i.healthGuideSlug !== 'hip-and-elbow-dysplasia'));
    const r = await seedHealthGuides();
    assert.ok(r.kept >= 1);
    assert.equal((await admin.get('/api/health-guides/hip-and-elbow-dysplasia')).status, 404);
  });
});

describe('diet rules (FR-15)', () => {
  test('saving creates a new version used by new plans; restoring brings back old values', async () => {
    const admin = await signInAdmin();
    const owner = agent();
    await signUp(owner, 'feeder@test.com');
    const cat = (await owner.post('/api/pets').field('name', 'Billo').field('type', 'cat').field('breedSlug', 'persian')).body.pet;
    const plan = (body) => owner.post('/api/diet-plans').send({ petId: cat.id, weightKg: 4, ageYears: 3, neutered: 'yes', activityLevel: 'normal', foodType: 'dry', ...body });

    const before = (await plan()).body.plan;
    assert.equal(before.result.kcalPerDay, 238); // 70 × 4^0.75 × 1.2 (original rules)
    assert.equal(before.result.rulesVersion, 0);

    const { current } = (await admin.get('/api/admin/diet-rules')).body;
    assert.equal(current.version, 0);
    const rules = structuredClone(current.rules);
    rules.factors.cat.adult.normalNeutered = 1.0;
    rules.treatPercent = 5;
    const saved = await admin.put('/api/admin/diet-rules').send({ rules, note: 'Test change' });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    assert.equal(saved.body.current.version, 1);

    const after = (await plan()).body.plan;
    assert.equal(after.result.kcalPerDay, 198); // 70 × 4^0.75 × 1.0
    assert.equal(after.result.rulesVersion, 1);
    assert.equal(after.result.treats.percent, 5);
    assert.ok(after.guidance.safeFoods.some((f) => f.note.includes('max 5%')));
    // The earlier plan keeps the numbers it was made with
    assert.equal((await owner.get(`/api/diet-plans/${before.id}`)).body.plan.result.kcalPerDay, 238);

    const invalid = await admin.put('/api/admin/diet-rules').send({ rules: { ...rules, treatPercent: 80 } });
    assert.equal(invalid.status, 400);
    assert.ok(invalid.body.errors['rules.treatPercent']);

    const restored = await admin.post('/api/admin/diet-rules/restore').send({ version: 0 });
    assert.equal(restored.status, 200);
    assert.equal(restored.body.current.version, 2);
    assert.equal(restored.body.current.restoredFrom, 0);
    assert.deepEqual(restored.body.versions.map((v) => v.version), [2, 1, 0]);
    assert.equal((await plan()).body.plan.result.kcalPerDay, 238);
    assert.equal((await admin.post('/api/admin/diet-rules/restore').send({ version: 99 })).status, 404);
  });
});

describe('password policy (FR-1.6)', () => {
  test('sign-up needs upper, lower, digit, special, no edge spaces; older accounts still sign in', async () => {
    const cases = [
      ['short1!A', null],
      ['Short1!', 'at least 8'],
      ['lowercase1!', 'uppercase'],
      ['UPPERCASE1!', 'lowercase'],
      ['NoDigits!!', 'digit'],
      ['NoSpecial12', 'special'],
      [' Spaced1!x', 'start or end with a space'],
    ];
    for (const [password, problem] of cases) {
      const res = await agent().post('/api/auth/register').send({ name: 'Rule Check', email: `rule-${Math.random().toString(36).slice(2)}@test.com`, password });
      if (!problem) assert.equal(res.status, 201, `${password}: ${JSON.stringify(res.body)}`);
      else {
        assert.equal(res.status, 400, password);
        assert.match(res.body.errors.password, new RegExp(problem), password);
      }
    }
    // An account made under the old rules (letter + number) can still sign in
    await User.create({ name: 'Old Account', email: 'old@test.com', passwordHash: await User.hashPassword('secret123') });
    assert.equal((await agent().post('/api/auth/login').send({ email: 'old@test.com', password: 'secret123' })).status, 200);
  });
});
