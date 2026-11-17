/**
 * A generated diet plan for one pet. Stores a snapshot of every input and every calculated
 * value, so a saved plan can always be explained exactly as it was generated.
 * The last MAX_PLANS_PER_PET plans are kept per pet.
 */
import mongoose from 'mongoose';

export const MAX_PLANS_PER_PET = 5;
export const FOOD_TYPES = ['dry', 'wet', 'home'];

const dietPlanSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true, index: true },
    petName: { type: String, required: true },
    inputs: {
      species: { type: String, enum: ['dog', 'cat'], required: true },
      breedSlug: { type: String, default: null },
      breedName: { type: String, default: '' },
      sizeGroup: { type: String, default: null },
      sizeSource: { type: String, enum: ['breed', 'owner', 'none'], default: 'none' },
      ageMonths: { type: Number, required: true },
      sex: { type: String, default: 'unknown' },
      weightKg: { type: Number, required: true },
      neutered: { type: String, default: 'unknown' },
      activity: { type: String, default: 'normal' },
      foodType: { type: String, enum: FOOD_TYPES, required: true },
      foodKcalPerKg: { type: Number, default: null },
      medicalCondition: { type: Boolean, default: false },
    },
    // Full calculator output (see services/diet/calculator.js)
    result: { type: mongoose.Schema.Types.Mixed, required: true },
    breedDietNotes: { type: [String], default: [] },
    situationNotes: { type: [String], default: [] },
  },
  { timestamps: true }
);

dietPlanSchema.index({ owner: 1, pet: 1, createdAt: -1 });

dietPlanSchema.methods.toSummaryJSON = function toSummaryJSON() {
  return {
    id: this._id.toString(),
    petId: this.pet.toString(),
    petName: this.petName,
    createdAt: this.createdAt,
    kcalPerDay: this.result.kcalPerDay,
    lifeStage: this.result.lifeStage?.label,
    weightKg: this.inputs.weightKg,
    foodType: this.inputs.foodType,
  };
};

export const DietPlan = mongoose.model('DietPlan', dietPlanSchema);
