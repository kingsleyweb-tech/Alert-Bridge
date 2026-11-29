/*
 * Role-scoped views of the shared data. Every page reads data through these hooks,
 * so the same incident appears consistently (and only where permitted) across roles.
 */
import { useMemo } from 'react';
import { useStore, actorFor, personnelIdOf, type StoreState } from '@/store/useStore';
import { COMMAND_ORG_ID, DEMO_IDS, DEMO_ORG_ID } from '@/data/seed';
import { ORG_GOVERNED, ROLES, type Permission } from '@/config/roles';
import { TOWNS } from '@/data/ghana';
import { levelsFor, pathTo, subtreeIds } from '@/services/hierarchy';
import type { Incident, Organisation, OrgBranch, Personnel, ResponseUnit, RoleKey } from '@/types';

export function useRole(): RoleKey {
  return useStore((s) => s.session.role) ?? 'public';
}

export function useActor() {
  const session = useStore((s) => s.session);
  const personnel = useStore((s) => s.personnel);
  const users = useStore((s) => s.users);
  const superAdmin = useStore((s) => s.superAdmin);
  return useMemo(() => actorFor({ session, personnel, users, superAdmin }), [session, personnel, users, superAdmin]);
}

/** The personnel record behind the current role (personnel uses the demo identity switcher). */
export function useMe(): Personnel | undefined {
  const role = useRole();
  const session = useStore((s) => s.session);
  const personnel = useStore((s) => s.personnel);
  return useMemo(() => {
    const id = role === 'personnel' ? personnelIdOf(session) : role === 'org_admin' ? DEMO_IDS.org_admin : role === 'command' ? DEMO_IDS.command : undefined;
    return id ? personnel.find((p) => p.id === id) : undefined;
  }, [role, session, personnel]);
}

/** The organisation the current role works for (undefined for public and super admin). */
export function useMyOrgId(): string | undefined {
  const role = useRole();
  const me = useMe();
  if (role === 'org_admin') return DEMO_ORG_ID;
  if (role === 'command') return COMMAND_ORG_ID;
  return me?.orgId;
}

/** Where the current personnel identity sits in its organisation's hierarchy. */
export function useMyPlacement() {
  const me = useMe();
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  return useMemo(() => {
    const org = orgs.find((o) => o.id === me?.orgId);
    const branch = branches.find((b) => b.id === me?.branchId);
    const path = pathTo(branches, me?.branchId);
    const levels = levelsFor(org);
    return { me, org, branch, path, levelName: branch ? levels[branch.level] ?? '' : '', isTop: !branch || branch.parentId === null };
  }, [me, branches, orgs]);
}

/** Effective permissions: platform role permissions, narrowed by the organisation's role matrix for personnel. */
export function usePermissions() {
  const role = useRole();
  const me = useMe();
  const matrix = useStore((s) => s.orgRolePermissions);
  return useMemo(() => {
    const base = new Set<Permission>(ROLES[role].permissions);
    if (role === 'personnel') {
      const allowed = new Set(me ? matrix[me.orgId]?.[me.role] ?? [] : []);
      for (const p of [...base]) if (ORG_GOVERNED.has(p) && !allowed.has(p)) base.delete(p);
      if (me?.status !== 'active') {
        for (const p of [...base]) if (p !== 'incident.view') base.delete(p);
      }
    }
    return { role, can: (p: Permission) => base.has(p), list: [...base] };
  }, [role, me, matrix]);
}

/**
 * Builds the personnel visibility rule for one identity:
 * - incidents routed to the person's branch or any branch below it;
 * - the whole organisation when the person sits at the top of it;
 * - at a national headquarters (top level), every incident handled by organisations of the same service type;
 * - anything the person is personally assigned to.
 * This is a browser-side simulation. The backend must apply the same rule to every query.
 */
export function personnelVisibility(me: Personnel | undefined, branches: OrgBranch[], orgs: Organisation[]) {
  if (!me) return () => false;
  const myOrg = orgs.find((o) => o.id === me.orgId);
  const branch = branches.find((b) => b.id === me.branchId);
  const top = !branch || branch.parentId === null;
  const sub = branch ? subtreeIds(branches, branch.id) : new Set<string>();
  const sameType = new Set(myOrg?.scope === 'national' && top ? orgs.filter((o) => o.type === myOrg.type).map((o) => o.id) : []);
  return (inc: Incident) => {
    if (inc.personnelIds.includes(me.id)) return true;
    if (inc.orgIds.includes(me.orgId)) {
      if (top) return true;
      const r = inc.routing?.find((x) => x.orgId === me.orgId);
      return r ? sub.has(r.branchId) : false;
    }
    return inc.orgIds.some((o) => sameType.has(o));
  };
}

export function incidentInScope(state: Pick<StoreState, 'commandScope'>, role: RoleKey, inc: Incident) {
  switch (role) {
    case 'public':
      return inc.reporterId === DEMO_IDS.public;
    case 'personnel':
    case 'org_admin':
      return inc.orgIds.includes(DEMO_ORG_ID);
    case 'command': {
      const sc = state.commandScope;
      if (sc.type === 'regional') return sc.regions.includes(inc.location.region);
      if (sc.type === 'district') return sc.districts.includes(inc.location.district);
      return inc.orgIds.some((o) => sc.orgIds.includes(o));
    }
    case 'super_admin':
      return true;
  }
}

export function useScopedIncidents(roleOverride?: RoleKey) {
  const roleNow = useRole();
  const role = roleOverride ?? roleNow;
  const incidents = useStore((s) => s.incidents);
  const commandScope = useStore((s) => s.commandScope);
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  const me = useMe();
  return useMemo(() => {
    if (role === 'personnel') {
      const visible = personnelVisibility(me, branches, orgs);
      return incidents.filter(visible);
    }
    return incidents.filter((i) => incidentInScope({ commandScope }, role, i));
  }, [incidents, commandScope, role, me, branches, orgs]);
}

export function useScopedUnits(): ResponseUnit[] {
  const role = useRole();
  const units = useStore((s) => s.units);
  const scope = useStore((s) => s.commandScope);
  const branches = useStore((s) => s.branches);
  const me = useMe();
  return useMemo(() => {
    if (role === 'personnel') {
      const branch = branches.find((b) => b.id === me?.branchId);
      const own = units.filter((u) => u.orgId === me?.orgId);
      if (!branch || branch.parentId === null) return own;
      const sub = subtreeIds(branches, branch.id);
      return own.filter((u) => !u.branchId || sub.has(u.branchId));
    }
    if (role === 'org_admin') return units.filter((u) => u.orgId === DEMO_ORG_ID);
    if (role === 'command') {
      if (scope.type === 'regional') return units.filter((u) => scope.regions.includes(u.region));
      if (scope.type === 'district') {
        return units.filter((u) => scope.districts.includes(TOWNS.find((t) => t.name === u.town)?.district ?? ''));
      }
      return units.filter((u) => scope.orgIds.includes(u.orgId));
    }
    if (role === 'super_admin') return units;
    return [];
  }, [role, units, scope, branches, me]);
}

export function useScopedNotifications() {
  const role = useRole();
  const notifications = useStore((s) => s.notifications);
  const orgId = useMyOrgId();
  return useMemo(
    () =>
      notifications.filter((n) => {
        if (n.role !== role) return false;
        if (role === 'public') return n.userId === DEMO_IDS.public;
        if (role === 'personnel' || role === 'org_admin') return !n.orgId || n.orgId === orgId;
        return true;
      }),
    [notifications, role, orgId],
  );
}

export function useScopedThreads() {
  const role = useRole();
  const threads = useStore((s) => s.threads);
  const orgId = useMyOrgId();
  return useMemo(() => {
    if (role === 'personnel' || role === 'org_admin') return threads.filter((t) => t.scope === 'personnel' && t.orgId === orgId);
    if (role === 'command') return threads.filter((t) => t.scope === 'command');
    return [];
  }, [threads, role, orgId]);
}

export function useScopedLogs() {
  const role = useRole();
  const logs = useStore((s) => s.logs);
  const scoped = useScopedIncidents();
  const me = useMe();
  return useMemo(() => {
    if (role === 'personnel') return logs.filter((l) => l.actorId === me?.id);
    if (role === 'org_admin') return logs.filter((l) => l.orgId === DEMO_ORG_ID && l.category !== 'coordination');
    if (role === 'command') {
      const refs = new Set(scoped.map((i) => i.ref));
      return logs.filter((l) => l.orgId === COMMAND_ORG_ID || l.actorRole === 'command' || (l.category === 'incident' && refs.has(l.target)));
    }
    if (role === 'super_admin') return logs;
    return [];
  }, [logs, role, scoped, me]);
}

/**
 * Announcements the current viewer may see. National items reach everyone; regional items reach
 * people working in that region; organisation and branch items reach that organisation or branch
 * (branch items also reach the branches above it, which issued or oversee it).
 */
export function useScopedAnnouncements() {
  const role = useRole();
  const all = useStore((s) => s.announcements);
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  const scope = useStore((s) => s.commandScope);
  const me = useMe();
  const actorId = role === 'super_admin' ? DEMO_IDS.super_admin : me?.id ?? '';
  return useMemo(() => {
    const myOrgId = role === 'org_admin' ? DEMO_ORG_ID : me?.orgId;
    const myOrg = orgs.find((o) => o.id === myOrgId);
    const myBranch = branches.find((b) => b.id === me?.branchId);
    const below = myBranch ? subtreeIds(branches, myBranch.id) : new Set<string>();
    const above = new Set(pathTo(branches, myBranch?.id).map((b) => b.id));
    const regions = new Set(role === 'command' ? scope.regions : role === 'org_admin' ? myOrg?.regions ?? [] : myBranch && myBranch.parentId !== null ? [myBranch.region] : myOrg?.regions.length ? myOrg.regions : myOrg ? [myOrg.region] : []);
    const visible = all.filter((a) => {
      if (role === 'super_admin') return true;
      if (role === 'public') return false;
      if (a.branchId) {
        if (a.orgId !== myOrgId) return false;
        if (role === 'org_admin' || !myBranch || myBranch.parentId === null) return true;
        return above.has(a.branchId) || below.has(a.branchId);
      }
      if (a.orgId) return a.orgId === myOrgId || (role === 'command' && a.issuerRole === 'command');
      if (a.region) return regions.has(a.region) || (myOrg?.scope === 'national' && (!myBranch || myBranch.parentId === null));
      return true;
    });
    return visible.map((a) => ({ ...a, read: a.readBy.includes(actorId) }));
  }, [all, branches, orgs, scope, me, role, actorId]);
}

export function useOrganisation(id: string | undefined) {
  const orgs = useStore((s) => s.organisations);
  return useMemo(() => orgs.find((o) => o.id === id), [orgs, id]);
}

export function useOrgLookup() {
  const orgs = useStore((s) => s.organisations);
  return useMemo(() => {
    const map = new Map(orgs.map((o) => [o.id, o]));
    return (id: string) => map.get(id);
  }, [orgs]);
}

export function useUnitLookup() {
  const units = useStore((s) => s.units);
  return useMemo(() => {
    const map = new Map(units.map((u) => [u.id, u]));
    return (id: string) => map.get(id);
  }, [units]);
}

export function useCategoryLookup() {
  const cats = useStore((s) => s.categories);
  return useMemo(() => {
    const map = new Map(cats.map((c) => [c.id, c]));
    return (id: string) => map.get(id as never);
  }, [cats]);
}

/** Base path for incident detail links per role. */
export function incidentPath(role: RoleKey, id: string) {
  const base = { public: '/app/reports', personnel: '/personnel/incidents', org_admin: '/org/incidents', command: '/command/incidents', super_admin: '/admin/incidents' }[role];
  return `${base}/${id}`;
}
