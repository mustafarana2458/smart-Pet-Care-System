/**
 * One saved version of the diet rules (report FR-15, "Manage Diet Rules").
 * Every save in the Admin Panel adds a new version; nothing is overwritten, so the admin can
 * "restore previous rules" (the use case's alternative flow) by saving an older version again.
 * Version 0 is the original values in services/diet/constants.js and is never stored.
 * The newest version is the one new diet plans use (services/diet/rules.js).
 */
import mongoose from 'mongoose';

const dietRuleSetSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true, unique: true, min: 1 },
    // Same shape as DEFAULT_DIET_RULES (checked by validators/admin.schemas.js before saving)
    rules: { type: mongoose.Schema.Types.Mixed, required: true },
    note: { type: String, trim: true, maxlength: 200, default: '' },
    // Set when this version was created by "Restore" (0 = the original values)
    restoredFrom: { type: Number, default: null },
    createdBy: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      name: String,
      email: String,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

dietRuleSetSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    version: this.version,
    rules: this.rules,
    note: this.note,
    restoredFrom: this.restoredFrom,
    createdBy: this.createdBy?.name ? { name: this.createdBy.name, email: this.createdBy.email } : null,
    createdAt: this.createdAt,
  };
};

export const DietRuleSet = mongoose.model('DietRuleSet', dietRuleSetSchema);
