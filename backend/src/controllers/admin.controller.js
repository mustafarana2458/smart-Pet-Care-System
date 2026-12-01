/**
 * Admin Panel API (report §5.3 "Administration Module"). Every route is behind
 * requireAuth + requireRole('admin') (routes/admin.routes.js, NFR-11).
 *
 *   System reports (DFD 4.16/4.17)  overview
 *   Users (§1.3 "manage users")      list / search, view, delete
 *   Breeds (FR-13)                   list / search, view, edit, delete outdated
 *   Health guide (FR-14)             list / search, view, edit, remove outdated
 *   Diet rules (FR-15)               view, edit (new version), restore a previous version
 *
 * Deleting content is a "soft" delete (see models/plugins/adminContent.js): the item disappears
 * from the app, and `npm run seed` does not bring it back.
 */
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Pet } from '../models/Pet.js';
import { Detection } from '../models/Detection.js';
import { DietPlan } from '../models/DietPlan.js';
import { BreedProfile } from '../models/BreedProfile.js';
import { HealthGuide } from '../models/HealthGuide.js';
import { safeRemove } from '../services/storage/index.js';
import { getCurrentRules, listRuleVersions, restoreRules, saveRules } from '../services/diet/rules.js';
import { HttpError, asyncHandler } from '../utils/httpError.js';

const PAGE_SIZE = 20;
/** Escape text typed into a search box before using it in a regular expression. */
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const searchRegex = (q) => (q ? new RegExp(escapeRegex(String(q).trim().slice(0, 80)), 'i') : null);
const editedBy = (user) => ({ name: user.name, email: user.email });

// ── System reports ──────────────────────────────────────────────────────────

/** GET /api/admin/overview: totals and the last 30 days. */
export const overview = asyncHandler(async (_req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [users, admins, pets, dogs, cats, detections, dietPlans, breeds, healthTopics,
    newUsers, newPets, newDetections, newPlans, rules] = await Promise.all([
    User.countDocuments(), User.countDocuments({ role: 'admin' }),
    Pet.countDocuments(), Pet.countDocuments({ type: 'dog' }), Pet.countDocuments({ type: 'cat' }),
    Detection.countDocuments(), DietPlan.countDocuments(),
    BreedProfile.countDocuments(), HealthGuide.countDocuments(),
    User.countDocuments({ createdAt: { $gte: since } }), Pet.countDocuments({ createdAt: { $gte: since } }),
    Detection.countDocuments({ createdAt: { $gte: since } }), DietPlan.countDocuments({ createdAt: { $gte: since } }),
    getCurrentRules(),
  ]);
  res.json({
    totals: { users, admins, pets, dogs, cats, detections, dietPlans, breeds, healthTopics },
    last30Days: { users: newUsers, pets: newPets, detections: newDetections, dietPlans: newPlans },
    dietRulesVersion: rules.version,
  });
});

// ── Users ───────────────────────────────────────────────────────────────────

const userRow = (u, petCount = 0) => ({
  id: u._id.toString(), name: u.name, email: u.email, phone: u.phone, role: u.role || 'user',
  emailVerified: !!u.emailVerified, createdAt: u.createdAt, pets: petCount,
});

async function findUser(id) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'User not found.');
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, 'User not found.');
  return user;
}

/** GET /api/admin/users?q=&page= : newest first, search by name, email or phone. */
export const listUsers = asyncHandler(async (req, res) => {
  const re = searchRegex(req.query.q);
  const filter = re ? { $or: [{ name: re }, { email: re }, { phone: re }] } : {};
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
  ]);
  const counts = await Pet.aggregate([
    { $match: { owner: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$owner', n: { $sum: 1 } } },
  ]);
  const petsBy = new Map(counts.map((c) => [c._id.toString(), c.n]));
  res.json({
    users: users.map((u) => userRow(u, petsBy.get(u._id.toString()) || 0)),
    total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), pageSize: PAGE_SIZE,
  });
});

/** GET /api/admin/users/:id : account details, their pets and activity counts. */
export const getUser = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  const [pets, detections, dietPlans] = await Promise.all([
    Pet.find({ owner: user._id }).sort({ createdAt: -1 }),
    Detection.countDocuments({ owner: user._id }),
    DietPlan.countDocuments({ owner: user._id }),
  ]);
  res.json({
    user: userRow(user, pets.length),
    pets: pets.map((p) => ({ id: p._id.toString(), name: p.name, type: p.type, breed: p.breed || '', createdAt: p.createdAt })),
    activity: { detections, dietPlans },
  });
});

/**
 * DELETE /api/admin/users/:id : delete an ordinary account with its pets, photos, AI
 * detections and diet plans. Admin accounts (including your own) cannot be deleted here.
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await findUser(req.params.id);
  if (user._id.equals(req.user._id)) throw new HttpError(409, 'You cannot delete your own account.');
  if (user.role === 'admin') throw new HttpError(409, 'Admin accounts cannot be deleted from the Admin Panel.');

  const [pets, detections] = await Promise.all([Pet.find({ owner: user._id }), Detection.find({ owner: user._id })]);
  await Promise.all([
    Pet.deleteMany({ owner: user._id }),
    Detection.deleteMany({ owner: user._id }),
    DietPlan.deleteMany({ owner: user._id }),
  ]);
  await user.deleteOne();
  // Photo files last: a failed file removal must not leave a half-deleted account
  await Promise.all([...pets.map((p) => safeRemove(p.photo?.key)), ...detections.map((d) => safeRemove(d.image?.key))]);
  res.json({ message: `${user.name}'s account was deleted.`, removed: { pets: pets.length, detections: detections.length } });
});

// ── Shared helpers for breed profiles and health topics ─────────────────────

const contentRow = (doc, extra) => ({
  slug: doc.slug,
  ...extra,
  adminEditedAt: doc.adminEditedAt || null,
  editedBy: doc.editedBy?.name ? { name: doc.editedBy.name, email: doc.editedBy.email } : null,
  lastReviewed: doc.lastReviewed,
  reviewedBy: doc.reviewedBy || '',
});

async function findContent(Model, slug, label) {
  const doc = await Model.findOne({ slug: String(slug).toLowerCase() });
  if (!doc) throw new HttpError(404, `${label} not found.`);
  return doc;
}

/** Apply edited fields, record who changed it, and stamp the review date if the reviewer changed. */
async function saveContent(doc, body, user) {
  const reviewerChanged = (body.reviewedBy || '') !== (doc.reviewedBy || '');
  doc.set(body);
  if (reviewerChanged && body.reviewedBy) doc.lastReviewed = new Date();
  doc.adminEditedAt = new Date();
  doc.editedBy = editedBy(user);
  await doc.save();
  return doc;
}

async function softDelete(doc, user) {
  doc.deletedAt = new Date();
  doc.editedBy = editedBy(user);
  await doc.save();
}

// ── Breeds (FR-13) ──────────────────────────────────────────────────────────

/**
 * Profile as the edit form needs it: like the public page, but weight ranges are returned as
 * stored (the public page hides them unless both sexes have a range).
 */
const rawRange = (r) => ({ min: r?.min ?? null, max: r?.max ?? null });
const breedEditJSON = (b) => ({
  ...b.toDetailJSON(),
  ...contentRow(b),
  weightKg: { male: rawRange(b.weightKg?.male), female: rawRange(b.weightKg?.female) },
  lifeExpectancyYears: rawRange(b.lifeExpectancyYears),
  required: REQUIRED_BREEDS.has(b.slug),
});

/** Breed profiles the app needs for unknown / low-confidence results; they cannot be deleted. */
const REQUIRED_BREEDS = new Set(['mixed-dog', 'mixed-cat']);

/** GET /api/admin/breeds?q=&species= */
export const listBreeds = asyncHandler(async (req, res) => {
  const filter = {};
  if (['dog', 'cat'].includes(req.query.species)) filter.species = req.query.species;
  const re = searchRegex(req.query.q);
  if (re) filter.$or = [{ name: re }, { aliases: re }, { slug: re }];
  const breeds = await BreedProfile.find(filter).sort({ species: -1, name: 1 });
  res.json({
    breeds: breeds.map((b) => contentRow(b, {
      name: b.name, species: b.species, tier: b.tier, issueCount: b.healthIssues.length, required: REQUIRED_BREEDS.has(b.slug),
    })),
  });
});

/** Health topics a breed issue may link to (live topics only). */
const topicOptions = async () => (await HealthGuide.find().sort({ title: 1 }).select('slug title'))
  .map((t) => ({ slug: t.slug, title: t.title }));

/** GET /api/admin/breeds/:slug : everything the edit form needs. */
export const getBreedForEdit = asyncHandler(async (req, res) => {
  const breed = await findContent(BreedProfile, req.params.slug, 'Breed profile');
  res.json({ breed: breedEditJSON(breed), topics: await topicOptions() });
});

/** PUT /api/admin/breeds/:slug (body checked by breedUpdateSchema) */
export const updateBreed = asyncHandler(async (req, res) => {
  const breed = await findContent(BreedProfile, req.params.slug, 'Breed profile');
  const linked = req.body.healthIssues.map((i) => i.healthGuideSlug).filter(Boolean);
  if (linked.length) {
    const live = new Set((await topicOptions()).map((t) => t.slug));
    const index = req.body.healthIssues.findIndex((i) => i.healthGuideSlug && !live.has(i.healthGuideSlug));
    if (index >= 0) {
      throw new HttpError(400, 'Please correct the highlighted fields.', {
        errors: { [`healthIssues.${index}.healthGuideSlug`]: 'This health topic no longer exists. Choose another one.' },
      });
    }
  }
  await saveContent(breed, req.body, req.user);
  res.json({ breed: breedEditJSON(breed), message: `${breed.name} was saved.` });
});

/** DELETE /api/admin/breeds/:slug : remove an outdated profile from the app. */
export const deleteBreed = asyncHandler(async (req, res) => {
  const breed = await findContent(BreedProfile, req.params.slug, 'Breed profile');
  if (REQUIRED_BREEDS.has(breed.slug)) {
    throw new HttpError(409, `${breed.name} is needed by the app (used when a breed is unknown) and cannot be deleted. You can edit it instead.`);
  }
  await softDelete(breed, req.user);
  res.json({ message: `${breed.name} was deleted.` });
});

// ── Health guide (FR-14) ────────────────────────────────────────────────────

/** Topic as the edit form needs it (adds the search tags, which the public page does not show). */
const guideEditJSON = (g) => ({ ...g.toDetailJSON(), ...contentRow(g), tags: g.tags || [] });

/** GET /api/admin/health-guides?q=&category= */
export const listHealthGuides = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = String(req.query.category);
  const re = searchRegex(req.query.q);
  if (re) filter.$or = [{ title: re }, { tags: re }, { slug: re }];
  const guides = await HealthGuide.find(filter).sort({ title: 1 });
  res.json({
    guides: guides.map((g) => contentRow(g, { title: g.title, category: g.category, severity: g.severity, species: g.species })),
  });
});

/** GET /api/admin/health-guides/:slug */
export const getHealthGuideForEdit = asyncHandler(async (req, res) => {
  const guide = await findContent(HealthGuide, req.params.slug, 'Health topic');
  const linkedBreeds = await BreedProfile.countDocuments({ 'healthIssues.healthGuideSlug': guide.slug });
  res.json({ guide: guideEditJSON(guide), linkedBreeds });
});

/** PUT /api/admin/health-guides/:slug (body checked by healthGuideUpdateSchema) */
export const updateHealthGuide = asyncHandler(async (req, res) => {
  const guide = await findContent(HealthGuide, req.params.slug, 'Health topic');
  await saveContent(guide, req.body, req.user);
  res.json({ guide: guideEditJSON(guide), message: `"${guide.title}" was saved.` });
});

/** DELETE /api/admin/health-guides/:slug : breed pages stop linking to a removed topic. */
export const deleteHealthGuide = asyncHandler(async (req, res) => {
  const guide = await findContent(HealthGuide, req.params.slug, 'Health topic');
  await softDelete(guide, req.user);
  res.json({ message: `"${guide.title}" was removed.` });
});

// ── Diet rules (FR-15) ──────────────────────────────────────────────────────

/** GET /api/admin/diet-rules : current rules and the version history. */
export const getDietRules = asyncHandler(async (_req, res) => {
  const [current, versions] = await Promise.all([getCurrentRules(), listRuleVersions()]);
  res.json({ current, versions });
});

/** PUT /api/admin/diet-rules : save the edited rules as a new version. */
export const updateDietRules = asyncHandler(async (req, res) => {
  const saved = await saveRules(req.body.rules, { note: req.body.note, user: req.user });
  res.json({ current: saved, versions: await listRuleVersions(), message: `Diet rules saved as version ${saved.version}.` });
});

/** POST /api/admin/diet-rules/restore { version } : 0 = the original values. */
export const restoreDietRules = asyncHandler(async (req, res) => {
  const saved = await restoreRules(req.body.version, { user: req.user });
  res.json({ current: saved, versions: await listRuleVersions(), message: `${saved.note}: now version ${saved.version}.` });
});
