export type DirectoryCategory =
  | 'beach-island'
  | 'dive-marine'
  | 'port-transit'
  | 'heritage-culture';

export interface LocalDirectoryEntry {
  id: string;
  source: 'first-party-directory';
  title: string;
  barangay: string;
  category: DirectoryCategory;
  categoryLabel: string;
  coordinates: { lat: number; lng: number };
  summary: string;
  travelAccess: string;
  bestWindow: string;
  environmentalNote: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface DaanbantayanZone {
  id: string;
  label: string;
  barangay: string;
  center: { lat: number; lng: number };
  zoom: number;
  searchRadiusMeters: number;
}

/**
 * Geographic anchor constants for Daanbantayan, Cebu (Northern Cebu & Offshore Islands)
 */
export const DAANBANTAYAN_POBLACION = {
  lat: 11.2535,
  lng: 124.0016,
} as const;

export const DAANBANTAYAN_OVERVIEW_CENTER = {
  lat: 11.298,
  lng: 124.052,
} as const;

export const DAANBANTAYAN_BIAS_CIRCLE = {
  center: { lat: 11.315, lng: 124.055 },
  radius: 26000, // 26 km covers Poblacion, Tapilon, Maya, Malapascua, Chocolate Island, and Carnaza
} as const;

export const DAANBANTAYAN_STRICT_BOUNDS: google.maps.LatLngBoundsLiteral = {
  north: 11.555,
  south: 11.145,
  east: 124.225,
  west: 123.875,
};

export const DAANBANTAYAN_ZONES: DaanbantayanZone[] = [
  {
    id: 'overview',
    label: 'All Municipality',
    barangay: 'Daanbantayan',
    center: DAANBANTAYAN_OVERVIEW_CENTER,
    zoom: 12,
    searchRadiusMeters: 22000,
  },
  {
    id: 'malapascua',
    label: 'Malapascua',
    barangay: 'Brgy. Logon',
    center: { lat: 11.3342, lng: 124.1155 },
    zoom: 15,
    searchRadiusMeters: 3500,
  },
  {
    id: 'maya-port',
    label: 'Maya Port',
    barangay: 'Brgy. Maya',
    center: { lat: 11.2756, lng: 124.0604 },
    zoom: 15,
    searchRadiusMeters: 3500,
  },
  {
    id: 'poblacion',
    label: 'Poblacion',
    barangay: 'Brgy. Poblacion',
    center: { lat: 11.2535, lng: 124.0016 },
    zoom: 15,
    searchRadiusMeters: 4000,
  },
  {
    id: 'carnaza',
    label: 'Carnaza Island',
    barangay: 'Brgy. Carnaza',
    center: { lat: 11.5112, lng: 124.1225 },
    zoom: 14,
    searchRadiusMeters: 4500,
  },
  {
    id: 'kandaya-bagay',
    label: 'Agujo & Bagay',
    barangay: 'Brgy. Agujo / Bagay',
    center: { lat: 11.2175, lng: 123.979 },
    zoom: 14,
    searchRadiusMeters: 5000,
  },
];

/**
 * First-party unindexed local tourism directory records for Daanbantayan, Cebu.
 * Maintained strictly separate from Google Maps Platform Place objects and attributes.
 */
export const DAANBANTAYAN_LOCAL_DIRECTORY: LocalDirectoryEntry[] = [
  {
    id: 'local-bounty-beach-logon',
    source: 'first-party-directory',
    title: 'Bounty Beach Landing & Shore Path',
    barangay: 'Barangay Logon, Malapascua Island',
    category: 'beach-island',
    categoryLabel: 'Beach & Island',
    coordinates: { lat: 11.3318, lng: 124.1157 },
    summary:
      'Main southern white-sand crescent of Malapascua Island where passenger pumpboats land from Maya Port. Pedestrian sand footpaths connect dive centers, beachfront eateries, and coastal trails northward to Langob Beach.',
    travelAccess: '30–40 min public outrigger boat from Maya Port (small transfer dinghy at low tide).',
    bestWindow: '06:00–09:30 for calm turquoise shallows; 17:00–18:15 for sunset walks',
    environmentalNote: 'Municipal tourism & marine sanctuary fee collected at Barangay Logon visitor desk.',
    imageUrl: '/src/assets/images/daanbantayan_malapascua_coast_1797476203699.jpg',
    imageCaption: 'Bounty Beach shoreline, Barangay Logon',
  },
  {
    id: 'local-maya-port-pier',
    source: 'first-party-directory',
    title: 'Maya Port Public Pumpboat Terminal',
    barangay: 'Barangay Maya',
    category: 'port-transit',
    categoryLabel: 'Port & Transit',
    coordinates: { lat: 11.2756, lng: 124.0604 },
    summary:
      'Primary maritime gateway at the northern tip of mainland Cebu serving scheduled crossings to Malapascua Island and private charters to Carnaza and Kalanggaman.',
    travelAccess: 'Ceres North Bus Terminal (Cebu City) via Maya route (~3.5 to 4.5 hours north).',
    bestWindow: '06:00–16:30 regular boat dispatch; arrive before 15:00 for public ferries',
    environmentalNote: 'Manifest registration and coast guard clearance required prior to boarding.',
    imageUrl: '/src/assets/images/daanbantayan_maya_port_1797476204421.jpg',
    imageCaption: 'Maya Port outrigger terminal, northern mainland',
  },
  {
    id: 'local-carnaza-twin-coves',
    source: 'first-party-directory',
    title: 'Carnaza Island Eco-Trail & Twin Coves',
    barangay: 'Barangay Carnaza',
    category: 'beach-island',
    categoryLabel: 'Beach & Island',
    coordinates: { lat: 11.5112, lng: 124.1225 },
    summary:
      'Turtle-shaped northernmost barangay island of Cebu known for sculpted limestone coves, Skull Cove tidal arches, and hilltop views toward Masbate and Leyte.',
    travelAccess: '1.5 to 2 hour boat crossing from Tapilon Port or Maya Port depending on sea swell.',
    bestWindow: 'March–June dry amihan/habagat transition; 07:00–14:00 sea crossings',
    environmentalNote: 'Limited grid electricity; bring reef-safe sun protection and pack out all plastics.',
    imageUrl: '/src/assets/images/daanbantayan_carnaza_lagoon_1797476203189.jpg',
    imageCaption: 'Limestone headland and quiet cove, Carnaza Island',
  },
  {
    id: 'local-santa-rosa-parish',
    source: 'first-party-directory',
    title: 'Santa Rosa de Lima Heritage Plaza',
    barangay: 'Barangay Poblacion',
    category: 'heritage-culture',
    categoryLabel: 'Heritage & Culture',
    coordinates: { lat: 11.2535, lng: 124.0016 },
    summary:
      'Historic coral-stone parish church and civic town square at the heart of Daanbantayan Poblacion, anchoring the annual Haladaya Festival every August.',
    travelAccess: 'Located along the Daanbantayan National Highway, 15 minutes west of Maya Port.',
    bestWindow: '07:00–11:00 or 16:00–18:00 for golden light on the coral-stone facade',
    environmentalNote: 'Active place of worship; observe quiet attire inside the nave.',
    imageUrl: '/src/assets/images/daanbantayan_santa_rosa_church_1797476203592.jpg',
    imageCaption: 'Coral-stone facade and plaza, Poblacion',
  },
  {
    id: 'local-monad-shoal-buoy',
    source: 'first-party-directory',
    title: 'Monad Shoal Pelagic Sanctuary Zone',
    barangay: 'Offshore Barangay Logon',
    category: 'dive-marine',
    categoryLabel: 'Dive & Marine',
    coordinates: { lat: 11.3075, lng: 124.1912 },
    summary:
      'Submerged limestone plateau rising from 200m depths to ~20m, famous worldwide for early-morning pelagic thresher shark cleaning stations along the drop-off.',
    travelAccess: '25–35 min dive boat east of Malapascua via accredited local dive operators.',
    bestWindow: '05:00–07:30 dawn dive departures; calmest visibility April–July',
    environmentalNote: 'No flash photography, no touching reef, and strict 3m minimum distance from sharks.',
    imageUrl: '/src/assets/images/daanbantayan_monad_reef_1797476204231.jpg',
    imageCaption: 'Submerged reef drop-off near Monad Shoal',
  },
  {
    id: 'local-tapilon-port',
    source: 'first-party-directory',
    title: 'Tapilon Boat Landing & Northern Pier',
    barangay: 'Barangay Tapilon',
    category: 'port-transit',
    categoryLabel: 'Port & Transit',
    coordinates: { lat: 11.2815, lng: 124.0352 },
    summary:
      'Traditional community wharf west of Maya used by local fishing vessels and scheduled supply boats bound for Carnaza Island.',
    travelAccess: '10 min tricycle ride north of Poblacion via Tapilon coastal road.',
    bestWindow: '06:00–10:00 morning fish landing and island boat departures',
    environmentalNote: 'Verify tide height with boatmen before chartering during low spring tides.',
  },
  {
    id: 'local-bagay-mangrove',
    source: 'first-party-directory',
    title: 'Agujo–Bagay Coastal Sunset Stretch',
    barangay: 'Barangay Bagay & Agujo',
    category: 'beach-island',
    categoryLabel: 'Beach & Island',
    coordinates: { lat: 11.2018, lng: 123.9721 },
    summary:
      'Sheltered western shoreline facing the Tañon Strait and Bantayan Island horizon, known for quiet palm coves, mangrove fringes, and calm afternoon swimming.',
    travelAccess: '15–20 min southbound along Cebu North Hagnaya Wharf Road from Poblacion.',
    bestWindow: '16:30–18:00 west-facing sunset over Bantayan Strait',
    environmentalNote: 'Respect mangrove rehabilitation stakes along the tidal flats.',
  },
];
