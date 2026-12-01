/**
 * Static diet guidance shown with every plan: foods to avoid (with reasons), safe foods,
 * water and Lahore summer tips. Sources: ASPCA Animal Poison Control, WSAVA, Merck
 * Veterinary Manual, Cornell Feline Health Center (see DIET_SOURCES).
 */

/** Foods to avoid. `species` lists who it applies to; `healthGuideSlug` links to a topic. */
export const FOODS_TO_AVOID = [
  { food: 'Chocolate, cocoa and coffee', reason: 'Contain theobromine and caffeine, which can cause vomiting, a racing heart, tremors and seizures. Dark chocolate is the most dangerous.', species: ['dog', 'cat'], severity: 'toxic', healthGuideSlug: 'common-poisonings' },
  { food: 'Grapes, raisins and currants (kishmish)', reason: 'Can cause sudden kidney failure in dogs, even in small amounts; the toxic dose is unpredictable.', species: ['dog', 'cat'], severity: 'toxic', healthGuideSlug: 'common-poisonings' },
  { food: 'Onion, garlic, leeks and chives (raw, cooked or powdered)', reason: 'Damage red blood cells and cause anaemia. Cats are even more sensitive than dogs. Common in curries and salan.', species: ['dog', 'cat'], severity: 'toxic', healthGuideSlug: 'common-poisonings' },
  { food: 'Xylitol (sugar-free gum, sweets, some peanut butters and toothpastes)', reason: 'In dogs it causes a dangerous drop in blood sugar and can cause liver failure.', species: ['dog', 'cat'], severity: 'toxic', healthGuideSlug: 'common-poisonings' },
  { food: 'Alcohol and raw yeast dough', reason: 'Alcohol poisoning; raw dough also expands in the stomach.', species: ['dog', 'cat'], severity: 'toxic', healthGuideSlug: 'common-poisonings' },
  { food: 'Macadamia nuts', reason: 'Cause weakness, vomiting and tremors in dogs.', species: ['dog'], severity: 'toxic', healthGuideSlug: 'common-poisonings' },
  { food: 'Cooked bones (chicken, mutton, beef)', reason: 'Cooked bones splinter and can block or tear the gut. Never give leftover bones.', species: ['dog', 'cat'], severity: 'unsafe', healthGuideSlug: null },
  { food: 'Spicy, salty, oily or fried food (salan, biryani, pakoras)', reason: 'Upsets the stomach and fatty food can trigger painful pancreatitis.', species: ['dog', 'cat'], severity: 'unsafe', healthGuideSlug: null },
  { food: 'Cow’s or buffalo milk', reason: 'Most adult cats and many dogs cannot digest lactose well and get diarrhoea.', species: ['dog', 'cat'], severity: 'upset', healthGuideSlug: null },
  { food: 'Raw meat and raw eggs', reason: 'Risk of Salmonella and other infections for the pet and the family.', species: ['dog', 'cat'], severity: 'unsafe', healthGuideSlug: null },
  { food: 'Dog food as a cat’s regular diet', reason: 'Lacks enough taurine and other nutrients cats need; long-term use can cause heart and eye disease.', species: ['cat'], severity: 'unsafe', healthGuideSlug: null },
  { food: 'Lilies (plant, flowers, pollen, vase water)', reason: 'Not a food, but cats chew them: all parts cause kidney failure in cats.', species: ['cat'], severity: 'toxic', healthGuideSlug: 'cat-specific-poisons' },
  { food: 'Human medicines (e.g. paracetamol / Panadol)', reason: 'Not a food, but often given by mistake: paracetamol is deadly to cats and harmful to dogs.', species: ['dog', 'cat'], severity: 'toxic', healthGuideSlug: 'cat-specific-poisons' },
];

export const SAFE_FOODS = {
  dog: [
    { food: 'Boiled chicken (no skin, no bones, no spices)', note: 'Good lean protein.' },
    { food: 'Boiled white rice', note: 'Easy to digest.' },
    { food: 'Boiled eggs', note: 'Fully cooked.' },
    { food: 'Boiled boneless fish', note: 'Remove all bones.' },
    { food: 'Boiled pumpkin (kaddu) and carrot', note: 'Fibre; small amounts.' },
    { food: 'Plain yoghurt (dahi)', note: 'Small amounts, if it does not cause diarrhoea.' },
    { food: 'Apple and banana pieces', note: 'As treats; remove apple seeds and core.' },
  ],
  cat: [
    { food: 'Complete commercial cat food (wet and/or dry)', note: 'The safest main diet: cats are obligate carnivores.' },
    { food: 'Boiled chicken (no skin, no bones, no spices)', note: 'As a treat (max 10% of calories).' },
    { food: 'Boiled boneless fish', note: 'Occasional treat only.' },
    { food: 'Fully cooked egg', note: 'Small occasional treat.' },
  ],
};

export const WATER_AND_SUMMER_TIPS = [
  'Always keep fresh, clean water available; change it at least twice a day in summer.',
  'Put several water bowls around the home; many cats prefer wide bowls or a water fountain.',
  'In Lahore summers, pets may need noticeably more water than the estimate; this is normal.',
  'Wet food adds water to the diet, which especially helps cats and pets prone to urinary problems.',
  'Feed in the cooler morning and evening hours, and do not exercise dogs straight after meals.',
  'Do not leave wet or home-cooked food out for more than 1–2 hours in hot weather: it spoils quickly.',
  'Keep dry food sealed in a cool, dry place; damp heat can cause mould.',
];

export const HOME_COOKED_WARNINGS = {
  dog: 'This home-cooked example is NOT complete and balanced: it lacks calcium, several vitamins and minerals. Use it only short-term (a few days, e.g. during an upset stomach), or ask a vet for a balanced recipe with the right supplements.',
  cat: 'Home-cooked food is not recommended as a cat’s main diet: without expert balancing it causes deficiencies such as taurine deficiency (heart and eye disease). Use a complete commercial cat food; home-cooked chicken or fish only as a treat.',
};

/** Disclaimer shown on every health, breed health and diet screen (supervisor SRS FR-5.2). */
export const DIET_DISCLAIMER =
  'This information is for general awareness and does not constitute veterinary diagnosis or treatment.';

/** Practical advice shown with every diet plan (separate from the disclaimer). */
export const DIET_USAGE_NOTE =
  'Calorie needs vary between individual pets: this is a starting estimate. Weigh your pet every 2–4 weeks and adjust portions by about 10%. Pets with medical conditions should follow their vet’s diet.';

/** Breed-independent notes added automatically from the pet's situation. */
export function situationNotes({ species, stage, sizeGroup, medicalCondition, weightStatus }) {
  const notes = [];
  if (species === 'dog' && stage === 'young' && (sizeGroup === 'large' || sizeGroup === 'giant')) {
    notes.push('Large/giant-breed puppy: use a large-breed puppy food, avoid overfeeding and do not add calcium supplements. Slow, steady growth protects the joints.');
  }
  if (species === 'dog' && (sizeGroup === 'large' || sizeGroup === 'giant') && stage !== 'young') {
    notes.push('Large, deep-chested dogs: feed at least two meals a day and rest around meal times to lower the risk of bloat.');
  }
  if (species === 'dog' && sizeGroup === 'toy' && stage === 'young') {
    notes.push('Toy-breed puppies can get low blood sugar: feed small meals often and do not skip meals.');
  }
  if (species === 'cat' && stage === 'young') {
    notes.push('Kittens need a complete kitten food until about 12 months of age.');
  }
  if (weightStatus === 'over') {
    notes.push('Overweight: do not cut food suddenly. Ask your vet for a weight-loss plan; cats in particular must never be starved.');
  }
  if (medicalCondition) {
    notes.unshift('Your pet has a medical condition: follow your vet’s prescribed diet. This general plan may not be suitable.');
  }
  return notes;
}
