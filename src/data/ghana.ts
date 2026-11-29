/* Ghana geography used by forms, maps and the mock-data generator. Coordinates are approximate town centres. */

export const REGIONS: Record<string, string[]> = {
  'Greater Accra': [
    'Accra Metropolitan',
    'La Nkwantanang-Madina',
    'Tema Metropolitan',
    'Okaikwei North',
    'Ablekuma Central',
    'Ledzokuku',
    'Adentan',
    'Ga East',
  ],
  Ashanti: ['Kumasi Metropolitan', 'Ejisu Municipal', 'Obuasi Municipal', 'Asokwa', 'Oforikrom'],
  Northern: ['Tamale Metropolitan', 'Savelugu', 'Sagnarigu', 'Yendi'],
  'Upper East': ['Bolgatanga Municipal', 'Bawku Municipal', 'Navrongo (Kassena-Nankana)'],
  'Upper West': ['Wa Municipal', 'Lawra', 'Jirapa'],
  Central: ['Cape Coast Metropolitan', 'Awutu Senya East', 'Mfantseman', 'Komenda-Edina-Eguafo-Abirem'],
  Western: ['Sekondi-Takoradi Metropolitan', 'Tarkwa-Nsuaem', 'Ahanta West'],
  'Western North': ['Sefwi Wiawso', 'Bibiani-Anhwiaso-Bekwai'],
  Eastern: ['New-Juaben South', 'Akuapem North', 'Nsawam-Adoagyiri'],
  Volta: ['Ho Municipal', 'Keta Municipal', 'Hohoe Municipal'],
  Oti: ['Krachi East', 'Nkwanta South'],
  Bono: ['Sunyani Municipal', 'Berekum East', 'Dormaa Central'],
  'Bono East': ['Techiman Municipal', 'Kintampo North'],
  Ahafo: ['Asunafo North', 'Tano South'],
  Savannah: ['West Gonja', 'East Gonja'],
  'North East': ['East Mamprusi', 'West Mamprusi'],
};

export const REGION_NAMES = Object.keys(REGIONS);

export interface Town {
  name: string;
  region: string;
  district: string;
  lat: number;
  lng: number;
  landmarks: string[];
}

export const TOWNS: Town[] = [
  { name: 'Accra Central', region: 'Greater Accra', district: 'Accra Metropolitan', lat: 5.5502, lng: -0.2039, landmarks: ['Makola Market', 'Kwame Nkrumah Circle', 'Independence Avenue', 'Rawlings Park'] },
  { name: 'Osu', region: 'Greater Accra', district: 'Accra Metropolitan', lat: 5.5571, lng: -0.1818, landmarks: ['Oxford Street', 'Danquah Circle', 'Osu Castle Road'] },
  { name: 'Madina', region: 'Greater Accra', district: 'La Nkwantanang-Madina', lat: 5.673, lng: -0.166, landmarks: ['Madina Market', 'Zongo Junction', 'Atomic Junction'] },
  { name: 'Tema', region: 'Greater Accra', district: 'Tema Metropolitan', lat: 5.6698, lng: -0.0166, landmarks: ['Tema Motorway Roundabout', 'Community 1 Market', 'Tema Harbour Road'] },
  { name: 'Achimota', region: 'Greater Accra', district: 'Okaikwei North', lat: 5.614, lng: -0.229, landmarks: ['Achimota Mall', 'Achimota Forest entrance', 'Neoplan Station'] },
  { name: 'Kaneshie', region: 'Greater Accra', district: 'Ablekuma Central', lat: 5.565, lng: -0.238, landmarks: ['Kaneshie Market', 'Kaneshie First Light', 'Mortuary Road'] },
  { name: 'Teshie', region: 'Greater Accra', district: 'Ledzokuku', lat: 5.583, lng: -0.105, landmarks: ['Teshie-Nungua Road', 'Spintex Road', 'Lascala Junction'] },
  { name: 'Adenta', region: 'Greater Accra', district: 'Adentan', lat: 5.708, lng: -0.164, landmarks: ['Adenta Barrier', 'SDA Junction', 'Housing Down'] },
  { name: 'Dome', region: 'Greater Accra', district: 'Ga East', lat: 5.65, lng: -0.235, landmarks: ['Dome Market', 'Dome Pillar 2', 'Kwabenya Road'] },
  { name: 'Kasoa', region: 'Central', district: 'Awutu Senya East', lat: 5.534, lng: -0.417, landmarks: ['Kasoa Toll Booth', 'Kasoa Market', 'Old Barrier'] },
  { name: 'Cape Coast', region: 'Central', district: 'Cape Coast Metropolitan', lat: 5.1053, lng: -1.2466, landmarks: ['Kotokuraba Market', 'Pedu Junction', 'Abura Roundabout'] },
  { name: 'Kumasi', region: 'Ashanti', district: 'Kumasi Metropolitan', lat: 6.6885, lng: -1.6244, landmarks: ['Kejetia Market', 'Adum', 'Asafo Interchange', 'Suame Roundabout'] },
  { name: 'Ejisu', region: 'Ashanti', district: 'Ejisu Municipal', lat: 6.729, lng: -1.465, landmarks: ['Ejisu Market', 'Ejisu-Besease Road'] },
  { name: 'Obuasi', region: 'Ashanti', district: 'Obuasi Municipal', lat: 6.202, lng: -1.666, landmarks: ['Obuasi Central Market', 'Tutuka Junction'] },
  { name: 'Tamale', region: 'Northern', district: 'Tamale Metropolitan', lat: 9.4008, lng: -0.8393, landmarks: ['Tamale Central Market', 'Lamashegu', 'Jubilee Park'] },
  { name: 'Savelugu', region: 'Northern', district: 'Savelugu', lat: 9.624, lng: -0.825, landmarks: ['Savelugu Market', 'Tamale-Bolga Highway'] },
  { name: 'Bolgatanga', region: 'Upper East', district: 'Bolgatanga Municipal', lat: 10.7856, lng: -0.8514, landmarks: ['Bolgatanga Market', 'Zuarungu Road', 'Sherigu Junction'] },
  { name: 'Ho', region: 'Volta', district: 'Ho Municipal', lat: 6.6008, lng: 0.4713, landmarks: ['Ho Central Market', 'Civic Centre', 'Bankoe'] },
  { name: 'Sunyani', region: 'Bono', district: 'Sunyani Municipal', lat: 7.3349, lng: -2.3123, landmarks: ['Sunyani Central Market', 'Coronation Park', 'Abesim'] },
  { name: 'Takoradi', region: 'Western', district: 'Sekondi-Takoradi Metropolitan', lat: 4.8845, lng: -1.7554, landmarks: ['Market Circle', 'Takoradi Harbour', 'Anaji'] },
  { name: 'Koforidua', region: 'Eastern', district: 'New-Juaben South', lat: 6.094, lng: -0.259, landmarks: ['Koforidua Central Market', 'Jackson Park'] },
];

export const GHANA_CENTER: [number, number] = [7.95, -1.03];
export const ACCRA_CENTER: [number, number] = [5.6, -0.19];

/** Region centroids for map framing when no town matches. */
export const REGION_CENTERS: Record<string, [number, number]> = {
  'Greater Accra': [5.62, -0.17],
  Ashanti: [6.7, -1.62],
  Northern: [9.4, -0.85],
  'Upper East': [10.78, -0.85],
  'Upper West': [10.06, -2.5],
  Central: [5.35, -1.0],
  Western: [5.0, -1.9],
  'Western North': [6.2, -2.5],
  Eastern: [6.25, -0.45],
  Volta: [6.6, 0.47],
  Oti: [7.8, 0.3],
  Bono: [7.4, -2.3],
  'Bono East': [7.6, -1.9],
  Ahafo: [7.0, -2.4],
  Savannah: [9.1, -1.8],
  'North East': [10.5, -0.4],
};

export function nearestTown(lat: number, lng: number): Town {
  let best = TOWNS[0];
  let bestD = Infinity;
  for (const t of TOWNS) {
    const d = (t.lat - lat) ** 2 + (t.lng - lng) ** 2;
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/** Rough bounding box for Ghana, used to sanity-check coordinates entered by hand. */
export function isInsideGhana(lat: number, lng: number) {
  return lat >= 4.5 && lat <= 11.25 && lng >= -3.35 && lng <= 1.3;
}
