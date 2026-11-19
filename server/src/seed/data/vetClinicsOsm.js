/**
 * Veterinary clinics in Pakistan from OpenStreetMap. GENERATED FILE: do not edit by hand.
 * Re-create with `node scripts/import-osm-vets.mjs` (see that script for the rules).
 * OpenStreetMap data as of 2026-11-19T08:01:04Z. © OpenStreetMap contributors, ODbL 1.0.
 * Each clinic links to its OpenStreetMap entry. All entries are unverified.
 *
 * 58 clinics kept, 40 OpenStreetMap entries skipped:
 *  - node/2623429719 "(no name)": no name
 *  - node/3284153391 "سرکری مویشی کا ڈاکٹر": no English/Latin name
 *  - node/3686417823 "Saleem Veterinary Clinic": already in the hand-made Lahore list
 *  - node/3993498340 "(no name)": no name
 *  - node/3998754478 "(no name)": no name
 *  - node/4013960876 "(no name)": no name
 *  - node/4016200058 "(no name)": no name
 *  - node/4023016216 "(no name)": no name
 *  - node/4025868286 "(no name)": no name
 *  - node/4116610097 "Dr.Farooq Malik": only a person's name, no clinic name
 *  - node/4748732723 "Top Line Chicks": poultry chick business, not a clinic
 *  - node/4748805425 "Top Line Chicks": poultry chick business, not a clinic
 *  - node/4825355443 "DG Livestock Sindh Office": government office, not a clinic
 *  - node/4965273760 "Pets and Vets (Dr. Faisal)": same as "Pets & Vets Clinic" (Islamabad) in a hand-made list
 *  - node/5263454896 "Asim Pets Clinic": already in the hand-made Lahore list
 *  - node/5269655708 "Orient Traders International": trading company, not a clinic
 *  - node/5639168422 "Dr.Yasir": only a person's name (also excluded from the Lahore list)
 *  - node/5967861985 "Dr kashif": only a person's name (also excluded from the Lahore list)
 *  - node/6216650086 "hamid khan": only a person's name, no clinic name
 *  - node/9689695785 "(no name)": no name
 *  - node/9833908773 "Saad Pet Clinic": already in the hand-made Lahore list
 *  - node/11009736988 "(no name)": no name
 *  - node/11020135521 "Hafiz Veterniary Store": veterinary store, not a clinic
 *  - node/11068642395 "(no name)": no name
 *  - node/11068648105 "(no name)": no name
 *  - node/12231638766 "Karachi Veterinary Medical Store": medical store, not a clinic
 *  - node/12758348058 "Poultry Disease Diagnostic Labarotry": poultry diagnostic laboratory, not a clinic
 *  - node/13479137012 "Govt Veterinary Hospital Manhala": already in the hand-made Lahore list
 *  - node/14256903301 "Hammad Pharmacy": pharmacy, not a clinic
 *  - way/364602464 "Saleem Veterinary Clinic": same as "Saleem Veterinary Clinic" (Lahore) in a hand-made list
 *  - way/397014257 "(no name)": no name
 *  - way/398647000 "(no name)": no name
 *  - way/398883026 "(no name)": no name
 *  - way/399572471 "(no name)": no name
 *  - way/399921650 "(no name)": no name
 *  - way/545158238 "Zia Veterinary Clinic": already in the hand-made Lahore list
 *  - way/545994890 "Jamshed Pets Hospital": already in the hand-made Lahore list
 *  - way/700414957 "(no name)": no name
 *  - way/1009490639 "ثریا عظیم وقف ہسپتال": hospital for people (also excluded from the Lahore list)
 *  - way/1342065476 "(no name)": no name
 */

export const OSM_EXTRACT_DATE = '2026-11-19';

const osm = (ref) => ({ label: 'OpenStreetMap', url: `https://www.openstreetmap.org/${ref}` });

export const vetClinicsOsm = [
  {
    "slug": "abdul-hafeez-pets-hospital-ali-pur-chatha",
    "name": "Abdul hafeez pets hospital",
    "area": "Ali Pur Chatha",
    "address": "Abdul hafeez veterinary clinic and pet house Ali pur chattha qadirabad road, Ali Pur Chatha",
    "city": "Ali Pur Chatha",
    "phones": [],
    "timings": "Mo-Su 09:00-21:00 (as listed on OpenStreetMap)",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        73.804716,
        32.2662
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/13146658189'),
    osmData: true,
  },
  {
    "slug": "viternary-centre-astore",
    "name": "Viternary centre",
    "area": "Astore",
    "address": "Astore (street address not listed on OpenStreetMap)",
    "city": "Astore",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.775806,
        35.473294
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/398343198'),
    osmData: true,
  },
  {
    "slug": "pakistan-veterinary-clinic-bahawalpur",
    "name": "Pakistan Veterinary Clinic",
    "area": "Bahawalpur",
    "address": "Model Town Rd, Bahawalpur",
    "city": "Bahawalpur",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.672366,
        29.406589
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/4923821622'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-hayaseri-kas-manai-balambat",
    "name": "Veterinary Hospital Hayaseri",
    "area": "Kas Manai",
    "address": "Kas Manai, Balambat (street address not listed on OpenStreetMap)",
    "city": "Balambat",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.828024,
        34.915375
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/1501538732'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-bhawana-bhawana",
    "name": "Veterinary Hospital Bhawana",
    "area": "Bhawana",
    "address": "Bhawana Link Road, Bhawana",
    "city": "Bhawana",
    "phones": [],
    "timings": "Mo-Sa 09:00-18:00 (as listed on OpenStreetMap)",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        72.648493,
        31.569817
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/6155004388'),
    osmData: true,
  },
  {
    "slug": "govt-veterinary-hospital-chishtian-sharif",
    "name": "Govt Veterinary Hospital",
    "area": "Chishtian Sharif",
    "address": "Chishtian Sharif (street address not listed on OpenStreetMap)",
    "city": "Chishtian Sharif",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        72.845041,
        29.599251
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('way/1290314962'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-chishtian-sharif",
    "name": "Veterinary Hospital",
    "area": "Chishtian Sharif",
    "address": "Chishtian Sharif (street address not listed on OpenStreetMap)",
    "city": "Chishtian Sharif",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        72.863527,
        29.797634
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/371749006'),
    osmData: true,
  },
  {
    "slug": "veterinary-chitral",
    "name": "Veterinary",
    "area": "Chitral",
    "address": "Chitral (street address not listed on OpenStreetMap)",
    "city": "Chitral",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.764279,
        36.0173
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/4007196246'),
    osmData: true,
  },
  {
    "slug": "veterinary-chitral-397947168",
    "name": "Veterinary",
    "area": "Chitral",
    "address": "Chitral (street address not listed on OpenStreetMap)",
    "city": "Chitral",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.764278,
        36.0173
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/397947168'),
    osmData: true,
  },
  {
    "slug": "govt-veterinary-hospital-civil-line-daska",
    "name": "Govt. Veterinary Hospital",
    "area": "Civil Line",
    "address": "Civil Line, Daska (street address not listed on OpenStreetMap)",
    "city": "Daska",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.351748,
        32.332745
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('way/868834930'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-drosh",
    "name": "Veterinary Hospital",
    "area": "Drosh",
    "address": "Drosh (street address not listed on OpenStreetMap)",
    "city": "Drosh",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.888505,
        35.637873
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/3996641271'),
    osmData: true,
  },
  {
    "slug": "civil-veterinary-hospital-sheranwala-bagh-gujranwala",
    "name": "Civil Veterinary Hospital",
    "area": "Sheranwala Bagh",
    "address": "Sheranwala Bagh, Gujranwala (street address not listed on OpenStreetMap)",
    "city": "Gujranwala",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.191381,
        32.156617
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('node/7507288477'),
    osmData: true,
  },
  {
    "slug": "mid-city-pets-clinic-ghareeb-pura-gujrat",
    "name": "Mid City Pets Clinic",
    "area": "Ghareeb Pura",
    "address": "Ghareeb Pura Road, Ghareeb Pura, Gujrat",
    "city": "Gujrat",
    "phones": [],
    "timings": "24/7 (as listed on OpenStreetMap)",
    "open24h": true,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.075971,
        32.58261
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/11068565404'),
    osmData: true,
  },
  {
    "slug": "mid-city-veterinary-clinic-ghareeb-pura-gujrat",
    "name": "Mid City Veterinary Clinic",
    "area": "Ghareeb Pura",
    "address": "Ghareeb Pura Road, Ghareeb Pura, Gujrat",
    "city": "Gujrat",
    "phones": [],
    "timings": "24/7 (as listed on OpenStreetMap)",
    "open24h": true,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.075852,
        32.582718
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/11068648106'),
    osmData: true,
  },
  {
    "slug": "vet-dispensry-gupis",
    "name": "Vet Dispensry",
    "area": "Gupis",
    "address": "Gupis (street address not listed on OpenStreetMap)",
    "city": "Gupis",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        73.387213,
        36.305521
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/4012410033'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-haroonabad",
    "name": "Veterinary Hospital",
    "area": "Haroonabad",
    "address": "Haroonabad (street address not listed on OpenStreetMap)",
    "city": "Haroonabad",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        73.136585,
        29.609006
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/375036372'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-hasilpur",
    "name": "Veterinary Hospital",
    "area": "Hasilpur",
    "address": "Hasilpur (street address not listed on OpenStreetMap)",
    "city": "Hasilpur",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        72.553602,
        29.695321
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/371684120'),
    osmData: true,
  },
  {
    "slug": "government-veterinary-centre-tanda-jalalpur-jattan",
    "name": "Government Veterinary Centre Tanda",
    "area": "Jalalpur Jattan",
    "address": "Jalalpur Jattan (street address not listed on OpenStreetMap)",
    "city": "Jalalpur Jattan",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.368156,
        32.703724
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('node/4865454223'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-jalalpur-jattan",
    "name": "veterinary hospital",
    "area": "Jalalpur Jattan",
    "address": "Jalalpur Jattan (street address not listed on OpenStreetMap)",
    "city": "Jalalpur Jattan",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.207664,
        32.638428
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/907648961'),
    osmData: true,
  },
  {
    "slug": "animal-hospital-shahkot-jaranwala",
    "name": "Animal Hospital Shahkot",
    "area": "Jaranwala",
    "address": "Jaranwala (street address not listed on OpenStreetMap)",
    "city": "Jaranwala",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        73.48463,
        31.572629
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/449710950'),
    osmData: true,
  },
  {
    "slug": "vet-hospital-jati",
    "name": "Vet Hospital",
    "area": "Jati",
    "address": "Jati (street address not listed on OpenStreetMap)",
    "city": "Jati",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        68.249366,
        24.454676
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('way/408623975'),
    osmData: true,
  },
  {
    "slug": "civil-veterinary-dispensary-matore-kahuta",
    "name": "Civil Veterinary Dispensary Matore",
    "area": "Kahuta",
    "address": "Kahuta (street address not listed on OpenStreetMap)",
    "city": "Kahuta",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        73.471613,
        33.525637
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('node/7851198255'),
    osmData: true,
  },
  {
    "slug": "danish-animal-pet-care-hospital-ancholi-karachi",
    "name": "Danish animal pet care hospital",
    "area": "Ancholi",
    "address": "W3WG+67V, Federal B Area Block 18 Gulberg Town, Ancholi, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.075508,
        24.945441
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12228054133'),
    osmData: true,
  },
  {
    "slug": "qureshi-health-system-azizabad-karachi",
    "name": "Qureshi Health System",
    "area": "Azizabad",
    "address": "2, Federal B Area Azizabad Block 8 gulbergh, Azizabad, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.06635,
        24.915395
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12131426824'),
    osmData: true,
  },
  {
    "slug": "government-veterinary-hospital-baloch-colony-karachi",
    "name": "Government Veterinary Hospital",
    "area": "Baloch Colony",
    "address": "Mehran Highway, Baloch Colony, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.258261,
        24.836428
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('node/5105344544'),
    osmData: true,
  },
  {
    "slug": "kathio-animal-hospital-d-area-karachi",
    "name": "Kathio Animal Hospital",
    "area": "D Area",
    "address": "Rahat Commercial Lane 2, D Area, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.069823,
        24.809179
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163055390'),
    osmData: true,
  },
  {
    "slug": "veterinary-emergency-services-dastagir-karachi",
    "name": "Veterinary Emergency Services",
    "area": "Dastagir",
    "address": "Lyari Express Way, Dastagir, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.077173,
        24.924509
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163241122'),
    osmData: true,
  },
  {
    "slug": "defence-pet-hospital-dha-phase-8-zone-a-karachi",
    "name": "Defence Pet Hospital",
    "area": "DHA Phase 8 Zone A",
    "address": "Bukhari Commercial Lane 5, DHA Phase 8 Zone A, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.066585,
        24.794282
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5161112834'),
    osmData: true,
  },
  {
    "slug": "pirzada-pets-clinic-gizri-karachi",
    "name": "Pirzada Pets Clinic",
    "area": "Gizri",
    "address": "Stadium Lane 4, Gizri, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.050132,
        24.811877
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/4788607058'),
    osmData: true,
  },
  {
    "slug": "rpk-critter-care-services-gizri-karachi",
    "name": "RPK Critter Care & Services",
    "area": "Gizri",
    "address": "Lane 11, Gizri, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.056208,
        24.799102
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5130682858'),
    osmData: true,
  },
  {
    "slug": "rpk-pet-hospital-gizri-karachi",
    "name": "RPK Pet Hospital",
    "area": "Gizri",
    "address": "Lane 11, Gizri, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.056142,
        24.799141
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5130682857'),
    osmData: true,
  },
  {
    "slug": "animal-care-clinic-gulshan-e-iqbal-block-10-a-karachi",
    "name": "Animal Care Clinic",
    "area": "Gulshan e Iqbal Block 10 A",
    "address": "Rashid Minhas Road, Gulshan e Iqbal Block 10 A, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.106804,
        24.909903
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163241121'),
    osmData: true,
  },
  {
    "slug": "animal-hospital-hadeed-gulshan-e-hadeed-karachi",
    "name": "Animal Hospital Hadeed",
    "area": "Gulshan-e-Hadeed",
    "address": "Gulshan-e-Hadeed, Karachi (street address not listed on OpenStreetMap)",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.351662,
        24.86528
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/6758597819'),
    osmData: true,
  },
  {
    "slug": "avian-health-center-gulshan-e-iqbal-block-13-a-karachi",
    "name": "Avian Health Center",
    "area": "Gulshan-e-Iqbal Block 13 A",
    "address": "Saba Avenue, Gulshan-e-Iqbal Block 13 A, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.071645,
        24.904635
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163055395'),
    osmData: true,
  },
  {
    "slug": "furrever-vets-animal-care-gulshan-e-iqbal-block-3-karachi",
    "name": "FurrEver Vets Animal Care",
    "area": "Gulshan-e-Iqbal Block 3",
    "address": "Kashana Apartments, Block 3 Gulshan-e-Iqbal, Gulshan-e-Iqbal Block 3, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.090519,
        24.92818
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12250853121'),
    osmData: true,
  },
  {
    "slug": "animal-clinic-gulshan-e-iqbal-block-9-karachi",
    "name": "Animal Clinic",
    "area": "Gulshan-e-Iqbal Block 9",
    "address": "University Road, Gulshan-e-Iqbal Block 9, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.091464,
        24.914007
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163240920'),
    osmData: true,
  },
  {
    "slug": "dr-tasneem-ahmed-pet-care-services-jamali-colony-karachi",
    "name": "Dr Tasneem Ahmed Pet Care Services",
    "area": "Jamali Colony",
    "address": "Sahba Akhter Road, Jamali Colony, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.080413,
        24.91306
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163208938'),
    osmData: true,
  },
  {
    "slug": "pet-circle-veterinary-clinic-store-jinnah-cooperative-housing-society-",
    "name": "Pet Circle veterinary Clinic & Store",
    "area": "Jinnah Cooperative Housing Society",
    "address": "Shop#2, Family Heaven, Block 03, Near Dr.Essa Laboratory Shaheed-e-Millat Road, 03 Block, P.E.C.H.S.,, Jinnah Cooperative Housing Society, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.060937,
        24.881812
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12273093150'),
    osmData: true,
  },
  {
    "slug": "pets-paw-the-animal-hospital-khandu-goth-karachi",
    "name": "Pets Paw The Animal Hospital",
    "area": "Khandu Goth",
    "address": "Pets Paw The Animal Hospital, Times Residancy, North, Block-B Block B Nazimabad, Khandu Goth, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.035492,
        24.928469
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12198340645'),
    osmData: true,
  },
  {
    "slug": "the-elixir-pet-care-khandu-goth-karachi",
    "name": "The Elixir Pet Care",
    "area": "Khandu Goth",
    "address": "Sir Syed Ahmed Rd, Block G North Nazimabad Town,, Khandu Goth, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.048467,
        24.933818
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12165279151'),
    osmData: true,
  },
  {
    "slug": "tabanis-diagnostic-medical-center-lower-gizri-karachi",
    "name": "Tabanis' Diagnostic & Medical Center",
    "area": "Lower Gizri",
    "address": "10th Gizri Street, Lower Gizri, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.047512,
        24.82317
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163055393'),
    osmData: true,
  },
  {
    "slug": "ak-rajput-vet-pets-clinic-moosa-colony-karachi",
    "name": "AK.RAJPUT VET & PETS CLINIC",
    "area": "Moosa Colony",
    "address": "W2CW+RX2 e-Humayun, Shahrah-e-Pakistan, Federal B Area Musa Colony Gulberg Town, Moosa Colony, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.04772,
        24.922196
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12211983440'),
    osmData: true,
  },
  {
    "slug": "vetcare-services-north-karachi-sector-7-d-2-karachi",
    "name": "Vetcare services",
    "area": "North Karachi Sector 7 D-2",
    "address": "Shahrah Noor Jahan, North Karachi Sector 7 D-2, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.050434,
        24.966811
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163208941'),
    osmData: true,
  },
  {
    "slug": "dr-kaleem-rajputana-vets-and-pets-hospital-samanabad-karachi",
    "name": "Dr Kaleem Rajputana Vets and Pets Hospital",
    "area": "Samanabad",
    "address": "block 18 Street Karachi, behind Cafe Piyala Hotel Al Sher Banquet Hall, Federal B Area Block 18 Gulberg Town, Karachi, Karachi City, Sindh, Pakistan, Samanabad, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.068061,
        24.945357
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12124330210'),
    osmData: true,
  },
  {
    "slug": "dr-mohib-animal-hospital-home-service-karachi-samanabad-karachi",
    "name": "Dr Mohib animal hospital home service Karachi",
    "area": "Samanabad",
    "address": "Gulberg Cafe piayala, Federal B Area Block 12 Gulberg Town, Samanabad, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.06805,
        24.944654
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12183374056'),
    osmData: true,
  },
  {
    "slug": "healthy-pets-clinic-samanabad-karachi",
    "name": "Healthy Pets Clinic",
    "area": "Samanabad",
    "address": "near Landi Kotal Chowrangi Roundabout, Block 5 Gulberg Town, Samanabad, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.05667,
        24.935734
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12204779079'),
    osmData: true,
  },
  {
    "slug": "stress-free-vet-care-sector-11-c-karachi",
    "name": "Stress Free Vet Care",
    "area": "Sector 11-C",
    "address": "Shahrah Sher Shah Suri, Sector 11-C, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.062202,
        24.961284
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163208939'),
    osmData: true,
  },
  {
    "slug": "first-aid-animal-hospital-shah-rasool-karachi",
    "name": "First Aid Animal Hospital",
    "area": "Shah Rasool",
    "address": "Khayaban e Badar, Shah Rasool, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.046467,
        24.797273
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163055392'),
    osmData: true,
  },
  {
    "slug": "wahaj-memorial-hospital-yasinabad-karachi",
    "name": "Wahaj Memorial Hospital",
    "area": "Yasinabad",
    "address": "W3CC+9MX, Federal B Area Yaseenabad,, Yasinabad, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.071846,
        24.921187
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12133399198'),
    osmData: true,
  },
  {
    "slug": "paws-tails-zamzama-zamzama-karachi",
    "name": "Paws & Tails- Zamzama",
    "area": "Zamzama",
    "address": "3rd Commercial Lane, Zamzama, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.042335,
        24.81716
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163055394'),
    osmData: true,
  },
  {
    "slug": "animal-care-centre-zulfiqar-al-murtaza-commercial-area-dha-karachi",
    "name": "Animal Care Centre",
    "area": "Zulfiqar  Al Murtaza Commercial Area DHA",
    "address": "Nishat Lane 2, Zulfiqar  Al Murtaza Commercial Area DHA, Karachi",
    "city": "Karachi",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.069711,
        24.800508
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/5163055391'),
    osmData: true,
  },
  {
    "slug": "civil-veterinary-hospital-lodhran",
    "name": "Civil Veterinary Hospital",
    "area": "Lodhran",
    "address": "Lodhran (street address not listed on OpenStreetMap)",
    "city": "Lodhran",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.632016,
        29.541434
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('node/4075846905'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-nowshera",
    "name": "Veterinary Hospital",
    "area": "Nowshera",
    "address": "Nowshera (street address not listed on OpenStreetMap)",
    "city": "Nowshera",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        71.976538,
        34.010618
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/4273587291'),
    osmData: true,
  },
  {
    "slug": "civil-veterinary-dispensary-okara",
    "name": "Civil Veterinary Dispensary",
    "area": "Okara",
    "address": "Ravi Road, Okara",
    "city": "Okara",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        73.285393,
        30.895162
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('node/5295119855'),
    osmData: true,
  },
  {
    "slug": "civil-veterinary-center-khomasa-parachinar",
    "name": "Civil Veterinary Center Khomasa",
    "area": "Parachinar",
    "address": "Parachinar (street address not listed on OpenStreetMap)",
    "city": "Parachinar",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        70.203048,
        33.894671
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('way/1218996830'),
    osmData: true,
  },
  {
    "slug": "civil-veterinary-hospital-pasrur",
    "name": "Civil Veterinary Hospital",
    "area": "Pasrur",
    "address": "Pasrur (street address not listed on OpenStreetMap)",
    "city": "Pasrur",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        74.699681,
        32.342694
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "Government veterinary hospital (livestock department): call to check whether they see pets.",
    source: osm('way/1565162494'),
    osmData: true,
  },
  {
    "slug": "veterinary-ghora-hospital-quetta-quetta-city-area-quetta",
    "name": "Veterinary (Ghora Hospital) Quetta",
    "area": "Quetta City Area",
    "address": "Mechongy Road, Quetta City Area, Quetta",
    "city": "Quetta",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        67.014368,
        30.186266
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/12677480968'),
    osmData: true,
  },
  {
    "slug": "veterinary-hospital-torkhow-molkhow",
    "name": "Veterinary Hospital",
    "area": "Torkhow-Molkhow",
    "address": "Torkhow-Molkhow (street address not listed on OpenStreetMap)",
    "city": "Torkhow-Molkhow",
    "phones": [],
    "timings": "",
    "open24h": false,
    "services": [],
    "location": {
      "type": "Point",
      "coordinates": [
        72.405883,
        36.43417
      ]
    },
    "locationPrecision": "exact",
    "verified": false,
    "lastChecked": null,
    "notes": "",
    source: osm('node/4019881846'),
    osmData: true,
  },
];
