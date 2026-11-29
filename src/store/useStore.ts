/*
 * Central demonstration store.
 * All five role interfaces read and write the same records here, so an incident
 * reported by the public user is the same object personnel verify and admins oversee.
 * State persists to localStorage. This file is the seam a real API client would replace.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { COMMAND_ORG_ID, DEFAULT_ORG_SETTINGS, DEFAULT_PREFERENCES, DEMO_IDS, DEMO_ORG_ID, generateDemoData, type DemoData } from '@/data/seed';
import { routeIncident } from '@/services/routing';
import { TOWNS } from '@/data/ghana';
import { levelsFor, routeToBranch, subtreeIds, validateBranch } from '@/services/hierarchy';
import { ESCALATION_LABELS, nowIso, SEVERITY_LABELS, STATUS_LABELS, uid } from '@/lib/utils';
import type {
  ActivityLog,
  Announcement,
  Evidence,
  OrgBranch,
  AppNotification,
  Broadcast,
  CategoryConfig,
  CommandScope,
  CoordinationStatus,
  Draft,
  EscalationLevel,
  Incident,
  IncidentStatus,
  Integration,
  Invitation,
  Organisation,
  OrgRoleKey,
  OrgSettings,
  Personnel,
  Preferences,
  PublicUser,
  ReportForm,
  ResponseUnit,
  RoleKey,
  SecuritySettings,
  Severity,
  SituationReport,
  SystemSettings,
  TimelineEvent,
  UnitStatus,
} from '@/types';
import type { Permission } from '@/config/roles';

export interface Session {
  role: RoleKey | null;
  offline: boolean;
  simulateSyncFailure: boolean;
  lastSyncAt: string | null;
  /** Which demo personnel identity the personnel role is acting as (demo branch switcher). */
  actingAs?: string | null;
}

export interface AccountRequestInput {
  orgId: string;
  branchId: string;
  name: string;
  staffId: string;
  email: string;
  phone: string;
  rank: string;
  requestedRole: OrgRoleKey;
  note: string;
}

export type BranchInput = Pick<OrgBranch, 'orgId' | 'parentId' | 'level' | 'name' | 'region' | 'district' | 'town' | 'phone' | 'email'> & { id?: string; lat?: number; lng?: number };

export interface Actor {
  id: string;
  name: string;
  role: RoleKey;
  orgId?: string;
}

interface Actions {
  /* session */
  enterRole: (role: RoleKey) => void;
  setActingAs: (personnelId: string) => void;

  /* hierarchy & access (simulated; must be enforced by the backend in production) */
  saveBranch: (b: BranchInput) => { ok: true; id: string } | { ok: false; error: string };
  moveBranch: (id: string, parentId: string) => string | null;
  setBranchStatus: (id: string, status: OrgBranch['status']) => void;
  setBranchAdmin: (id: string, personnelId: string | undefined) => void;
  setOrgLevels: (orgId: string, levels: string[]) => string | null;
  requestAccount: (req: AccountRequestInput) => string;
  assignPersonnelBranch: (id: string, branchId: string) => void;

  /* updates & news */
  publishAnnouncement: (a: Omit<Announcement, 'id' | 'publishedAt' | 'readBy' | 'issuer' | 'issuerRole'>) => void;
  markAnnouncementsRead: (ids: string[], read?: boolean) => void;

  /* public follow-up */
  addReportInfo: (incidentId: string, text: string, evidence?: Evidence[]) => void;
  signOut: () => void;
  setOffline: (offline: boolean) => void;
  setSimulateSyncFailure: (v: boolean) => void;
  resetDemo: () => void;

  /* public reporting */
  submitReport: (form: ReportForm) => Incident;
  saveDraft: (draft: { id?: string; form: ReportForm; step: number }) => string;
  deleteDraft: (id: string) => void;
  queueReport: (form: ReportForm, draftId?: string) => string;
  removeOutbox: (id: string) => void;
  syncOutbox: (ids?: string[]) => Promise<{ sent: number; failed: number }>;
  respondToInfoRequest: (incidentId: string, response: string) => void;

  /* incident workflow */
  setStatus: (incidentId: string, status: IncidentStatus, opts?: { publicDetail?: string; internalDetail?: string }) => void;
  requestInfo: (incidentId: string, message: string) => void;
  rejectIncident: (incidentId: string, reason: string) => void;
  setSeverity: (incidentId: string, severity: Severity, reason?: string) => void;
  addNote: (incidentId: string, body: string) => void;
  assignUnits: (incidentId: string, unitIds: string[], note?: string) => void;
  releaseUnit: (incidentId: string, unitId: string) => void;
  setEscalation: (incidentId: string, level: EscalationLevel, reason: string) => void;
  setCoordination: (incidentId: string, status: CoordinationStatus, note?: string) => void;
  addCoordinatingOrg: (incidentId: string, orgId: string) => void;
  requestEscalation: (incidentId: string, reason: string) => void;

  /* notifications */
  markNotificationRead: (id: string, read?: boolean) => void;
  markAllNotificationsRead: (ids: string[]) => void;
  deleteNotification: (id: string) => void;

  /* communication */
  sendMessage: (threadId: string, body: string, kind?: 'message' | 'note') => void;
  createThread: (t: { scope: 'personnel' | 'command'; title: string; incidentId?: string; orgId?: string; body: string }) => string;
  markThreadRead: (threadId: string) => void;

  /* organisation */
  updateOrganisation: (orgId: string, patch: Partial<Organisation>) => void;
  addPersonnel: (p: Omit<Personnel, 'id' | 'joinedAt' | 'lastActive' | 'badge'> & { badge?: string }) => void;
  updatePersonnel: (id: string, patch: Partial<Personnel>) => void;
  setPersonnelStatus: (id: string, status: Personnel['status']) => void;
  invitePersonnel: (inv: Pick<Invitation, 'name' | 'email' | 'role' | 'unitId' | 'branchId'>) => void;
  setInvitationStatus: (id: string, status: Invitation['status']) => void;
  resendInvitation: (id: string) => void;
  setRolePermission: (orgId: string, role: OrgRoleKey, perm: Permission, enabled: boolean) => void;
  resetRolePermissions: (orgId: string) => void;
  upsertUnit: (unit: Omit<ResponseUnit, 'id'> & { id?: string }) => void;
  deleteUnit: (id: string) => void;
  setUnitStatus: (id: string, status: UnitStatus) => void;
  updateOrgSettings: (orgId: string, patch: Partial<OrgSettings>) => void;

  /* super admin */
  updateUser: (id: string, patch: Partial<PublicUser>) => void;
  addOrganisation: (o: Omit<Organisation, 'id' | 'createdAt'>) => void;
  setOrganisationStatus: (id: string, status: Organisation['status'], reason?: string) => void;
  reviewPersonnel: (id: string, decision: 'approve' | 'reject' | 'info', message?: string, opts?: { role?: OrgRoleKey; branchId?: string }) => void;
  upsertCategory: (c: CategoryConfig) => void;
  upsertBroadcast: (b: Omit<Broadcast, 'id' | 'createdAt' | 'createdBy'> & { id?: string }) => void;
  deleteBroadcast: (id: string) => void;
  sendBroadcast: (id: string) => void;
  updateIntegration: (id: string, patch: Partial<Integration>) => void;
  updateSystemSettings: (patch: Partial<SystemSettings>) => void;
  updateSecuritySettings: (patch: Partial<SecuritySettings>) => void;

  /* command */
  setCommandScope: (scope: CommandScope) => void;
  createSitrep: (s: Omit<SituationReport, 'id' | 'createdAt' | 'createdBy'>) => SituationReport;

  /* profile */
  updateProfile: (patch: { name?: string; email?: string; phone?: string; region?: string }) => void;
  setPreferences: (prefs: Preferences) => void;
}

export type StoreState = DemoData & { session: Session } & Actions;

const STORAGE_KEY = 'alert-bridge-demo';

/** localStorage wrapper that never throws (private mode, quota, blocked storage). */
const safeStorage = {
  getItem: (name: string) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string) => {
    try {
      localStorage.setItem(name, value);
    } catch (err) {
      console.warn('[Alert Bridge] Could not persist demo data (storage full or blocked).', err);
    }
  },
  removeItem: (name: string) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

const initialSession: Session = { role: null, offline: false, simulateSyncFailure: false, lastSyncAt: null, actingAs: null };

/** The personnel record the personnel role is currently acting as. */
export function personnelIdOf(session: Session) {
  return session.actingAs || DEMO_IDS.personnel;
}

export function actorFor(state: Pick<StoreState, 'session' | 'personnel' | 'users' | 'superAdmin'>): Actor {
  const role = state.session.role ?? 'public';
  switch (role) {
    case 'public': {
      const u = state.users.find((x) => x.id === DEMO_IDS.public);
      return { id: DEMO_IDS.public, name: u?.name ?? 'Public user', role };
    }
    case 'personnel':
    case 'org_admin':
    case 'command': {
      const pid = role === 'personnel' ? personnelIdOf(state.session) : DEMO_IDS[role];
      const p = state.personnel.find((x) => x.id === pid);
      return { id: pid, name: p?.name ?? 'Personnel', role, orgId: p?.orgId };
    }
    case 'super_admin':
      return { id: DEMO_IDS.super_admin, name: state.superAdmin.name, role };
  }
}

export function emptyReportForm(): ReportForm {
  return {
    category: '',
    title: '',
    description: '',
    severity: '',
    occurredAt: '',
    peopleAffected: '',
    extraInfo: '',
    details: {},
    location: { region: '', district: '', town: '', landmark: '', lat: null, lng: null },
    evidence: [],
  };
}

export const useStore = create<StoreState>()(
  persist(
    immer((set, get) => {
      /* ---------- internal helpers (mutate immer drafts) ---------- */
      type S = StoreState;
      const actor = () => actorFor(get());

      const log = (s: S, entry: Omit<ActivityLog, 'id' | 'at' | 'actor' | 'actorId' | 'actorRole'> & { actorOverride?: Actor }) => {
        const a = entry.actorOverride ?? actorFor(s);
        const { actorOverride: _ignored, ...rest } = entry;
        s.logs.unshift({ id: uid('log'), at: nowIso(), actor: a.name, actorId: a.id, actorRole: a.role, orgId: rest.orgId ?? a.orgId, ...rest });
      };

      const notify = (s: S, n: Omit<AppNotification, 'id' | 'read' | 'at'>) => {
        s.notifications.unshift({ id: uid('ntf'), read: false, at: nowIso(), ...n });
      };

      const addEvent = (inc: Incident, e: Omit<TimelineEvent, 'id' | 'at' | 'actor'> & { actor?: string }, actorName: string) => {
        const ev: TimelineEvent = { id: uid('evt'), at: nowIso(), actor: e.actor ?? actorName, ...e };
        inc.timeline.push(ev);
        inc.updatedAt = ev.at;
        return ev;
      };

      const notifyReporter = (s: S, inc: Incident, title: string, body: string) => {
        notify(s, { role: 'public', userId: inc.reporterId, title: `${title} · ${inc.ref}`, body, category: 'status', link: `/app/reports/${inc.id}` });
      };

      const inCommandScope = (s: S, inc: Incident) => {
        const sc = s.commandScope;
        if (sc.type === 'regional') return sc.regions.includes(inc.location.region);
        if (sc.type === 'district') return sc.districts.includes(inc.location.district);
        return inc.orgIds.some((o) => sc.orgIds.includes(o));
      };

      const releaseUnits = (s: S, inc: Incident) => {
        for (const uidv of inc.unitIds) {
          const u = s.units.find((x) => x.id === uidv);
          const stillBusy = s.incidents.some((o) => o.id !== inc.id && o.unitIds.includes(uidv) && ['assigned', 'in_progress'].includes(o.status));
          if (u && !stillBusy && ['assigned', 'en_route', 'on_scene'].includes(u.status)) u.status = 'available';
        }
      };

      const buildIncident = (s: S, form: ReportForm): Incident => {
        const a = actorFor(s);
        const reporter = s.users.find((u) => u.id === DEMO_IDS.public);
        const now = nowIso();
        const category = form.category || 'other';
        const { orgIds, leadOrgId } = routeIncident(category, form.location.region, s.organisations, s.categories);
        const ref = `AB-${new Date().getFullYear()}-${String(s.refCounter).padStart(5, '0')}`;
        s.refCounter += 1;
        const orgNames = orgIds.map((o) => s.organisations.find((x) => x.id === o)?.shortName).join(', ');
        const id = uid('inc');
        return {
          id,
          ref,
          category,
          title: form.title.trim(),
          description: form.description.trim(),
          severity: (form.severity || 'moderate') as Severity,
          status: 'submitted',
          escalation: 'normal',
          coordination: orgIds.length > 1 || form.severity === 'critical' || form.severity === 'high' ? 'awaiting' : 'coordinated',
          reporterId: reporter?.id ?? a.id,
          reporterName: reporter?.name ?? a.name,
          reporterPhone: reporter?.phone ?? '',
          location: {
            region: form.location.region,
            district: form.location.district,
            town: form.location.town,
            landmark: form.location.landmark,
            lat: form.location.lat ?? 0,
            lng: form.location.lng ?? 0,
          },
          peopleAffected: form.peopleAffected ? Number(form.peopleAffected) : null,
          occurredAt: form.occurredAt ? new Date(form.occurredAt).toISOString() : now,
          submittedAt: now,
          updatedAt: now,
          details: { ...form.details },
          extraInfo: form.extraInfo,
          evidence: form.evidence.map((e) => ({ ...e })),
          orgIds,
          leadOrgId,
          routing: orgIds.flatMap((oid) => {
            const r = routeToBranch(s.branches, oid, form.location);
            return r ? [{ orgId: oid, branchId: r.branchId, reason: r.reason, at: now }] : [];
          }),
          unitIds: [],
          personnelIds: [],
          timeline: [
            {
              id: uid('evt'),
              at: now,
              kind: 'status',
              status: 'submitted',
              title: 'Report received',
              detail: `Reference ${ref} issued. Routed to ${orgNames || 'the platform'} (demonstration routing — no real service was contacted).`,
              actor: reporter?.name ?? a.name,
              visibility: 'public',
            },
          ],
          notes: [],
          source: 'user',
        };
      };

      const publishIncident = (s: S, inc: Incident) => {
        s.incidents.unshift(inc);
        notifyReporter(s, inc, 'Report received (demo)', 'Your demonstration report was recorded. No emergency service has been contacted.');
        for (const orgId of inc.orgIds) {
          notify(s, { role: 'personnel', orgId, title: `New ${inc.severity} incident routed · ${inc.ref}`, body: `${inc.title} at ${inc.location.town || inc.location.region}.`, category: 'report', link: `/personnel/incidents/${inc.id}` });
          if (inc.severity === 'critical') notify(s, { role: 'org_admin', orgId, title: `Critical incident received · ${inc.ref}`, body: inc.title, category: 'report', link: `/org/incidents/${inc.id}` });
        }
        if (inCommandScope(s, inc) && (inc.severity === 'critical' || inc.severity === 'high' || inc.orgIds.length > 1)) {
          notify(s, { role: 'command', title: `Incident awaiting coordination · ${inc.ref}`, body: `${inc.title} (${SEVERITY_LABELS[inc.severity]}) in ${inc.location.town || inc.location.region}.`, category: 'report', link: `/command/incidents/${inc.id}` });
        }
        log(s, { action: 'Report submitted', target: inc.ref, details: `${inc.title} — routed to ${inc.orgIds.length} organisation(s).`, category: 'incident', orgId: inc.leadOrgId });
      };

      const withIncident = (incidentId: string, fn: (s: S, inc: Incident, a: Actor) => void) =>
        set((s) => {
          const inc = s.incidents.find((x) => x.id === incidentId);
          if (!inc) return;
          fn(s, inc, actorFor(s));
        });

      return {
        ...generateDemoData(),
        session: { ...initialSession },

        /* ---------- session ---------- */
        enterRole: (role) =>
          set((s) => {
            s.session.role = role;
          }),
        setActingAs: (personnelId) =>
          set((s) => {
            s.session.actingAs = personnelId;
          }),

        /* ---------- hierarchy ---------- */
        saveBranch: (b) => {
          const st = get();
          const org = st.organisations.find((o) => o.id === b.orgId);
          const error = validateBranch(st.branches, org, b);
          if (error) return { ok: false as const, error };
          const id = b.id ?? uid('br');
          set((s) => {
            const existing = b.id ? s.branches.find((x) => x.id === b.id) : undefined;
            const town = TOWN_COORDS(b.town);
            if (existing) {
              Object.assign(existing, { ...b, name: b.name.trim(), lat: b.lat ?? town?.lat ?? existing.lat, lng: b.lng ?? town?.lng ?? existing.lng });
              log(s, { action: 'Branch updated', target: existing.name, details: `${org?.shortName} · ${levelsFor(org)[existing.level]}`, category: 'organisation', orgId: b.orgId });
            } else {
              s.branches.push({ ...b, id, name: b.name.trim(), lat: b.lat ?? town?.lat ?? 0, lng: b.lng ?? town?.lng ?? 0, status: 'active', createdAt: nowIso() });
              log(s, { action: 'Branch created', target: b.name.trim(), details: `${org?.shortName} · ${levelsFor(org)[b.level]}`, category: 'organisation', orgId: b.orgId });
            }
          });
          return { ok: true as const, id };
        },
        moveBranch: (id, parentId) => {
          const st = get();
          const br = st.branches.find((x) => x.id === id);
          if (!br) return 'Branch not found.';
          const org = st.organisations.find((o) => o.id === br.orgId);
          const error = validateBranch(st.branches, org, { ...br, parentId });
          if (error) return error;
          set((s) => {
            const x = s.branches.find((y) => y.id === id)!;
            const from = s.branches.find((y) => y.id === x.parentId)?.name ?? 'top level';
            x.parentId = parentId;
            log(s, { action: 'Branch moved', target: x.name, details: `From ${from} to ${s.branches.find((y) => y.id === parentId)?.name}`, category: 'organisation', orgId: x.orgId });
          });
          return null;
        },
        setBranchStatus: (id, status) =>
          set((s) => {
            const ids = status === 'inactive' ? subtreeIds(s.branches, id) : new Set([id]);
            for (const b of s.branches) if (ids.has(b.id)) b.status = status;
            const b = s.branches.find((x) => x.id === id);
            if (b) log(s, { action: status === 'active' ? 'Branch activated' : 'Branch deactivated', target: b.name, details: status === 'inactive' && ids.size > 1 ? `Including ${ids.size - 1} sub-branch(es). Incidents will route to the next active level.` : '', category: 'organisation', orgId: b.orgId });
          }),
        setBranchAdmin: (id, personnelId) =>
          set((s) => {
            const b = s.branches.find((x) => x.id === id);
            if (!b) return;
            b.adminId = personnelId;
            const p = s.personnel.find((x) => x.id === personnelId);
            if (p && b.parentId === null && p.role !== 'org_admin') p.role = 'org_admin';
            log(s, { action: 'Branch administrator assigned', target: b.name, details: p ? p.name : 'Administrator removed', category: 'security', orgId: b.orgId });
          }),
        setOrgLevels: (orgId, levels) => {
          const clean = levels.map((l) => l.trim()).filter(Boolean);
          if (clean.length === 0) return 'An organisation needs at least one level.';
          if (new Set(clean.map((l) => l.toLowerCase())).size !== clean.length) return 'Level names must be unique.';
          const used = Math.max(-1, ...get().branches.filter((b) => b.orgId === orgId).map((b) => b.level));
          if (used >= clean.length) return `Branches already use ${used + 1} levels. Move or remove the lowest branches before removing a level.`;
          set((s) => {
            const o = s.organisations.find((x) => x.id === orgId);
            if (!o) return;
            o.levels = clean;
            log(s, { action: 'Hierarchy levels changed', target: o.name, details: clean.join(' › '), category: 'organisation', orgId });
          });
          return null;
        },
        requestAccount: (req) => {
          const id = uid('p');
          set((s) => {
            const org = s.organisations.find((o) => o.id === req.orgId);
            const branch = s.branches.find((b) => b.id === req.branchId);
            const now = nowIso();
            // Always created as pending: a request never grants access by itself.
            s.personnel.push({
              id,
              name: req.name.trim(),
              email: req.email.trim(),
              phone: req.phone.trim(),
              orgId: req.orgId,
              role: 'read_only',
              title: req.rank.trim(),
              badge: 'Pending',
              staffId: req.staffId.trim(),
              status: 'pending',
              branchId: req.branchId,
              region: branch?.region ?? org?.region ?? '',
              joinedAt: now,
              lastActive: now,
              approval: { requestedAt: now, note: req.note.trim(), documents: [], requestedRole: req.requestedRole, source: 'request' },
            });
            log(s, { action: 'Account requested', target: req.name.trim(), details: `${org?.shortName} · ${branch?.name} (pending approval)`, category: 'personnel', orgId: req.orgId, actorOverride: { id, name: req.name.trim(), role: 'personnel', orgId: req.orgId } });
            notify(s, { role: 'org_admin', orgId: req.orgId, title: `Account request: ${req.name.trim()}`, body: `${req.rank} at ${branch?.name ?? 'a branch'} is waiting for approval.`, category: 'approval', link: '/org/approvals' });
            if (req.requestedRole === 'org_admin') notify(s, { role: 'super_admin', title: `Administrator request: ${req.name.trim()}`, body: `Requested organisation administrator access for ${org?.name}.`, category: 'approval', link: '/admin/approvals' });
          });
          return id;
        },
        assignPersonnelBranch: (id, branchId) =>
          set((s) => {
            const p = s.personnel.find((x) => x.id === id);
            const b = s.branches.find((x) => x.id === branchId);
            if (!p || !b || b.orgId !== p.orgId) return;
            p.branchId = branchId;
            p.region = b.region;
            log(s, { action: 'Personnel reassigned', target: p.name, details: `Now at ${b.name}`, category: 'personnel', orgId: p.orgId });
          }),

        /* ---------- updates & news ---------- */
        publishAnnouncement: (an) =>
          set((s) => {
            const a = actorFor(s);
            const org = s.organisations.find((o) => o.id === a.orgId);
            const issuer = a.role === 'super_admin' ? 'Alert Bridge platform (demo)' : a.role === 'command' ? org?.name ?? a.name : `${a.name}${org ? `, ${org.shortName}` : ''}`;
            s.announcements.unshift({ ...an, id: uid('ann'), publishedAt: nowIso(), readBy: [a.id], issuer, issuerRole: a.role });
            log(s, { action: 'Announcement published (simulated)', target: an.title, details: `${an.audienceLabel} · ${an.priority}`, category: a.role === 'command' ? 'coordination' : 'organisation' });
          }),
        markAnnouncementsRead: (ids, read = true) =>
          set((s) => {
            const a = actorFor(s);
            for (const an of s.announcements) {
              if (!ids.includes(an.id)) continue;
              const has = an.readBy.includes(a.id);
              if (read && !has) an.readBy.push(a.id);
              if (!read && has) an.readBy = an.readBy.filter((x) => x !== a.id);
            }
          }),
        signOut: () =>
          set((s) => {
            s.session.role = null;
          }),
        setOffline: (offline) =>
          set((s) => {
            s.session.offline = offline;
          }),
        setSimulateSyncFailure: (v) =>
          set((s) => {
            s.session.simulateSyncFailure = v;
          }),
        resetDemo: () =>
          set((s) => {
            const fresh = generateDemoData();
            Object.assign(s, fresh);
            s.session = { ...initialSession, role: s.session.role };
          }),

        /* ---------- public reporting ---------- */
        submitReport: (form) => {
          let created: Incident | undefined;
          set((s) => {
            created = buildIncident(s, form);
            publishIncident(s, created);
            s.session.lastSyncAt = nowIso();
          });
          return get().incidents.find((x) => x.id === created!.id)!;
        },
        saveDraft: ({ id, form, step }) => {
          const draftId = id ?? uid('draft');
          set((s) => {
            const existing = s.drafts.find((d) => d.id === draftId);
            const now = nowIso();
            if (existing) {
              existing.form = form;
              existing.step = step;
              existing.updatedAt = now;
            } else {
              s.drafts.unshift({ id: draftId, form, step, createdAt: now, updatedAt: now } satisfies Draft);
            }
          });
          return draftId;
        },
        deleteDraft: (id) =>
          set((s) => {
            s.drafts = s.drafts.filter((d) => d.id !== id);
          }),
        queueReport: (form, draftId) => {
          const id = uid('out');
          set((s) => {
            s.outbox.unshift({ id, form, status: 'pending', createdAt: nowIso(), attempts: 0 });
            if (draftId) s.drafts = s.drafts.filter((d) => d.id !== draftId);
          });
          return id;
        },
        removeOutbox: (id) =>
          set((s) => {
            s.outbox = s.outbox.filter((o) => o.id !== id);
          }),
        syncOutbox: async (ids) => {
          const targets = get().outbox.filter((o) => (ids ? ids.includes(o.id) : o.status !== 'syncing'));
          if (get().session.offline || targets.length === 0) return { sent: 0, failed: 0 };
          set((s) => {
            for (const o of s.outbox) if (targets.some((t) => t.id === o.id)) o.status = 'syncing';
          });
          await new Promise((r) => setTimeout(r, 1400));
          let sent = 0;
          let failed = 0;
          set((s) => {
            const fail = s.session.simulateSyncFailure;
            for (const t of targets) {
              const item = s.outbox.find((o) => o.id === t.id);
              if (!item) continue;
              item.attempts += 1;
              item.lastAttemptAt = nowIso();
              if (fail || s.session.offline) {
                item.status = 'failed';
                item.error = s.session.offline ? 'Connection lost during sync (simulated).' : 'Server did not respond (simulated failure).';
                failed += 1;
              } else {
                const inc = buildIncident(s, item.form);
                inc.timeline[0].detail += ' Submitted from the offline queue.';
                publishIncident(s, inc);
                s.outbox = s.outbox.filter((o) => o.id !== t.id);
                sent += 1;
              }
            }
            if (sent > 0) s.session.lastSyncAt = nowIso();
          });
          return { sent, failed };
        },
        addReportInfo: (incidentId, text, evidence) =>
          withIncident(incidentId, (s, inc, a) => {
            const body = text.trim();
            if (body) inc.extraInfo = [inc.extraInfo, `Added by reporter: ${body}`].filter(Boolean).join('\n');
            if (evidence?.length) inc.evidence.push(...evidence);
            const what = [body && 'a note', evidence?.length && `${evidence.length} file(s)`].filter(Boolean).join(' and ');
            addEvent(inc, { kind: 'note', title: 'Reporter added more information', detail: body || `Added ${what}.`, visibility: 'public' }, a.name);
            for (const orgId of inc.orgIds) notify(s, { role: 'personnel', orgId, title: `Reporter added information · ${inc.ref}`, body: (body || `Added ${what}.`).slice(0, 120), category: 'report', link: `/personnel/incidents/${inc.id}` });
          }),
        requestEscalation: (incidentId, reason) =>
          withIncident(incidentId, (s, inc, a) => {
            inc.coordination = 'awaiting';
            addEvent(inc, { kind: 'escalation', title: 'Escalation requested', detail: reason, visibility: 'internal' }, a.name);
            notify(s, { role: 'command', title: `Escalation requested · ${inc.ref}`, body: `${a.name}: ${reason}`.slice(0, 140), category: 'report', link: `/command/incidents/${inc.id}` });
            for (const orgId of inc.orgIds) notify(s, { role: 'org_admin', orgId, title: `Escalation requested · ${inc.ref}`, body: reason.slice(0, 140), category: 'report', link: `/org/incidents/${inc.id}` });
            log(s, { action: 'Escalation requested', target: inc.ref, details: reason, category: 'coordination' });
          }),
        respondToInfoRequest: (incidentId, response) =>
          withIncident(incidentId, (s, inc, a) => {
            inc.extraInfo = [inc.extraInfo, `Reporter response: ${response}`].filter(Boolean).join('\n');
            inc.infoRequest = undefined;
            inc.status = 'under_review';
            addEvent(inc, { kind: 'status', status: 'under_review', title: 'Reporter provided more information', detail: response, visibility: 'public' }, a.name);
            for (const orgId of inc.orgIds) notify(s, { role: 'personnel', orgId, title: `Reporter responded · ${inc.ref}`, body: response.slice(0, 120), category: 'report', link: `/personnel/incidents/${inc.id}` });
          }),

        /* ---------- incident workflow ---------- */
        setStatus: (incidentId, status, opts) =>
          withIncident(incidentId, (s, inc, a) => {
            const prev = inc.status;
            if (prev === status) return;
            inc.status = status;
            if (status !== 'needs_info') inc.infoRequest = undefined;
            const publicDetail =
              opts?.publicDetail ??
              {
                submitted: 'Report received.',
                under_review: 'Authorised personnel are reviewing the report.',
                needs_info: 'More information has been requested.',
                verified: 'The report has been verified by authorised personnel.',
                assigned: 'A response team has been assigned.',
                in_progress: 'Responders are working on the incident.',
                resolved: 'The incident has been marked as resolved.',
                closed: 'The incident record has been closed.',
                rejected: 'This report has not been progressed.',
              }[status];
            addEvent(inc, { kind: 'status', status, title: STATUS_LABELS[status], detail: publicDetail, visibility: 'public' }, a.name);
            if (opts?.internalDetail) addEvent(inc, { kind: 'note', title: 'Status note', detail: opts.internalDetail, visibility: 'internal' }, a.name);
            if (['resolved', 'closed', 'rejected'].includes(status)) {
              releaseUnits(s, inc);
              if (inc.coordination !== 'stood_down') inc.coordination = 'coordinated';
              if (inc.escalation !== 'normal') inc.escalation = 'normal';
            }
            if (status === 'in_progress') {
              for (const u of s.units) if (inc.unitIds.includes(u.id) && ['assigned', 'en_route'].includes(u.status)) u.status = 'on_scene';
            }
            if (a.role === 'personnel' && !inc.personnelIds.includes(a.id) && ['verified', 'assigned', 'in_progress'].includes(status)) inc.personnelIds.push(a.id);
            notifyReporter(s, inc, STATUS_LABELS[status], publicDetail);
            log(s, { action: `Status: ${STATUS_LABELS[prev]} → ${STATUS_LABELS[status]}`, target: inc.ref, details: opts?.internalDetail ?? publicDetail, category: 'incident', orgId: a.orgId ?? inc.leadOrgId });
          }),
        requestInfo: (incidentId, message) =>
          withIncident(incidentId, (s, inc, a) => {
            inc.status = 'needs_info';
            inc.infoRequest = message;
            addEvent(inc, { kind: 'status', status: 'needs_info', title: 'More information requested', detail: message, visibility: 'public' }, a.name);
            notifyReporter(s, inc, 'More information requested', message);
            log(s, { action: 'More information requested', target: inc.ref, details: message, category: 'incident', orgId: a.orgId });
          }),
        rejectIncident: (incidentId, reason) =>
          withIncident(incidentId, (s, inc, a) => {
            inc.status = 'rejected';
            addEvent(inc, { kind: 'status', status: 'rejected', title: 'Report not progressed', detail: 'This demonstration report could not be verified and has not been progressed.', visibility: 'public' }, a.name);
            addEvent(inc, { kind: 'note', title: 'Rejection reason', detail: reason, visibility: 'internal' }, a.name);
            releaseUnits(s, inc);
            inc.escalation = 'normal';
            notifyReporter(s, inc, 'Report not progressed', 'Your demonstration report could not be verified.');
            log(s, { action: 'Report rejected', target: inc.ref, details: reason, category: 'incident', orgId: a.orgId });
          }),
        setSeverity: (incidentId, severity, reason) =>
          withIncident(incidentId, (s, inc, a) => {
            const prev = inc.severity;
            if (prev === severity) return;
            inc.severity = severity;
            addEvent(inc, { kind: 'severity', title: `Severity ${SEVERITY_LABELS[prev]} → ${SEVERITY_LABELS[severity]}`, detail: reason, visibility: 'internal' }, a.name);
            if (severity === 'critical' && inc.coordination === 'coordinated' && !['resolved', 'closed', 'rejected'].includes(inc.status)) inc.coordination = 'awaiting';
            log(s, { action: 'Severity updated', target: inc.ref, details: `${SEVERITY_LABELS[prev]} → ${SEVERITY_LABELS[severity]}${reason ? ` — ${reason}` : ''}`, category: 'incident', orgId: a.orgId });
            if (severity === 'critical' && inCommandScope(s, inc)) notify(s, { role: 'command', title: `Incident upgraded to critical · ${inc.ref}`, body: inc.title, category: 'report', link: `/command/incidents/${inc.id}` });
          }),
        addNote: (incidentId, body) =>
          withIncident(incidentId, (s, inc, a) => {
            const at = nowIso();
            inc.notes.push({ id: uid('note'), at, author: a.name, authorRole: a.role, body });
            addEvent(inc, { kind: 'note', title: 'Internal note added', detail: body, visibility: 'internal' }, a.name);
            log(s, { action: 'Internal note added', target: inc.ref, details: body.slice(0, 140), category: 'incident', orgId: a.orgId });
          }),
        assignUnits: (incidentId, unitIds, note) =>
          withIncident(incidentId, (s, inc, a) => {
            const fresh = unitIds.filter((u) => !inc.unitIds.includes(u));
            if (fresh.length === 0) return;
            inc.unitIds.push(...fresh);
            const names: string[] = [];
            for (const id of fresh) {
              const u = s.units.find((x) => x.id === id);
              if (!u) continue;
              u.status = 'en_route';
              names.push(`${u.callSign} (${u.name})`);
              for (const pid of u.personnelIds) if (!inc.personnelIds.includes(pid)) inc.personnelIds.push(pid);
              if (!inc.orgIds.includes(u.orgId)) inc.orgIds.push(u.orgId);
            }
            addEvent(inc, { kind: 'assignment', title: 'Units assigned (simulated)', detail: `${names.join(', ')}${note ? ` — ${note}` : ''}. No real responders were contacted.`, visibility: 'internal' }, a.name);
            if (['submitted', 'under_review', 'verified', 'needs_info'].includes(inc.status)) {
              inc.status = 'assigned';
              addEvent(inc, { kind: 'status', status: 'assigned', title: STATUS_LABELS.assigned, detail: 'A response team has been assigned.', visibility: 'public' }, a.name);
              notifyReporter(s, inc, 'Response assigned', 'A response team has been assigned to your report (demonstration).');
            }
            if (inc.coordination === 'awaiting') inc.coordination = 'coordinating';
            if (a.role === 'personnel') notify(s, { role: 'personnel', orgId: a.orgId, title: `Units committed · ${inc.ref}`, body: names.join(', '), category: 'assignment', link: `/personnel/incidents/${inc.id}` });
            log(s, { action: 'Units assigned', target: inc.ref, details: names.join(', '), category: a.role === 'command' ? 'coordination' : 'incident', orgId: a.orgId });
          }),
        releaseUnit: (incidentId, unitId) =>
          withIncident(incidentId, (s, inc, a) => {
            inc.unitIds = inc.unitIds.filter((u) => u !== unitId);
            const u = s.units.find((x) => x.id === unitId);
            if (u) u.status = 'available';
            addEvent(inc, { kind: 'assignment', title: 'Unit released', detail: `${u?.callSign ?? unitId} released and marked available (simulated).`, visibility: 'internal' }, a.name);
            log(s, { action: 'Unit released', target: inc.ref, details: u?.callSign ?? unitId, category: 'incident', orgId: a.orgId });
          }),
        setEscalation: (incidentId, level, reason) =>
          withIncident(incidentId, (s, inc, a) => {
            const prev = inc.escalation;
            if (prev === level) return;
            inc.escalation = level;
            const up = ['normal', 'elevated', 'high_priority', 'critical'].indexOf(level) > ['normal', 'elevated', 'high_priority', 'critical'].indexOf(prev);
            addEvent(inc, { kind: 'escalation', title: `${up ? 'Escalated' : 'De-escalated'}: ${ESCALATION_LABELS[prev]} → ${ESCALATION_LABELS[level]}`, detail: reason, visibility: 'internal' }, a.name);
            if (up && inc.coordination === 'coordinated') inc.coordination = 'coordinating';
            for (const orgId of inc.orgIds) notify(s, { role: 'personnel', orgId, title: `${up ? 'Escalated' : 'De-escalated'} to ${ESCALATION_LABELS[level]} · ${inc.ref}`, body: reason, category: 'report', link: `/personnel/incidents/${inc.id}` });
            log(s, { action: up ? 'Incident escalated' : 'Incident de-escalated', target: inc.ref, details: `${ESCALATION_LABELS[prev]} → ${ESCALATION_LABELS[level]}: ${reason}`, category: 'coordination', orgId: COMMAND_ORG_ID });
          }),
        setCoordination: (incidentId, status, note) =>
          withIncident(incidentId, (s, inc, a) => {
            inc.coordination = status;
            addEvent(inc, { kind: 'coordination', title: `Coordination: ${status.replace('_', ' ')}`, detail: note, visibility: 'internal' }, a.name);
            log(s, { action: 'Coordination updated', target: inc.ref, details: `${status.replace('_', ' ')}${note ? ` — ${note}` : ''}`, category: 'coordination', orgId: COMMAND_ORG_ID });
          }),
        addCoordinatingOrg: (incidentId, orgId) =>
          withIncident(incidentId, (s, inc, a) => {
            if (inc.orgIds.includes(orgId)) return;
            inc.orgIds.push(orgId);
            const org = s.organisations.find((o) => o.id === orgId);
            addEvent(inc, { kind: 'coordination', title: 'Organisation added to response', detail: `${org?.name ?? orgId} brought in by command (simulated).`, visibility: 'internal' }, a.name);
            notify(s, { role: 'personnel', orgId, title: `Your organisation was added to ${inc.ref}`, body: inc.title, category: 'assignment', link: `/personnel/incidents/${inc.id}` });
            log(s, { action: 'Organisation added', target: inc.ref, details: org?.name ?? orgId, category: 'coordination', orgId: COMMAND_ORG_ID });
          }),

        /* ---------- notifications ---------- */
        markNotificationRead: (id, read = true) =>
          set((s) => {
            const n = s.notifications.find((x) => x.id === id);
            if (n) n.read = read;
          }),
        markAllNotificationsRead: (ids) =>
          set((s) => {
            for (const n of s.notifications) if (ids.includes(n.id)) n.read = true;
          }),
        deleteNotification: (id) =>
          set((s) => {
            s.notifications = s.notifications.filter((x) => x.id !== id);
          }),

        /* ---------- communication ---------- */
        sendMessage: (threadId, body, kind = 'message') =>
          set((s) => {
            const t = s.threads.find((x) => x.id === threadId);
            if (!t) return;
            const a = actorFor(s);
            const at = nowIso();
            t.messages.push({ id: uid('msg'), author: a.name, authorRole: a.role, body, at, kind });
            t.updatedAt = at;
            if (!t.participants.includes(a.name)) t.participants.push(a.name);
            if (t.incidentId && kind === 'note') {
              const inc = s.incidents.find((x) => x.id === t.incidentId);
              if (inc) addEvent(inc, { kind: 'note', title: 'Coordination note', detail: body, visibility: 'internal' }, a.name);
            }
          }),
        createThread: ({ scope, title, incidentId, orgId, body }) => {
          const id = uid('thr');
          set((s) => {
            const a = actorFor(s);
            const at = nowIso();
            s.threads.unshift({ id, scope, title, incidentId, orgId, participants: [a.name], messages: [{ id: uid('msg'), author: a.name, authorRole: a.role, body, at, kind: 'message' }], updatedAt: at, unread: 0 });
            log(s, { action: 'Conversation started', target: title, details: body.slice(0, 120), category: scope === 'command' ? 'coordination' : 'incident', orgId: a.orgId });
          });
          return id;
        },
        markThreadRead: (threadId) =>
          set((s) => {
            const t = s.threads.find((x) => x.id === threadId);
            if (t) t.unread = 0;
          }),

        /* ---------- organisation ---------- */
        updateOrganisation: (orgId, patch) =>
          set((s) => {
            const o = s.organisations.find((x) => x.id === orgId);
            if (!o) return;
            Object.assign(o, patch);
            log(s, { action: 'Organisation profile updated', target: o.name, details: Object.keys(patch).join(', '), category: 'organisation', orgId });
          }),
        addPersonnel: (p) =>
          set((s) => {
            const org = s.organisations.find((o) => o.id === p.orgId);
            const now = nowIso();
            const rec: Personnel = { ...p, id: uid('p'), badge: p.badge || `${(org?.shortName ?? 'ORG').replace(/[^A-Z]/g, '').slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`, joinedAt: now, lastActive: now };
            s.personnel.push(rec);
            log(s, { action: 'Personnel added', target: rec.name, details: `${rec.title} (${rec.role.replace('_', ' ')})`, category: 'personnel', orgId: p.orgId });
          }),
        updatePersonnel: (id, patch) =>
          set((s) => {
            const p = s.personnel.find((x) => x.id === id);
            if (!p) return;
            const roleChanged = patch.role && patch.role !== p.role;
            const prevRole = p.role;
            Object.assign(p, patch);
            log(s, { action: roleChanged ? 'Role changed' : 'Personnel updated', target: p.name, details: roleChanged ? `${prevRole} → ${patch.role}` : Object.keys(patch).join(', '), category: 'personnel', orgId: p.orgId });
          }),
        setPersonnelStatus: (id, status) =>
          set((s) => {
            const p = s.personnel.find((x) => x.id === id);
            if (!p) return;
            p.status = status;
            log(s, { action: status === 'inactive' ? 'Personnel deactivated' : 'Personnel reactivated', target: p.name, details: `Demonstration account set to ${status}.`, category: 'personnel', orgId: p.orgId });
          }),
        invitePersonnel: (inv) =>
          set((s) => {
            const a = actorFor(s);
            const now = Date.now();
            s.invitations.unshift({ id: uid('inv'), orgId: a.orgId ?? DEMO_ORG_ID, ...inv, status: 'pending', sentAt: new Date(now).toISOString(), expiresAt: new Date(now + 7 * 86400000).toISOString(), invitedBy: a.name });
            log(s, { action: 'Personnel invited', target: inv.name, details: `${inv.email} as ${inv.role.replace('_', ' ')} (no email sent — demo).`, category: 'personnel' });
          }),
        setInvitationStatus: (id, status) =>
          set((s) => {
            const inv = s.invitations.find((x) => x.id === id);
            if (!inv) return;
            inv.status = status;
            if (status === 'accepted' && !s.personnel.some((p) => p.email === inv.email)) {
              const org = s.organisations.find((o) => o.id === inv.orgId);
              const now = nowIso();
              s.personnel.push({ id: uid('p'), name: inv.name, email: inv.email, phone: '+233 20 555 0000', orgId: inv.orgId, role: inv.role, title: 'New member', badge: `${(org?.shortName ?? 'ORG').replace(/[^A-Z]/g, '').slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`, status: 'active', unitId: inv.unitId, branchId: inv.branchId, region: org?.region ?? '', joinedAt: now, lastActive: now });
            }
            log(s, { action: `Invitation ${status}`, target: inv.name, details: inv.email, category: 'personnel', orgId: inv.orgId });
          }),
        resendInvitation: (id) =>
          set((s) => {
            const inv = s.invitations.find((x) => x.id === id);
            if (!inv) return;
            const now = Date.now();
            inv.status = 'pending';
            inv.sentAt = new Date(now).toISOString();
            inv.expiresAt = new Date(now + 7 * 86400000).toISOString();
            log(s, { action: 'Invitation resent', target: inv.name, details: `${inv.email} (simulated — no email sent)`, category: 'personnel', orgId: inv.orgId });
          }),
        setRolePermission: (orgId, role, perm, enabled) =>
          set((s) => {
            const matrix = s.orgRolePermissions[orgId];
            if (!matrix) return;
            const list = new Set(matrix[role] ?? []);
            if (enabled) list.add(perm);
            else list.delete(perm);
            matrix[role] = [...list];
            log(s, { action: 'Permissions changed', target: role.replace('_', ' '), details: `${enabled ? 'Granted' : 'Removed'} ${perm}`, category: 'security', orgId });
          }),
        resetRolePermissions: (orgId) =>
          set((s) => {
            s.orgRolePermissions[orgId] = JSON.parse(JSON.stringify(generateDemoData().orgRolePermissions[orgId] ?? {}));
            log(s, { action: 'Permissions reset', target: 'All roles', details: 'Restored default permission matrix.', category: 'security', orgId });
          }),
        upsertUnit: (unit) =>
          set((s) => {
            if (unit.id) {
              const u = s.units.find((x) => x.id === unit.id);
              if (u) Object.assign(u, unit);
              log(s, { action: 'Unit updated', target: unit.callSign, details: unit.name, category: 'organisation', orgId: unit.orgId });
            } else {
              s.units.push({ ...unit, id: uid('unit') });
              log(s, { action: 'Unit created', target: unit.callSign, details: unit.name, category: 'organisation', orgId: unit.orgId });
            }
          }),
        deleteUnit: (id) =>
          set((s) => {
            const u = s.units.find((x) => x.id === id);
            s.units = s.units.filter((x) => x.id !== id);
            for (const inc of s.incidents) inc.unitIds = inc.unitIds.filter((x) => x !== id);
            if (u) log(s, { action: 'Unit removed', target: u.callSign, details: u.name, category: 'organisation', orgId: u.orgId });
          }),
        setUnitStatus: (id, status) =>
          set((s) => {
            const u = s.units.find((x) => x.id === id);
            if (!u) return;
            u.status = status;
            log(s, { action: 'Unit availability changed', target: u.callSign, details: status.replace('_', ' '), category: 'organisation', orgId: u.orgId });
          }),
        updateOrgSettings: (orgId, patch) =>
          set((s) => {
            s.orgSettings[orgId] = { ...DEFAULT_ORG_SETTINGS, ...s.orgSettings[orgId], ...patch };
            log(s, { action: 'Organisation settings saved', target: 'Settings', details: Object.keys(patch).join(', '), category: 'organisation', orgId });
          }),

        /* ---------- super admin ---------- */
        updateUser: (id, patch) =>
          set((s) => {
            const u = s.users.find((x) => x.id === id);
            if (!u) return;
            const statusChange = patch.status && patch.status !== u.status;
            Object.assign(u, patch);
            log(s, { action: statusChange ? (patch.status === 'suspended' ? 'User suspended' : 'User reactivated') : 'User updated', target: u.name, details: statusChange ? 'Demonstration account status changed.' : Object.keys(patch).join(', '), category: 'user' });
          }),
        addOrganisation: (o) =>
          set((s) => {
            const id = uid('o');
            s.organisations.push({ ...o, id, createdAt: nowIso() });
            s.orgRolePermissions[id] = JSON.parse(JSON.stringify(generateDemoData().orgRolePermissions['o-fire-ga']));
            log(s, { action: 'Organisation added', target: o.name, details: `${o.type} · ${o.status}`, category: 'organisation' });
          }),
        setOrganisationStatus: (id, status, reason) =>
          set((s) => {
            const o = s.organisations.find((x) => x.id === id);
            if (!o) return;
            o.status = status;
            if (reason) o.requestNote = reason;
            const verb = { approved: 'approved', rejected: 'rejected', suspended: 'suspended', pending: 'returned to pending' }[status];
            log(s, { action: `Organisation ${verb}`, target: o.name, details: reason ?? '', category: 'organisation' });
          }),
        reviewPersonnel: (id, decision, message, opts) =>
          set((s) => {
            const p = s.personnel.find((x) => x.id === id);
            if (!p) return;
            if (decision === 'approve') {
              p.status = 'active';
              p.role = opts?.role ?? p.approval?.requestedRole ?? p.role;
              if (opts?.branchId) p.branchId = opts.branchId;
              if (p.badge === 'Pending') p.badge = `${(s.organisations.find((o) => o.id === p.orgId)?.shortName ?? 'ORG').replace(/[^A-Z]/g, '').slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`;
              if (p.approval) p.approval.infoRequested = undefined;
            }
            if (decision === 'reject') p.status = 'rejected';
            if (decision === 'info' && p.approval) p.approval.infoRequested = message;
            const action = { approve: 'Personnel approved', reject: 'Personnel rejected', info: 'More information requested' }[decision];
            log(s, { action, target: p.name, details: message ?? '', category: 'personnel' });
            notify(s, { role: 'org_admin', orgId: p.orgId, title: `${action}: ${p.name}`, body: message || 'Decision recorded in the activity log.', category: 'approval', link: '/org/personnel' });
          }),
        upsertCategory: (c) =>
          set((s) => {
            const idx = s.categories.findIndex((x) => x.id === c.id);
            if (idx >= 0) s.categories[idx] = c;
            else s.categories.push(c);
            log(s, { action: idx >= 0 ? 'Category updated' : 'Category added', target: c.name, details: c.active ? 'Active' : 'Inactive', category: 'system' });
          }),
        upsertBroadcast: (b) =>
          set((s) => {
            if (b.id) {
              const x = s.broadcasts.find((y) => y.id === b.id);
              if (x) Object.assign(x, b);
            } else {
              s.broadcasts.unshift({ ...b, id: uid('bc'), createdAt: nowIso(), createdBy: s.superAdmin.name });
            }
            log(s, { action: b.id ? 'Notification updated' : 'Notification created', target: b.title, details: `${b.status} · audience ${b.audience}`, category: 'system' });
          }),
        deleteBroadcast: (id) =>
          set((s) => {
            s.broadcasts = s.broadcasts.filter((x) => x.id !== id);
          }),
        sendBroadcast: (id) =>
          set((s) => {
            const b = s.broadcasts.find((x) => x.id === id);
            if (!b) return;
            b.status = 'sent';
            b.sentAt = nowIso();
            const roles: RoleKey[] = b.audience === 'all' ? ['public', 'personnel', 'org_admin', 'command'] : [b.audience];
            for (const role of roles) {
              notify(s, {
                role,
                userId: role === 'public' ? DEMO_IDS.public : undefined,
                orgId: role === 'personnel' || role === 'org_admin' ? DEMO_ORG_ID : undefined,
                title: b.title,
                body: b.body,
                category: 'system',
              });
            }
            log(s, { action: 'Notification sent (in-app demo)', target: b.title, details: `Audience: ${b.audience}`, category: 'system' });
          }),
        updateIntegration: (id, patch) =>
          set((s) => {
            const i = s.integrations.find((x) => x.id === id);
            if (!i) return;
            Object.assign(i, patch, { updatedAt: nowIso() });
            log(s, { action: 'Integration updated', target: i.name, details: patch.status ? `Status → ${patch.status}` : 'Configuration saved (demo).', category: 'system' });
          }),
        updateSystemSettings: (patch) =>
          set((s) => {
            Object.assign(s.systemSettings, patch);
            log(s, { action: 'System settings saved', target: 'Platform', details: Object.keys(patch).join(', '), category: 'system' });
          }),
        updateSecuritySettings: (patch) =>
          set((s) => {
            Object.assign(s.securitySettings, patch);
            log(s, { action: 'Security settings saved', target: 'Platform', details: Object.keys(patch).join(', '), category: 'security' });
          }),

        /* ---------- command ---------- */
        setCommandScope: (scope) =>
          set((s) => {
            s.commandScope = scope;
            log(s, { action: 'Operational scope changed', target: scope.type, details: [...scope.regions, ...scope.districts].join(', ') || `${scope.orgIds.length} organisation(s)`, category: 'coordination', orgId: COMMAND_ORG_ID });
          }),
        createSitrep: (sr) => {
          const rec: SituationReport = { ...sr, id: uid('sit'), createdAt: nowIso(), createdBy: actor().name };
          set((s) => {
            s.sitreps.unshift(rec);
            log(s, { action: 'Situation report generated', target: rec.title, details: rec.scopeLabel, category: 'coordination', orgId: COMMAND_ORG_ID });
          });
          return rec;
        },

        /* ---------- profile ---------- */
        updateProfile: (patch) =>
          set((s) => {
            const a = actorFor(s);
            if (a.role === 'public') {
              const u = s.users.find((x) => x.id === a.id);
              if (u) Object.assign(u, patch);
            } else if (a.role === 'super_admin') {
              Object.assign(s.superAdmin, { name: patch.name ?? s.superAdmin.name, email: patch.email ?? s.superAdmin.email, phone: patch.phone ?? s.superAdmin.phone });
            } else {
              const p = s.personnel.find((x) => x.id === a.id);
              if (p) Object.assign(p, { name: patch.name ?? p.name, email: patch.email ?? p.email, phone: patch.phone ?? p.phone });
            }
          }),
        setPreferences: (prefs) =>
          set((s) => {
            const a = actorFor(s);
            s.preferences[a.id] = prefs;
          }),
      };
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      // Version 2 added the organisation hierarchy. Older saved demo data is replaced with a fresh seed.
      migrate: () => ({ ...generateDemoData(), session: { ...initialSession } }) as unknown as StoreState,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => {
        // Persist data only; actions are recreated on load.
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') out[k] = v;
        return out as Partial<StoreState>;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<StoreState>;
        // Syncing items cannot survive a reload; return them to the queue.
        const outbox = (p.outbox ?? current.outbox).map((o) => (o.status === 'syncing' ? { ...o, status: 'pending' as const } : o));
        return { ...current, ...p, outbox, session: { ...current.session, ...(p.session ?? {}) } };
      },
    },
  ),
);

function TOWN_COORDS(name: string) {
  return TOWNS.find((t) => t.name === name);
}

export function getPreferences(prefs: Record<string, Preferences>, id: string): Preferences {
  return prefs[id] ?? DEFAULT_PREFERENCES;
}
