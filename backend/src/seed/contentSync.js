/**
 * Shared "sync the content files into MongoDB" logic for breed profiles and health topics.
 *
 * Normal run (`npm run seed`):
 *   - items in the files are inserted, or refreshed from the files (matched by slug)
 *   - items no longer in the files are removed
 *   - EXCEPT items an admin has edited or deleted in the Admin Panel: those are kept exactly
 *     as the admin left them (counted as "kept")
 * Reset run (`npm run seed -- --reset`): the files win everywhere; admin edits are replaced
 * and admin-deleted items come back.
 */
export async function syncContent(Model, docs, { reset = false } = {}) {
  const protectedSlugs = reset
    ? new Set()
    : new Set((await Model.find({ $or: [{ adminEditedAt: { $ne: null } }, { deletedAt: { $ne: null } }] })
      .setOptions({ withDeleted: true }).select('slug').lean()).map((d) => d.slug));

  const writable = docs.filter((d) => !protectedSlugs.has(d.slug));
  const result = writable.length
    ? await Model.bulkWrite(writable.map((doc) => ({ replaceOne: { filter: { slug: doc.slug }, replacement: doc, upsert: true } })))
    : { upsertedCount: 0, matchedCount: 0 };
  const removed = await Model.deleteMany({
    slug: { $nin: [...docs.map((d) => d.slug), ...protectedSlugs] },
  });
  return {
    inserted: result.upsertedCount,
    refreshed: result.matchedCount,
    removed: removed.deletedCount,
    kept: protectedSlugs.size,
    total: docs.length,
  };
}
