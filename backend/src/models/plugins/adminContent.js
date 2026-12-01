/**
 * Mongoose plugin for content the admin manages (breed profiles, health guide topics):
 *   adminEditedAt  set when an admin saves changes; `npm run seed` then leaves the item alone
 *   deletedAt      set when an admin deletes it ("remove outdated data"); the item is hidden
 *                  everywhere but kept, so `npm run seed` does not bring it back by accident.
 *                  `npm run seed -- --reset` restores the original content.
 *   editedBy       who made the last admin change
 * Every find / count / aggregate automatically skips deleted items. The Admin Panel passes
 * the query option { withDeleted: true } when it needs to see them.
 */
export function adminContentPlugin(schema) {
  schema.add({
    adminEditedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null, index: true },
    editedBy: { name: String, email: String },
  });

  const hideDeleted = function hideDeleted() {
    if (this.getOptions().withDeleted) return;
    if (this.getFilter().deletedAt === undefined) this.where({ deletedAt: null });
  };
  for (const op of ['find', 'findOne', 'countDocuments', 'findOneAndUpdate', 'updateOne', 'updateMany']) {
    schema.pre(op, hideDeleted);
  }
  schema.pre('aggregate', function hideDeletedInAggregate() {
    if (this.options?.withDeleted) return;
    this.pipeline().unshift({ $match: { deletedAt: null } });
  });
}
