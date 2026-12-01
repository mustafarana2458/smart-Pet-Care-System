/**
 * Reference values for the diet calculator. Every number here is shown to the user
 * together with its source, so the plan can be explained step by step.
 */

export const FORMULA_VERSION = '1.0';

/** Resting Energy Requirement: RER (kcal/day) = 70 × (body weight in kg)^0.75 */
export const RER_COEFFICIENT = 70;
export const RER_EXPONENT = 0.75;

/**
 * Daily energy factors (multiplied by RER). Standard starting points used in WSAVA
 * Global Nutrition Committee materials and AAHA 2021 Nutrition and Weight Management
 * Guidelines (after Small Animal Clinical Nutrition, 5th ed.).
 */
export const FACTORS = {
  dog: {
    puppyUnder4Months: 3.0,
    puppy4MonthsToAdult: 2.0,
    adult: { low: 1.4, normalNeutered: 1.6, normalIntact: 1.8, active: 2.0, working: 3.0 },
    // Older dogs are usually less active; factors one step lower than adults
    senior: { low: 1.2, normal: 1.4, active: 1.6, working: 2.0 },
  },
  cat: {
    kitten: 2.5,
    adult: { low: 1.0, normalNeutered: 1.2, normalIntact: 1.4, activeNeutered: 1.4, activeIntact: 1.6 },
    // Senior cats: 1.1–1.4 × RER; some older cats need more as they lose lean body mass
    senior: { low: 1.1, normal: 1.2, active: 1.4 },
  },
};

/** End of the growth phase (months) by adult size; large and giant dogs grow for longer. */
export const DOG_GROWTH_END_MONTHS = { toy: 10, small: 10, medium: 12, large: 15, giant: 18 };
export const DEFAULT_DOG_GROWTH_END_MONTHS = 12;

/**
 * Senior = last 25% of expected life span (AAHA 2023 Senior Care Guidelines). When the
 * breed's life expectancy is unknown, a typical value for the size group is used.
 */
export const SENIOR_FRACTION_OF_LIFESPAN = 0.75;
export const TYPICAL_DOG_LIFESPAN_BY_SIZE = { toy: 14, small: 13, medium: 12, large: 11, giant: 9 };
export const TYPICAL_DOG_LIFESPAN_DEFAULT = 12;
/** Cats: kitten until 1 year, senior from 10 years (2021 AAHA/AAFP Feline Life Stage Guidelines). */
export const CAT_KITTEN_END_MONTHS = 12;
export const CAT_SENIOR_START_MONTHS = 120;

/** Default energy density of commercial food when the label value is not entered (kcal per kg). */
export const DEFAULT_KCAL_PER_KG = { dog: { dry: 3500, wet: 1000 }, cat: { dry: 3800, wet: 900 } };

/** Treats should stay at or below 10% of daily calories (WSAVA, AAHA). */
export const TREAT_FRACTION = 0.1;

/** Daily water need ≈ 1 ml per kcal of energy requirement (NRC 2006). */
export const WATER_ML_PER_KCAL = 1;

/** Weight more than 10% outside the breed range is flagged (adults only). */
export const WEIGHT_FLAG_TOLERANCE = 0.1;

/**
 * Energy values of cooked foods (kcal per 100 g), from USDA FoodData Central.
 * Fish uses a cooked white fish (cod) value as an approximation for local white fish.
 */
export const FOODS = {
  chicken: { name: 'Boiled chicken breast (skinless, boneless)', kcalPer100g: 165 },
  fish: { name: 'Boiled boneless white fish', kcalPer100g: 105 },
  rice: { name: 'Boiled white rice', kcalPer100g: 130 },
  egg: { name: 'Hard-boiled egg', kcalPer100g: 155, gramsPerEgg: 50 },
  pumpkin: { name: 'Boiled pumpkin (kaddu)', kcalPer100g: 20 },
  carrot: { name: 'Boiled carrot', kcalPer100g: 35 },
};

/** Calorie split of the example home-cooked day for dogs. */
export const HOME_COOKED_SPLIT = { protein: 0.45, rice: 0.4, egg: 0.1, vegetables: 0.05 };

export const DIET_SOURCES = [
  { title: 'WSAVA Global Nutrition Committee: Global Nutrition Guidelines and calorie calculation toolkit', url: 'https://wsava.org/global-guidelines/global-nutrition-guidelines/' },
  { title: 'AAHA (2021) Nutrition and Weight Management Guidelines for Dogs and Cats', url: 'https://www.aaha.org/' },
  { title: 'AAHA (2023) Senior Care Guidelines for Dogs and Cats', url: 'https://www.aaha.org/' },
  { title: 'AAHA/AAFP (2021) Feline Life Stage Guidelines', url: 'https://www.aaha.org/' },
  { title: 'National Research Council (2006). Nutrient Requirements of Dogs and Cats. National Academies Press', url: 'https://doi.org/10.17226/10668' },
  { title: 'USDA FoodData Central (energy values of foods)', url: 'https://fdc.nal.usda.gov/' },
  { title: 'ASPCA Animal Poison Control: people foods to avoid', url: 'https://www.aspca.org/pet-care/animal-poison-control/people-foods-avoid-feeding-your-pets' },
];

/**
 * The diet RULES the admin can change in the Admin Panel (report FR-15, "Manage Diet Rules"):
 * the energy factors above plus the treat share, water per kcal and the weight-warning
 * tolerance. These are the original values (rule set version 0). Saved versions live in
 * MongoDB (models/DietRuleSet.js); new diet plans use the newest version.
 */
export const DEFAULT_DIET_RULES = Object.freeze({
  factors: FACTORS,
  treatPercent: TREAT_FRACTION * 100,
  waterMlPerKcal: WATER_ML_PER_KCAL,
  weightFlagPercent: WEIGHT_FLAG_TOLERANCE * 100,
});
