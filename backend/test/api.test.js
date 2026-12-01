/**
 * API tests for the main routes. Uses a throwaway in-memory MongoDB and a fake AI service,
 * so no real database, Python or models are needed.
 * (The first run downloads a MongoDB binary of about 70 MB; later runs use the cache.)
 *
 * Run: npm test   (from the project root or backend/)
 */
import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import { MongoMemoryServer } from 'mongodb-memory-server';

// ── tiny valid PNG for upload tests ─────────────────────────────────────────
function makePng(w = 4, h = 4) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.concat(Array.from({ length: h }, () => Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0x80)])));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const PNG = makePng();

// ── fake AI service: answers according to a mode set by each test ────────────
let aiMode = 'dog';
const fakeAi = http.createServer((req, res) => {
  req.resume();
  req.on('end', () => {
    if (req.url === '/health') return res.end(JSON.stringify({ status: 'ready' }));
    if (aiMode === 'notpet') {
      res.writeHead(422, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ code: 'NOT_A_PET', message: "We couldn't find a cat or dog in this photo." }));
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      isPet: true, species: 'dog', breed: 'German Shepherd', confidence: 0.91,
      top3: [{ breed: 'German Shepherd', confidence: 0.91 }, { breed: 'Belgian Malinois', confidence: 0.06 }, { breed: 'Australian Kelpie', confidence: 0.01 }],
      lowConfidence: false, lowConfidenceReasons: [], models: { gate: 'test', catBreeds: 'test' }, inferenceMs: 5,
    }));
  });
});

let mongo; let request; let app; let uploadDir; let disconnect;
const agentA = () => request.agent(app); // separate cookie jars per user

before(async () => {
  mongo = await MongoMemoryServer.create();
  await new Promise((r) => fakeAi.listen(0, '127.0.0.1', r));
  uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'spc-test-uploads-'));
  Object.assign(process.env, {
    NODE_ENV: 'test',
    MONGO_URI: mongo.getUri('spc_test'),
    JWT_SECRET: 'test-secret-test-secret-test-secret-1234',
    UPLOAD_DIR: uploadDir,
    AI_SERVICE_URL: `http://127.0.0.1:${fakeAi.address().port}`,
    AI_SERVICE_TOKEN: '',
    AI_TIMEOUT_MS: '5000',
    // No Google key in tests (an empty value also stops dotenv loading a real key from .env)
    GOOGLE_MAPS_API_KEY: '',
    GOOGLE_PLACES_API_KEY: '',
    // Never use the real Gmail account in tests (empty values stop dotenv loading them from .env)
    SMTP_USER: '',
    SMTP_PASS: '',
    APP_URL: 'http://app.test',
    NOMINATIM_URL: 'http://nominatim.test',
    OSRM_URL: 'http://osrm.test',
  });
  // Import only after the environment is set (config is read on import)
  const { connectDB, disconnectDB } = await import('../src/config/db.js');
  const { createApp } = await import('../src/app.js');
  const { seedHealthGuides } = await import('../src/seed/seedHealthGuides.js');
  const { seedVetClinics } = await import('../src/seed/seedVetClinics.js');
  const { seedBreeds } = await import('../src/seed/seedBreeds.js');
  const { VetClinic } = await import('../src/models/VetClinic.js');
  await connectDB();
  await VetClinic.syncIndexes();
  await Promise.all([seedHealthGuides(), seedVetClinics(), seedBreeds()]);
  disconnect = disconnectDB;
  app = createApp();
  request = (await import('supertest')).default;
});

after(async () => {
  await disconnect?.();
  await mongo?.stop();
  fakeAi.close();
  await fs.rm(uploadDir, { recursive: true, force: true });
});

async function signUp(agent, email) {
  const res = await agent.post('/api/auth/register').send({ name: 'Test User', email, password: 'Secret@123' });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.user;
}

describe('auth', () => {
  test('register, me, logout, login, validation and wrong password', async () => {
    const a = agentA();
    assert.equal((await a.get('/api/auth/me')).status, 401);
    const bad = await a.post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.errors.email && bad.body.errors.password && bad.body.errors.name);
    await signUp(a, 'auth@test.com');
    assert.equal((await a.post('/api/auth/register').send({ name: 'Again', email: 'AUTH@test.com', password: 'Secret@123' })).status, 409);
    const me = await a.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'auth@test.com');
    assert.equal(me.body.user.passwordHash, undefined);
    await a.post('/api/auth/logout');
    assert.equal((await a.get('/api/auth/me')).status, 401);
    assert.equal((await a.post('/api/auth/login').send({ email: 'auth@test.com', password: 'wrong123' })).status, 401);
    assert.equal((await a.post('/api/auth/login').send({ email: 'auth@test.com', password: 'Secret@123' })).status, 200);
  });
});

describe('account emails and sign-in reliability', () => {
  const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36';
  let mailer; let User;
  const sent = [];
  const fakeGmail = { sendMail: async (msg) => { sent.push(msg); return { messageId: 'x' }; } };
  const brokenGmail = { sendMail: async () => { const e = new Error('Invalid login'); e.code = 'EAUTH'; throw e; } };
  const tokenFrom = (msg) => /verify-email\?token=([A-Za-z0-9_-]+)/.exec(msg.text)[1];

  before(async () => {
    mailer = await import('../src/services/email/mailer.js');
    ({ User } = await import('../src/models/User.js'));
  });
  after(() => mailer.setTestTransport(null));

  test('sign-up sends a welcome email and a 24-hour verification link; the link works once', async () => {
    mailer.setTestTransport(fakeGmail); sent.length = 0;
    const a = agentA();
    const res = await a.post('/api/auth/register').send({ name: 'Ayesha Khan', email: 'verify@test.com', password: 'Secret@123' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.emailVerified, false);
    assert.equal(res.body.features.email, true);
    await mailer.flushEmails();

    assert.deepEqual(sent.map((m) => m.subject), ['Welcome to Smart Pet Care System', 'Confirm your email for Smart Pet Care System']);
    assert.ok(sent.every((m) => m.to === 'verify@test.com' && m.html.includes('Smart Pet Care System')));
    const token = tokenFrom(sent[1]);
    assert.ok(sent[1].text.startsWith('Hi Ayesha'));

    const stored = await User.findOne({ email: 'verify@test.com' }).select('+emailVerifyTokenHash +emailVerifyExpires');
    assert.notEqual(stored.emailVerifyTokenHash, token, 'only a hash of the token is stored');
    const hours = (stored.emailVerifyExpires - Date.now()) / 3_600_000;
    assert.ok(hours > 23.9 && hours <= 24, `expires in ${hours} h`);

    // The link works without being signed in (e.g. opened on a phone)
    const ok = await request(app).post('/api/auth/verify-email').send({ token });
    assert.equal(ok.status, 200);
    assert.equal((await a.get('/api/auth/me')).body.user.emailVerified, true);
    const again = await request(app).post('/api/auth/verify-email').send({ token });
    assert.equal(again.status, 400);
    assert.equal(again.body.code, 'LINK_INVALID');
    assert.equal((await a.post('/api/auth/verify-email/resend')).body.alreadyVerified, true);
  });

  test('expired link is refused; resend waits 60 s, then sends a new link that replaces the old one', async () => {
    mailer.setTestTransport(fakeGmail); sent.length = 0;
    const a = agentA();
    await signUp(a, 'expired@test.com');
    await mailer.flushEmails();
    const oldToken = tokenFrom(sent.find((m) => m.subject.startsWith('Confirm')));

    await User.updateOne({ email: 'expired@test.com' }, { emailVerifyExpires: new Date(Date.now() - 1000) });
    const expired = await request(app).post('/api/auth/verify-email').send({ token: oldToken });
    assert.equal(expired.status, 410);
    assert.equal(expired.body.code, 'LINK_EXPIRED');

    const tooSoon = await a.post('/api/auth/verify-email/resend');
    assert.equal(tooSoon.status, 429);
    assert.equal(tooSoon.body.code, 'TOO_SOON');

    await User.updateOne({ email: 'expired@test.com' }, { emailVerifySentAt: new Date(Date.now() - 61_000) });
    sent.length = 0;
    const resent = await a.post('/api/auth/verify-email/resend');
    assert.equal(resent.status, 200, JSON.stringify(resent.body));
    const newToken = tokenFrom(sent[0]);
    assert.equal((await request(app).post('/api/auth/verify-email').send({ token: oldToken })).status, 400);
    assert.equal((await request(app).post('/api/auth/verify-email').send({ token: newToken })).status, 200);
  });

  test('every sign-in sends a "new sign-in" alert with date, time and browser/device', async () => {
    mailer.setTestTransport(fakeGmail);
    const a = agentA();
    await signUp(a, 'alert@test.com');
    await mailer.flushEmails(); sent.length = 0;
    const res = await a.post('/api/auth/login').set('User-Agent', CHROME_WIN).send({ email: 'alert@test.com', password: 'Secret@123' });
    assert.equal(res.status, 200);
    await mailer.flushEmails();
    assert.equal(sent.length, 1);
    assert.equal(sent[0].subject, 'New sign-in to your Smart Pet Care System account');
    assert.match(sent[0].text, /Date: +\w+day, \d{1,2} \w+ \d{4}/);
    assert.match(sent[0].text, /Time: +\d{1,2}:\d{2} [ap]m \(Pakistan time\)/);
    assert.match(sent[0].text, /Browser: Chrome 142 on Windows \(computer\)/);

    // A wrong password sends nothing
    sent.length = 0;
    await a.post('/api/auth/login').send({ email: 'alert@test.com', password: 'wrong999' });
    await mailer.flushEmails();
    assert.equal(sent.length, 0);
  });

  test('sign-up and sign-in still work when Gmail fails or email is not configured', async () => {
    mailer.setTestTransport(brokenGmail);
    const a = agentA();
    const warn = console.warn; const warnings = []; console.warn = (m) => warnings.push(String(m));
    try {
      await signUp(a, 'broken@test.com');
      assert.equal((await a.post('/api/auth/login').send({ email: 'broken@test.com', password: 'Secret@123' })).status, 200);
      await mailer.flushEmails();
      await User.updateOne({ email: 'broken@test.com' }, { emailVerifySentAt: new Date(0) });
      const resend = await a.post('/api/auth/verify-email/resend');
      assert.equal(resend.status, 502);
      assert.equal(resend.body.code, 'SEND_FAILED');
    } finally { console.warn = warn; }
    assert.ok(warnings.length >= 3 && warnings.every((w) => w.startsWith('[email]')), warnings.join('\n'));
    assert.ok(warnings.some((w) => /App Password/.test(w)));

    mailer.setTestTransport(null); // SMTP_USER/SMTP_PASS are empty in tests: email is off
    const b = agentA();
    const res = await b.post('/api/auth/register').send({ name: 'No Mail', email: 'nomail@test.com', password: 'Secret@123' });
    assert.equal(res.status, 201);
    assert.equal(res.body.features.email, false);
    assert.equal((await b.post('/api/auth/login').send({ email: 'nomail@test.com', password: 'Secret@123' })).status, 200);
    assert.equal((await b.post('/api/auth/verify-email/resend')).body.code, 'EMAIL_OFF');
  });

  test('no email is sent to reserved test domains (demo account)', async () => {
    mailer.setTestTransport(fakeGmail); sent.length = 0;
    await signUp(agentA(), 'someone@smartpetcare.test');
    await mailer.flushEmails();
    assert.equal(sent.length, 0);
  });

  test('successful sign-ins never use up the login limit; failed attempts still do', async () => {
    mailer.setTestTransport(fakeGmail);
    const a = agentA();
    await signUp(a, 'limit@test.com');
    process.env.RATE_LIMIT_IN_TESTS = '1';
    try {
      // Regression: the limit used to count every sign-in, so after 20 sign-ins in
      // 15 minutes even the correct password was refused.
      for (let i = 0; i < 25; i++) {
        const ok = await a.post('/api/auth/login').send({ email: 'limit@test.com', password: 'Secret@123' });
        assert.equal(ok.status, 200, `sign-in ${i + 1}: ${ok.status}`);
      }
      for (let i = 0; i < 20; i++) {
        assert.equal((await a.post('/api/auth/login').send({ email: 'limit@test.com', password: 'nope1234' })).status, 401);
      }
      assert.equal((await a.post('/api/auth/login').send({ email: 'limit@test.com', password: 'nope1234' })).status, 429);
    } finally {
      delete process.env.RATE_LIMIT_IN_TESTS;
      await mailer.flushEmails();
    }
  });
});

describe('pets', () => {
  test('create with photo and breed link, update, ownership, delete', async () => {
    const owner = agentA(); const other = agentA();
    await signUp(owner, 'owner@test.com'); await signUp(other, 'other@test.com');

    const created = await owner.post('/api/pets')
      .field('name', 'Rocky').field('type', 'dog').field('breed', 'German Shepherd').field('ageYears', '3').field('weightKg', '35')
      .attach('photo', PNG, 'rocky.png');
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const pet = created.body.pet;
    assert.equal(pet.breedSlug, 'german-shepherd');
    assert.equal(pet.age.years, 3);
    assert.ok(pet.photoUrl.startsWith('/api/uploads/pets/'));
    assert.equal((await owner.get(pet.photoUrl)).status, 200);

    const fake = await owner.post('/api/pets').field('name', 'X').field('type', 'dog').attach('photo', Buffer.from('MZ not an image at all'), 'x.png');
    assert.equal(fake.status, 415);

    assert.equal((await other.get(`/api/pets/${pet.id}`)).status, 404);
    assert.equal((await other.delete(`/api/pets/${pet.id}`)).status, 404);
    assert.equal((await other.get('/api/pets')).body.pets.length, 0);

    const updated = await owner.put(`/api/pets/${pet.id}`).field('name', 'Rocky II').field('type', 'dog').field('breedSlug', 'labrador-retriever').field('removePhoto', 'true');
    assert.equal(updated.status, 200);
    assert.equal(updated.body.pet.breed, 'Labrador Retriever');
    assert.equal(updated.body.pet.photoUrl, null);
    assert.equal((await owner.get(pet.photoUrl)).status, 404); // old file removed

    assert.equal((await owner.delete(`/api/pets/${pet.id}`)).status, 200);
    assert.equal((await owner.get(`/api/pets/${pet.id}`)).status, 404);
  });
});

describe('detections (fake AI service)', () => {
  test('detect, reject non-pet, history, create pet from result, dashboard count', async () => {
    const a = agentA();
    await signUp(a, 'detect@test.com');
    aiMode = 'dog';
    const det = await a.post('/api/detections').attach('image', PNG, 'dog.png');
    assert.equal(det.status, 201, JSON.stringify(det.body));
    assert.equal(det.body.detection.breed, 'German Shepherd');

    aiMode = 'notpet';
    const rejected = await a.post('/api/detections').attach('image', PNG, 'car.png');
    assert.equal(rejected.status, 422);
    assert.equal(rejected.body.code, 'NOT_A_PET');

    const history = await a.get('/api/detections');
    assert.equal(history.body.total, 1); // rejected photos are not saved

    const created = await a.post(`/api/detections/${det.body.detection.id}/create-pet`).field('name', 'Shadow').field('type', 'dog').field('breed', 'German Shepherd');
    assert.equal(created.status, 201);
    assert.ok(created.body.pet.photoUrl, 'detection photo copied to the pet');
    assert.equal(created.body.detection.pet.name, 'Shadow');

    const summary = await a.get('/api/dashboard/summary');
    assert.deepEqual(summary.body.stats, { totalPets: 1, dogs: 1, cats: 0, detections: 1, dietPlans: 0 });
  });

  test('AI service offline returns 503 with a clear message', async () => {
    const a = agentA();
    await signUp(a, 'offline@test.com');
    const { env } = await import('../src/config/env.js');
    const saved = env.AI_SERVICE_URL;
    env.AI_SERVICE_URL = 'http://127.0.0.1:1'; // nothing listens here
    try {
      const res = await a.post('/api/detections').attach('image', PNG, 'dog.png');
      assert.equal(res.status, 503);
      assert.match(res.body.message, /AI service is not running/);
    } finally {
      env.AI_SERVICE_URL = saved;
    }
  });
});

describe('content', () => {
  test('health guide search and filters', async () => {
    const a = agentA(); await signUp(a, 'content@test.com');
    const all = await a.get('/api/health-guides');
    assert.ok(all.body.guides.length >= 30);
    const tick = await a.get('/api/health-guides?q=chichri');
    assert.ok(tick.body.guides.some((g) => g.slug === 'tick-fever'));
    const cats = await a.get('/api/health-guides/categories?species=cat');
    assert.ok(cats.body.total > 0);
    assert.equal((await a.get('/api/health-guides/rabies')).body.guide.zoonotic, true);
    assert.equal((await a.get('/api/health-guides/nope')).status, 404);
  });

  test('vet clinics: nearest first with distances, filters, validation', async () => {
    const a = agentA(); await signUp(a, 'vets@test.com');
    const near = await a.get('/api/clinics?lat=31.5107&lng=74.3446');
    assert.equal(near.body.sortedBy, 'distance');
    const d = near.body.clinics.map((c) => c.distanceKm);
    assert.deepEqual(d, [...d].sort((x, y) => x - y));
    const emergency = await a.get('/api/clinics?service=emergency&open24h=true');
    assert.ok(emergency.body.clinics.every((c) => c.open24h && c.services.includes('emergency')));
    assert.equal((await a.get('/api/clinics?lat=200&lng=74')).status, 400);
  });

  test('vet clinics: radius search keeps only nearby clinics, sorted by distance', async () => {
    const a = agentA(); await signUp(a, 'radius@test.com');
    const near = await a.get('/api/clinics?lat=31.5107&lng=74.3446&radiusKm=5');
    assert.equal(near.status, 200);
    assert.ok(near.body.clinics.length > 0);
    assert.ok(near.body.clinics.every((c) => c.distanceKm <= 5));
    const all = await a.get('/api/clinics?lat=31.5107&lng=74.3446');
    assert.ok(all.body.clinics.length > near.body.clinics.length);
    assert.equal((await a.get('/api/clinics?radiusKm=5')).status, 400, 'radius needs a position');
    assert.equal((await a.get('/api/clinics?lat=31.5&lng=74.3&radiusKm=500')).status, 400);
  });

  test('geo: Google config off without a key, area search and route via stubbed services', async () => {
    assert.equal((await request(app).get('/api/geo/google-config')).status, 401, 'signed-in users only');
    const a = agentA(); await signUp(a, 'geo@test.com');
    assert.deepEqual((await a.get('/api/geo/google-config')).body, { enabled: false });

    // Stub only the two external hosts; everything else (supertest) uses the real fetch
    const realFetch = globalThis.fetch;
    let mode = 'ok';
    const seen = [];
    globalThis.fetch = async (url, opts) => {
      const u = String(url);
      if (!u.startsWith('http://nominatim.test') && !u.startsWith('http://osrm.test')) return realFetch(url, opts);
      seen.push({ url: u, ua: opts?.headers?.['User-Agent'] });
      if (mode === 'down') throw new TypeError('fetch failed');
      const body = u.startsWith('http://nominatim.test')
        ? (u.includes('nowhere') ? [] : [{ display_name: 'Valencia Town, Lahore, Pakistan', lat: '31.4029', lon: '74.2611' }])
        : { code: 'Ok', routes: [{ distance: 11634.4, duration: 1260.2, geometry: { coordinates: [[74.27, 31.47], [74.35, 31.52]] } }] };
      return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
      const g = await a.get('/api/geo/geocode?q=Valencia%20Lahore');
      assert.equal(g.status, 200);
      assert.deepEqual(g.body.result, { name: 'Valencia Town, Lahore, Pakistan', lat: 31.4029, lng: 74.2611 });
      assert.ok(seen[0].url.includes('countrycodes=pk'));
      assert.match(seen[0].ua, /SmartPetCare/);
      assert.equal((await a.get('/api/geo/geocode?q=nowhere%20at%20all')).body.result, null);
      assert.equal((await a.get('/api/geo/geocode?q=a')).status, 400);

      const r = await a.get('/api/geo/route?from=31.47,74.27&to=31.52,74.35');
      assert.equal(r.status, 200);
      assert.deepEqual(r.body, { distanceMeters: 11634, durationSeconds: 1260, coordinates: [[74.27, 31.47], [74.35, 31.52]] });
      assert.equal((await a.get('/api/geo/route?from=abc&to=31.52,74.35')).status, 400);

      mode = 'down'; // a new trip (not cached) while the service is unreachable
      const down = await a.get('/api/geo/route?from=31.40,74.20&to=31.52,74.35');
      assert.equal(down.status, 502);
      assert.match(down.body.message, /not reachable/);
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  test('appearance preferences: saved per user, validated, returned by /me', async () => {
    const a = agentA(); await signUp(a, 'theme@test.com');
    assert.equal((await a.get('/api/auth/me')).body.user.preferences.appearance, null);
    const appearance = { accent: '#14B8A6', theme: 'accent-dark', tintEnabled: true, tint: 40, fontSize: 'large', reduceMotion: true };
    const saved = await a.patch('/api/auth/me/preferences').send({ appearance });
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body.user.preferences.appearance, { ...appearance, accent: '#14b8a6' });
    assert.deepEqual((await a.get('/api/auth/me')).body.user.preferences.appearance, { ...appearance, accent: '#14b8a6' });
    for (const bad of [{ ...appearance, accent: 'red' }, { ...appearance, theme: 'neon' }, { ...appearance, tint: 150 }, { ...appearance, extra: 1 }]) {
      assert.equal((await a.patch('/api/auth/me/preferences').send({ appearance: bad })).status, 400);
    }
    assert.equal((await request(app).patch('/api/auth/me/preferences').send({ appearance })).status, 401);
  });

  test('vet clinics: all of Pakistan, city filter, city counts, areas per city', async () => {
    const a = agentA(); await signUp(a, 'cities@test.com');
    const all = await a.get('/api/clinics');
    const { body } = await a.get('/api/clinics/cities');
    assert.equal(body.total, all.body.clinics.length);
    assert.equal(body.cities.reduce((n, c) => n + c.count, 0), body.total);
    const karachi = body.cities.find((c) => c.city === 'Karachi');
    assert.ok(karachi && karachi.major && karachi.count > 0);
    assert.ok(body.cities.some((c) => !c.major), 'small towns are listed too');
    // Major cities come first
    const firstOther = body.cities.findIndex((c) => !c.major);
    assert.ok(body.cities.slice(firstOther).every((c) => !c.major));

    const inKarachi = await a.get('/api/clinics?city=Karachi');
    assert.equal(inKarachi.body.clinics.length, karachi.count);
    assert.ok(inKarachi.body.clinics.every((c) => c.city === 'Karachi'));
    const areas = await a.get('/api/clinics/areas?city=Karachi');
    assert.ok(areas.body.areas.length > 0);
    assert.ok(areas.body.areas.every((ar) => inKarachi.body.clinics.some((c) => c.area === ar)));

    // Nearest-first works far from Lahore (Karachi, Saddar)
    const near = await a.get('/api/clinics?lat=24.8556&lng=67.0225');
    assert.equal(near.body.clinics[0].city, 'Karachi');
  });

  test('vet clinic seed data: unique slugs, sources, unverified, government note', async () => {
    const { allVetClinics } = await import('../src/seed/seedVetClinics.js');
    const slugs = new Set(allVetClinics.map((c) => c.slug));
    assert.equal(slugs.size, allVetClinics.length);
    assert.ok(allVetClinics.every((c) => c.city && c.source?.url?.startsWith('http') && c.verified === false));
    const govt = allVetClinics.filter((c) => /\b(civil|govt\.?|government)\b/i.test(c.name));
    assert.ok(govt.length > 0);
    assert.ok(govt.every((c) => c.notes.includes('livestock department')), 'every government hospital has the agreed note');
  });

  test('breeds: match AI names, legacy names, mixed guidance', async () => {
    const a = agentA(); await signUp(a, 'breeds@test.com');
    assert.equal((await a.get('/api/breeds/match?name=German%20Shepherd&species=dog')).body.profile.slug, 'german-shepherd');
    assert.equal((await a.get('/api/breeds/match?name=Shih-Tzu&species=dog')).body.profile.slug, 'shih-tzu');
    const low = await a.get('/api/breeds/match?name=Saluki&species=dog&lowConfidence=true');
    assert.equal(low.body.mixedProfile.slug, 'mixed-dog');
    const birman = await a.get('/api/breeds/birman');
    assert.ok(birman.body.breed.weightKg && birman.body.breed.lifeExpectancyYears);
  });
});

describe('diet plans', () => {
  test('generate, validate, history, dashboard count, removed with the pet', async () => {
    const a = agentA(); const other = agentA();
    await signUp(a, 'diet@test.com'); await signUp(other, 'diet-other@test.com');
    const cat = (await a.post('/api/pets').field('name', 'Luna').field('type', 'cat').field('breedSlug', 'persian').field('gender', 'female')).body.pet;

    const missingAge = await a.post('/api/diet-plans').send({ petId: cat.id, weightKg: 4, neutered: 'yes', activityLevel: 'normal', foodType: 'dry' });
    assert.equal(missingAge.status, 400);
    assert.ok(missingAge.body.errors.ageYears);

    const res = await a.post('/api/diet-plans').send({ petId: cat.id, weightKg: 4, ageYears: 3, neutered: 'yes', activityLevel: 'normal', foodType: 'dry' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.plan.result.kcalPerDay, 238); // 70 × 4^0.75 × 1.2
    assert.equal(res.body.plan.result.portion.gramsPerDay, 63);
    assert.ok(res.body.plan.guidance.foodsToAvoid.some((f) => /lilies/i.test(f.food)));
    assert.equal(res.body.pet.neutered, 'yes'); // saved back to the pet

    assert.equal((await other.post('/api/diet-plans').send({ petId: cat.id, weightKg: 4, ageYears: 3, neutered: 'yes', activityLevel: 'normal', foodType: 'dry' })).status, 404);
    assert.equal((await a.get('/api/dashboard/summary')).body.stats.dietPlans, 1);

    await a.delete(`/api/pets/${cat.id}`);
    assert.equal((await a.get('/api/diet-plans')).body.plans.length, 0);
  });
});

test('unknown API route returns JSON 404', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.match(res.body.message, /Route not found/);
});
