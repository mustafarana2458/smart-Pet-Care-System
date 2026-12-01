/**
 * Diet plan calculator: pure functions, no database access, fully unit-tested
 * (backend/test/dietCalculator.test.js).
 *
 *   RER  = 70 × weightKg^0.75
 *   MER  = RER × factor   (factor from life stage, neuter status and activity)
 *   food grams/day = MER ÷ (kcal per kg of food) × 1000
 *   water ml/day   ≈ MER (1 ml per kcal)
 *
 * The admin-editable values (energy factors, treat %, water per kcal, weight tolerance) come in
 * as `rules` (see DEFAULT_DIET_RULES in constants.js); they default to the original values.
 */
import {
  RER_COEFFICIENT, RER_EXPONENT, DOG_GROWTH_END_MONTHS, DEFAULT_DOG_GROWTH_END_MONTHS,
  SENIOR_FRACTION_OF_LIFESPAN, TYPICAL_DOG_LIFESPAN_BY_SIZE, TYPICAL_DOG_LIFESPAN_DEFAULT,
  CAT_KITTEN_END_MONTHS, CAT_SENIOR_START_MONTHS, DEFAULT_KCAL_PER_KG,
  FOODS, HOME_COOKED_SPLIT, FORMULA_VERSION, DEFAULT_DIET_RULES,
} from './constants.js';

const round = (x, step = 1) => Math.round(x / step) * step;
const fmt = (x) => Number(x.toFixed(2)).toString();

/** Resting energy requirement in kcal/day. */
export function calcRer(weightKg) {
  if (!(weightKg > 0)) throw new RangeError('weightKg must be positive');
  return RER_COEFFICIENT * weightKg ** RER_EXPONENT;
}

/**
 * Life stage from species, age and (for dogs) size group / breed life expectancy.
 * @returns {{ stage: 'young'|'adult'|'senior', label: string, growthEndMonths?: number, seniorFromMonths: number, notes: string[] }}
 */
export function getLifeStage({ species, ageMonths, sizeGroup = null, lifeExpectancyYears = null }) {
  const notes = [];
  if (species === 'cat') {
    if (ageMonths < CAT_KITTEN_END_MONTHS) return { stage: 'young', label: 'Kitten', seniorFromMonths: CAT_SENIOR_START_MONTHS, notes };
    if (ageMonths >= CAT_SENIOR_START_MONTHS) return { stage: 'senior', label: 'Senior', seniorFromMonths: CAT_SENIOR_START_MONTHS, notes };
    return { stage: 'adult', label: 'Adult', seniorFromMonths: CAT_SENIOR_START_MONTHS, notes };
  }

  let growthEndMonths = DOG_GROWTH_END_MONTHS[sizeGroup];
  if (!growthEndMonths) {
    growthEndMonths = DEFAULT_DOG_GROWTH_END_MONTHS;
    notes.push('Adult size is unknown, so growth is assumed to finish at about 12 months.');
  }
  let lifespan;
  if (lifeExpectancyYears?.min && lifeExpectancyYears?.max) {
    lifespan = (lifeExpectancyYears.min + lifeExpectancyYears.max) / 2;
  } else {
    lifespan = TYPICAL_DOG_LIFESPAN_BY_SIZE[sizeGroup] || TYPICAL_DOG_LIFESPAN_DEFAULT;
    notes.push('The senior age is estimated from a typical life span for the dog’s size.');
  }
  const seniorFromMonths = round(lifespan * SENIOR_FRACTION_OF_LIFESPAN * 12);

  if (ageMonths < growthEndMonths) return { stage: 'young', label: 'Puppy (growing)', growthEndMonths, seniorFromMonths, notes };
  if (ageMonths >= seniorFromMonths) return { stage: 'senior', label: 'Senior', growthEndMonths, seniorFromMonths, notes };
  return { stage: 'adult', label: 'Adult', growthEndMonths, seniorFromMonths, notes };
}

/**
 * Energy factor and a plain-language reason.
 * neutered: 'yes' | 'no' | 'unknown'; activity: 'low' | 'normal' | 'active' | 'working'
 */
export function getFactor({ species, stage, ageMonths, neutered, activity }, factors = DEFAULT_DIET_RULES.factors) {
  const notes = [];
  const intact = neutered === 'no';
  if (neutered === 'unknown' && stage !== 'young') {
    notes.push('Neuter status unknown: the neutered factor is used (the lower, safer estimate).');
  }

  if (species === 'dog') {
    const F = factors.dog;
    if (stage === 'young') {
      return ageMonths < 4
        ? { factor: F.puppyUnder4Months, reason: 'Puppy under 4 months', notes }
        : { factor: F.puppy4MonthsToAdult, reason: 'Puppy from 4 months until adult size', notes };
    }
    if (stage === 'senior') {
      const key = ['low', 'normal', 'active', 'working'].includes(activity) ? activity : 'normal';
      return { factor: F.senior[key], reason: `Senior dog, ${key} activity`, notes };
    }
    if (activity === 'low') return { factor: F.adult.low, reason: 'Adult dog, low activity / gains weight easily', notes };
    if (activity === 'active') return { factor: F.adult.active, reason: 'Adult dog, active (long daily exercise)', notes };
    if (activity === 'working') {
      notes.push('Hard-working dogs can need much more (up to 5 × RER); adjust by body condition.');
      return { factor: F.adult.working, reason: 'Adult working dog', notes };
    }
    return intact
      ? { factor: F.adult.normalIntact, reason: 'Adult dog, not neutered, normal activity', notes }
      : { factor: F.adult.normalNeutered, reason: 'Adult dog, neutered, normal activity', notes };
  }

  const F = factors.cat;
  if (stage === 'young') return { factor: F.kitten, reason: 'Kitten (growing)', notes };
  if (stage === 'senior') {
    notes.push('Some cats over 12 years need more food as they lose muscle; watch their weight closely.');
    const key = activity === 'low' ? 'low' : activity === 'active' || activity === 'working' ? 'active' : 'normal';
    return { factor: F.senior[key], reason: `Senior cat, ${key} activity`, notes };
  }
  if (activity === 'low') return { factor: F.adult.low, reason: 'Adult cat, inactive / indoor, gains weight easily', notes };
  if (activity === 'active' || activity === 'working') {
    return intact
      ? { factor: F.adult.activeIntact, reason: 'Adult cat, not neutered, active', notes }
      : { factor: F.adult.activeNeutered, reason: 'Adult cat, neutered, active', notes };
  }
  return intact
    ? { factor: F.adult.normalIntact, reason: 'Adult cat, not neutered', notes }
    : { factor: F.adult.normalNeutered, reason: 'Adult cat, neutered', notes };
}

/** "29–36 kg", "about 39 kg", "up to 14 kg" or "45 kg and up". */
export function formatRange(min, max) {
  if (min != null && max != null) return min === max ? `about ${min} kg` : `${min}–${max} kg`;
  if (max != null) return `up to ${max} kg`;
  return `${min} kg and up`;
}

/** Compare an adult's weight with the breed's typical range. */
export function assessWeight({ stage, weightKg, sex, breedWeightKg }, tolerancePercent = DEFAULT_DIET_RULES.weightFlagPercent) {
  const tolerance = tolerancePercent / 100;
  if (stage === 'young') return { status: 'not-assessed', message: 'Weight is not compared with adult ranges while still growing.' };
  if (!breedWeightKg) return { status: 'not-assessed', message: 'No typical weight range is available for this breed.' };

  // Either end may be open (null), e.g. AKC "up to 30 pounds" or "100 pounds & up"
  const range = sex === 'male' ? breedWeightKg.male : sex === 'female' ? breedWeightKg.female : null;
  const pick = (fn, key) => {
    const vals = [breedWeightKg.male?.[key], breedWeightKg.female?.[key]].filter((v) => v != null);
    return vals.length === 2 ? fn(...vals) : null; // both sexes must define the bound
  };
  const min = range ? range.min : pick(Math.min, 'min');
  const max = range ? range.max : pick(Math.max, 'max');
  if (min == null && max == null) return { status: 'not-assessed', message: 'No typical weight range is available for this breed.' };
  const rangeText = `${formatRange(min, max)}${range ? '' : ' (males and females)'}`;

  if (max != null && weightKg > max * (1 + tolerance)) {
    return { status: 'over', min, max, message: `Your pet may be overweight: the typical adult range for this breed is ${rangeText}. Please confirm with a vet: body shape matters more than the number. Do not cut food suddenly; ask your vet for a safe weight-loss plan.` };
  }
  if (min != null && weightKg < min * (1 - tolerance)) {
    return { status: 'under', min, max, message: `Your pet may be underweight: the typical adult range for this breed is ${rangeText}. Some individuals are naturally small, so please confirm with a vet, who can check for health problems.` };
  }
  return { status: 'in-range', min, max, message: `Within the typical range for the breed (${rangeText}).` };
}

/** Meals per day by species and age. `count` is used to split portions. */
export function getMeals({ species, stage, ageMonths, sizeGroup }) {
  if (species === 'dog') {
    if (stage === 'young' && ageMonths < 6) return { text: '3–4 meals a day', count: 3 };
    if (stage === 'young') return { text: '2–3 meals a day', count: 3 };
    if (sizeGroup === 'toy') return { text: '2–3 small meals a day', count: 3 };
    return { text: '2 meals a day (never one large meal for large, deep-chested dogs)', count: 2 };
  }
  if (stage === 'young' && ageMonths < 6) return { text: '3–4 small meals a day', count: 4 };
  if (stage === 'young') return { text: '3 meals a day', count: 3 };
  return { text: '2–4 small meals a day (cats prefer several small meals)', count: 3 };
}

/** Example home-cooked day for dogs (grams of cooked food), scaled to the daily calories. */
export function homeCookedDogPlan(kcalPerDay, protein = 'chicken') {
  const p = FOODS[protein] || FOODS.chicken;
  const grams = (share, food) => round((kcalPerDay * share * 100) / food.kcalPer100g, 5);
  const eggGrams = (kcalPerDay * HOME_COOKED_SPLIT.egg * 100) / FOODS.egg.kcalPer100g;
  const eggs = Math.max(0, round(eggGrams / FOODS.egg.gramsPerEgg, 0.5));
  const vegKcal = kcalPerDay * HOME_COOKED_SPLIT.vegetables;
  return [
    { food: p.name, grams: grams(HOME_COOKED_SPLIT.protein, p), kcal: round(kcalPerDay * HOME_COOKED_SPLIT.protein) },
    { food: FOODS.rice.name, grams: grams(HOME_COOKED_SPLIT.rice, FOODS.rice), kcal: round(kcalPerDay * HOME_COOKED_SPLIT.rice) },
    { food: `${FOODS.egg.name} (about ${eggs} egg${eggs === 1 ? '' : 's'})`, grams: round(eggs * FOODS.egg.gramsPerEgg), kcal: round(kcalPerDay * HOME_COOKED_SPLIT.egg) },
    { food: FOODS.pumpkin.name, grams: round((vegKcal / 2) * 100 / FOODS.pumpkin.kcalPer100g, 5), kcal: round(vegKcal / 2) },
    { food: FOODS.carrot.name, grams: round((vegKcal / 2) * 100 / FOODS.carrot.kcalPer100g, 5), kcal: round(vegKcal / 2) },
  ];
}

/**
 * Builds the complete calculation for one pet.
 * @param {object} input
 *   species, ageMonths, weightKg, sex, neutered, activity, foodType ('dry'|'wet'|'home'),
 *   foodKcalPerKg (optional), sizeGroup, lifeExpectancyYears, breedWeightKg
 * @param {object} [rules] admin diet rules (DEFAULT_DIET_RULES shape)
 */
export function calculateDietPlan(input, rules = DEFAULT_DIET_RULES) {
  const { species, ageMonths, weightKg, sex, neutered, activity, foodType, foodKcalPerKg, sizeGroup, lifeExpectancyYears, breedWeightKg } = input;

  const life = getLifeStage({ species, ageMonths, sizeGroup, lifeExpectancyYears });
  const rer = calcRer(weightKg);
  const { factor, reason, notes: factorNotes } = getFactor({ species, stage: life.stage, ageMonths, neutered, activity }, rules.factors);
  const kcalPerDay = rer * factor;
  const kcal = round(kcalPerDay);

  const meals = getMeals({ species, stage: life.stage, ageMonths, sizeGroup });
  const weight = assessWeight({ stage: life.stage, weightKg, sex, breedWeightKg }, rules.weightFlagPercent);

  let portion = null;
  if (foodType === 'dry' || foodType === 'wet') {
    const usedDefault = !(foodKcalPerKg > 0);
    const density = usedDefault ? DEFAULT_KCAL_PER_KG[species][foodType] : foodKcalPerKg;
    const gramsPerDay = (kcalPerDay / density) * 1000;
    portion = {
      foodType,
      kcalPerKg: density,
      usedDefaultDensity: usedDefault,
      gramsPerDay: round(gramsPerDay),
      gramsPerMeal: round(gramsPerDay / meals.count),
      formula: `${fmt(kcalPerDay)} kcal ÷ ${density} kcal/kg × 1000 = ${round(gramsPerDay)} g/day`,
    };
  }

  const homeCooked = foodType === 'home' && species === 'dog'
    ? { chicken: homeCookedDogPlan(kcalPerDay, 'chicken'), fish: homeCookedDogPlan(kcalPerDay, 'fish') }
    : null;

  // Cats: home-cooked items only as treats (max treatPercent of calories, 10% by default)
  const treatKcal = round(kcalPerDay * (rules.treatPercent / 100));
  const catTreatChickenGrams = species === 'cat' ? round((treatKcal * 100) / FOODS.chicken.kcalPer100g, 5) : null;

  return {
    formulaVersion: FORMULA_VERSION,
    lifeStage: { stage: life.stage, label: life.label, growthEndMonths: life.growthEndMonths ?? null, seniorFromMonths: life.seniorFromMonths },
    rer: round(rer),
    factor,
    factorReason: reason,
    kcalPerDay: kcal,
    steps: [
      { label: 'Resting energy (RER)', formula: `70 × ${fmt(weightKg)}^0.75`, value: `${round(rer)} kcal/day` },
      { label: 'Life stage & activity factor', formula: reason, value: `× ${factor}` },
      { label: 'Daily energy need', formula: `${round(rer)} × ${factor}`, value: `${kcal} kcal/day` },
    ],
    meals,
    weight,
    portion,
    homeCooked,
    treats: { maxKcal: treatKcal, percent: rules.treatPercent, catChickenGrams: catTreatChickenGrams },
    waterMlPerDay: round(kcalPerDay * rules.waterMlPerKcal, 10),
    notes: [...life.notes, ...factorNotes],
  };
}
