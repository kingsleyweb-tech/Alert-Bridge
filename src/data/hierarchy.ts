/*
 * Demonstration hierarchies for the fictional participating organisations.
 * Structures are illustrative and configurable by the super administrator; they do not
 * describe how any real service is organised.
 */
import { TOWNS, type Town } from '@/data/ghana';
import { DEFAULT_LEVELS } from '@/services/hierarchy';
import type { Organisation, OrgBranch } from '@/types';

/** Greater Accra police divisions (illustrative grouping of districts). */
const GA_POLICE_DIVISIONS: [string, string[]][] = [
  ['Accra Central Division', ['Accra Metropolitan', 'Ablekuma Central', 'Okaikwei North']],
  ['Tema Division', ['Tema Metropolitan', 'Ledzokuku']],
  ['Madina Division', ['La Nkwantanang-Madina', 'Adentan', 'Ga East']],
];

const STATION: Record<string, string> = { police: 'Police Station', fire: 'Fire Station', ambulance: 'Ambulance Station' };
const DISTRICT: Record<string, string> = { police: 'District Police', fire: 'Fire District', ambulance: 'Ambulance District' };
const REGIONAL: Record<string, string> = { police: 'Regional Police Command', fire: 'Regional Fire Command', ambulance: 'Ambulance Zone' };

const shortDistrict = (d: string) => d.replace(/ (Metropolitan|Municipal|Central)$/, '').replace(/ \(.+\)$/, '');

export function buildHierarchy(organisations: Organisation[], nowMs: number): OrgBranch[] {
  const branches: OrgBranch[] = [];
  let n = 0;
  const createdAt = new Date(nowMs - 300 * 86400000).toISOString();
  const townsIn = (region: string) => TOWNS.filter((t) => t.region === region);
  const regionsWithTowns = [...new Set(TOWNS.map((t) => t.region))];

  const add = (org: Organisation, parentId: string | null, level: number, name: string, town: Town | undefined, extra?: Partial<OrgBranch>) => {
    const t = town ?? TOWNS[0];
    const slug = org.email.split('@')[0].replace(/[^a-z]/g, '').slice(0, 10) || 'org';
    const b: OrgBranch = {
      id: `br-${(++n).toString().padStart(3, '0')}`,
      orgId: org.id,
      parentId,
      level,
      name,
      region: t.region,
      district: t.district,
      town: t.name,
      lat: t.lat,
      lng: t.lng,
      phone: `+233 30 555 ${String(2000 + n).slice(-4)}`,
      email: `${slug}.${n}@alertbridge-demo.example`,
      status: 'active',
      createdAt,
      ...extra,
    };
    branches.push(b);
    return b;
  };

  const addDistricts = (org: Organisation, parent: OrgBranch, level: number, districts: string[]) => {
    for (const d of districts) {
      const towns = TOWNS.filter((t) => t.district === d);
      if (!towns.length) continue;
      const dist = add(org, parent.id, level, `${shortDistrict(d)} ${DISTRICT[org.type] ?? 'District'}`, towns[0]);
      for (const t of towns) add(org, dist.id, level + 1, `${t.name} ${STATION[org.type] ?? 'Station'}`, t);
    }
  };

  /** Builds everything below a regional node: divisions (police only), districts and stations. */
  const belowRegion = (org: Organisation, parent: OrgBranch, level: number, region: string) => {
    const towns = townsIn(region);
    if (!towns.length) return;
    const districts = [...new Set(towns.map((t) => t.district))];
    if (org.type === 'police') {
      const divisions = region === 'Greater Accra' ? GA_POLICE_DIVISIONS : ([[`${towns[0].name} Division`, districts]] as [string, string[]][]);
      for (const [name, ds] of divisions) {
        const first = TOWNS.find((t) => ds.includes(t.district));
        const div = add(org, parent.id, level, name, first);
        addDistricts(org, div, level + 1, ds);
      }
    } else addDistricts(org, parent, level, districts);
  };

  for (const org of organisations) {
    const home = TOWNS.find((t) => t.region === org.region && t.district === org.district) ?? townsIn(org.region)[0] ?? TOWNS[0];
    const hierarchical = org.type === 'police' || org.type === 'fire' || org.type === 'ambulance';

    if (hierarchical && org.scope === 'regional') {
      org.levels = [...DEFAULT_LEVELS[org.type]];
      const label = ({ police: 'Regional Police Headquarters', fire: 'Regional Fire Headquarters', ambulance: 'Ambulance Zone Office' } as Record<string, string>)[org.type];
      const root = add(org, null, 0, `${org.region} ${label}`, home);
      for (const r of org.regions) belowRegion(org, root, 1, r);
      continue;
    }
    if (hierarchical && org.scope === 'national') {
      org.levels = ['National Headquarters', ...DEFAULT_LEVELS[org.type]];
      const root = add(org, null, 0, 'National Headquarters', home);
      const covered = new Set(organisations.filter((o) => o.type === org.type && o.scope === 'regional' && o.status === 'approved').flatMap((o) => o.regions));
      for (const r of regionsWithTowns.filter((x) => !covered.has(x))) {
        const reg = add(org, root.id, 1, `${r} ${REGIONAL[org.type]}`, townsIn(r)[0]);
        belowRegion(org, reg, 2, r);
      }
      continue;
    }
    org.levels = [...DEFAULT_LEVELS[org.type]];
    switch (org.type) {
      case 'disaster': {
        const root = add(org, null, 0, 'National Secretariat', home);
        for (const r of regionsWithTowns) {
          const reg = add(org, root.id, 1, `${r} Regional Office`, townsIn(r)[0]);
          if (r === 'Greater Accra' || r === 'Volta') for (const d of [...new Set(townsIn(r).map((t) => t.district))].slice(0, 3)) add(org, reg.id, 2, `${shortDistrict(d)} District Office`, TOWNS.find((t) => t.district === d));
        }
        break;
      }
      case 'military': {
        const root = add(org, null, 0, 'National Liaison Office', home);
        add(org, root.id, 1, 'Southern Support Unit', TOWNS.find((t) => t.name === 'Tema'));
        add(org, root.id, 1, 'Northern Support Unit', TOWNS.find((t) => t.name === 'Tamale'));
        break;
      }
      case 'immigration': {
        const root = add(org, null, 0, 'National Liaison Desk', home);
        for (const name of ['Accra Central', 'Bolgatanga', 'Ho']) add(org, root.id, 1, `${name} Desk`, TOWNS.find((t) => t.name === name));
        break;
      }
      case 'coordination': {
        const root = add(org, null, 0, 'Coordination Centre', home);
        add(org, root.id, 1, 'Greater Accra Watch Desk', TOWNS.find((t) => t.name === 'Accra Central'));
        add(org, root.id, 1, 'Central Watch Desk', TOWNS.find((t) => t.name === 'Cape Coast'));
        break;
      }
      default: {
        const root = add(org, null, 0, `${org.shortName} Network`, home, org.status === 'approved' ? undefined : { status: 'inactive' });
        for (const t of townsIn(org.region).slice(0, 2)) add(org, root.id, 1, `${t.name} Team`, t, org.status === 'approved' ? undefined : { status: 'inactive' });
      }
    }
  }
  return branches;
}

/** Finds a seeded branch by organisation and exact name (used to place demo identities). */
export function findBranch(branches: OrgBranch[], orgId: string, name: string) {
  return branches.find((b) => b.orgId === orgId && b.name === name);
}
