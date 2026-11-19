/**
 * Veterinary clinics in major Pakistani cities outside Lahore, researched by hand on 2026-11-19.
 * (Lahore: vetClinics.js. OpenStreetMap clinics for all of Pakistan: vetClinicsOsm.js.)
 *
 * Same rules as the Lahore list:
 *  - Only details stated on the clinic's own website (or, for Richmond Crawford, Wikipedia);
 *    the page is stored as the source of each clinic.
 *  - Nothing is guessed: empty phones/timings/services mean "not stated by the source".
 *    Services are listed only when the site names them clearly.
 *  - ALL entries are `verified: false`. Call each clinic, correct the fields, then set
 *    `verified: true` and `lastChecked: 'YYYY-MM-DD'` and run `npm run seed`.
 *  - Coordinates are "approximate": the block / sector / road of the address, looked up with
 *    OpenStreetMap Nominatim, not the building itself.
 *
 * Cities with no clinic here (only OpenStreetMap entries, if any): Peshawar, Quetta,
 * Hyderabad, Sialkot. For these, no clinic with its own website stating an address could be
 * found; directory and social-media listings were not used because their details conflict.
 *
 * Checked and left out:
 *  - Gentle Care Pets Clinic (Multan): website gives no street address.
 *  - Veto Pet Hospital (Karachi): website shows no readable address or phone.
 *  - Tampa Bay Pet Hospital (Islamabad), Rosewood Animal Hospital (Faisalabad), Vet Dr Rashid
 *    (Peshawar), Dr Faisal's Pet Hospital (Multan), Doctor Pet Hospitals (Rawalpindi):
 *    websites did not load, so their details could not be checked.
 *  - Pet 24 Clinic (Peshawar): website shows no address or phone without JavaScript.
 *  - Sites on free app-builder domains (vercel.app, lovable.app, netlify.app, base44.app).
 *
 * Coordinates are [longitude, latitude].
 */

const base = { verified: false, lastChecked: null, locationPrecision: 'approximate', osmData: false };
const site = (label, url) => ({ label, url });

const PET_PLANET = {
  name: 'Pet Planet Hospital',
  city: 'Karachi',
  timings: 'Open 24/7 (as advertised)',
  open24h: true,
  services: ['emergency', 'surgery', 'vaccination', 'grooming', 'laboratory', 'xray_ultrasound'],
  source: site('Pet Planet Hospital website (locations)', 'https://petplanethospital.com/'),
  notes: 'Main line +92 306 4136427. The website lists three Karachi branches; hours per branch are not given.',
};

const PETS_AND_VETS = site('Pets & Vets website (branches)', 'https://petsandvetshospitalislamabad.com/');

export const vetClinicsPakistan = [
  // ── Karachi ──
  {
    ...base,
    slug: 'petsylvania-animal-hospital-gulshan-e-iqbal',
    name: 'Petsylvania Animal Hospital',
    city: 'Karachi',
    area: 'Gulshan-e-Iqbal Block 1',
    address: 'A-460, Block-1, Gulshan-e-Iqbal, Karachi',
    phones: ['+92 21 33486512', '+92 304 0738738'],
    timings: 'Mon–Sun 12:00 pm – 12:00 am',
    open24h: false,
    services: ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding'],
    location: { type: 'Point', coordinates: [67.0832, 24.91999] },
    source: site('Petsylvania website', 'https://petsylvania.org/'),
    notes: 'The website also mentions 24/7 emergency services; the listed hours are 12 pm to 12 am. Confirm by phone.',
  },
  {
    ...base,
    ...PET_PLANET,
    slug: 'pet-planet-hospital-north-nazimabad',
    area: 'North Nazimabad Block F',
    address: 'North Nazimabad, F Block, Karachi',
    phones: ['+92 306 4281045'],
    location: { type: 'Point', coordinates: [67.0439, 24.93066] },
  },
  {
    ...base,
    ...PET_PLANET,
    slug: 'pet-planet-hospital-shaheed-e-millat-road',
    area: 'Shaheed-e-Millat Road',
    address: 'Plot No. 4, Shaheed-e-Millat Road, Karachi',
    phones: ['+92 329 2306891'],
    location: { type: 'Point', coordinates: [67.07744, 24.87296] },
  },
  {
    ...base,
    ...PET_PLANET,
    slug: 'pet-planet-hospital-gulistan-e-johar',
    area: 'Gulistan-e-Johar Block 18',
    address: 'Block 18, Gulistan-e-Johar, Karachi',
    phones: ['+92 306 4620137'],
    location: { type: 'Point', coordinates: [67.12607, 24.90946] },
  },
  {
    ...base,
    slug: 'animal-medical-centre-gulistan-e-johar',
    name: 'Animal Medical Centre',
    city: 'Karachi',
    area: 'Gulistan-e-Johar Block 1',
    address: 'Shop G-3, Bell Arcade, Silver Jubilee Gate, opposite KU Circular Road, near Aroma Banquet, Block 1, Gulistan-e-Johar, Karachi 75290',
    phones: ['+92 331 2493678', '+92 320 8285086'],
    timings: 'Mon 11:00 am – 11:00 pm; Tue–Fri 11:00 am – 11:30 pm; Sat–Sun 10:30 am – 11:30 pm',
    open24h: false,
    services: ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding', 'laboratory', 'xray_ultrasound'],
    location: { type: 'Point', coordinates: [67.11815, 24.92821] },
    source: site('Animal Medical Centre website', 'https://animalmedical-centre.com/'),
    notes: 'The website also names a DHA (Zamzama) branch, phone +92 347 2200378, without an address. It advertises 24/7 emergency support.',
  },
  {
    ...base,
    slug: 'richmond-crawford-veterinary-hospital',
    name: 'Richmond Crawford Veterinary Hospital',
    city: 'Karachi',
    area: 'M.A. Jinnah Road',
    address: 'M.A. Jinnah Road, near the Radio Pakistan building, Karachi',
    phones: [],
    timings: '',
    open24h: false,
    services: [],
    location: { type: 'Point', coordinates: [67.01889, 24.86111] },
    source: site('Wikipedia', 'https://en.wikipedia.org/wiki/Richmond_Crawford_Veterinary_Hospital'),
    notes: 'Historic veterinary hospital. The source lists no phone number or hours. Coordinates are from Wikipedia.',
  },

  // ── Islamabad ──
  {
    ...base,
    slug: 'pets-and-vets-f-7-islamabad',
    name: 'Pets & Vets Clinic',
    city: 'Islamabad',
    area: 'F-7/4',
    address: 'Shabbani Plaza, Maqbool Market, Street 61, F-7/4, Islamabad',
    phones: ['+92 300 8545566', '+92 51 8480741', '+92 51 2656366'],
    timings: 'Mon–Sun 9:30 am – 8:30 pm; emergency 24/7 (as advertised)',
    open24h: false,
    services: ['emergency', 'surgery', 'grooming', 'laboratory', 'xray_ultrasound'],
    location: { type: 'Point', coordinates: [73.06418, 33.72147] },
    source: PETS_AND_VETS,
    notes: '',
  },
  {
    ...base,
    slug: 'the-pets-hospital-g-10-islamabad',
    name: 'The Pets Hospital Islamabad',
    city: 'Islamabad',
    area: 'G-10/4',
    address: 'Shop 2-B, Block 14, I&T Centre, Street 40, G-10/4, Islamabad',
    phones: ['+92 51 2355066'],
    timings: 'OPD 8:00 am – 12:00 pm; emergency 12:00 am – 8:00 am; Friday break 12:00 – 3:00 pm (as listed)',
    open24h: false,
    services: ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding'],
    location: { type: 'Point', coordinates: [73.02258, 33.67872] },
    source: site('The Pets Hospital website', 'https://thepetshospital.com/'),
    notes: 'The website also says "24 Hours Open", which does not match the hours it lists. Confirm by phone.',
  },

  // ── Rawalpindi ──
  {
    ...base,
    slug: 'pets-and-vets-bahria-town-rawalpindi',
    name: 'Pets & Vets Clinic',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 6',
    address: 'Unit 14, Crescent Mall, Central Avenue, Phase 6, Bahria Town, Rawalpindi',
    phones: ['+92 335 6299954'],
    timings: 'Mon–Sun 10:00 am – 10:00 pm',
    open24h: false,
    services: ['vaccination', 'grooming'],
    location: { type: 'Point', coordinates: [73.13561, 33.55927] },
    source: PETS_AND_VETS,
    notes: '',
  },
  {
    ...base,
    slug: 'faizi-pets-health-clinic-bahria-town',
    name: 'Faizi Pets Health Clinic',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 8',
    address: 'Commercial Drive, opposite Dominion Mall, Bahria Safari Valley, Phase 8, Bahria Town, Rawalpindi 46300',
    phones: ['+92 339 7111786'],
    timings: 'Open 24/7 (as advertised)',
    open24h: true,
    services: ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding', 'laboratory'],
    location: { type: 'Point', coordinates: [73.09499, 33.48741] },
    source: site('Faizi Pets website', 'https://www.faizipets.com/'),
    notes: '',
  },
  {
    ...base,
    slug: 'petcare-clinic-bahria-town',
    name: 'PetCare Clinic Bahria',
    city: 'Rawalpindi',
    area: 'Bahria Town Phase 7',
    address: '66 Plaza, Lower Ground, Square Commercial, near PSO pump, Phase 7, Bahria Town, Rawalpindi 46220',
    phones: ['+92 315 9596162', '+92 333 1904310'],
    timings: 'Mon–Sun 9:30 am – 9:00 pm',
    open24h: false,
    services: ['emergency', 'surgery', 'vaccination', 'grooming', 'laboratory'],
    location: { type: 'Point', coordinates: [73.10668, 33.51742] },
    source: site('PetCare Clinic Bahria website', 'https://www.petcareclinicbahria.com/'),
    notes: 'The first number is listed for emergencies. The website also advertises 24/7 emergency care.',
  },

  // ── Faisalabad ──
  {
    ...base,
    slug: 'd-vets-pet-clinic-faisalabad',
    name: 'D Vets Pet Clinic',
    city: 'Faisalabad',
    area: 'D-Ground',
    address: 'D-Ground, near Baba Tika, Faisalabad',
    phones: ['+92 345 7533820'],
    timings: 'Daily 3:00 pm – 10:00 pm',
    open24h: false,
    services: ['surgery', 'vaccination', 'grooming'],
    location: { type: 'Point', coordinates: [73.11061, 31.40741] },
    source: site('D Vets website', 'https://dvetsfaisalabad.com/'),
    notes: 'Treats cats, dogs and birds; also offers home visits.',
  },

  // ── Multan ──
  {
    ...base,
    slug: 'agha-veterinary-clinic-multan',
    name: 'Agha Veterinary Clinic',
    city: 'Multan',
    area: 'Sher Shah',
    address: 'Basti Talab, Mouza Sultan Pur Hummar, Sher Shah, Multan',
    phones: ['+92 302 7504102', '+92 315 6300087'],
    timings: 'Mon–Fri 8:00 am – 8:00 pm; Sat 9:00 am – 8:00 pm; Sun closed',
    open24h: false,
    services: ['emergency', 'surgery', 'vaccination'],
    location: { type: 'Point', coordinates: [71.34673, 30.09622] },
    source: site('Agha Veterinary Clinic website', 'https://aghavetclinic.com/'),
    notes: 'Treats pets and livestock. The second number is listed for emergencies; the website also advertises 24/7 emergency support.',
  },

  // ── Gujranwala ──
  {
    ...base,
    slug: 'asher-pets-hospital-gujranwala',
    name: 'Asher Pets Hospital & Mart',
    city: 'Gujranwala',
    area: 'Satellite Town',
    address: 'House 369, near Billa Chowk, Block B, Satellite Town, Gujranwala 52260',
    phones: ['+92 306 1742787'],
    timings: 'Open 24/7 (as advertised)',
    open24h: true,
    services: ['emergency', 'surgery', 'vaccination', 'grooming', 'boarding'],
    location: { type: 'Point', coordinates: [74.18726, 32.17658] },
    source: site('Asher Pets Hospital website', 'https://asherpetshospital.com/'),
    notes: 'Treats dogs, cats, birds and exotic animals; home visits within Gujranwala.',
  },
];
