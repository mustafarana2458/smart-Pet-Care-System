/**
 * Builds the complete list of breed profiles for the seed:
 *  - full + short profiles from the content files
 *  - a BASIC profile (name + size group) for every other breed the AI can output
 *  - fills in slug, tier, aiLabels and defaults
 * Throws if any AI label is unmapped or mapped twice, so the app can always link a
 * detection result to exactly one profile.
 */
import { readFileSync } from 'node:fs';
import { LAST_REVIEWED, SRC } from './common.js';
import { dogsFull } from './dogsFull.js';
import { dogsShort } from './dogsShort.js';
import { catsFull, catsShort, catsBasic } from './cats.js';

const aiDogLabels = JSON.parse(readFileSync(new URL('./aiDogLabels.json', import.meta.url), 'utf8'));
const AI_CAT_LABELS = ['Abyssinian', 'Bengal', 'Birman', 'Bombay', 'British Shorthair', 'Egyptian Mau',
  'Maine Coon', 'Persian', 'Ragdoll', 'Russian Blue', 'Siamese', 'Sphynx'];

/** Size group of the dog breeds that only get a basic profile (null = varies). */
const BASIC_DOG_SIZES = {
  'Toy Terrier': 'toy', 'Bluetick Coonhound': 'large', 'Black and Tan Coonhound': 'large',
  'Treeing Walker Coonhound': 'large', 'English Foxhound': 'large', 'Redbone Coonhound': 'large',
  Borzoi: 'large', 'Irish Wolfhound': 'giant', 'Italian Greyhound': 'small', 'Ibizan Hound': 'medium',
  'Norwegian Elkhound': 'medium', Otterhound: 'large', 'Scottish Deerhound': 'giant',
  'Bedlington Terrier': 'small', 'Border Terrier': 'small', 'Kerry Blue Terrier': 'medium',
  'Irish Terrier': 'medium', 'Norfolk Terrier': 'small', 'Norwich Terrier': 'small', 'Wire Fox Terrier': 'small',
  'Lakeland Terrier': 'small', 'Sealyham Terrier': 'small', 'Airedale Terrier': 'large', 'Cairn Terrier': 'small',
  'Australian Terrier': 'small', 'Dandie Dinmont Terrier': 'small', 'Giant Schnauzer': 'large',
  'Standard Schnauzer': 'medium', 'Scottish Terrier': 'small', 'Tibetan Terrier': 'medium', 'Silky Terrier': 'toy',
  'Soft Coated Wheaten Terrier': 'medium', 'Flat-Coated Retriever': 'large', 'Curly-Coated Retriever': 'large',
  'Chesapeake Bay Retriever': 'large', Vizsla: 'medium', 'English Setter': 'large', 'Gordon Setter': 'large',
  Brittany: 'medium', 'Clumber Spaniel': 'large', 'Welsh Springer Spaniel': 'medium', 'Sussex Spaniel': 'medium',
  'Irish Water Spaniel': 'large', Kuvasz: 'giant', Schipperke: 'small', 'Belgian Groenendael': 'large',
  Briard: 'large', 'Australian Kelpie': 'medium', Komondor: 'giant', 'Old English Sheepdog': 'large',
  'Bouvier des Flandres': 'large', 'Greater Swiss Mountain Dog': 'giant', 'Appenzeller Sennenhund': 'medium',
  'Entlebucher Mountain Dog': 'medium', Affenpinscher: 'toy', Leonberger: 'giant', Keeshond: 'medium',
  'Brabançon Griffon': 'toy', 'Cardigan Welsh Corgi': 'medium', 'Mexican Hairless (Xoloitzcuintli)': null,
};

export const slugify = (name) =>
  name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function finalize(profile, species, tier) {
  const { extraAiLabels = [], ...p } = profile;
  const detectable = p.detectable !== false;
  return {
    slug: p.slug || slugify(p.name),
    species,
    tier,
    isMixed: false,
    detectable,
    aliases: [],
    weightKg: null,
    lifeExpectancyYears: null,
    overview: '',
    healthIssues: [],
    care: {},
    dietNotes: [],
    generalGuidanceOnly: false,
    note: '',
    sources: [],
    lastReviewed: LAST_REVIEWED,
    reviewedBy: '',
    ...p,
    aiLabels: detectable ? [p.name, ...extraAiLabels] : extraAiLabels,
  };
}

const detailedDogs = [...dogsFull.map((b) => finalize(b, 'dog', 'full')), ...dogsShort.map((b) => finalize(b, 'dog', 'short'))];
const detailedNames = new Set(detailedDogs.flatMap((b) => b.aiLabels));

const basicDogs = aiDogLabels
  .filter((label) => !detailedNames.has(label))
  .map((label) => {
    if (!(label in BASIC_DOG_SIZES)) throw new Error(`No size group for basic dog breed "${label}"`);
    return finalize({
      name: label,
      sizeGroup: BASIC_DOG_SIZES[label],
      note: 'No breed-specific health data in our database yet; see the general dog guidance below.',
      sources: [SRC.akc],
    }, 'dog', 'basic');
  });

const cats = [
  ...catsFull.map((b) => finalize(b, 'cat', 'full')),
  ...catsShort.map((b) => finalize(b, 'cat', 'short')),
  ...catsBasic.map((b) => finalize({
    ...b,
    note: 'No breed-specific health data in our database yet; see the general cat guidance below.',
    sources: [SRC.icatcare],
  }, 'cat', 'basic')),
];

export const breedProfiles = [...detailedDogs, ...basicDogs, ...cats];

// ── Integrity checks ─────────────────────────────────────────────────────────
function check() {
  const slugs = new Set();
  for (const b of breedProfiles) {
    if (slugs.has(b.slug)) throw new Error(`Duplicate breed slug "${b.slug}"`);
    slugs.add(b.slug);
  }
  const owner = new Map();
  for (const b of breedProfiles) {
    for (const l of b.aiLabels) {
      if (owner.has(l)) throw new Error(`AI label "${l}" is used by both ${owner.get(l)} and ${b.slug}`);
      owner.set(l, b.slug);
    }
  }
  const missing = [...aiDogLabels, ...AI_CAT_LABELS].filter((l) => !owner.has(l));
  if (missing.length) throw new Error(`AI labels without a breed profile: ${missing.join(', ')}`);
  const unknown = [...owner.keys()].filter((l) => !aiDogLabels.includes(l) && !AI_CAT_LABELS.includes(l));
  if (unknown.length) throw new Error(`Profiles claim AI labels the model never outputs: ${unknown.join(', ')}`);
}
check();
