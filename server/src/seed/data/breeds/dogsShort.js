/**
 * SHORT breed profiles: typical weight, life expectancy and the best-documented breed
 * predispositions (Gough et al. 2018, AKC, OFA, UC Davis VGL). Heat tolerance is noted
 * because of Lahore summers.
 */
import { SRC, ISSUE, w, wSex, life } from './common.js';

const S = [SRC.akc, SRC.gough];

const issue = (name, explanation, earlySigns, prevention, healthGuideSlug = null) => ({
  name, explanation, earlySigns, prevention, healthGuideSlug,
});

export const dogsShort = [
  {
    name: 'Chihuahua', sizeGroup: 'toy', weightKg: w(1.5, 3), lifeExpectancyYears: life(14, 16),
    healthIssues: [ISSUE.patella(), ISSUE.dental(), ISSUE.tracheal()],
    care: { heatTolerance: 'moderate', heatNote: 'Small dogs heat up and cool down quickly; keep out of hot sun.' },
    dietNotes: ['Toy-breed puppies can get low blood sugar: feed small meals 3–4 times a day.'],
  },
  {
    name: 'Maltese', sizeGroup: 'toy', weightKg: w(2, 3.2), lifeExpectancyYears: life(12, 15),
    healthIssues: [
      ISSUE.dental(), ISSUE.patella(),
      issue('Portosystemic (liver) shunt', 'An abnormal blood vessel that bypasses the liver, usually present from birth.',
        ['Poor growth', 'Strange behaviour or wobbliness after meals'], ['Blood tests if signs appear; often treatable with surgery']),
    ],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Pekingese', sizeGroup: 'small', weightKg: w(3, 6), lifeExpectancyYears: life(12, 14),
    healthIssues: [ISSUE.boas('Pekingese'), ISSUE.ivdd(),
      issue('Eye injuries and ulcers', 'Prominent eyes are easily injured.', ['Squinting, watery eye'], ['See a vet the same day for a painful eye'])],
    care: { heatTolerance: 'low', heatNote: 'Flat face and long coat: very heat-sensitive.' },
  },
  {
    name: 'Cavalier King Charles Spaniel', aliases: ['Cavalier', 'King Charles Spaniel'], sizeGroup: 'small',
    weightKg: w(6, 8), lifeExpectancyYears: life(12, 15),
    healthIssues: [
      issue('Mitral valve disease', 'Most Cavaliers develop this heart-valve disease, often from middle age, and earlier than other breeds.',
        ['Heart murmur found by the vet', 'Coughing, faster breathing at rest'], ['Heart checks at every yearly visit; screening of breeding dogs'], 'heart-disease'),
      issue('Syringomyelia', 'Fluid-filled cavities in the spinal cord, linked to the skull shape; can be painful.',
        ['Scratching at the neck or shoulder without touching the skin', 'Sensitivity to touch on the head or neck'], ['MRI screening of breeding dogs']),
    ],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Yorkshire Terrier', aliases: ['Yorkie'], sizeGroup: 'toy', weightKg: w(2, 3.2), lifeExpectancyYears: life(11, 15),
    healthIssues: [ISSUE.tracheal(), ISSUE.patella(), ISSUE.dental(),
      issue('Portosystemic (liver) shunt', 'An abnormal blood vessel that bypasses the liver.', ['Poor growth, wobbliness after meals'], ['Blood tests if signs appear'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Miniature Schnauzer', sizeGroup: 'small', weightKg: w(5, 9), lifeExpectancyYears: life(12, 15),
    healthIssues: [
      issue('Pancreatitis and high blood fats (hyperlipidaemia)', 'Miniature Schnauzers often have high blood fat levels, which raises the risk of painful pancreatitis.',
        ['Vomiting, belly pain, not eating (see a vet)'], ['Avoid fatty foods and table scraps', 'Blood fat checks in adults']),
      issue('Bladder stones', 'Calcium oxalate and struvite stones are common in the breed.', ['Straining, blood in urine, frequent urination'], ['Encourage drinking; vet urine checks']),
      issue('Diabetes mellitus', 'Diabetes is more common than average in the breed.', ['Drinking and urinating more, weight loss'], ['Keep lean; blood test if signs appear']),
    ],
    care: { heatTolerance: 'moderate', heatNote: '' },
    dietNotes: ['Avoid fatty foods and scraps (pancreatitis risk); a lower-fat diet may be advised by a vet.'],
  },
  {
    name: 'Boxer', sizeGroup: 'large', weightKg: wSex([29, 36], [23, 29]), lifeExpectancyYears: life(10, 12),
    healthIssues: [
      issue('Boxer cardiomyopathy (ARVC)', 'An inherited heart-rhythm disease that can cause fainting or sudden death.',
        ['Fainting', 'Weakness during exercise'], ['Heart screening (ECG / Holter monitor) as advised by a vet'], 'heart-disease'),
      issue('Skin tumours (mast cell tumours)', 'Boxers have a high risk of skin tumours.', ['Any new skin lump'], ['Show every new lump to a vet']),
      ISSUE.boas('Boxer'),
    ],
    care: { heatTolerance: 'low', heatNote: 'Short muzzle: avoid exercise in heat.' },
  },
  {
    name: 'Dalmatian', sizeGroup: 'large', weightKg: w(20, 32), lifeExpectancyYears: life(11, 13),
    healthIssues: [
      issue('Urate bladder stones', 'Almost all Dalmatians carry a gene (SLC2A9) that raises uric acid in the urine, causing stones.',
        ['Straining to urinate, blood in urine', 'A male unable to urinate (emergency)'], ['Plenty of water', 'Diet advice from a vet (lower-purine food)']),
      issue('Congenital deafness', 'Deafness in one or both ears is common in the breed.', ['Not responding to sounds'], ['BAER hearing test in puppies']),
    ],
    care: { heatTolerance: 'moderate', heatNote: '' },
    dietNotes: ['Urate stone risk: plenty of water; ask a vet about a lower-purine diet; avoid organ meats.'],
  },
  {
    name: 'Great Dane', sizeGroup: 'giant', weightKg: wSex([64, 79], [50, 64]), lifeExpectancyYears: life(7, 10),
    healthIssues: [ISSUE.gdv(),
      issue('Dilated cardiomyopathy (DCM)', 'A disease of the heart muscle, common in Great Danes.', ['Coughing, tiring easily, fainting'], ['Heart screening as advised by a vet'], 'heart-disease'),
      ISSUE.hipElbow()],
    care: { heatTolerance: 'moderate', heatNote: '' },
    dietNotes: ['Giant-breed puppy: use a giant/large-breed puppy food and avoid fast growth.', 'Feed two or more meals a day (bloat risk).'],
  },
  {
    name: 'Saint Bernard', sizeGroup: 'giant', weightKg: wSex([64, 82], [54, 64]), lifeExpectancyYears: life(8, 10),
    healthIssues: [ISSUE.gdv(), ISSUE.hipElbow(),
      issue('Eyelid problems (entropion, ectropion)', 'In-rolling or drooping eyelids can irritate the eye.', ['Red, watery eyes'], ['Vet check; surgery may be needed'])],
    care: { heatTolerance: 'low', heatNote: 'Bred for snowy mountains: very prone to overheating in Lahore.' },
    dietNotes: ['Giant-breed puppy: use a giant/large-breed puppy food.', 'Feed two or more meals a day (bloat risk).'],
  },
  {
    name: 'Bernese Mountain Dog', sizeGroup: 'giant', weightKg: wSex([36, 52], [32, 43]), lifeExpectancyYears: life(7, 10),
    healthIssues: [
      issue('Cancer (histiocytic sarcoma)', 'Bernese Mountain Dogs have one of the highest cancer rates of any breed.', ['Lumps, weight loss, lethargy'], ['Regular check-ups; report any change early']),
      ISSUE.hipElbow()],
    care: { heatTolerance: 'low', heatNote: 'Thick coat bred for cold climates: keep cool in summer.' },
  },
  {
    name: 'Newfoundland', sizeGroup: 'giant', weightKg: wSex([59, 68], [45, 54]), lifeExpectancyYears: life(9, 10),
    healthIssues: [
      issue('Subaortic stenosis', 'An inherited narrowing below the aortic valve of the heart.', ['Heart murmur, fainting'], ['Heart check at puppy and yearly visits'], 'heart-disease'),
      ISSUE.hipElbow(),
      issue('Cystinuria', 'An inherited defect causing cystine bladder stones.', ['Straining or blood in urine'], ['DNA test; plenty of water'])],
    care: { heatTolerance: 'low', heatNote: 'Very heavy coat: high heat-stroke risk.' },
  },
  {
    name: 'Alaskan Malamute', aliases: ['Malamute'], sizeGroup: 'large', weightKg: wSex([36, 43], [32, 38]), lifeExpectancyYears: life(10, 14),
    healthIssues: [ISSUE.hipElbow(),
      issue('Hypothyroidism', 'An underactive thyroid gland.', ['Weight gain, low energy, coat changes'], ['Blood test if signs appear; treatable']),
      issue('Zinc-responsive dermatosis', 'Skin disease linked to poor zinc absorption.', ['Crusting around eyes and mouth'], ['Complete commercial diet; vet advice'])],
    care: { heatTolerance: 'low', heatNote: 'Arctic breed: an air-conditioned room is strongly advised in Lahore summers.' },
  },
  {
    name: 'Samoyed', sizeGroup: 'medium', weightKg: wSex([20, 30], [16, 23]), lifeExpectancyYears: life(12, 14),
    healthIssues: [ISSUE.hipElbow(),
      issue('Hereditary glomerulopathy', 'An inherited kidney disease, mainly severe in young males.', ['Drinking and urinating more, weight loss'], ['Kidney tests if signs appear']),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['Eye screening of breeding dogs'])],
    care: { heatTolerance: 'low', heatNote: 'Thick arctic coat: keep cool in summer.' },
  },
  {
    name: 'Chow Chow', aliases: ['Chow'], sizeGroup: 'medium', weightKg: w(20, 32), lifeExpectancyYears: life(8, 12),
    healthIssues: [
      issue('Entropion', 'In-rolling eyelids that rub the eye; very common in the breed.', ['Squinting, tearing'], ['Vet check; surgical correction']),
      ISSUE.hipElbow()],
    care: { heatTolerance: 'low', heatNote: 'Dense coat and short muzzle: very heat-sensitive.' },
  },
  {
    name: 'Cocker Spaniel', sizeGroup: 'medium', weightKg: w(9, 14), lifeExpectancyYears: life(10, 14),
    healthIssues: [ISSUE.earInfections(),
      issue('Eye disease (glaucoma, cataract, PRA)', 'Several inherited eye diseases are common.', ['Red, painful or cloudy eye (glaucoma is an emergency)'], ['Yearly eye checks']),
      issue('Immune-mediated haemolytic anaemia (IMHA)', 'The immune system destroys red blood cells.', ['Sudden weakness, pale or yellow gums (emergency)'], ['No prevention; urgent vet care'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
    note: 'The AI class "Cocker Spaniel" may be an American or English Cocker Spaniel.',
  },
  {
    name: 'English Springer Spaniel', sizeGroup: 'medium', weightKg: wSex([20, 25], [16, 20]), lifeExpectancyYears: life(12, 14),
    healthIssues: [ISSUE.earInfections(), ISSUE.hipElbow(),
      issue('Phosphofructokinase (PFK) deficiency', 'An inherited enzyme deficiency causing episodes of anaemia and dark urine after exercise.', ['Dark urine, weakness after exercise'], ['DNA test'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Border Collie', sizeGroup: 'medium', weightKg: w(14, 25), lifeExpectancyYears: life(12, 15),
    healthIssues: [
      issue('Collie eye anomaly', 'An inherited eye defect present from birth; severity varies.', ['Usually none; severe cases have poor vision'], ['DNA test and puppy eye examination']),
      issue('Epilepsy', 'Inherited epilepsy occurs in the breed.', ['Seizures'], ['See a vet after any seizure']),
      ISSUE.hipElbow()],
    care: { heatTolerance: 'moderate', heatNote: 'Will work until exhausted: enforce rest in heat.' },
  },
  {
    name: 'Shetland Sheepdog', aliases: ['Sheltie'], sizeGroup: 'small', weightKg: w(7, 11), lifeExpectancyYears: life(12, 14),
    healthIssues: [ISSUE.mdr1('Shetland Sheepdog'),
      issue('Collie eye anomaly', 'An inherited eye defect present from birth.', ['Usually none'], ['DNA test and puppy eye examination']),
      issue('Dermatomyositis', 'An inherited inflammatory disease of the skin and muscles.', ['Scabs and hair loss on the face, ears and legs'], ['Vet diagnosis; avoid sun exposure'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Rough Collie', aliases: ['Collie'], sizeGroup: 'large', weightKg: wSex([27, 34], [23, 29]), lifeExpectancyYears: life(12, 14),
    healthIssues: [ISSUE.mdr1('Collie'),
      issue('Collie eye anomaly', 'An inherited eye defect present from birth.', ['Usually none'], ['DNA test and puppy eye examination']),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['Eye screening of breeding dogs'])],
    care: { heatTolerance: 'moderate', heatNote: 'Long coat: keep cool in summer.' },
  },
  {
    name: 'Boston Terrier', sizeGroup: 'small', weightKg: w(5, 11), lifeExpectancyYears: life(11, 13),
    healthIssues: [ISSUE.boas('Boston Terrier'),
      issue('Eye problems (ulcers, cataract)', 'Prominent eyes are prone to injury and cataracts.', ['Squinting, cloudy eye'], ['See a vet promptly for eye problems']),
      ISSUE.patella()],
    care: { heatTolerance: 'low', heatNote: 'Short muzzle: avoid heat and exercise in summer.' },
  },
  {
    name: 'Staffordshire Bull Terrier', aliases: ['Staffy', 'Staffie'], sizeGroup: 'medium', weightKg: wSex([13, 17], [11, 15]), lifeExpectancyYears: life(12, 14),
    healthIssues: [
      issue('L-2-hydroxyglutaric aciduria (L-2-HGA)', 'An inherited metabolic brain disorder.', ['Wobbly walking, seizures, behaviour changes'], ['DNA test']),
      issue('Hereditary cataract', 'Early-onset cataracts (HSF4 gene).', ['Cloudy eyes in young dogs'], ['DNA test']),
      issue('Skin allergies', 'Allergic skin disease is common.', ['Itching, red skin'], ['Year-round flea control'], 'skin-allergies')],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'American Staffordshire Terrier', aliases: ['AmStaff'], sizeGroup: 'medium', weightKg: wSex([25, 32], [18, 25]), lifeExpectancyYears: life(12, 16),
    healthIssues: [ISSUE.hipElbow(),
      issue('Cruciate ligament rupture', 'Tearing of a knee ligament.', ['Sudden back-leg lameness'], ['Keep lean and fit']),
      issue('Skin allergies', 'Allergic skin disease is common.', ['Itching, red skin'], ['Year-round flea control'], 'skin-allergies')],
    care: { heatTolerance: 'moderate', heatNote: '' },
    note: 'Dogs called "pit bulls" are often detected as this breed; the American Pit Bull Terrier is a separate (UKC-registered) breed with similar health risks.',
  },
  {
    name: 'Bullmastiff', aliases: ['Bull Mastiff'], sizeGroup: 'giant', weightKg: wSex([50, 59], [45, 54]), lifeExpectancyYears: life(7, 9),
    healthIssues: [ISSUE.hipElbow(), ISSUE.gdv(),
      issue('Entropion', 'In-rolling eyelids that rub the eye.', ['Squinting, tearing'], ['Vet check; surgical correction'])],
    care: { heatTolerance: 'low', heatNote: 'Large, short-muzzled dog: very prone to overheating.' },
    dietNotes: ['Giant-breed puppy: controlled growth.', 'Two or more meals a day (bloat risk).'],
  },
  {
    name: 'West Highland White Terrier', aliases: ['Westie'], sizeGroup: 'small', weightKg: w(7, 9), lifeExpectancyYears: life(13, 15),
    healthIssues: [
      issue('Atopic dermatitis (skin allergy)', 'Westies are one of the breeds most affected by allergic skin disease.', ['Itching, red skin, ear infections'], ['Year-round flea control; early vet care'], 'skin-allergies'),
      issue('Pulmonary fibrosis ("Westie lung disease")', 'Scarring of the lungs in older dogs.', ['Cough, breathing faster, tiring on walks'], ['No prevention; see a vet for a lasting cough']),
      issue('Craniomandibular osteopathy', 'Painful bone growth on the jaw in young puppies.', ['Pain when opening the mouth, drooling'], ['Vet diagnosis; usually improves when growth ends'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Lhasa Apso', aliases: ['Lhasa'], sizeGroup: 'small', weightKg: w(5, 8), lifeExpectancyYears: life(12, 15),
    healthIssues: [
      issue('Eye problems (dry eye, PRA)', 'Several eye diseases occur in the breed.', ['Red, sticky or dull eye; poor vision'], ['Yearly eye checks']),
      issue('Renal dysplasia', 'Inherited abnormal kidney development.', ['Drinking and urinating more in a young dog'], ['Blood and urine tests if signs appear']),
      ISSUE.ivdd()],
    care: { heatTolerance: 'moderate', heatNote: 'Long coat: a shorter clip helps in summer.' },
  },
  {
    name: 'Toy Poodle', sizeGroup: 'toy', weightKg: w(2, 3), lifeExpectancyYears: life(10, 18),
    healthIssues: [ISSUE.patella(),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['DNA test (prcd-PRA)']), ISSUE.dental()],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Miniature Poodle', sizeGroup: 'small', weightKg: w(4.5, 7), lifeExpectancyYears: life(10, 18),
    healthIssues: [ISSUE.patella(),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['DNA test (prcd-PRA)']),
      issue('Epilepsy', 'Inherited epilepsy occurs in the breed.', ['Seizures'], ['See a vet after any seizure'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Standard Poodle', aliases: ['Poodle'], sizeGroup: 'large', weightKg: wSex([27, 32], [18, 23]), lifeExpectancyYears: life(10, 18),
    healthIssues: [
      issue('Addison’s disease (hypoadrenocorticism)', 'The adrenal glands do not produce enough hormones.', ['Vague, recurring weakness, vomiting, poor appetite', 'Sudden collapse (emergency)'], ['Blood test if signs appear; treatable']),
      ISSUE.gdv(),
      issue('Sebaceous adenitis', 'An inflammatory skin disease causing hair loss.', ['Scaly skin, patchy hair loss'], ['Vet diagnosis by skin biopsy'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Pembroke Welsh Corgi', aliases: ['Corgi'], sizeGroup: 'medium', weightKg: wSex([11, 14], [10, 13]), lifeExpectancyYears: life(12, 13),
    healthIssues: [ISSUE.ivdd(),
      issue('Degenerative myelopathy', 'A progressive spinal cord disease of older dogs.', ['Scuffing back toes, wobbly back legs'], ['DNA test (SOD1)']),
      ISSUE.obesity('Corgi')],
    care: { heatTolerance: 'moderate', heatNote: '' },
    dietNotes: ['Long back: keep lean to protect the spine.'],
  },
  {
    name: 'Weimaraner', sizeGroup: 'large', weightKg: wSex([32, 41], [25, 34]), lifeExpectancyYears: life(10, 13),
    healthIssues: [ISSUE.gdv(), ISSUE.hipElbow()],
    care: { heatTolerance: 'moderate', heatNote: 'High energy: exercise only in cool hours.' },
    dietNotes: ['Two or more meals a day (bloat risk).'],
  },
  {
    name: 'German Shorthaired Pointer', aliases: ['GSP', 'Pointer'], sizeGroup: 'large', weightKg: wSex([25, 32], [20, 27]), lifeExpectancyYears: life(10, 12),
    healthIssues: [ISSUE.gdv(), ISSUE.hipElbow()],
    care: { heatTolerance: 'moderate', heatNote: 'Popular hunting dog in Pakistan; give rest and water breaks in heat.' },
  },
  {
    name: 'Irish Setter', sizeGroup: 'large', weightKg: wSex([29, 32], [25, 27]), lifeExpectancyYears: life(12, 15),
    healthIssues: [ISSUE.gdv(),
      issue('Progressive retinal atrophy (rcd1)', 'An inherited eye disease that leads to blindness.', ['Poor vision in dim light'], ['DNA test'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Basenji', sizeGroup: 'medium', weightKg: wSex([10, 11], [9, 10]), lifeExpectancyYears: life(13, 14),
    healthIssues: [
      issue('Fanconi syndrome', 'An inherited kidney disorder causing loss of nutrients in the urine.', ['Drinking and urinating a lot, weight loss'], ['DNA test; regular urine glucose checks']),
      issue('Pyruvate kinase (PK) deficiency', 'An inherited cause of anaemia.', ['Low energy, pale gums'], ['DNA test'])],
    care: { heatTolerance: 'good', heatNote: 'African hunting breed; copes with heat better than most.' },
  },
  {
    name: 'Whippet', sizeGroup: 'medium', weightKg: w(11, 18), lifeExpectancyYears: life(12, 15),
    healthIssues: [
      issue('Sensitivity to anaesthesia', 'Sighthounds have little body fat and process some anaesthetic drugs differently.', ['None'], ['Tell the vet the breed before any anaesthetic'])],
    care: { heatTolerance: 'moderate', heatNote: 'Thin coat: prone to skin tears and to cold in winter.' },
  },
  {
    name: 'Afghan Hound', sizeGroup: 'large', weightKg: w(23, 27), lifeExpectancyYears: life(12, 18),
    healthIssues: [
      issue('Hypothyroidism', 'An underactive thyroid gland.', ['Weight gain, low energy, coat changes'], ['Blood test if signs appear']),
      issue('Sensitivity to anaesthesia', 'Sighthounds process some anaesthetic drugs differently.', ['None'], ['Tell the vet the breed before any anaesthetic'])],
    care: { heatTolerance: 'moderate', heatNote: 'Long coat: daily grooming; keep cool in summer.' },
  },
  {
    name: 'Saluki', sizeGroup: 'large', weightKg: w(18, 29), lifeExpectancyYears: life(10, 17),
    healthIssues: [
      issue('Heart disease', 'Breed health surveys report heart disease, including cardiomyopathy.', ['Tiring easily, coughing, fainting'], ['Regular heart checks'], 'heart-disease'),
      issue('Sensitivity to anaesthesia', 'Sighthounds process some anaesthetic drugs differently.', ['None'], ['Tell the vet the breed before any anaesthetic'])],
    care: { heatTolerance: 'good', heatNote: 'Desert sighthound; copes with heat better than most, but still needs shade and water.' },
    note: 'The AI sometimes suggests "Saluki" for slim local (desi) dogs. If the result showed "possibly a mixed or local breed", see the Mixed / local dog profile.',
  },
  {
    name: 'Rhodesian Ridgeback', sizeGroup: 'large', weightKg: wSex([36, 41], [29, 34]), lifeExpectancyYears: life(10, 12),
    healthIssues: [
      issue('Dermoid sinus', 'A tube-like skin defect along the spine, present from birth.', ['A small hole or tuft of hair along the back; may become infected'], ['Puppy check by a vet; surgery if present']),
      ISSUE.hipElbow()],
    care: { heatTolerance: 'good', heatNote: 'Short coat, bred in Africa; tolerates heat fairly well.' },
  },
  {
    name: 'Papillon', sizeGroup: 'toy', weightKg: w(2, 4.5), lifeExpectancyYears: life(14, 16),
    healthIssues: [ISSUE.patella(), ISSUE.dental(),
      issue('Progressive retinal atrophy (PRA)', 'An inherited eye disease.', ['Poor vision in dim light'], ['DNA test'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Miniature Pinscher', aliases: ['Min Pin'], sizeGroup: 'toy', weightKg: w(3.5, 4.5), lifeExpectancyYears: life(12, 16),
    healthIssues: [ISSUE.patella(),
      issue('Legg-Calvé-Perthes disease', 'Loss of blood supply to the top of the thigh bone in young small-breed dogs.', ['Back-leg lameness at 4–12 months of age'], ['Vet diagnosis; surgery is often needed'])],
    care: { heatTolerance: 'moderate', heatNote: '' },
  },
  {
    name: 'Basset Hound', aliases: ['Basset'], sizeGroup: 'medium', weightKg: w(18, 29), lifeExpectancyYears: life(12, 13),
    healthIssues: [ISSUE.ivdd(), ISSUE.earInfections(),
      issue('Glaucoma', 'Raised pressure in the eye that can cause blindness; an emergency when sudden.', ['Red, painful, cloudy eye'], ['See a vet immediately for a painful eye']),
      ISSUE.obesity('Basset Hound')],
    care: { heatTolerance: 'low', heatNote: 'Heavy, low-slung dog: keep cool in summer.' },
    dietNotes: ['Long back: keep lean.'],
  },
  {
    name: 'Bloodhound', sizeGroup: 'large', weightKg: wSex([41, 50], [36, 45]), lifeExpectancyYears: life(10, 12),
    healthIssues: [ISSUE.gdv(), ISSUE.earInfections(),
      issue('Eyelid problems (entropion, ectropion)', 'Loose facial skin causes eyelid problems.', ['Red, watery eyes'], ['Vet check'])],
    care: { heatTolerance: 'low', heatNote: '' },
    dietNotes: ['Two or more meals a day (bloat risk).'],
  },
  {
    name: 'Great Pyrenees', sizeGroup: 'giant', weightKg: wSex([45, 55], [38, 45]), lifeExpectancyYears: life(10, 12),
    healthIssues: [ISSUE.hipElbow(), ISSUE.gdv()],
    care: { heatTolerance: 'low', heatNote: 'Mountain breed with a heavy coat: keep cool in summer.' },
  },
  {
    name: 'Tibetan Mastiff', sizeGroup: 'giant', weightKg: wSex([41, 68], [32, 54]), lifeExpectancyYears: life(10, 12),
    healthIssues: [ISSUE.hipElbow(),
      issue('Hypothyroidism', 'An underactive thyroid gland.', ['Weight gain, low energy, coat changes'], ['Blood test if signs appear'])],
    care: { heatTolerance: 'low', heatNote: 'Himalayan breed with a very thick coat.' },
  },
  {
    name: 'Japanese Chin', sizeGroup: 'toy', weightKg: w(3, 5), lifeExpectancyYears: life(10, 12),
    healthIssues: [ISSUE.boas('Japanese Chin'), ISSUE.patella(),
      issue('Eye injuries', 'Prominent eyes are easily injured.', ['Squinting, watery eye'], ['See a vet promptly'])],
    care: { heatTolerance: 'low', heatNote: 'Flat face: very heat-sensitive.' },
  },
].map((b) => ({ sources: S, ...b }));
