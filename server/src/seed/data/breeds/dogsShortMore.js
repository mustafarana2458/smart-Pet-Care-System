/**
 * SHORT profiles for internationally common breeds that were previously Basic.
 * Weight and life expectancy come from the AKC data (akcStats.json, applied in index.js);
 * issues are the best-documented predispositions (Gough et al. 2018, OFA, UC Davis VGL).
 */
import { SRC, ISSUE } from './common.js';

const S = [SRC.akc, SRC.gough];
const issue = (name, explanation, earlySigns, prevention, healthGuideSlug = null) => ({
  name, explanation, earlySigns, prevention, healthGuideSlug,
});

const sighthoundAnaesthesia = issue('Sensitivity to anaesthesia',
  'Sighthounds have little body fat and process some anaesthetic drugs differently.',
  ['None'], ['Tell the vet the breed before any anaesthetic']);

export const dogsShortMore = [
  { name: 'Vizsla', sizeGroup: 'medium',
    healthIssues: [ISSUE.hipElbow(),
      issue('Epilepsy', 'Inherited (idiopathic) epilepsy is reported in the breed.', ['Seizures'], ['See a vet after any seizure'])],
    care: { heatTolerance: 'moderate', heatNote: 'Very active; exercise only in cool hours.' } },
  { name: 'Airedale Terrier', sizeGroup: 'large',
    healthIssues: [ISSUE.hipElbow()],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Italian Greyhound', sizeGroup: 'small',
    healthIssues: [
      issue('Leg fractures', 'Very fine leg bones break easily, especially the front legs of young dogs.', ['Sudden lameness after a jump or fall'], ['Discourage jumping from height; ramps for furniture']),
      ISSUE.dental(), sighthoundAnaesthesia],
    care: { heatTolerance: 'moderate', heatNote: 'Thin coat: feels the cold in winter.' } },
  { name: 'Old English Sheepdog', sizeGroup: 'large',
    healthIssues: [ISSUE.hipElbow(), ISSUE.mdr1('Old English Sheepdog')],
    care: { heatTolerance: 'low', heatNote: 'Very heavy coat: keep cool and well groomed in summer.' } },
  { name: 'Giant Schnauzer', sizeGroup: 'large',
    healthIssues: [ISSUE.hipElbow(), ISSUE.gdv(),
      issue('Hypothyroidism', 'An underactive thyroid gland.', ['Weight gain, low energy, coat changes'], ['Blood test if signs appear; treatable'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Standard Schnauzer', sizeGroup: 'medium',
    healthIssues: [ISSUE.hipElbow()],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Cairn Terrier', sizeGroup: 'small',
    healthIssues: [
      issue('Globoid cell leukodystrophy (Krabbe disease)', 'An inherited nerve disease of young dogs.', ['Weakness, tremors, wobbly walking in puppies'], ['DNA test for breeding dogs']),
      issue('Portosystemic (liver) shunt', 'An abnormal blood vessel that bypasses the liver.', ['Poor growth, wobbliness after meals'], ['Blood tests if signs appear']),
      ISSUE.patella()],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Scottish Terrier', aliases: ['Scottie'], sizeGroup: 'small',
    healthIssues: [
      issue('Bladder cancer (transitional cell carcinoma)', 'Scottish Terriers have one of the highest risks of bladder cancer of any breed.', ['Blood in urine, straining, frequent urination'], ['Regular urine checks in older dogs; see a vet for any urinary signs']),
      issue('"Scottie cramp"', 'An inherited condition causing short episodes of stiff, cramped movement during excitement or exercise.', ['Arched back and stiff legs during play'], ['Usually mild; vet diagnosis']),
      issue('Von Willebrand disease', 'An inherited bleeding disorder.', ['Prolonged bleeding after injury or surgery'], ['DNA test; tell your vet before surgery'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Wire Fox Terrier', sizeGroup: 'small',
    healthIssues: [
      issue('Primary lens luxation', 'The lens of the eye can slip out of place (an emergency), an inherited problem in several terrier breeds.', ['Sudden red, painful, cloudy eye'], ['DNA test (ADAMTS17); see a vet immediately for a painful eye']),
      issue('Skin allergies', 'Allergic skin disease is common.', ['Itching, red skin'], ['Year-round flea control'], 'skin-allergies')],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Brittany', aliases: ['Brittany Spaniel'], sizeGroup: 'medium',
    healthIssues: [ISSUE.hipElbow(),
      issue('Epilepsy', 'Inherited epilepsy is reported in the breed.', ['Seizures'], ['See a vet after any seizure'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Cardigan Welsh Corgi', sizeGroup: 'medium',
    healthIssues: [ISSUE.ivdd(),
      issue('Degenerative myelopathy', 'A progressive spinal cord disease of older dogs.', ['Scuffing back toes, wobbly back legs'], ['DNA test (SOD1)']),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['DNA test for breeding dogs'])],
    care: { heatTolerance: 'moderate', heatNote: '' }, dietNotes: ['Long back: keep lean to protect the spine.'] },
  { name: 'Keeshond', sizeGroup: 'medium',
    healthIssues: [
      issue('Primary hyperparathyroidism', 'An overactive parathyroid gland raises blood calcium and can cause bladder stones.', ['Drinking and urinating more, weakness'], ['DNA test; blood calcium checks in older dogs']),
      ISSUE.hipElbow()],
    care: { heatTolerance: 'low', heatNote: 'Thick double coat: keep cool in summer.' } },
  { name: 'Irish Wolfhound', sizeGroup: 'giant',
    healthIssues: [
      issue('Dilated cardiomyopathy (DCM)', 'A heart-muscle disease that is common in the breed.', ['Tiring easily, coughing, fainting'], ['Heart screening as advised by a vet'], 'heart-disease'),
      issue('Osteosarcoma (bone cancer)', 'Giant breeds have a high risk of bone cancer.', ['Lameness that does not improve, swelling on a leg bone'], ['See a vet promptly for lasting lameness']),
      ISSUE.gdv(),
      issue('Portosystemic (liver) shunt', 'Liver shunts are reported in Irish Wolfhound puppies.', ['Poor growth, wobbliness after meals'], ['Puppy blood test (bile acids) as advised'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
    dietNotes: ['Giant-breed puppy: controlled, slow growth.', 'Two or more meals a day (bloat risk).'] },
  { name: 'Leonberger', sizeGroup: 'giant',
    healthIssues: [
      issue('Leonberger polyneuropathy', 'Inherited nerve disease causing weakness and breathing noise.', ['Weak back legs, change in bark, noisy breathing'], ['DNA tests (LPN1, LPN2)']),
      ISSUE.hipElbow(), ISSUE.gdv()],
    care: { heatTolerance: 'low', heatNote: 'Large dog with a heavy coat: very prone to overheating.' } },
  { name: 'Soft Coated Wheaten Terrier', aliases: ['Wheaten Terrier', 'Wheaten'], sizeGroup: 'medium',
    healthIssues: [
      issue('Protein-losing kidney and gut disease (PLN/PLE)', 'The breed is predisposed to diseases that leak protein through the kidneys or gut.', ['Weight loss, vomiting, diarrhoea, drinking more'], ['Yearly blood and urine tests from middle age; DNA test for PLN risk'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Flat-Coated Retriever', sizeGroup: 'large',
    healthIssues: [
      issue('Cancer (histiocytic sarcoma)', 'Flat-Coated Retrievers have a very high cancer rate.', ['New lumps, lameness, weight loss'], ['Regular check-ups; report any lump or lameness early']),
      issue('Glaucoma', 'An inherited eye-drainage problem can cause painful glaucoma.', ['Red, painful, cloudy eye (emergency)'], ['Eye screening (gonioscopy) of breeding dogs'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Chesapeake Bay Retriever', aliases: ['Chessie'], sizeGroup: 'large',
    healthIssues: [ISSUE.hipElbow(),
      issue('Degenerative myelopathy', 'A progressive spinal cord disease of older dogs.', ['Scuffing back toes, wobbly back legs'], ['DNA test (SOD1)']),
      issue('Exercise-induced collapse (EIC)', 'Inherited collapse after very intense exercise.', ['Wobbly back legs after intense exercise'], ['DNA test (DNM1)'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Border Terrier', sizeGroup: 'small',
    healthIssues: [
      issue('Canine epileptoid cramping syndrome (Spike’s disease)', 'Episodes of muscle cramping, trembling and difficulty walking, seen in Border Terriers.', ['Episodes of shaking, stiff walking or stumbling'], ['Vet diagnosis; a diet change may be advised by the vet'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Norwegian Elkhound', sizeGroup: 'medium',
    healthIssues: [ISSUE.hipElbow(),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['Eye screening of breeding dogs'])],
    care: { heatTolerance: 'low', heatNote: 'Nordic breed with a dense coat: keep cool in summer.' } },
  { name: 'English Setter', sizeGroup: 'large',
    healthIssues: [ISSUE.hipElbow(),
      issue('Congenital deafness', 'Deafness is reported more often in the breed.', ['Not responding to sounds'], ['BAER hearing test in puppies'])],
    care: { heatTolerance: 'moderate', heatNote: '' } },
  { name: 'Borzoi', sizeGroup: 'large',
    healthIssues: [ISSUE.gdv(), sighthoundAnaesthesia],
    care: { heatTolerance: 'moderate', heatNote: '' },
    dietNotes: ['Two or more meals a day (bloat risk).'] },
  { name: 'Kuvasz', sizeGroup: 'giant',
    healthIssues: [ISSUE.hipElbow()],
    care: { heatTolerance: 'low', heatNote: 'Thick white coat bred for mountains: keep cool in summer.' } },
].map((b) => ({ sources: S, ...b }));
