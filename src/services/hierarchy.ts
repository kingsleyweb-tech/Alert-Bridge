/*
 * Organisational hierarchy helpers (pure functions, no store access).
 *
 * Every organisation owns a tree of branches (headquarters, regions, divisions, districts,
 * stations or units). The levels are configured per organisation, never hardcoded.
 * In production these rules must be enforced by the backend; the browser only mirrors them.
 */
import type { GeoLocation, Organisation, OrgBranch } from '@/types';

export const DEFAULT_LEVELS: Record<Organisation['type'], string[]> = {
  police: ['Regional Command', 'Division', 'District', 'Station'],
  fire: ['Regional Command', 'District Command', 'Station'],
  ambulance: ['Regional Zone', 'District', 'Station / Unit'],
  disaster: ['National Secretariat', 'Regional Office', 'District Office'],
  military: ['National Liaison', 'Support Unit'],
  immigration: ['National Desk', 'Regional Desk'],
  coordination: ['Coordination Centre', 'Watch Desk'],
  volunteer: ['Network', 'Team'],
};

export function levelsFor(org: Organisation | undefined): string[] {
  if (!org) return [];
  return org.levels?.length ? org.levels : DEFAULT_LEVELS[org.type];
}

export function levelName(org: Organisation | undefined, level: number) {
  return levelsFor(org)[level] ?? `Level ${level + 1}`;
}

export function childrenOf(branches: OrgBranch[], parentId: string | null, orgId?: string) {
  return branches.filter((b) => b.parentId === parentId && (orgId === undefined || b.orgId === orgId)).sort((a, b) => a.name.localeCompare(b.name));
}

export function rootOf(branches: OrgBranch[], orgId: string) {
  return branches.find((b) => b.orgId === orgId && b.parentId === null);
}

/** The branch and everything below it. */
export function subtreeIds(branches: OrgBranch[], branchId: string): Set<string> {
  const out = new Set<string>([branchId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const b of branches) {
      if (b.parentId && out.has(b.parentId) && !out.has(b.id)) {
        out.add(b.id);
        grew = true;
      }
    }
  }
  return out;
}

/** Root first, the branch itself last. Stops safely if the data ever contains a loop. */
export function pathTo(branches: OrgBranch[], branchId: string | undefined): OrgBranch[] {
  const out: OrgBranch[] = [];
  const seen = new Set<string>();
  let cur = branches.find((b) => b.id === branchId);
  while (cur && !seen.has(cur.id)) {
    out.unshift(cur);
    seen.add(cur.id);
    cur = cur.parentId ? branches.find((b) => b.id === cur!.parentId) : undefined;
  }
  return out;
}

export function pathLabel(branches: OrgBranch[], branchId: string | undefined, sep = ' › ') {
  return pathTo(branches, branchId)
    .map((b) => b.name)
    .join(sep);
}

/**
 * Validates a proposed branch (new or edited). Returns an error message or null.
 * Rules: the parent must belong to the same organisation, must not be the branch itself or one
 * of its descendants (no cycles), must sit exactly one level above, and sibling names must be unique.
 */
export function validateBranch(
  branches: OrgBranch[],
  org: Organisation | undefined,
  candidate: Pick<OrgBranch, 'orgId' | 'parentId' | 'level' | 'name'> & { id?: string },
): string | null {
  const name = candidate.name.trim();
  if (!name) return 'Enter a name for the branch.';
  const levels = levelsFor(org);
  if (candidate.level < 0 || candidate.level >= levels.length) return 'Choose a valid level for this organisation.';
  if (candidate.parentId === null) {
    const otherRoot = branches.find((b) => b.orgId === candidate.orgId && b.parentId === null && b.id !== candidate.id);
    if (otherRoot) return `${otherRoot.name} is already the top of this organisation. Add the branch under it instead.`;
    if (candidate.level !== 0) return 'Only the top level can have no parent.';
  } else {
    const parent = branches.find((b) => b.id === candidate.parentId);
    if (!parent) return 'The selected parent no longer exists.';
    if (parent.orgId !== candidate.orgId) return 'A branch can only sit under a branch of the same organisation.';
    if (candidate.id && subtreeIds(branches, candidate.id).has(parent.id)) return 'A branch cannot be moved under itself or one of its own sub-branches.';
    if (parent.level !== candidate.level - 1) return `A ${levels[candidate.level] ?? 'branch'} must sit directly under a ${levels[candidate.level - 1] ?? 'higher level'}.`;
  }
  const clash = branches.find((b) => b.orgId === candidate.orgId && b.parentId === candidate.parentId && b.id !== candidate.id && b.name.trim().toLowerCase() === name.toLowerCase());
  if (clash) return `There is already a branch called “${clash.name}” at this position.`;
  return null;
}

/**
 * Demonstration routing inside one organisation: the most specific active branch for the
 * incident location (same town, then same district, then same region), falling back to the top.
 */
export function routeToBranch(branches: OrgBranch[], orgId: string, loc: Pick<GeoLocation, 'region' | 'district' | 'town'>): { branchId: string; reason: string } | null {
  const own = branches.filter((b) => b.orgId === orgId && b.status === 'active');
  if (own.length === 0) return null;
  const deepest = (list: OrgBranch[]) => [...list].sort((a, b) => b.level - a.level)[0];
  const byTown = loc.town ? deepest(own.filter((b) => b.town === loc.town && b.level > 0)) : undefined;
  if (byTown) return { branchId: byTown.id, reason: `Nearest branch in ${loc.town}` };
  const byDistrict = loc.district ? deepest(own.filter((b) => b.district === loc.district && b.level > 0)) : undefined;
  if (byDistrict) return { branchId: byDistrict.id, reason: `Covers ${loc.district}` };
  const byRegion = loc.region ? [...own.filter((b) => b.region === loc.region && b.level > 0)].sort((a, b) => a.level - b.level)[0] : undefined;
  if (byRegion) return { branchId: byRegion.id, reason: `Covers the ${loc.region} Region` };
  const root = own.find((b) => b.parentId === null) ?? own[0];
  return { branchId: root.id, reason: 'No local branch configured, sent to the top of the organisation' };
}
