/**
 * Shared sources and helpers for the breed profiles.
 *
 * Editorial rules (same as the Health Guide):
 *  - Only well-documented breed predispositions; if a fact could not be confirmed it is left out.
 *  - Weights and life expectancy are typical ranges from breed registries (AKC for dogs,
 *    CFA for cats), rounded to whole kilograms (0.1 kg for very small breeds).
 *  - No medicine doses; treatment is "what a vet does".
 *  - Fill `reviewedBy` once a veterinarian has checked a profile.
 */

export const LAST_REVIEWED = '2026-11-18';

export const SRC = {
  gough: { title: 'Gough A, Thomas A, O’Neill D. Breed Predispositions to Disease in Dogs and Cats, 3rd edition. Wiley-Blackwell, 2018', url: '' },
  akc: { title: 'American Kennel Club: dog breed standards and breed information', url: 'https://www.akc.org/dog-breeds/' },
  ofa: { title: 'Orthopedic Foundation for Animals (OFA): breed screening statistics', url: 'https://ofa.org/' },
  ufaw: { title: 'UFAW: Genetic welfare problems of companion animals', url: 'https://www.ufaw.org.uk/' },
  merck: { title: 'Merck Veterinary Manual', url: 'https://www.merckvetmanual.com/' },
  ucdavisVgl: { title: 'UC Davis Veterinary Genetics Laboratory: breed DNA tests', url: 'https://vgl.ucdavis.edu/' },
  boas: { title: 'University of Cambridge: Brachycephalic (BOAS) research', url: 'https://www.vet.cam.ac.uk/boas' },
  raffan: {
    title: 'Raffan E. et al. (2016). A deletion in the canine POMC gene is associated with weight and appetite in obesity-prone Labrador retriever dogs. Cell Metabolism 23(5): 893–900',
    url: 'https://doi.org/10.1016/j.cmet.2016.04.012',
  },
  bellumori: {
    title: 'Bellumori T.P. et al. (2013). Prevalence of inherited disorders among mixed-breed and purebred dogs: 27,254 cases (1995–2010). JAVMA 242(11): 1549–1555',
    url: 'https://doi.org/10.2460/javma.242.11.1549',
  },
  cfa: { title: 'The Cat Fanciers’ Association: breed profiles', url: 'https://cfa.org/breeds/' },
  cornell: { title: 'Cornell Feline Health Center', url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center' },
  icatcare: { title: 'International Cat Care: cat breeds and inherited disorders', url: 'https://icatcare.org/' },
};

/** Shorthand for a typical adult weight range: w(29, 36) or sexes differ: wSex([29, 36], [25, 32]). */
export const w = (min, max) => ({ male: { min, max }, female: { min, max } });
export const wSex = ([mMin, mMax], [fMin, fMax]) => ({ male: { min: mMin, max: mMax }, female: { min: fMin, max: fMax } });
export const life = (min, max) => ({ min, max });

// ── Re-usable issue templates (wording shared by many breeds) ──────────────────
export const ISSUE = {
  hipElbow: (breedNote = '') => ({
    name: 'Hip and elbow dysplasia',
    explanation: `Abnormal development of the hip and/or elbow joints that leads to arthritis.${breedNote ? ' ' + breedNote : ''}`,
    earlySigns: ['Stiffness after rest', 'Limping or a "bunny hop" gait', 'Reluctance to climb stairs or jump'],
    prevention: ['Choose puppies from hip- and elbow-scored parents', 'Controlled growth and a lean body weight', 'Avoid high-impact exercise in growing puppies'],
    healthGuideSlug: 'hip-and-elbow-dysplasia',
  }),
  gdv: () => ({
    name: 'Bloat (gastric dilatation-volvulus)',
    explanation: 'Deep-chested breeds have a higher risk of the stomach filling with gas and twisting, a surgical emergency.',
    earlySigns: ['Swollen belly', 'Retching without bringing anything up', 'Restlessness and drooling'],
    prevention: ['Two or more smaller meals a day', 'Rest around meal times', 'Ask your vet about preventive gastropexy'],
    healthGuideSlug: 'bloat-gdv',
  }),
  boas: (breed) => ({
    name: 'Breathing problems (BOAS)',
    explanation: `The short muzzle of the ${breed} can narrow the nostrils and airway, causing noisy, laboured breathing and poor heat tolerance.`,
    earlySigns: ['Snoring or snorting at rest', 'Tiring quickly on walks', 'Gagging when eating', 'Struggling in warm weather'],
    prevention: ['Keep lean', 'Harness instead of collar', 'No exercise in the heat', 'Ask your vet for an airway assessment'],
    healthGuideSlug: 'brachycephalic-breathing',
  }),
  patella: () => ({
    name: 'Patellar luxation (slipping kneecap)',
    explanation: 'The kneecap slips out of place, a common problem in small and toy breeds.',
    earlySigns: ['Skipping or hopping for a few steps', 'Holding a back leg up briefly'],
    prevention: ['Keep lean', 'Vet check of the knees at routine visits', 'Choose puppies from parents without the problem'],
    healthGuideSlug: null,
  }),
  dental: () => ({
    name: 'Dental disease',
    explanation: 'Small and toy breeds have crowded teeth that build up tartar quickly, leading to gum disease and tooth loss.',
    earlySigns: ['Bad breath', 'Red gums', 'Dropping food or chewing on one side'],
    prevention: ['Daily tooth brushing with pet toothpaste', 'Yearly dental check'],
    healthGuideSlug: 'dental-care',
  }),
  tracheal: () => ({
    name: 'Tracheal collapse',
    explanation: 'The windpipe weakens and flattens, causing a typical "honking" cough, mostly in toy breeds.',
    earlySigns: ['Honking cough, especially when excited or pulling on the lead'],
    prevention: ['Use a harness instead of a collar', 'Keep lean', 'Avoid smoke and dust'],
    healthGuideSlug: null,
  }),
  obesity: (breed) => ({
    name: 'Tendency to gain weight',
    explanation: `${breed}s gain weight easily, which raises the risk of joint and other problems.`,
    earlySigns: ['Ribs hard to feel', 'No visible waist'],
    prevention: ['Weigh meals', 'Treats under 10% of daily calories', 'Daily exercise'],
    healthGuideSlug: 'obesity',
  }),
  ivdd: () => ({
    name: 'Intervertebral disc disease (IVDD)',
    explanation: 'Spinal discs can bulge or burst, pressing on the spinal cord. Long-backed and short-legged breeds are at higher risk.',
    earlySigns: ['Back or neck pain, reluctance to move', 'Wobbly walking', 'Weakness or dragging of the back legs (emergency)'],
    prevention: ['Keep lean', 'Limit jumping off furniture and repeated stairs', 'Use a harness'],
    healthGuideSlug: null,
  }),
  earInfections: () => ({
    name: 'Ear infections',
    explanation: 'Long, heavy or hairy ears trap moisture and wax, making outer-ear infections common.',
    earlySigns: ['Head shaking, scratching the ears', 'Smell or discharge from the ear'],
    prevention: ['Check ears weekly', 'Dry ears after bathing', 'Clean only with a cleaner recommended by your vet'],
    healthGuideSlug: null,
  }),
  mdr1: (breed) => ({
    name: 'MDR1 drug sensitivity',
    explanation: `Many ${breed}s carry the MDR1 gene mutation, which makes some common medicines (including certain anti-parasite drugs) dangerous at normal doses.`,
    earlySigns: ['No signs until an affected dog receives one of these medicines'],
    prevention: ['A simple DNA test (cheek swab)', 'Always tell your vet the breed before any medicine is given'],
    healthGuideSlug: null,
  }),
  hcmCat: (breed) => ({
    name: 'Hypertrophic cardiomyopathy (HCM)',
    explanation: `A thickening of the heart muscle that is more common in ${breed} cats and can lead to heart failure or blood clots.`,
    earlySigns: ['Often none until advanced', 'Fast or open-mouth breathing', 'Sudden back-leg paralysis (emergency)'],
    prevention: ['Ask your vet about heart screening (echocardiography)', 'Choose breeders who screen for HCM'],
    healthGuideSlug: 'heart-disease',
  }),
};
