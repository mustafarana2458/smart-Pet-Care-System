/**
 * Unit tests for the diet calculator, using hand-worked examples that can be shown in the viva.
 * Run: npm test   (from backend/)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcRer, getLifeStage, getFactor, assessWeight, calculateDietPlan, homeCookedDogPlan } from '../src/services/diet/calculator.js';

const close = (actual, expected, tol = 1) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} ≉ ${expected}`);

test('RER = 70 × kg^0.75 (hand-checked values)', () => {
  close(calcRer(30), 897.3, 0.1);   // 30^0.75 = 12.819 → 897.3
  close(calcRer(4), 197.99, 0.1);   // 4^0.75 = 2.828 → 198.0
  close(calcRer(10), 393.6, 0.1);   // 10^0.75 = 5.623 → 393.6
  assert.throws(() => calcRer(0));
});

test('Example 1: 30 kg neutered adult Labrador ≈ 1,436 kcal/day', () => {
  const plan = calculateDietPlan({
    species: 'dog', ageMonths: 48, weightKg: 30, sex: 'male', neutered: 'yes', activity: 'normal',
    foodType: 'dry', foodKcalPerKg: 3500, sizeGroup: 'large', lifeExpectancyYears: { min: 11, max: 14 },
    breedWeightKg: { male: { min: 29, max: 36 }, female: { min: 25, max: 32 } },
  });
  assert.equal(plan.lifeStage.stage, 'adult');
  assert.equal(plan.rer, 897);
  assert.equal(plan.factor, 1.6);
  assert.equal(plan.kcalPerDay, 1436);          // 897.3 × 1.6 = 1435.7
  assert.equal(plan.portion.gramsPerDay, 410);  // 1435.7 / 3500 × 1000 = 410.2
  assert.equal(plan.portion.gramsPerMeal, 205); // 2 meals
  assert.equal(plan.weight.status, 'in-range');
  assert.equal(plan.waterMlPerDay, 1440);
});

test('Example 2: 4 kg neutered adult cat ≈ 238 kcal/day', () => {
  const plan = calculateDietPlan({
    species: 'cat', ageMonths: 36, weightKg: 4, sex: 'female', neutered: 'yes', activity: 'normal',
    foodType: 'dry', sizeGroup: 'medium',
  });
  assert.equal(plan.rer, 198);
  assert.equal(plan.factor, 1.2);
  assert.equal(plan.kcalPerDay, 238);             // 198.0 × 1.2 = 237.6
  assert.equal(plan.portion.usedDefaultDensity, true);
  assert.equal(plan.portion.gramsPerDay, 63);     // 237.6 / 3800 × 1000 = 62.5
  assert.equal(plan.homeCooked, null);            // no home-cooked plan for cats
  assert.equal(plan.treats.maxKcal, 24);
});

test('Life stages: dog growth by size, senior from 75% of life span, cat 12 months / 10 years', () => {
  assert.equal(getLifeStage({ species: 'dog', ageMonths: 13, sizeGroup: 'large' }).stage, 'young');   // large grows to 15 mo
  assert.equal(getLifeStage({ species: 'dog', ageMonths: 13, sizeGroup: 'small' }).stage, 'adult');   // small to 10 mo
  // GSD life 7–10 → mean 8.5 × 0.75 = 6.375 y = 77 months
  assert.equal(getLifeStage({ species: 'dog', ageMonths: 76, sizeGroup: 'large', lifeExpectancyYears: { min: 7, max: 10 } }).stage, 'adult');
  assert.equal(getLifeStage({ species: 'dog', ageMonths: 77, sizeGroup: 'large', lifeExpectancyYears: { min: 7, max: 10 } }).stage, 'senior');
  assert.equal(getLifeStage({ species: 'cat', ageMonths: 11 }).stage, 'young');
  assert.equal(getLifeStage({ species: 'cat', ageMonths: 119 }).stage, 'adult');
  assert.equal(getLifeStage({ species: 'cat', ageMonths: 120 }).stage, 'senior');
  assert.ok(getLifeStage({ species: 'dog', ageMonths: 5 }).notes.length > 0); // unknown size note
});

test('Factors follow the reference table', () => {
  assert.equal(getFactor({ species: 'dog', stage: 'young', ageMonths: 3 }).factor, 3.0);
  assert.equal(getFactor({ species: 'dog', stage: 'young', ageMonths: 6 }).factor, 2.0);
  assert.equal(getFactor({ species: 'dog', stage: 'adult', neutered: 'no', activity: 'normal' }).factor, 1.8);
  assert.equal(getFactor({ species: 'dog', stage: 'adult', neutered: 'yes', activity: 'low' }).factor, 1.4);
  assert.equal(getFactor({ species: 'dog', stage: 'adult', neutered: 'yes', activity: 'working' }).factor, 3.0);
  assert.equal(getFactor({ species: 'dog', stage: 'senior', activity: 'normal' }).factor, 1.4);
  assert.equal(getFactor({ species: 'cat', stage: 'young' }).factor, 2.5);
  assert.equal(getFactor({ species: 'cat', stage: 'adult', neutered: 'no', activity: 'normal' }).factor, 1.4);
  assert.equal(getFactor({ species: 'cat', stage: 'adult', neutered: 'yes', activity: 'low' }).factor, 1.0);
  const unknown = getFactor({ species: 'dog', stage: 'adult', neutered: 'unknown', activity: 'normal' });
  assert.equal(unknown.factor, 1.6);
  assert.ok(unknown.notes.length === 1);
});

test('Weight check flags only beyond ±10% of the breed range, adults only', () => {
  const lab = { male: { min: 29, max: 36 }, female: { min: 25, max: 32 } };
  assert.equal(assessWeight({ stage: 'adult', weightKg: 39.6, sex: 'male', breedWeightKg: lab }).status, 'in-range'); // 36 × 1.1 = 39.6
  assert.equal(assessWeight({ stage: 'adult', weightKg: 40, sex: 'male', breedWeightKg: lab }).status, 'over');
  assert.equal(assessWeight({ stage: 'adult', weightKg: 22, sex: 'female', breedWeightKg: lab }).status, 'under'); // 25 × 0.9 = 22.5
  assert.equal(assessWeight({ stage: 'young', weightKg: 5, sex: 'male', breedWeightKg: lab }).status, 'not-assessed');
  assert.equal(assessWeight({ stage: 'adult', weightKg: 20, sex: 'male', breedWeightKg: null }).status, 'not-assessed');
});

test('Open weight ranges (AKC "up to" / "& up") only flag the defined side', () => {
  const beagle = { male: { min: null, max: 14 }, female: { min: null, max: 14 } };
  assert.equal(assessWeight({ stage: 'adult', weightKg: 5, sex: 'male', breedWeightKg: beagle }).status, 'in-range');
  assert.equal(assessWeight({ stage: 'adult', weightKg: 16, sex: 'male', breedWeightKg: beagle }).status, 'over');
  const pyr = { male: { min: 45, max: null }, female: { min: 39, max: null } };
  assert.equal(assessWeight({ stage: 'adult', weightKg: 70, sex: 'male', breedWeightKg: pyr }).status, 'in-range');
  assert.equal(assessWeight({ stage: 'adult', weightKg: 38, sex: 'male', breedWeightKg: pyr }).status, 'under');
  assert.match(assessWeight({ stage: 'adult', weightKg: 38, sex: 'male', breedWeightKg: pyr }).message, /45 kg and up/);
  const malamute = { male: { min: 39, max: 39 }, female: { min: 34, max: 34 } };
  assert.match(assessWeight({ stage: 'adult', weightKg: 40, sex: 'male', breedWeightKg: malamute }).message, /about 39 kg/);
});

test('Home-cooked dog example adds up to about the daily calories', () => {
  const items = homeCookedDogPlan(1000, 'chicken');
  const kcal = items.reduce((sum, i) => sum + i.kcal, 0);
  close(kcal, 1000, 2);
  const chicken = items[0];
  assert.equal(chicken.grams, 275); // 450 kcal / 165 × 100 = 272.7 → nearest 5 g
});
