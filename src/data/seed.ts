/*
 * Deterministic demonstration data. Every role reads these same records.
 * All names, phone numbers, emails and incidents are fictional.
 * Timestamps are generated relative to the moment the demo data is created or reset.
 */
import { DEFAULT_CATEGORIES } from '@/config/categories';
import { DEFAULT_ORG_ROLE_PERMISSIONS } from '@/config/roles';
import { TOWNS, type Town } from '@/data/ghana';
import { routeIncident } from '@/services/routing';
import { routeToBranch, rootOf } from '@/services/hierarchy';
import { buildHierarchy, findBranch } from '@/data/hierarchy';
import { STATUS_LABELS } from '@/lib/utils';
import type {
  ActivityLog,
  Announcement,
  OrgBranch,
  AppNotification,
  Broadcast,
  CategoryConfig,
  CategoryId,
  CommandScope,
  CoordinationStatus,
  Draft,
  EscalationLevel,
  Evidence,
  Incident,
  IncidentStatus,
  Integration,
  InternalNote,
  Invitation,
  Organisation,
  OrgRoleKey,
  OrgSettings,
  OutboxItem,
  Personnel,
  Preferences,
  PublicUser,
  ResponseUnit,
  SecuritySettings,
  Severity,
  SituationReport,
  SystemSettings,
  Thread,
  TimelineEvent,
  UnitStatus,
} from '@/types';
import type { Permission } from '@/config/roles';

export const DEMO_IDS = {
  public: 'u-001',
  personnel: 'p-001',
  org_admin: 'p-002',
  command: 'p-090',
  super_admin: 'sa-001',
} as const;

export const DEMO_ORG_ID = 'o-fire-ga';

/**
 * Personnel identities the demo switcher can act as. Each sits at a different level of a
 * different organisation, so visibility rules can be compared side by side.
 */
export const DEMO_PERSONNEL_IDENTITIES = [
  { id: DEMO_IDS.personnel, scope: 'Regional command' },
  { id: 'p-esi', scope: 'Station' },
  { id: 'p-kwesi', scope: 'District' },
  { id: 'p-ayamga', scope: 'Station' },
  { id: 'p-ebo', scope: 'National headquarters' },
] as const;
export const COMMAND_ORG_ID = 'o-coord-ga';

export const SUPER_ADMIN_PROFILE = {
  id: DEMO_IDS.super_admin,
  name: 'Efua Sarpong',
  email: 'efua.sarpong@alertbridge-demo.example',
  phone: '+233 30 555 0100',
  title: 'Platform Administrator',
};

/* ---------------- deterministic random ---------------- */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- static reference records ---------------- */

function buildOrganisations(now: number): Organisation[] {
  const ago = (d: number) => new Date(now - d * 86400000).toISOString();
  const base = (o: Omit<Organisation, 'createdAt' | 'status'> & Partial<Pick<Organisation, 'status' | 'createdAt'>>): Organisation => ({
    status: 'approved',
    createdAt: ago(320),
    ...o,
  });
  return [
    base({ id: 'o-fire-ga', name: 'Greater Accra Fire Command', shortName: 'GA Fire', parent: 'Ghana National Fire Service (proposed participant)', type: 'fire', description: 'Demonstration fire and rescue command covering the Greater Accra Region. Handles fires, rescues at road accidents, flooding and structural collapse.', scope: 'regional', regions: ['Greater Accra'], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo HQ, Ring Road Central, Accra', phone: '+233 30 555 0141', email: 'ga-fire@alertbridge-demo.example', head: 'ACFO Nana Agyeman' }),
    base({ id: 'o-fire-as', name: 'Ashanti Fire Command', shortName: 'Ashanti Fire', parent: 'Ghana National Fire Service (proposed participant)', type: 'fire', description: 'Demonstration fire and rescue command for the Ashanti Region.', scope: 'regional', regions: ['Ashanti'], region: 'Ashanti', district: 'Kumasi Metropolitan', address: 'Demo station, Adum, Kumasi', phone: '+233 32 555 0142', email: 'ashanti-fire@alertbridge-demo.example', head: 'DCFO Kwabena Adjei' }),
    base({ id: 'o-fire-no', name: 'Northern Fire Command', shortName: 'Northern Fire', parent: 'Ghana National Fire Service (proposed participant)', type: 'fire', description: 'Demonstration fire and rescue command for the Northern Region.', scope: 'regional', regions: ['Northern', 'Upper East', 'North East', 'Savannah'], region: 'Northern', district: 'Tamale Metropolitan', address: 'Demo station, Tamale', phone: '+233 37 555 0143', email: 'northern-fire@alertbridge-demo.example', head: 'DCFO Abdul-Rahman Iddrisu' }),
    base({ id: 'o-fire-hq', name: 'Fire Service National Operations (Demo)', shortName: 'Fire HQ', parent: 'Ghana National Fire Service (proposed participant)', type: 'fire', description: 'National demonstration fallback for regions without a regional fire command on the platform.', scope: 'national', regions: [], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo national office, Accra', phone: '+233 30 555 0140', email: 'fire-hq@alertbridge-demo.example', head: 'CFO Samuel Larbi' }),

    base({ id: 'o-pol-ga', name: 'Greater Accra Police Command', shortName: 'GA Police', parent: 'Ghana Police Service (proposed participant)', type: 'police', description: 'Demonstration police command for crime, security, road traffic and missing persons in Greater Accra.', scope: 'regional', regions: ['Greater Accra'], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo command, Accra', phone: '+233 30 555 0151', email: 'ga-police@alertbridge-demo.example', head: 'COP Richard Ofosu' }),
    base({ id: 'o-pol-as', name: 'Ashanti Police Command', shortName: 'Ashanti Police', parent: 'Ghana Police Service (proposed participant)', type: 'police', description: 'Demonstration police command for the Ashanti Region.', scope: 'regional', regions: ['Ashanti'], region: 'Ashanti', district: 'Kumasi Metropolitan', address: 'Demo command, Kumasi', phone: '+233 32 555 0152', email: 'ashanti-police@alertbridge-demo.example', head: 'DCOP Patience Adomako' }),
    base({ id: 'o-pol-no', name: 'Northern Police Command', shortName: 'Northern Police', parent: 'Ghana Police Service (proposed participant)', type: 'police', description: 'Demonstration police command for the northern regions.', scope: 'regional', regions: ['Northern', 'Upper East', 'North East', 'Savannah'], region: 'Northern', district: 'Tamale Metropolitan', address: 'Demo command, Tamale', phone: '+233 37 555 0153', email: 'northern-police@alertbridge-demo.example', head: 'DCOP Mohammed Sulemana' }),
    base({ id: 'o-pol-hq', name: 'Police National Operations (Demo)', shortName: 'Police HQ', parent: 'Ghana Police Service (proposed participant)', type: 'police', description: 'National demonstration fallback for police incidents.', scope: 'national', regions: [], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo national office, Accra', phone: '+233 30 555 0150', email: 'police-hq@alertbridge-demo.example', head: 'COP Ebenezer Mensah' }),

    base({ id: 'o-amb-ga', name: 'Greater Accra Ambulance Zone', shortName: 'GA Ambulance', parent: 'National Ambulance Service (proposed participant)', type: 'ambulance', description: 'Demonstration emergency medical response zone for Greater Accra.', scope: 'regional', regions: ['Greater Accra'], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo base, Ridge, Accra', phone: '+233 30 555 0161', email: 'ga-ambulance@alertbridge-demo.example', head: 'Dr. Comfort Nartey' }),
    base({ id: 'o-amb-as', name: 'Ashanti Ambulance Zone', shortName: 'Ashanti Ambulance', parent: 'National Ambulance Service (proposed participant)', type: 'ambulance', description: 'Demonstration emergency medical response zone for Ashanti.', scope: 'regional', regions: ['Ashanti'], region: 'Ashanti', district: 'Kumasi Metropolitan', address: 'Demo base, Kumasi', phone: '+233 32 555 0162', email: 'ashanti-ambulance@alertbridge-demo.example', head: 'Isaac Ankrah' }),
    base({ id: 'o-amb-no', name: 'Northern Ambulance Zone', shortName: 'Northern Ambulance', parent: 'National Ambulance Service (proposed participant)', type: 'ambulance', description: 'Demonstration emergency medical response zone for the northern regions.', scope: 'regional', regions: ['Northern', 'Upper East', 'North East', 'Savannah'], region: 'Northern', district: 'Tamale Metropolitan', address: 'Demo base, Tamale', phone: '+233 37 555 0163', email: 'northern-ambulance@alertbridge-demo.example', head: 'Fatima Alhassan' }),
    base({ id: 'o-amb-hq', name: 'Ambulance National Operations (Demo)', shortName: 'Ambulance HQ', parent: 'National Ambulance Service (proposed participant)', type: 'ambulance', description: 'National demonstration fallback for medical emergencies.', scope: 'national', regions: [], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo national office, Accra', phone: '+233 30 555 0160', email: 'ambulance-hq@alertbridge-demo.example', head: 'Dr. Daniel Tetteh' }),

    base({ id: 'o-dis', name: 'Disaster Response Coordination (Demo)', shortName: 'Disaster Response', parent: 'National Disaster Management Organisation (proposed participant)', type: 'disaster', description: 'Demonstration disaster-management organisation for flooding, collapse and other large-scale events.', scope: 'national', regions: [], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo office, Accra', phone: '+233 30 555 0171', email: 'disaster@alertbridge-demo.example', head: 'Priscilla Asamoah' }),
    base({ id: 'o-mil', name: 'Armed Forces Disaster Support (Demo)', shortName: 'Armed Forces Support', parent: 'Ghana Armed Forces (proposed participant)', type: 'military', description: 'Demonstration military support capability for major disasters and search-and-rescue.', scope: 'national', regions: [], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo liaison office, Accra', phone: '+233 30 555 0181', email: 'af-support@alertbridge-demo.example', head: 'Col. Kojo Antwi' }),
    base({ id: 'o-gis', name: 'Immigration Liaison Desk (Demo)', shortName: 'Immigration Desk', parent: 'Ghana Immigration Service (proposed participant)', type: 'immigration', description: 'Demonstration liaison for cross-border missing-person and trafficking concerns.', scope: 'national', regions: [], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo liaison office, Accra', phone: '+233 30 555 0191', email: 'immigration@alertbridge-demo.example', head: 'Joyce Annan' }),
    base({ id: COMMAND_ORG_ID, name: 'Southern Emergency Coordination Centre', shortName: 'Southern ECC', parent: 'Alert Bridge demonstration command centre', type: 'coordination', description: 'Demonstration multi-agency coordination centre with operational scope over Greater Accra and Central regions.', scope: 'regional', regions: ['Greater Accra', 'Central'], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'Demo coordination centre, Accra', phone: '+233 30 555 0100', email: 'ecc@alertbridge-demo.example', head: 'Yaw Darko' }),

    base({ id: 'o-vol-cc', name: 'Cape Coast Community Rescue Volunteers', shortName: 'CC Volunteers', parent: 'Volunteer organisation (registration request)', type: 'volunteer', description: 'Community first-aid and beach rescue volunteers requesting to join the platform.', scope: 'regional', regions: ['Central'], region: 'Central', district: 'Cape Coast Metropolitan', address: 'Pedu, Cape Coast', phone: '+233 33 555 0201', email: 'ccvolunteers@alertbridge-demo.example', head: 'Fiifi Quansah', status: 'pending', createdAt: ago(3), requestNote: 'We operate two first-aid teams covering beaches and the Cape Coast–Elmina road.' }),
    base({ id: 'o-vol-ho', name: 'Volta Red Response Network', shortName: 'Volta Network', parent: 'Volunteer organisation (registration request)', type: 'volunteer', description: 'Volunteer network supporting flood response along the Volta basin.', scope: 'regional', regions: ['Volta'], region: 'Volta', district: 'Ho Municipal', address: 'Bankoe, Ho', phone: '+233 36 555 0202', email: 'voltanetwork@alertbridge-demo.example', head: 'Selorm Agbeko', status: 'pending', createdAt: ago(6), requestNote: 'Requesting access to receive flood reports for Ho and Keta municipalities.' }),
    base({ id: 'o-sec-x', name: 'QuickGuard Private Security Ltd', shortName: 'QuickGuard', parent: 'Private company (registration request)', type: 'volunteer', description: 'Private security company requesting access to incident data.', scope: 'regional', regions: ['Greater Accra'], region: 'Greater Accra', district: 'Accra Metropolitan', address: 'East Legon, Accra', phone: '+233 30 555 0203', email: 'ops@quickguard-demo.example', head: 'Daniel Owusu', status: 'rejected', createdAt: ago(40), requestNote: 'Rejected: private commercial entities are not eligible for public incident data in the demo policy.' }),
  ];
}

const FIRST = ['Kwame', 'Ama', 'Kofi', 'Akosua', 'Yaw', 'Efua', 'Kojo', 'Abena', 'Kwabena', 'Adwoa', 'Fiifi', 'Esi', 'Nana', 'Selorm', 'Delali', 'Mawuli', 'Abdul', 'Fatima', 'Mohammed', 'Zainab', 'Ayamga', 'Gifty', 'Richard', 'Ebenezer', 'Priscilla', 'Daniel', 'Comfort', 'Samuel', 'Patience', 'Isaac', 'Joyce', 'Kwesi', 'Afia', 'Yaa', 'Kobina', 'Araba', 'Edem', 'Elikem', 'Salifu', 'Rahinatu'];
const LAST = ['Mensah', 'Asante', 'Boateng', 'Owusu', 'Darko', 'Sarpong', 'Antwi', 'Ofori', 'Adjei', 'Amponsah', 'Quansah', 'Arthur', 'Agyeman', 'Agbeko', 'Kpodo', 'Tsikata', 'Iddrisu', 'Alhassan', 'Sulemana', 'Yakubu', 'Atia', 'Ofosu', 'Asamoah', 'Tetteh', 'Nartey', 'Larbi', 'Adomako', 'Ankrah', 'Annan', 'Appiah', 'Acheampong', 'Frimpong', 'Opoku', 'Gyamfi', 'Dery', 'Abubakar'];

const UNIT_TEMPLATES: Record<string, { type: string; names: string[]; prefix: string; crew: [number, number] }> = {
  fire: { type: 'Fire tender', names: ['Fire Tender 1', 'Fire Tender 2', 'Rescue Tender', 'Water Tanker', 'Hazmat Team', 'Fire Tender 3'], prefix: 'FT', crew: [5, 8] },
  police: { type: 'Patrol team', names: ['Patrol Team Alpha', 'Patrol Team Bravo', 'Rapid Response Unit', 'Motor Traffic Unit', 'Investigations Team'], prefix: 'PT', crew: [3, 6] },
  ambulance: { type: 'Ambulance', names: ['Ambulance A-11', 'Ambulance A-12', 'Ambulance A-14', 'Rapid Responder Bike', 'Ambulance A-17'], prefix: 'AM', crew: [2, 3] },
  disaster: { type: 'Rescue team', names: ['Search & Rescue Team 1', 'Relief Logistics Team', 'Flood Response Team'], prefix: 'DR', crew: [6, 12] },
  military: { type: 'Support squadron', names: ['Engineer Support Squadron', 'Air Support Liaison'], prefix: 'MS', crew: [10, 20] },
  immigration: { type: 'Liaison team', names: ['Border Liaison Team'], prefix: 'IL', crew: [2, 4] },
};

const TITLES: Record<string, string[]> = {
  fire: ['Station Officer', 'Sub Officer', 'Leading Firefighter', 'Firefighter', 'Divisional Officer'],
  police: ['Inspector', 'Sergeant', 'Corporal', 'Constable', 'Chief Inspector'],
  ambulance: ['Senior Paramedic', 'Paramedic', 'Emergency Medical Technician', 'Dispatch Officer'],
  disaster: ['Disaster Response Officer', 'Field Coordinator', 'Relief Officer'],
  military: ['Captain', 'Lieutenant', 'Staff Sergeant'],
  immigration: ['Assistant Superintendent', 'Immigration Officer'],
  coordination: ['Duty Coordinator', 'Operations Analyst', 'Watch Officer'],
};

/* ---------------- incident content ---------------- */

const CONTENT: Record<CategoryId, { title: string; desc: string }[]> = {
  road_accident: [
    { title: 'Trotro and private car collision', desc: 'A trotro and a saloon car collided near {landmark}. Several passengers have visible injuries and traffic is building up in both directions.' },
    { title: 'Motorbike rider knocked down', desc: 'A motorbike rider was struck by a vehicle at {landmark}. The rider is on the ground and bystanders are directing traffic.' },
    { title: 'Articulated truck overturned', desc: 'An articulated truck has overturned close to {landmark}, spilling part of its load across two lanes.' },
    { title: 'Multiple-vehicle crash on main road', desc: 'Three vehicles involved in a crash near {landmark}. One driver appears to be trapped behind the steering wheel.' },
    { title: 'Pedestrian struck at crossing', desc: 'A pedestrian was hit by a taxi while crossing at {landmark}. The driver has stopped and people are gathering.' },
  ],
  fire: [
    { title: 'Fire at market stalls', desc: 'Thick smoke and flames from a row of stalls at {landmark}. Traders are trying to remove goods and the fire is spreading.' },
    { title: 'Residential building on fire', desc: 'Flames visible from the upper floor of a two-storey house near {landmark}. Neighbours say a family may still be inside.' },
    { title: 'Vehicle fire at roadside', desc: 'A car caught fire at {landmark}. The driver escaped but the fire is close to a fuel kiosk.' },
    { title: 'Bush fire approaching homes', desc: 'Bush fire moving towards houses on the edge of the community near {landmark}. Strong wind is pushing it forward.' },
    { title: 'Electrical fire in office block', desc: 'Sparks and smoke reported from the electrical room of an office building at {landmark}. Staff have evacuated.' },
  ],
  medical: [
    { title: 'Elderly man collapsed', desc: 'An elderly man collapsed near {landmark} and is struggling to breathe. A nurse passing by is attending to him.' },
    { title: 'Woman in difficult labour', desc: 'A pregnant woman at {landmark} is in labour with heavy bleeding. Family has no transport to the hospital.' },
    { title: 'Child with severe allergic reaction', desc: 'A child at a school near {landmark} has a swollen face and difficulty breathing after eating.' },
    { title: 'Worker fell from scaffolding', desc: 'A construction worker fell from scaffolding at a site near {landmark}. He is conscious but cannot move his legs.' },
    { title: 'Suspected heart attack', desc: 'A middle-aged man has severe chest pain at {landmark} and is sweating heavily.' },
  ],
  crime: [
    { title: 'Armed robbery at shop', desc: 'Two men robbed a mobile money vendor near {landmark} and fled on a motorbike towards the main road.' },
    { title: 'Break-in at residence', desc: 'Neighbours heard glass breaking at a house near {landmark}. Owners are away and a light is moving inside.' },
    { title: 'Fight with injuries', desc: 'A fight broke out near {landmark}. One person has a head wound and the crowd is growing.' },
    { title: 'Suspicious vehicle near school', desc: 'An unmarked van has been parked near the school gate at {landmark} for hours. The occupants approached pupils.' },
  ],
  missing_person: [
    { title: 'Child missing after school', desc: 'A 9-year-old girl did not return home from school near {landmark}. She was last seen at the school gate.' },
    { title: 'Older adult with dementia missing', desc: 'A 76-year-old man with dementia left home near {landmark} this morning and has not been found.' },
    { title: 'Teenager missing for two days', desc: 'A 15-year-old boy has not been seen since leaving for the market at {landmark}.' },
  ],
  flooding: [
    { title: 'Flash flooding after heavy rain', desc: 'Water has risen above knee level on streets near {landmark}. Several homes are flooded and drains are overflowing.' },
    { title: 'Family trapped by rising water', desc: 'A family is on the roof of their house near {landmark} as flood water keeps rising.' },
    { title: 'Road washed out by flood', desc: 'Part of the road near {landmark} has been washed away. Vehicles are stuck on both sides.' },
  ],
  building_collapse: [
    { title: 'Partial building collapse', desc: 'Part of an uncompleted storey building collapsed near {landmark}. Workers may be trapped under rubble.' },
    { title: 'Wall collapse after heavy rain', desc: 'A compound wall collapsed onto the walkway near {landmark} after the rain. Two people are reported injured.' },
    { title: 'Market shed roof collapsed', desc: 'The roof of a market shed at {landmark} has caved in. Traders say someone may be under the debris.' },
  ],
  natural_disaster: [
    { title: 'Windstorm damage to roofs', desc: 'A strong windstorm ripped roofs off several houses near {landmark}. Power lines are down.' },
    { title: 'Landslide after rainfall', desc: 'A landslide has buried part of a road and two structures near {landmark}.' },
  ],
  other: [
    { title: 'Fallen power line on road', desc: 'A live power line has fallen across the road at {landmark}. Sparks are visible and people are walking close to it.' },
    { title: 'Gas leak smell in neighbourhood', desc: 'Strong smell of cooking gas around {landmark}. Residents suspect a leaking cylinder at a filling point.' },
    { title: 'Open manhole on busy street', desc: 'A large open manhole on the street at {landmark}. A child nearly fell in earlier today.' },
  ],
};

const EVIDENCE_IMAGES: Partial<Record<CategoryId, string[]>> = {
  fire: ['/images/hero-firefighters.jpg'],
  flooding: ['/images/flood-rescue.jpg'],
  natural_disaster: ['/images/rescue-workers.jpg'],
  medical: ['/images/ambulance-sagnarigu.jpg'],
  road_accident: ['/images/ambulance-clinic-ghana.jpg'],
};

/* ---------------- the generator ---------------- */

export interface DemoData {
  incidents: Incident[];
  organisations: Organisation[];
  personnel: Personnel[];
  units: ResponseUnit[];
  users: PublicUser[];
  notifications: AppNotification[];
  threads: Thread[];
  logs: ActivityLog[];
  invitations: Invitation[];
  categories: CategoryConfig[];
  integrations: Integration[];
  broadcasts: Broadcast[];
  sitreps: SituationReport[];
  drafts: Draft[];
  outbox: OutboxItem[];
  branches: OrgBranch[];
  announcements: Announcement[];
  refCounter: number;
  orgRolePermissions: Record<string, Record<OrgRoleKey, Permission[]>>;
  orgSettings: Record<string, OrgSettings>;
  preferences: Record<string, Preferences>;
  systemSettings: SystemSettings;
  securitySettings: SecuritySettings;
  commandScope: CommandScope;
  superAdmin: typeof SUPER_ADMIN_PROFILE;
  seededAt: string;
}

export const DEFAULT_PREFERENCES: Preferences = {
  notifications: { inApp: true, email: true, sms: false, statusUpdates: true, criticalOnly: false, digest: 'daily' },
  privacy: { shareLocation: true, showNameToResponders: true, allowFollowUpContact: true },
  account: { language: 'en', compactTables: false, landingPage: 'dashboard' },
};

export const DEFAULT_ORG_SETTINGS: OrgSettings = {
  autoAcceptRouting: true,
  requireSecondReview: false,
  notifyOnCritical: true,
  shiftPattern: '12h',
  publicUpdateTemplate: 'Your report is being handled by our team. We will post further updates here.',
};

export function generateDemoData(nowMs = Date.now()): DemoData {
  const rand = mulberry32(20261129);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const weighted = <T extends string>(w: Record<T, number>): T => {
    const entries = Object.entries(w) as [T, number][];
    const total = entries.reduce((s, [, v]) => s + v, 0);
    let r = rand() * total;
    for (const [k, v] of entries) {
      r -= v;
      if (r <= 0) return k;
    }
    return entries[0][0];
  };
  const iso = (ms: number) => new Date(ms).toISOString();
  const H = 3600000;
  const D = 24 * H;
  let seq = 0;
  const id = (p: string) => `${p}-${(++seq).toString(36).padStart(4, '0')}`;
  const personName = () => `${pick(FIRST)} ${pick(LAST)}`;
  const phone = () => `+233 ${pick(['20', '24', '26', '27', '50', '54', '55', '59'])} 555 ${String(between(1000, 9999))}`;
  const emailFor = (name: string, domain = 'example.com') => `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@${domain}`;

  const organisations = buildOrganisations(nowMs);
  const branches = buildHierarchy(organisations, nowMs);
  const branchNamed = (orgId: string, name: string) => findBranch(branches, orgId, name)?.id;
  const categories = DEFAULT_CATEGORIES.map((c) => ({ ...c, fields: c.fields.map((f) => ({ ...f })) }));

  /* ----- public users ----- */
  const users: PublicUser[] = [
    { id: DEMO_IDS.public, name: 'Ama Mensah', email: 'ama.mensah@example.com', phone: '+233 24 555 0123', region: 'Greater Accra', status: 'active', joinedAt: iso(nowMs - 210 * D), lastActive: iso(nowMs - 2 * H), verified: true },
  ];
  for (let i = 0; i < 46; i++) {
    const name = personName();
    const town = pick(TOWNS);
    users.push({
      id: `u-${String(i + 2).padStart(3, '0')}`,
      name,
      email: emailFor(name),
      phone: phone(),
      region: town.region,
      status: rand() < 0.06 ? 'suspended' : 'active',
      joinedAt: iso(nowMs - between(5, 400) * D),
      lastActive: iso(nowMs - between(1, 600) * H),
      verified: rand() > 0.2,
    });
  }

  /* ----- personnel ----- */
  const personnel: Personnel[] = [];
  const addPersonnel = (p: Partial<Personnel> & Pick<Personnel, 'orgId' | 'role'>) => {
    const org = organisations.find((o) => o.id === p.orgId)!;
    const name = p.name ?? personName();
    const rec: Personnel = {
      id: p.id ?? id('p'),
      name,
      email: p.email ?? emailFor(name, 'alertbridge-demo.example'),
      phone: p.phone ?? phone(),
      orgId: p.orgId,
      role: p.role,
      title: p.title ?? pick(TITLES[org.type] ?? ['Officer']),
      badge: p.badge ?? `${org.shortName.replace(/[^A-Z]/g, '').slice(0, 3)}-${between(1000, 9999)}`,
      status: p.status ?? 'active',
      unitId: p.unitId,
      branchId: p.branchId,
      staffId: p.staffId ?? `${org.shortName.replace(/[^A-Z]/g, '').slice(0, 3)}/${between(10000, 99999)}`,
      region: p.region ?? org.region,
      joinedAt: p.joinedAt ?? iso(nowMs - between(30, 900) * D),
      lastActive: p.lastActive ?? iso(nowMs - between(1, 96) * H),
      approval: p.approval,
    };
    personnel.push(rec);
    return rec;
  };

  addPersonnel({ id: DEMO_IDS.personnel, name: 'Kofi Boateng', email: 'kofi.boateng@alertbridge-demo.example', phone: '+233 20 555 0177', orgId: DEMO_ORG_ID, role: 'senior', title: 'Station Officer', badge: 'GAF-2041', lastActive: iso(nowMs - 5 * 60000) });
  addPersonnel({ id: DEMO_IDS.org_admin, name: 'Abena Asante', email: 'abena.asante@alertbridge-demo.example', phone: '+233 24 555 0188', orgId: DEMO_ORG_ID, role: 'org_admin', title: 'Divisional Officer (Administration)', badge: 'GAF-1007', lastActive: iso(nowMs - 20 * 60000) });
  addPersonnel({ id: DEMO_IDS.command, name: 'Yaw Darko', email: 'yaw.darko@alertbridge-demo.example', phone: '+233 26 555 0199', orgId: COMMAND_ORG_ID, role: 'commander', title: 'Chief Duty Coordinator', badge: 'ECC-0001', lastActive: iso(nowMs - 3 * 60000) });

  // Further demo identities at different levels of different organisations (see DEMO_PERSONNEL_IDENTITIES).
  addPersonnel({ id: 'p-esi', name: 'Esi Arthur', email: 'esi.arthur@alertbridge-demo.example', orgId: DEMO_ORG_ID, role: 'personnel', title: 'Firefighter', badge: 'GAF-3318', branchId: branchNamed(DEMO_ORG_ID, 'Tema Fire Station'), lastActive: iso(nowMs - 40 * 60000) });
  addPersonnel({ id: 'p-kwesi', name: 'Kwesi Ofori', email: 'kwesi.ofori@alertbridge-demo.example', orgId: 'o-pol-ga', role: 'senior', title: 'Chief Inspector', badge: 'GAP-2210', branchId: branchNamed('o-pol-ga', 'La Nkwantanang-Madina District Police'), lastActive: iso(nowMs - 25 * 60000) });
  addPersonnel({ id: 'p-ayamga', name: 'Ayamga Atia', email: 'ayamga.atia@alertbridge-demo.example', orgId: 'o-amb-no', role: 'personnel', title: 'Paramedic', badge: 'NAZ-4471', branchId: branchNamed('o-amb-no', 'Bolgatanga Ambulance Station'), region: 'Upper East', lastActive: iso(nowMs - 2 * H) });
  addPersonnel({ id: 'p-ebo', name: 'Ebenezer Larbi', email: 'ebenezer.larbi@alertbridge-demo.example', orgId: 'o-pol-hq', role: 'incident_manager', title: 'Assistant Commissioner', badge: 'PHQ-0102', branchId: branchNamed('o-pol-hq', 'National Headquarters'), lastActive: iso(nowMs - 70 * 60000) });

  const staffing: Record<string, number> = { 'o-fire-ga': 16, 'o-pol-ga': 10, 'o-amb-ga': 9, [COMMAND_ORG_ID]: 5, 'o-dis': 6, 'o-mil': 4, 'o-gis': 3 };
  const roleMix: OrgRoleKey[] = ['incident_manager', 'senior', 'senior', 'personnel', 'personnel', 'personnel', 'personnel', 'read_only'];
  for (const org of organisations.filter((o) => o.status === 'approved')) {
    const count = staffing[org.id] ?? 5;
    if (org.id !== DEMO_ORG_ID && org.id !== COMMAND_ORG_ID) addPersonnel({ orgId: org.id, role: 'org_admin', title: 'Administrator' });
    for (let i = 0; i < count; i++) {
      addPersonnel({ orgId: org.id, role: org.id === COMMAND_ORG_ID ? 'senior' : pick(roleMix), status: rand() < 0.08 ? 'inactive' : 'active' });
    }
  }
  // Personnel registration requests awaiting super-admin approval
  const pendingSpecs: [string, string, string][] = [
    ['o-fire-ga', 'Leading Firefighter', 'Transferred from Ashanti Fire Command; requesting platform access.'],
    ['o-amb-ga', 'Paramedic', 'Newly posted paramedic at Ridge base.'],
    ['o-pol-as', 'Inspector', 'Requesting access for Kejetia patrol division.'],
    ['o-dis', 'Field Coordinator', 'Flood season surge staff.'],
    ['o-pol-ga', 'Corporal', 'Motor Traffic and Transport Department.'],
    ['o-fire-no', 'Sub Officer', 'Tamale central station shift lead.'],
  ];
  pendingSpecs.forEach(([orgId, title, note], i) =>
    addPersonnel({
      orgId,
      role: 'personnel',
      title,
      status: 'pending',
      joinedAt: iso(nowMs - (i + 1) * 14 * H),
      lastActive: iso(nowMs - (i + 1) * 14 * H),
      approval: { requestedAt: iso(nowMs - (i + 1) * 14 * H), note, documents: ['Service ID card (demo).pdf', 'Posting letter (demo).pdf'], requestedRole: 'personnel', source: 'seed' },
    }),
  );
  // Self-service account requests made through the request-access flow.
  addPersonnel({ name: 'Adwoa Kpodo', orgId: DEMO_ORG_ID, role: 'personnel', title: 'Leading Firefighter', status: 'pending', branchId: branchNamed(DEMO_ORG_ID, 'Madina Fire Station'), joinedAt: iso(nowMs - 5 * H), lastActive: iso(nowMs - 5 * H), approval: { requestedAt: iso(nowMs - 5 * H), note: 'Posted to Madina Fire Station last month.', documents: [], requestedRole: 'personnel', source: 'request' } });
  addPersonnel({ name: 'Nana Yeboah', orgId: DEMO_ORG_ID, role: 'personnel', title: 'Sub Officer', status: 'pending', branchId: branchNamed(DEMO_ORG_ID, 'Accra Fire District'), joinedAt: iso(nowMs - 26 * H), lastActive: iso(nowMs - 26 * H), approval: { requestedAt: iso(nowMs - 26 * H), note: 'District watch-room supervisor.', documents: [], requestedRole: 'senior', source: 'request' } });

  /* ----- place everyone in the hierarchy ----- */
  for (const p of personnel) {
    if (p.branchId) continue;
    const own = branches.filter((b) => b.orgId === p.orgId && b.status === 'active');
    const root = rootOf(branches, p.orgId);
    if (p.role === 'org_admin' || p.id === DEMO_IDS.personnel || p.id === DEMO_IDS.command || own.length <= 1) p.branchId = root?.id;
    else p.branchId = pick(own.filter((b) => b.level > 0)).id;
    const b = branches.find((x) => x.id === p.branchId);
    if (b) p.region = b.region;
  }
  for (const b of branches.filter((x) => x.parentId === null)) {
    const admin = personnel.find((p) => p.orgId === b.orgId && p.role === 'org_admin' && p.status === 'active');
    if (admin) b.adminId = admin.id;
  }

  /* ----- response units ----- */
  const units: ResponseUnit[] = [];
  for (const org of organisations.filter((o) => o.status === 'approved' && o.type !== 'coordination')) {
    const tpl = UNIT_TEMPLATES[org.type];
    if (!tpl) continue;
    const towns = TOWNS.filter((t) => (org.scope === 'national' ? t.region === 'Greater Accra' : org.regions.includes(t.region)));
    const n = org.id === DEMO_ORG_ID ? 6 : org.scope === 'national' ? Math.min(2, tpl.names.length) : Math.min(4, tpl.names.length);
    const orgStaff = personnel.filter((p) => p.orgId === org.id && p.status === 'active' && p.role !== 'org_admin');
    for (let i = 0; i < n; i++) {
      const town = towns.length ? towns[i % towns.length] : TOWNS[0];
      const crew = orgStaff.slice(i * 2, i * 2 + 2);
      const unitId = `${org.id}-u${i + 1}`;
      crew.forEach((c) => {
        if (!c.unitId) c.unitId = unitId;
      });
      units.push({
        id: unitId,
        orgId: org.id,
        name: `${tpl.names[i]} · ${town.name}`,
        callSign: `${org.shortName.replace(/[^A-Z]/g, '').slice(0, 2)}-${tpl.prefix}-${String(i + 1).padStart(2, '0')}`,
        type: tpl.type,
        personnelIds: crew.map((c) => c.id),
        personnelCount: between(tpl.crew[0], tpl.crew[1]),
        status: rand() < 0.12 ? 'off_duty' : rand() < 0.06 ? 'maintenance' : 'available',
        branchId: [...branches].filter((b) => b.orgId === org.id && b.town === town.name).sort((a, b) => b.level - a.level)[0]?.id ?? rootOf(branches, org.id)?.id,
        region: town.region,
        town: town.name,
        lat: town.lat + (rand() - 0.5) * 0.01,
        lng: town.lng + (rand() - 0.5) * 0.01,
      });
    }
  }
  const demoPersonnel = personnel.find((p) => p.id === DEMO_IDS.personnel)!;
  demoPersonnel.unitId = `${DEMO_ORG_ID}-u1`;
  units.find((u) => u.id === `${DEMO_ORG_ID}-u1`)!.personnelIds.unshift(DEMO_IDS.personnel);

  /* ----- incidents ----- */
  const incidents: Incident[] = [];
  const logs: ActivityLog[] = [];
  const orgName = (oid: string) => organisations.find((o) => o.id === oid)?.shortName ?? 'Organisation';
  const accraTowns = TOWNS.filter((t) => t.region === 'Greater Accra');
  const otherTowns = TOWNS.filter((t) => t.region !== 'Greater Accra');

  const statusFor = (ageH: number): IncidentStatus => {
    if (ageH < 2) return weighted({ submitted: 6, under_review: 3 });
    if (ageH < 12) return weighted({ submitted: 2, under_review: 4, needs_info: 1, verified: 2, assigned: 3, in_progress: 3 });
    if (ageH < 48) return weighted({ under_review: 1, verified: 2, assigned: 3, in_progress: 4, resolved: 3, needs_info: 1 });
    if (ageH < 24 * 7) return weighted({ in_progress: 1, resolved: 5, closed: 3, rejected: 1 });
    return weighted({ resolved: 3, closed: 8, rejected: 1 });
  };

  const fillDetails = (cat: CategoryConfig, peopleAffected: number | null) => {
    const out: Record<string, string> = {};
    for (const f of cat.fields) {
      if (f.type === 'yesno') out[f.key] = rand() < 0.45 ? 'Yes' : rand() < 0.75 ? 'No' : 'Not sure';
      else if (f.type === 'select' && f.options) out[f.key] = pick(f.options);
      else if (f.type === 'number') out[f.key] = String(f.key === 'age' ? between(6, 80) : between(1, Math.max(2, (peopleAffected ?? 3) + 2)));
      else if (f.key === 'personName') out[f.key] = personName();
      else if (f.key === 'lastSeen') out[f.key] = 'Near the main junction, wearing school uniform';
      else if (f.key === 'clothing') out[f.key] = pick(['Blue school uniform', 'White shirt and black trousers', 'Green kaba and slit']);
      else if (f.key === 'condition') out[f.key] = pick(['Chest pain', 'Heavy bleeding', 'Difficulty breathing', 'Unconscious']);
      else if (f.key === 'suspectDescription') out[f.key] = 'Two men in dark clothing on a red motorbike heading north';
      else if (f.key === 'hazards') out[f.key] = pick(['Gas cylinders in the kitchen', 'Fuel kiosk nearby', 'None known']);
      else if (f.key === 'hazardType') out[f.key] = 'Exposed live electrical cable';
    }
    return out;
  };

  const usedUnits = new Set<string>();
  const TOTAL = 92;
  for (let i = 0; i < TOTAL; i++) {
    // Age distribution: a cluster of very recent incidents plus a long tail over ~6 months.
    let ageH: number;
    if (i < 10) ageH = rand() * 3;
    else if (i < 26) ageH = 3 + rand() * 45;
    else if (i < 40) ageH = 48 + rand() * 24 * 12;
    else ageH = 24 * 12 + rand() * 24 * 170;
    const submittedMs = nowMs - ageH * H;
    const categoryId = weighted<CategoryId>({ road_accident: 22, fire: 17, medical: 17, crime: 13, missing_person: 5, flooding: 10, natural_disaster: 3, building_collapse: 3, other: 6 });
    const cat = categories.find((c) => c.id === categoryId)!;
    const town: Town = rand() < 0.62 ? pick(accraTowns) : pick(otherTowns);
    const landmark = pick(town.landmarks);
    const content = pick(CONTENT[categoryId]);
    let severity = weighted<Severity>({ low: 14, moderate: 36, high: 32, critical: 18 });
    let status = statusFor(ageH);
    // A few deliberately interesting records for the demo user and demo organisation.
    const isDemoUser = i % 13 === 4 || i === 1 || i === 15;
    const reporter = isDemoUser ? users[0] : pick(users.slice(1));
    if (i === 0) {
      severity = 'critical';
      status = 'submitted';
    }
    const peopleAffected = rand() < 0.8 ? between(1, severity === 'critical' ? 14 : 6) : null;
    const location = {
      region: town.region,
      district: town.district,
      town: town.name,
      landmark,
      lat: +(town.lat + (rand() - 0.5) * 0.03).toFixed(5),
      lng: +(town.lng + (rand() - 0.5) * 0.03).toFixed(5),
    };
    const { orgIds, leadOrgId } = routeIncident(categoryId, town.region, organisations, categories);
    const ref = `AB-${new Date(submittedMs).getFullYear()}-${String(10240 + i * 7).padStart(5, '0')}`;
    const incidentId = `inc-${String(i + 1).padStart(4, '0')}`;

    // Build a coherent lifecycle timeline.
    const path: IncidentStatus[] = ['submitted'];
    if (status !== 'submitted') path.push('under_review');
    if (status === 'needs_info') path.push('needs_info');
    else if (status === 'rejected') path.push('rejected');
    else {
      const flow: IncidentStatus[] = ['verified', 'assigned', 'in_progress', 'resolved', 'closed'];
      const idx = flow.indexOf(status);
      if (idx >= 0) path.push(...flow.slice(0, idx + 1));
    }
    const span = Math.min(ageH * H * 0.9, (status === 'closed' ? 72 : status === 'resolved' ? 20 : 10) * H);
    const step = span / Math.max(1, path.length - 1);
    const reviewer = pick(personnel.filter((p) => p.orgId === leadOrgId && p.status === 'active')) ?? demoPersonnel;
    const reviewerName = leadOrgId === DEMO_ORG_ID && rand() < 0.5 ? demoPersonnel.name : reviewer?.name ?? 'Duty officer';

    // Assign units for statuses that require them.
    const unitIds: string[] = [];
    const personnelIds: string[] = [];
    if (['assigned', 'in_progress', 'resolved', 'closed'].includes(status)) {
      const isOpenAssignment = status === 'assigned' || status === 'in_progress';
      for (const oid of orgIds.slice(0, isOpenAssignment ? 2 : 1)) {
        const candidates = units.filter((u) => u.orgId === oid && (!isOpenAssignment || (!usedUnits.has(u.id) && u.status === 'available')));
        const nearest = candidates.sort((a, b) => (a.region === town.region ? -1 : 1) - (b.region === town.region ? -1 : 1))[0];
        if (nearest) {
          unitIds.push(nearest.id);
          if (isOpenAssignment) {
            usedUnits.add(nearest.id);
            nearest.status = (status === 'in_progress' ? 'on_scene' : 'en_route') as UnitStatus;
          }
          personnelIds.push(...nearest.personnelIds.slice(0, 2));
        }
      }
    }
    if (leadOrgId === DEMO_ORG_ID && ['assigned', 'in_progress'].includes(status) && !personnelIds.includes(DEMO_IDS.personnel) && rand() < 0.75) {
      personnelIds.unshift(DEMO_IDS.personnel);
    }

    const timeline: TimelineEvent[] = path.map((s, k) => {
      const at = iso(submittedMs + k * step + (k ? rand() * step * 0.2 : 0));
      const unitNames = unitIds.map((u) => units.find((x) => x.id === u)?.name).filter(Boolean).join(', ');
      const publicCopy: Record<IncidentStatus, { title: string; detail: string }> = {
        submitted: { title: 'Report received', detail: `Reference ${ref} issued. Routed to ${orgIds.map(orgName).join(', ')} (demonstration routing).` },
        under_review: { title: 'Under review', detail: `${orgName(leadOrgId)} is reviewing the report.` },
        needs_info: { title: 'More information requested', detail: 'Responders asked for a clearer landmark and a photo of the scene.' },
        verified: { title: 'Report verified', detail: 'The report has been checked and verified by authorised personnel.' },
        assigned: { title: 'Response assigned', detail: 'A response team has been assigned to this incident.' },
        in_progress: { title: 'Response in progress', detail: 'Responders are working on the incident.' },
        resolved: { title: 'Incident resolved', detail: 'The incident has been marked as resolved.' },
        closed: { title: 'Incident closed', detail: 'The incident record has been closed.' },
        rejected: { title: 'Report not progressed', detail: 'This report could not be verified and has not been progressed.' },
      };
      return {
        id: `${incidentId}-t${k}`,
        at,
        kind: 'status' as const,
        status: s,
        title: publicCopy[s].title,
        detail: s === 'assigned' && unitNames ? `${publicCopy[s].detail}` : publicCopy[s].detail,
        actor: k === 0 ? reporter.name : reviewerName,
        visibility: 'public' as const,
      };
    });
    if (unitIds.length) {
      const assignedAt = timeline.find((t) => t.status === 'assigned')?.at;
      if (assignedAt)
        timeline.push({
          id: `${incidentId}-ta`,
          at: assignedAt,
          kind: 'assignment',
          title: 'Units assigned',
          detail: unitIds.map((u) => units.find((x) => x.id === u)?.callSign).join(', ') + ' committed (simulated).',
          actor: reviewerName,
          visibility: 'internal',
        });
    }
    const notes: InternalNote[] = [];
    if (status !== 'submitted' && rand() < 0.55) {
      const noteAt = iso(submittedMs + step * 0.6);
      const body = pick([
        'Caller re-contacted. Landmark confirmed, crowd control may be needed.',
        'Cross-checked with a second report from the same area. Treating as genuine.',
        'Road access is narrow. Recommend the smaller tender.',
        'Possible duplicate of an earlier report. Keeping open pending field check.',
        'Hospital on standby notified (simulated).',
      ]);
      notes.push({ id: `${incidentId}-n1`, at: noteAt, author: reviewerName, authorRole: 'personnel', body });
      timeline.push({ id: `${incidentId}-tn`, at: noteAt, kind: 'note', title: 'Internal note added', detail: body, actor: reviewerName, visibility: 'internal' });
    }
    const open = !['resolved', 'closed', 'rejected'].includes(status);
    let escalation: EscalationLevel = 'normal';
    if (open && severity === 'critical') escalation = rand() < 0.5 ? 'critical' : 'high_priority';
    else if (open && severity === 'high') escalation = rand() < 0.4 ? 'elevated' : 'normal';
    if (escalation !== 'normal') {
      timeline.push({ id: `${incidentId}-te`, at: iso(submittedMs + step * 0.8), kind: 'escalation', title: `Escalated to ${escalation.replace('_', ' ')}`, detail: 'Escalation set by command centre (simulated).', actor: 'Yaw Darko', visibility: 'internal' });
    }
    let coordination: CoordinationStatus = 'coordinated';
    if (open) {
      const multi = orgIds.length > 1 || severity === 'critical' || severity === 'high';
      coordination = !multi ? 'coordinated' : ['assigned', 'in_progress'].includes(status) ? (rand() < 0.6 ? 'coordinating' : 'coordinated') : 'awaiting';
    }
    timeline.sort((a, b) => a.at.localeCompare(b.at));

    const evidence: Evidence[] = [];
    const imgs = EVIDENCE_IMAGES[categoryId];
    if (imgs && rand() < 0.55) {
      evidence.push({ id: `${incidentId}-e1`, kind: 'image', name: 'scene-photo.jpg', size: between(900, 3400) * 1024, src: pick(imgs) });
    }
    if (rand() < 0.15) evidence.push({ id: `${incidentId}-e2`, kind: 'video', name: 'scene-video.mp4', size: between(6, 28) * 1024 * 1024, sessionOnly: true });

    const updatedAt = timeline[timeline.length - 1].at;
    incidents.push({
      id: incidentId,
      ref,
      category: categoryId,
      title: content.title,
      description: content.desc.replace('{landmark}', landmark),
      severity,
      status,
      escalation,
      coordination,
      reporterId: reporter.id,
      reporterName: reporter.name,
      reporterPhone: reporter.phone,
      location,
      peopleAffected,
      occurredAt: iso(submittedMs - between(3, 25) * 60000),
      submittedAt: iso(submittedMs),
      updatedAt,
      details: fillDetails(cat, peopleAffected),
      extraInfo: rand() < 0.3 ? 'Bystanders are helping but the area is crowded.' : '',
      evidence,
      orgIds,
      leadOrgId,
      routing: orgIds.flatMap((oid) => {
        const r = routeToBranch(branches, oid, location);
        return r ? [{ orgId: oid, branchId: r.branchId, reason: r.reason, at: iso(submittedMs) }] : [];
      }),
      unitIds,
      personnelIds: [...new Set(personnelIds)],
      infoRequest: status === 'needs_info' ? 'Please share a clearer landmark and, if safe, a photo of the scene.' : undefined,
      timeline,
      notes,
      source: 'seed',
    });

    for (const t of timeline.filter((t) => t.kind !== 'note' && t.status !== 'submitted')) {
      logs.push({
        id: id('log'),
        at: t.at,
        actor: t.actor,
        actorId: t.actor === demoPersonnel.name ? DEMO_IDS.personnel : t.actor === 'Yaw Darko' ? DEMO_IDS.command : 'p-other',
        actorRole: t.kind === 'escalation' ? 'command' : 'personnel',
        orgId: t.kind === 'escalation' ? COMMAND_ORG_ID : leadOrgId,
        action: t.kind === 'assignment' ? 'Incident assigned' : t.kind === 'escalation' ? 'Incident escalated' : `Status set to ${STATUS_LABELS[t.status ?? 'submitted']}`,
        target: ref,
        details: t.detail ?? '',
        category: t.kind === 'escalation' ? 'coordination' : 'incident',
      });
    }
  }
  incidents.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  /* ----- organisation & admin activity ----- */
  const orgEvents: [number, string, string, string, string, ActivityLog['category'], ActivityLog['actorRole'], string | undefined][] = [
    [2, 'Abena Asante', 'Personnel invited', 'Elikem Tsikata', 'Invitation sent as Emergency Personnel (simulated email).', 'personnel', 'org_admin', DEMO_ORG_ID],
    [5, 'Abena Asante', 'Role changed', 'Kwesi Frimpong', 'Emergency Personnel → Senior Personnel.', 'personnel', 'org_admin', DEMO_ORG_ID],
    [9, 'Abena Asante', 'Unit updated', 'GA-FT-04', 'Availability changed to Maintenance.', 'organisation', 'org_admin', DEMO_ORG_ID],
    [20, 'Abena Asante', 'Organisation profile updated', 'Greater Accra Fire Command', 'Contact phone number updated.', 'organisation', 'org_admin', DEMO_ORG_ID],
    [30, 'Abena Asante', 'Permissions changed', 'Read-Only Personnel', 'Removed “Add internal notes”.', 'security', 'org_admin', DEMO_ORG_ID],
    [44, 'Abena Asante', 'Personnel deactivated', 'Afia Opoku', 'Account deactivated after transfer.', 'personnel', 'org_admin', DEMO_ORG_ID],
    [3, 'Efua Sarpong', 'Organisation approved', 'Southern Emergency Coordination Centre', 'Registration approved after document review.', 'organisation', 'super_admin', undefined],
    [8, 'Efua Sarpong', 'Category updated', 'Flooding', 'Added question “Is the water still rising?”.', 'system', 'super_admin', undefined],
    [12, 'Efua Sarpong', 'User suspended', 'Kobina Gyamfi', 'Repeated false reports (demonstration record).', 'user', 'super_admin', undefined],
    [16, 'Efua Sarpong', 'Personnel approved', 'Rahinatu Abubakar', 'Approved for Northern Ambulance Zone.', 'personnel', 'super_admin', undefined],
    [26, 'Efua Sarpong', 'Integration status changed', 'Map tiles', 'Set to Demo Mode.', 'system', 'super_admin', undefined],
    [33, 'Efua Sarpong', 'Security setting changed', 'Admin MFA', 'Multi-factor authentication required for administrators (planned control).', 'security', 'super_admin', undefined],
    [41, 'Efua Sarpong', 'Organisation rejected', 'QuickGuard Private Security Ltd', 'Commercial entities not eligible under demo policy.', 'organisation', 'super_admin', undefined],
    [6, 'Yaw Darko', 'Situation report generated', 'SITREP 24h', 'Daily situation report for Greater Accra & Central.', 'coordination', 'command', COMMAND_ORG_ID],
    [14, 'Yaw Darko', 'Coordination updated', 'Multi-agency response', 'Fire, Police and Ambulance aligned on staging point.', 'coordination', 'command', COMMAND_ORG_ID],
  ];
  for (const [hAgo, actor, action, target, details, category, actorRole, orgId] of orgEvents) {
    logs.push({
      id: id('log'),
      at: iso(nowMs - hAgo * H),
      actor,
      actorId: actorRole === 'org_admin' ? DEMO_IDS.org_admin : actorRole === 'super_admin' ? DEMO_IDS.super_admin : DEMO_IDS.command,
      actorRole,
      orgId,
      action,
      target,
      details,
      category,
    });
  }
  logs.sort((a, b) => b.at.localeCompare(a.at));

  /* ----- notifications ----- */
  const notifications: AppNotification[] = [];
  const note = (n: Omit<AppNotification, 'id'>) => notifications.push({ id: id('ntf'), ...n });
  for (const inc of incidents.filter((x) => x.reporterId === DEMO_IDS.public)) {
    for (const t of inc.timeline.filter((t) => t.visibility === 'public' && t.status && t.status !== 'submitted').slice(-2)) {
      note({ role: 'public', userId: DEMO_IDS.public, title: `${t.title} · ${inc.ref}`, body: t.detail ?? '', category: 'status', read: nowMs - Date.parse(t.at) > 30 * H, at: t.at, link: `/app/reports/${inc.id}` });
    }
  }
  note({ role: 'public', userId: DEMO_IDS.public, title: 'Welcome to Alert Bridge (demo)', body: 'This is a demonstration account. Reports you submit are stored only in this browser.', category: 'system', read: true, at: iso(nowMs - 200 * D) });
  note({ role: 'public', userId: DEMO_IDS.public, title: 'Flood safety advisory (demo broadcast)', body: 'Heavy rain expected in Greater Accra. Avoid walking or driving through flood water.', category: 'system', read: false, at: iso(nowMs - 9 * H), link: '/app/emergency-info' });

  const orgOpen = incidents.filter((x) => x.orgIds.includes(DEMO_ORG_ID));
  for (const inc of orgOpen.slice(0, 8)) {
    note({ role: 'personnel', orgId: DEMO_ORG_ID, title: `New ${inc.severity} incident routed · ${inc.ref}`, body: `${inc.title} at ${inc.location.town}.`, category: 'report', read: inc.status !== 'submitted', at: inc.submittedAt, link: `/personnel/incidents/${inc.id}` });
  }
  note({ role: 'personnel', orgId: DEMO_ORG_ID, title: 'You were added to an assignment', body: 'GA-FT-01 crew attached to an active incident.', category: 'assignment', read: false, at: iso(nowMs - 4 * H), link: '/personnel/assigned' });
  note({ role: 'personnel', orgId: DEMO_ORG_ID, title: 'New message in Kaneshie market fire thread', body: 'Water tanker requested at the staging point.', category: 'message', read: false, at: iso(nowMs - 2 * H), link: '/personnel/comms' });

  note({ role: 'org_admin', orgId: DEMO_ORG_ID, title: 'Invitation accepted', body: 'Esi Arthur accepted the invitation and joined as Emergency Personnel.', category: 'approval', read: false, at: iso(nowMs - 7 * H), link: '/org/invitations' });
  note({ role: 'org_admin', orgId: DEMO_ORG_ID, title: 'Critical incident in your organisation', body: `${orgOpen[0]?.ref ?? 'An incident'} was marked critical.`, category: 'report', read: false, at: iso(nowMs - 1 * H), link: '/org/incidents' });
  note({ role: 'org_admin', orgId: DEMO_ORG_ID, title: 'Unit availability low', body: 'Only 2 of 6 units are currently available.', category: 'system', read: true, at: iso(nowMs - 26 * H), link: '/org/units' });

  note({ role: 'command', title: 'Incident escalated to Critical', body: 'Multi-agency response required in Greater Accra.', category: 'report', read: false, at: iso(nowMs - 40 * 60000), link: '/command/escalation' });
  note({ role: 'command', title: 'Units committed above 70%', body: 'Unit utilisation in scope is high. Consider mutual aid.', category: 'system', read: false, at: iso(nowMs - 3 * H), link: '/command/units' });
  note({ role: 'command', title: 'Situation report due', body: 'The 18:00 situation report has not been generated yet.', category: 'system', read: true, at: iso(nowMs - 20 * H), link: '/command/sitreps' });

  note({ role: 'super_admin', title: 'Organisation registration pending', body: 'Cape Coast Community Rescue Volunteers requested access.', category: 'approval', read: false, at: iso(nowMs - 3 * D), link: '/admin/organisations' });
  note({ role: 'super_admin', title: '6 personnel approvals waiting', body: 'Personnel registration requests need review.', category: 'approval', read: false, at: iso(nowMs - 14 * H), link: '/admin/approvals' });
  note({ role: 'super_admin', title: 'Scheduled maintenance (demo)', body: 'Planned maintenance window for the demonstration environment.', category: 'system', read: true, at: iso(nowMs - 5 * D), link: '/admin/settings' });
  notifications.sort((a, b) => b.at.localeCompare(a.at));

  /* ----- communication threads ----- */
  const activeOrgIncidents = incidents.filter((x) => x.orgIds.includes(DEMO_ORG_ID) && ['assigned', 'in_progress', 'verified', 'under_review'].includes(x.status));
  const threads: Thread[] = [];
  const msg = (author: string, authorRole: Thread['messages'][number]['authorRole'], body: string, hAgo: number, kind: 'message' | 'note' = 'message') => ({ id: id('msg'), author, authorRole, body, at: iso(nowMs - hAgo * H), kind });
  activeOrgIncidents.slice(0, 3).forEach((inc, k) => {
    threads.push({
      id: id('thr'),
      scope: 'personnel',
      orgId: DEMO_ORG_ID,
      incidentId: inc.id,
      title: `${inc.ref} · ${inc.title}`,
      participants: ['Kofi Boateng', 'Abena Asante', 'Duty Desk'],
      messages: [
        msg('Duty Desk', 'personnel', `New ${inc.severity} incident at ${inc.location.landmark}. Who can take it?`, 5 + k),
        msg('Kofi Boateng', 'personnel', 'GA-FT-01 can respond. Leaving station now (simulated).', 4.6 + k),
        msg('Abena Asante', 'org_admin', 'Noted. Keep updates in this thread so the log is complete.', 4.2 + k),
        msg('Duty Desk', 'personnel', k === 0 ? 'Water tanker requested at the staging point.' : 'Reporter confirmed the landmark.', 2 + k),
      ],
      updatedAt: iso(nowMs - (2 + k) * H),
      unread: k === 0 ? 1 : 0,
    });
  });
  threads.push({
    id: id('thr'),
    scope: 'personnel',
    orgId: DEMO_ORG_ID,
    title: 'Shift handover · Accra City Station',
    participants: ['Kofi Boateng', 'Station Desk'],
    messages: [msg('Station Desk', 'personnel', 'Night shift handover notes uploaded. Tender 4 still in maintenance.', 11), msg('Kofi Boateng', 'personnel', 'Thanks. Will confirm crew list at 07:30.', 10.5)],
    updatedAt: iso(nowMs - 10.5 * H),
    unread: 0,
  });
  const scopeIncidents = incidents.filter((x) => ['Greater Accra', 'Central'].includes(x.location.region) && !['resolved', 'closed', 'rejected'].includes(x.status));
  scopeIncidents.slice(0, 3).forEach((inc, k) => {
    threads.push({
      id: id('thr'),
      scope: 'command',
      incidentId: inc.id,
      title: `Coordination · ${inc.ref}`,
      participants: ['Yaw Darko', ...inc.orgIds.map(orgName)],
      messages: [
        msg('Yaw Darko', 'command', `Opening coordination for ${inc.title.toLowerCase()} at ${inc.location.town}.`, 3 + k),
        msg(orgName(inc.leadOrgId), 'personnel', 'Lead agency on scene within 15 minutes (simulated).', 2.6 + k),
        msg('Yaw Darko', 'command', 'Staging point: ' + inc.location.landmark + '. Keep the access road clear.', 2.2 + k, 'note'),
      ],
      updatedAt: iso(nowMs - (2.2 + k) * H),
      unread: k === 0 ? 2 : 0,
    });
  });
  threads.push({
    id: id('thr'),
    scope: 'command',
    title: 'Daily coordination briefing',
    participants: ['Yaw Darko', 'GA Fire', 'GA Police', 'GA Ambulance', 'Disaster Response'],
    messages: [msg('Yaw Darko', 'command', 'Briefing at 08:00. Focus: flood-prone areas after overnight rain.', 13), msg('GA Police', 'personnel', 'Motor traffic unit on standby for diversions.', 12.4)],
    updatedAt: iso(nowMs - 12.4 * H),
    unread: 0,
  });

  /* ----- invitations ----- */
  const invitations: Invitation[] = [
    { id: id('inv'), orgId: DEMO_ORG_ID, name: 'Elikem Tsikata', email: 'elikem.tsikata@example.com', role: 'personnel', status: 'pending', sentAt: iso(nowMs - 2 * H), expiresAt: iso(nowMs + 7 * D - 2 * H), invitedBy: 'Abena Asante' },
    { id: id('inv'), orgId: DEMO_ORG_ID, name: 'Araba Quansah', email: 'araba.quansah@example.com', role: 'senior', status: 'pending', sentAt: iso(nowMs - 2 * D), expiresAt: iso(nowMs + 5 * D), invitedBy: 'Abena Asante' },
    { id: id('inv'), orgId: DEMO_ORG_ID, name: 'Salifu Dery', email: 'salifu.dery@example.com', role: 'read_only', status: 'pending', sentAt: iso(nowMs - 4 * D), expiresAt: iso(nowMs + 3 * D), invitedBy: 'Abena Asante' },
    { id: id('inv'), orgId: DEMO_ORG_ID, name: 'Esi Arthur', email: 'esi.arthur@example.com', role: 'personnel', status: 'accepted', sentAt: iso(nowMs - 3 * D), expiresAt: iso(nowMs + 4 * D), invitedBy: 'Abena Asante' },
    { id: id('inv'), orgId: DEMO_ORG_ID, name: 'Kobina Opoku', email: 'kobina.opoku@example.com', role: 'incident_manager', status: 'accepted', sentAt: iso(nowMs - 20 * D), expiresAt: iso(nowMs - 13 * D), invitedBy: 'Abena Asante' },
    { id: id('inv'), orgId: DEMO_ORG_ID, name: 'Yaa Frimpong', email: 'yaa.frimpong@example.com', role: 'personnel', status: 'expired', sentAt: iso(nowMs - 15 * D), expiresAt: iso(nowMs - 8 * D), invitedBy: 'Abena Asante' },
  ];

  /* ----- integrations ----- */
  const integrations: Integration[] = [
    { id: 'int-maps', name: 'Map tiles (OpenStreetMap)', category: 'Maps & location', description: 'Base map tiles used by incident maps. Loaded directly in the browser for the demo.', status: 'demo', config: { provider: 'OpenStreetMap standard tiles', attribution: 'OpenStreetMap contributors' }, updatedAt: iso(nowMs - 26 * H) },
    { id: 'int-geocode', name: 'Digital address lookup', category: 'Maps & location', description: 'Planned lookup of Ghana digital addresses for precise incident locations.', status: 'planned', config: {}, updatedAt: iso(nowMs - 60 * D) },
    { id: 'int-sms', name: 'SMS gateway', category: 'Notifications', description: 'Status updates to reporters by SMS. No messages are sent in the prototype.', status: 'not_connected', config: { senderId: 'ALERTBRDG' }, updatedAt: iso(nowMs - 40 * D) },
    { id: 'int-email', name: 'Transactional email', category: 'Notifications', description: 'Account, invitation and password-reset emails.', status: 'not_connected', config: {}, updatedAt: iso(nowMs - 40 * D) },
    { id: 'int-push', name: 'Mobile push notifications', category: 'Notifications', description: 'Push alerts for future mobile apps.', status: 'planned', config: {}, updatedAt: iso(nowMs - 80 * D) },
    { id: 'int-cad', name: 'Organisation dispatch (CAD) systems', category: 'Emergency organisations', description: 'Future, authorised data exchange with participating organisations’ dispatch systems.', status: 'planned', config: {}, updatedAt: iso(nowMs - 90 * D) },
    { id: 'int-weather', name: 'Weather and flood alerts', category: 'Situational data', description: 'Planned ingestion of official weather warnings for situational awareness.', status: 'not_connected', config: {}, updatedAt: iso(nowMs - 90 * D) },
    { id: 'int-media', name: 'Evidence media storage', category: 'Storage', description: 'Secure storage for photos and videos. Files stay in the browser in this prototype.', status: 'planned', config: {}, updatedAt: iso(nowMs - 30 * D) },
    { id: 'int-export', name: 'Analytics export', category: 'Reporting', description: 'CSV exports generated in the browser from demonstration data.', status: 'configured_demo', config: { format: 'CSV' }, updatedAt: iso(nowMs - 10 * D) },
  ];

  const broadcasts: Broadcast[] = [
    { id: id('bc'), title: 'Flood safety advisory', body: 'Heavy rain expected in Greater Accra. Avoid walking or driving through flood water.', audience: 'public', status: 'sent', sentAt: iso(nowMs - 9 * H), createdAt: iso(nowMs - 10 * H), createdBy: 'Efua Sarpong' },
    { id: id('bc'), title: 'Platform maintenance window', body: 'The demonstration environment will be read-only on Sunday 02:00–03:00.', audience: 'all', status: 'scheduled', scheduledFor: iso(nowMs + 3 * D), createdAt: iso(nowMs - 1 * D), createdBy: 'Efua Sarpong' },
    { id: id('bc'), title: 'New categories feedback', body: 'Organisation administrators: please review the updated category questions.', audience: 'org_admin', status: 'draft', createdAt: iso(nowMs - 2 * H), createdBy: 'Efua Sarpong' },
  ];

  const scoped = incidents.filter((x) => ['Greater Accra', 'Central'].includes(x.location.region));
  const sitreps: SituationReport[] = [1, 2].map((n) => ({
    id: id('sit'),
    title: `Situation report · ${n === 1 ? 'Morning' : 'Previous evening'}`,
    createdAt: iso(nowMs - (n === 1 ? 6 : 18) * H),
    createdBy: 'Yaw Darko',
    periodHours: 12,
    scopeLabel: 'Greater Accra & Central',
    summary:
      n === 1
        ? 'Overnight rain led to localised flooding in low-lying areas. Road traffic collisions remain the most frequent incident type. All critical incidents have units committed.'
        : 'Evening peak saw elevated road incidents along major corridors. One market fire contained. Unit availability recovered after shift change.',
    stats: {
      active: scoped.filter((x) => ['verified', 'assigned', 'in_progress'].includes(x.status)).length + n,
      critical: scoped.filter((x) => x.severity === 'critical' && !['resolved', 'closed', 'rejected'].includes(x.status)).length,
      resolved: 6 + n * 2,
      unitsAvailable: 14 - n,
      unitsCommitted: 7 + n,
    },
    criticalRefs: scoped.filter((x) => x.severity === 'critical').slice(0, 3).map((x) => x.ref),
    regional: [
      { region: 'Greater Accra', count: scoped.filter((x) => x.location.region === 'Greater Accra').length },
      { region: 'Central', count: scoped.filter((x) => x.location.region === 'Central').length },
    ],
  }));

  const orgRolePermissions: DemoData['orgRolePermissions'] = {};
  for (const o of organisations) orgRolePermissions[o.id] = JSON.parse(JSON.stringify(DEFAULT_ORG_ROLE_PERMISSIONS));

  const drafts: Draft[] = [
    {
      id: 'draft-seed-1',
      step: 2,
      createdAt: iso(nowMs - 30 * H),
      updatedAt: iso(nowMs - 29 * H),
      form: {
        category: 'other',
        title: 'Broken streetlights near junction',
        description: 'Several streetlights are out near the junction, making it dangerous for pedestrians at night.',
        severity: 'low',
        occurredAt: '',
        peopleAffected: '',
        extraInfo: '',
        details: { hazardType: 'Darkness at busy pedestrian crossing' },
        location: { region: 'Greater Accra', district: 'La Nkwantanang-Madina', town: 'Madina', landmark: '', lat: null, lng: null },
        evidence: [],
      },
    },
  ];

  /* ----- announcements (Updates & News) ----- */
  const ann = (a: Omit<Announcement, 'id' | 'publishedAt' | 'readBy'> & { hAgo: number; readBy?: string[] }): Announcement => {
    const { hAgo, readBy, ...rest } = a;
    return { id: id('ann'), publishedAt: iso(nowMs - hAgo * H), readBy: readBy ?? [], ...rest };
  };
  const announcements: Announcement[] = [
    ann({ hAgo: 1.5, title: 'Heavy rainfall expected across southern regions', body: 'A simulated weather advisory: heavy rain is expected over Greater Accra, Central and Volta this evening. Pre-position flood response teams near known low-lying areas and check pumps and boats.', category: 'weather', priority: 'urgent', issuer: 'Alert Bridge platform (demo)', issuerRole: 'super_admin', audienceLabel: 'All personnel, nationwide' }),
    ann({ hAgo: 4, title: 'Multi-agency drill at Tema Harbour on Saturday', body: 'Fire, police and ambulance teams in the Tema area take part in a joint response drill from 07:00. Expect simulated casualties and road closures near the harbour gate.', category: 'operational', priority: 'important', issuer: 'Southern Emergency Coordination Centre', issuerRole: 'command', region: 'Greater Accra', audienceLabel: 'Greater Accra Region' }),
    ann({ hAgo: 7, title: 'Hydrant inspection schedule for December', body: 'Stations should complete hydrant checks in their areas by 15 December and log faults in the station book. Districts will collate results.', category: 'organisation', priority: 'normal', issuer: 'Abena Asante, GA Fire', issuerRole: 'org_admin', orgId: DEMO_ORG_ID, audienceLabel: 'Greater Accra Fire Command', readBy: [DEMO_IDS.personnel] }),
    ann({ hAgo: 9, title: 'Fire Tender 2 back in service', body: 'Fire Tender 2 has passed its inspection and is available for dispatch again from this shift.', category: 'branch', priority: 'normal', issuer: 'Station desk, Tema Fire Station', issuerRole: 'org_admin', orgId: DEMO_ORG_ID, branchId: branchNamed(DEMO_ORG_ID, 'Tema Fire Station'), audienceLabel: 'Tema Fire Station' }),
    ann({ hAgo: 14, title: 'Heightened vigilance over the festive period', body: 'Expect larger crowds at markets, lorry stations and beaches. Report suspicious items and crowd crush risks early and keep access routes clear.', category: 'security', priority: 'important', issuer: 'Southern Emergency Coordination Centre', issuerRole: 'command', region: 'Greater Accra', audienceLabel: 'Greater Accra Region' }),
    ann({ hAgo: 20, title: 'Traffic diversion on Spintex Road', body: 'Road works will narrow Spintex Road to one lane near the Baatsona junction for two weeks. Plan response routes accordingly.', category: 'operational', priority: 'normal', issuer: 'GA Police operations desk', issuerRole: 'org_admin', orgId: 'o-pol-ga', audienceLabel: 'Greater Accra Police Command' }),
    ann({ hAgo: 30, title: 'Bushfire season guidance for the north', body: 'Harmattan conditions raise bushfire risk. Stations should brief communities on safe burning and keep beaters and water tankers ready.', category: 'weather', priority: 'important', issuer: 'Alert Bridge platform (demo)', issuerRole: 'super_admin', region: 'Upper East', audienceLabel: 'Upper East Region' }),
    ann({ hAgo: 34, title: 'Oxygen cylinder restock', body: 'Ambulance stations should confirm oxygen stock levels by Friday. Request top-ups through the zone office.', category: 'organisation', priority: 'normal', issuer: 'Northern Ambulance Zone office', issuerRole: 'org_admin', orgId: 'o-amb-no', audienceLabel: 'Northern Ambulance Zone' }),
    ann({ hAgo: 50, title: 'Public safety campaign: cooking gas at home', body: 'Share the campaign leaflet when attending domestic incidents: keep cylinders outside, check hoses and never look for leaks with a flame.', category: 'public_safety', priority: 'normal', issuer: 'Alert Bridge platform (demo)', issuerRole: 'super_admin', audienceLabel: 'All personnel, nationwide', readBy: [DEMO_IDS.personnel] }),
    ann({ hAgo: 75, title: 'Demonstration environment maintenance', body: 'The demonstration platform will be read-only for one hour on Sunday morning. No real services are affected.', category: 'national', priority: 'normal', issuer: 'Alert Bridge platform (demo)', issuerRole: 'super_admin', audienceLabel: 'All users', readBy: [DEMO_IDS.personnel] }),
  ];

  return {
    incidents,
    organisations,
    branches,
    announcements,
    personnel,
    units,
    users,
    notifications,
    threads,
    logs,
    invitations,
    categories,
    integrations,
    broadcasts,
    sitreps,
    drafts,
    outbox: [],
    refCounter: 10240 + TOTAL * 7 + 3,
    orgRolePermissions,
    orgSettings: { [DEMO_ORG_ID]: { ...DEFAULT_ORG_SETTINGS } },
    preferences: {},
    systemSettings: {
      platformName: 'Alert Bridge',
      supportEmail: 'support@alertbridge-demo.example',
      maintenanceMode: false,
      defaultRegion: 'Greater Accra',
      timezone: 'Africa/Accra (GMT)',
      maxEvidenceMb: 50,
      maxEvidenceFiles: 6,
      reportRetentionDays: 730,
      allowGuestReports: false,
      autoRouting: true,
      requirePhoneVerification: true,
    },
    securitySettings: {
      adminMfaRequired: true,
      personnelMfaRequired: false,
      sessionTimeoutMinutes: 30,
      passwordMinLength: 10,
      lockoutAttempts: 5,
      auditRetentionDays: 365,
    },
    commandScope: { type: 'regional', regions: ['Greater Accra', 'Central'], districts: [], orgIds: [] },
    superAdmin: { ...SUPER_ADMIN_PROFILE },
    seededAt: iso(nowMs),
  };
}
