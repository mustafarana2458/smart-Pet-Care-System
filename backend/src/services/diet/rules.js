/**
 * Current diet rules (energy factors, treat %, water per kcal, weight tolerance).
 *   getCurrentRules()  newest saved version, or the original values (version 0)
 *   saveRules()        add a new version (admin "Save")
 *   restoreRules(v)    add a new version that copies version v (admin "Restore"; 0 = originals)
 * Saved diet plans keep the numbers they were calculated with (plus the rules version), so
 * changing the rules only affects plans created afterwards.
 */
import { DietRuleSet } from '../../models/DietRuleSet.js';
import { DEFAULT_DIET_RULES } from './constants.js';
import { HttpError } from '../../utils/httpError.js';

/** Plain deep copy (the defaults are frozen and must never be modified). */
const copy = (value) => JSON.parse(JSON.stringify(value));

export const ORIGINAL_RULES = { version: 0, rules: copy(DEFAULT_DIET_RULES), note: 'Original values (WSAVA / AAHA references)', restoredFrom: null, createdBy: null, createdAt: null };

/** @returns {Promise<{ version: number, rules: object }>} */
export async function getCurrentRules() {
  const latest = await DietRuleSet.findOne().sort({ version: -1 });
  return latest ? latest.toPublicJSON() : copy(ORIGINAL_RULES);
}

/** Newest versions first, ending with the original values (version 0). */
export async function listRuleVersions(limit = 50) {
  const saved = await DietRuleSet.find().sort({ version: -1 }).limit(limit);
  return [...saved.map((s) => s.toPublicJSON()), copy(ORIGINAL_RULES)];
}

async function addVersion({ rules, note, restoredFrom = null, user }) {
  // Two admins saving at the same moment: the unique index rejects one; try the next number
  for (let attempt = 0; attempt < 3; attempt++) {
    const latest = await DietRuleSet.findOne().sort({ version: -1 }).select('version');
    try {
      const doc = await DietRuleSet.create({
        version: (latest?.version ?? 0) + 1,
        rules: copy(rules),
        note,
        restoredFrom,
        createdBy: user ? { id: user._id, name: user.name, email: user.email } : undefined,
      });
      return doc.toPublicJSON();
    } catch (err) {
      if (err?.code !== 11000) throw err;
    }
  }
  throw new HttpError(409, 'Someone else saved the diet rules at the same time. Please try again.');
}

export function saveRules(rules, { note = '', user } = {}) {
  return addVersion({ rules, note, user });
}

export async function restoreRules(version, { user } = {}) {
  let source;
  if (version === 0) source = ORIGINAL_RULES;
  else {
    const doc = await DietRuleSet.findOne({ version });
    if (!doc) throw new HttpError(404, `Diet rules version ${version} was not found.`);
    source = doc.toPublicJSON();
  }
  return addVersion({
    rules: source.rules,
    note: version === 0 ? 'Restored the original values' : `Restored version ${version}`,
    restoredFrom: version,
    user,
  });
}
