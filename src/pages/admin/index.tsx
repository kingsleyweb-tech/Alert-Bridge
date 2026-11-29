import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  HelpCircle,
  Megaphone,
  Pencil,
  Plug,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users as UsersIcon,
  XCircle,
} from 'lucide-react';
import type {
  Broadcast,
  CategoryConfig,
  CategoryId,
  Integration,
  IntegrationStatus,
  Organisation,
  OrgStatus,
  OrgType,
  Personnel,
  PublicUser,
  SecuritySettings,
  SystemSettings,
} from '@/types';
import { useStore } from '@/store/useStore';
import { ORG_ROLE_LABELS, ROLE_ORDER, ROLES, type Permission } from '@/config/roles';
import { REGION_NAMES, REGIONS } from '@/data/ghana';
import { useOrgLookup, useScopedIncidents } from '@/hooks/useScope';
import { cn, formatDate, formatDateTime, OPEN_STATUSES, ORG_TYPE_LABELS, pluralise, timeAgo, todayLabel, toLocalInput } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, FilterSelect, SearchInput, SelectInput, TextArea, TextInput, Toggle } from '@/components/ui/Field';
import { CategoryIcon, Pill } from '@/components/ui/Badges';
import { Avatar, DetailList, EmptyState, KeyFigures, Notice, PageHeader, Section, SectionLink, Tabs } from '@/components/ui/Misc';
import { DataTable, useTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, Drawer, Modal } from '@/components/ui/Overlay';
import { IncidentExplorer } from '@/components/incidents/IncidentExplorer';
import { IncidentList } from '@/components/views/MapExplorer';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { ActivityLogView } from '@/components/views/ActivityLogView';
import { RecentActivity } from '@/components/views/RecentActivity';
import { GH_PHONE_RE, ProfileForm } from '@/components/views/ProfileSettings';
import { toast } from '@/store/toast';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ORG_STATUS_TONE: Record<OrgStatus, 'success' | 'warning' | 'critical' | 'neutral'> = { approved: 'success', pending: 'warning', rejected: 'critical', suspended: 'neutral' };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1).replace('_', ' ');

/* ---------------- Overview ---------------- */

export function Overview() {
  const incidents = useScopedIncidents();
  const users = useStore((s) => s.users);
  const orgs = useStore((s) => s.organisations);
  const personnel = useStore((s) => s.personnel);
  const logs = useStore((s) => s.logs);
  const open = useMemo(() => incidents.filter((i) => OPEN_STATUSES.includes(i.status)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)), [incidents]);
  const pendingOrgs = orgs.filter((o) => o.status === 'pending');
  const pendingPeople = personnel.filter((p) => p.status === 'pending');
  const pending = pendingOrgs.length + pendingPeople.length;
  const critical = open.filter((i) => i.severity === 'critical').length;

  return (
    <>
      <PageHeader
        eyebrow={<span className="text-[13px] font-medium text-muted">{todayLabel()} · Platform administration</span>}
        title="Platform overview"
        description="Every organisation, user and incident on the demonstration platform."
      />
      <KeyFigures
        lead={{
          label: 'Needs your decision',
          value: pending,
          tone: pending ? 'warning' : 'success',
          body: pending ? `${pluralise(pendingOrgs.length, 'organisation request')} and ${pluralise(pendingPeople.length, 'personnel approval')} are waiting.` : 'Nothing is waiting for approval.',
          action: (
            <ButtonLink to={pendingPeople.length ? '/admin/approvals' : '/admin/organisations'} iconRight={<ArrowRight className="size-4" />}>
              Review requests
            </ButtonLink>
          ),
        }}
        figures={[
          { label: 'Open incidents', value: open.length, hint: `${pluralise(critical, 'critical incident')} · read-only oversight`, to: '/admin/incidents' },
          { label: 'Organisations', value: orgs.filter((o) => o.status === 'approved').length, hint: `${users.length} public users · ${personnel.filter((p) => p.status === 'active').length} personnel`, to: '/admin/organisations' },
        ]}
      />
      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <Section title="Waiting for a decision" action={<SectionLink to="/admin/approvals">Approvals</SectionLink>}>
          {pending === 0 ? (
            <p className="rounded-2xl bg-wash px-4 py-4 text-sm text-muted">Nothing pending.</p>
          ) : (
            <ul className="-mx-2">
              {[
                ...pendingOrgs.map((o) => ({ id: o.id, to: '/admin/organisations', title: o.name, sub: `Organisation request · ${timeAgo(o.createdAt)}` })),
                ...pendingPeople.map((p) => ({ id: p.id, to: '/admin/approvals', title: p.name, sub: `Personnel approval · ${p.title}` })),
              ]
                .slice(0, 6)
                .map((r) => (
                  <li key={r.id} className="group/row">
                    <Link to={r.to} className="flex items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-wash">
                      <span className="flex min-w-0 flex-1 items-center gap-3 border-b border-line py-3 group-last/row:border-transparent">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">{r.title}</span>
                          <span className="block truncate text-[13px] text-muted">{r.sub}</span>
                        </span>
                        <Pill tone="warning">Pending</Pill>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          )}
        </Section>
        <Section title="Latest open incidents" action={<SectionLink to="/admin/incidents">Oversight</SectionLink>}>
          <IncidentList incidents={open} limit={5} />
        </Section>
      </div>
      <Section title="Recent platform activity" className="mt-12" action={<SectionLink to="/admin/audit">Audit logs</SectionLink>}>
        <RecentActivity logs={logs} limit={5} />
      </Section>
    </>
  );
}

/* ---------------- Incidents / analytics / audit ---------------- */

export function Incidents() {
  const incidents = useScopedIncidents();
  return (
    <>
      <PageHeader title="Incident oversight" description="Read-only view of every incident on the platform. Operational actions belong to the responsible organisations." />
      <IncidentExplorer incidents={incidents} columns={['ref', 'title', 'category', 'severity', 'status', 'region', 'org', 'submitted']} filters={['category', 'severity', 'status', 'region', 'org', 'date']} exportName="platform-incidents" />
    </>
  );
}

export function Analytics() {
  const incidents = useScopedIncidents();
  return (
    <>
      <PageHeader title="Platform analytics" description="Platform-wide volume, severity and response by region." />
      <AnalyticsView incidents={incidents} breakdown="region" exportName="platform-analytics" />
    </>
  );
}

export function Audit() {
  const logs = useStore((s) => s.logs);
  return (
    <>
      <PageHeader title="Audit logs" description="Every action recorded on the platform, by every role. Exportable as CSV." />
      <ActivityLogView logs={logs} exportName="audit-log" />
    </>
  );
}

/* ---------------- Users ---------------- */

export function Users() {
  const users = useStore((s) => s.users);
  const incidents = useStore((s) => s.incidents);
  const updateUser = useStore((s) => s.updateUser);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [region, setRegion] = useState('');
  const [viewing, setViewing] = useState<PublicUser | null>(null);
  const [editing, setEditing] = useState<PublicUser | null>(null);
  const [toggling, setToggling] = useState<PublicUser | null>(null);
  const reports = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of incidents) m.set(i.reporterId, (m.get(i.reporterId) ?? 0) + 1);
    return m;
  }, [incidents]);
  const rows = useMemo(() => users.filter((u) => (!q || `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q.toLowerCase())) && (!status || u.status === status) && (!region || u.region === region)), [users, q, status, region]);
  const cols: Column<PublicUser>[] = [
    {
      key: 'name',
      header: 'Name',
      sortValue: (u) => u.name,
      cell: (u) => (
        <span className="flex items-center gap-3">
          <Avatar name={u.name} size="sm" />
          <span>
            <span className="block font-medium">{u.name}</span>
            <span className="block text-[13px] text-muted">{u.email}</span>
          </span>
        </span>
      ),
    },
    { key: 'region', header: 'Region', hideBelow: 'md', sortValue: (u) => u.region, cell: (u) => <span className="text-[13px]">{u.region}</span> },
    { key: 'reports', header: 'Reports', hideBelow: 'lg', sortValue: (u) => reports.get(u.id) ?? 0, cell: (u) => <span className="tabular-nums">{reports.get(u.id) ?? 0}</span> },
    { key: 'status', header: 'Status', sortValue: (u) => u.status, cell: (u) => <Pill tone={u.status === 'active' ? 'success' : 'critical'}>{u.status}</Pill> },
    { key: 'joined', header: 'Joined', hideBelow: 'xl', sortValue: (u) => u.joinedAt, cell: (u) => <span className="text-[13px] text-muted">{formatDate(u.joinedAt)}</span> },
  ];
  const table = useTable(rows, cols, { initialSort: { key: 'joined', dir: 'desc' } });

  return (
    <>
      <PageHeader title="User management" description={`${pluralise(users.length, 'public user')} (all fictional).`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or phone" className="w-full sm:w-72" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }]} />
        <FilterSelect label="Region" value={region} onChange={setRegion} options={REGION_NAMES} />
      </div>
      <DataTable
        table={table}
        columns={cols}
        rowKey={(u) => u.id}
        onRowClick={setViewing}
        caption="Public users"
        empty={{ title: 'No users match', icon: UsersIcon }}
        renderMobile={(u) => (
          <span className="block">
            <span className="block font-medium">{u.name}</span>
            <span className="text-[13px] text-muted">
              {u.region} · {u.status}
            </span>
          </span>
        )}
      />
      <Drawer
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? ''}
        description={viewing?.email}
        footer={
          viewing && (
            <>
              <Button variant={viewing.status === 'active' ? 'danger' : 'secondary'} icon={viewing.status === 'active' ? <Ban className="size-4" /> : <CheckCircle2 className="size-4" />} onClick={() => setToggling(viewing)}>
                {viewing.status === 'active' ? 'Suspend' : 'Reactivate'}
              </Button>
              <Button
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setEditing(viewing);
                  setViewing(null);
                }}
              >
                Edit
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <DetailList
            columns={1}
            items={[
              { label: 'Status', value: <Pill tone={viewing.status === 'active' ? 'success' : 'critical'}>{viewing.status}</Pill> },
              { label: 'Phone', value: viewing.phone },
              { label: 'Phone verified', value: viewing.verified ? 'Yes (simulated)' : 'No' },
              { label: 'Region', value: viewing.region },
              { label: 'Reports submitted', value: reports.get(viewing.id) ?? 0 },
              { label: 'Joined', value: formatDate(viewing.joinedAt) },
              { label: 'Last active', value: formatDateTime(viewing.lastActive) },
            ]}
          />
        )}
      </Drawer>
      {editing && <UserEditDrawer key={editing.id} user={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        tone={toggling?.status === 'active' ? 'danger' : 'primary'}
        title={toggling?.status === 'active' ? `Suspend ${toggling?.name}?` : `Reactivate ${toggling?.name}?`}
        body={toggling?.status === 'active' ? 'They would be unable to sign in or submit reports. Existing reports are kept.' : 'They will be able to sign in and report again.'}
        confirmLabel={toggling?.status === 'active' ? 'Suspend user' : 'Reactivate'}
        onConfirm={() => {
          if (!toggling) return;
          const next = toggling.status === 'active' ? 'suspended' : 'active';
          updateUser(toggling.id, { status: next });
          toast.success(`${toggling.name} ${next === 'active' ? 'reactivated' : 'suspended'}`);
          setToggling(null);
          setViewing(null);
        }}
      />
    </>
  );
}

function UserEditDrawer({ user, onClose }: { user: PublicUser; onClose: () => void }) {
  const updateUser = useStore((s) => s.updateUser);
  const initial = { name: user.name, email: user.email, phone: user.phone, region: user.region, verified: user.verified };
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'Enter a name.';
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email.';
    if (!GH_PHONE_RE.test(f.phone.trim())) e.phone = 'Use a Ghana number format.';
    setErrors(e);
    if (Object.keys(e).length) return;
    updateUser(user.id, f);
    toast.success('User updated');
    onClose();
  };
  return (
    <Drawer
      open
      onClose={onClose}
      dirty={JSON.stringify(f) !== JSON.stringify(initial)}
      title={`Edit ${user.name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={<Save className="size-4" />} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
        <TextInput label="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} />
        <SelectInput label="Region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} options={REGION_NAMES} />
        <Checkbox label="Phone verified (simulated)" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} />
      </div>
    </Drawer>
  );
}

/* ---------------- Organisations ---------------- */

type OrgForm = Omit<Organisation, 'id' | 'createdAt'>;
const blankOrg = (): OrgForm => ({ name: '', shortName: '', parent: '', type: 'volunteer', description: '', scope: 'regional', regions: [], region: 'Greater Accra', district: REGIONS['Greater Accra']?.[0] ?? '', address: '', phone: '', email: '', head: '', status: 'approved' });

export function Organisations() {
  const orgs = useStore((s) => s.organisations);
  const personnel = useStore((s) => s.personnel);
  const setStatus = useStore((s) => s.setOrganisationStatus);
  const [tab, setTab] = useState<'all' | OrgStatus>('all');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [editing, setEditing] = useState<Organisation | 'new' | null>(null);
  const [viewing, setViewing] = useState<Organisation | null>(null);
  const [decision, setDecision] = useState<{ org: Organisation; to: OrgStatus } | null>(null);
  const rows = useMemo(() => orgs.filter((o) => (tab === 'all' || o.status === tab) && (!type || o.type === type) && (!q || `${o.name} ${o.shortName} ${o.parent}`.toLowerCase().includes(q.toLowerCase()))), [orgs, tab, type, q]);
  const staff = (id: string) => personnel.filter((p) => p.orgId === id);
  const cols: Column<Organisation>[] = [
    {
      key: 'name',
      header: 'Organisation',
      sortValue: (o) => o.name,
      cell: (o) => (
        <span>
          <span className="block font-medium">{o.name}</span>
          <span className="block text-[13px] text-muted">{o.parent || 'Independent (fictional)'}</span>
        </span>
      ),
    },
    { key: 'type', header: 'Type', hideBelow: 'md', sortValue: (o) => o.type, cell: (o) => <span className="text-[13px]">{ORG_TYPE_LABELS[o.type]}</span> },
    { key: 'cov', header: 'Coverage', hideBelow: 'lg', sortValue: (o) => o.scope, cell: (o) => <span className="text-[13px]">{o.scope === 'national' ? 'National' : o.regions.join(', ')}</span> },
    { key: 'staff', header: 'Personnel', hideBelow: 'lg', sortValue: (o) => staff(o.id).length, cell: (o) => <span className="tabular-nums">{staff(o.id).length}</span> },
    { key: 'status', header: 'Status', sortValue: (o) => o.status, cell: (o) => <Pill tone={ORG_STATUS_TONE[o.status]}>{o.status}</Pill> },
  ];
  const table = useTable(rows, cols, { initialSort: { key: 'name', dir: 'asc' } });
  const count = (s: OrgStatus) => orgs.filter((o) => o.status === s).length;

  return (
    <>
      <PageHeader
        title="Organisation management"
        description="All organisations are fictional demonstration records. Approving a request makes the organisation eligible for incident routing."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
            Add organisation
          </Button>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        tabs={[
          { value: 'all', label: 'All', count: orgs.length },
          { value: 'pending', label: 'Requests', count: count('pending') },
          { value: 'approved', label: 'Approved', count: count('approved') },
          { value: 'suspended', label: 'Suspended', count: count('suspended') },
          { value: 'rejected', label: 'Rejected', count: count('rejected') },
        ]}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search organisations" className="w-full sm:w-72" />
        <FilterSelect label="Type" value={type} onChange={setType} options={Object.entries(ORG_TYPE_LABELS).map(([value, label]) => ({ value, label }))} />
      </div>
      <DataTable table={table} columns={cols} rowKey={(o) => o.id} onRowClick={setViewing} caption="Organisations" empty={{ title: 'No organisations match', icon: Building2 }} renderMobile={(o) => <span className="block"><span className="block font-medium">{o.name}</span><span className="text-[13px] text-muted">{ORG_TYPE_LABELS[o.type]} · {o.status}</span></span>} />

      <Drawer
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? ''}
        description={viewing ? `${ORG_TYPE_LABELS[viewing.type]} · fictional record` : undefined}
        footer={
          viewing && (
            <>
              {viewing.status === 'pending' && (
                <>
                  <Button variant="danger" icon={<XCircle className="size-4" />} onClick={() => setDecision({ org: viewing, to: 'rejected' })}>
                    Reject
                  </Button>
                  <Button icon={<Check className="size-4" />} onClick={() => setDecision({ org: viewing, to: 'approved' })}>
                    Approve
                  </Button>
                </>
              )}
              {viewing.status === 'approved' && viewing.type !== 'coordination' && (
                <Button variant="secondary" icon={<Ban className="size-4" />} onClick={() => setDecision({ org: viewing, to: 'suspended' })}>
                  Suspend
                </Button>
              )}
              {(viewing.status === 'suspended' || viewing.status === 'rejected') && (
                <Button variant="secondary" icon={<CheckCircle2 className="size-4" />} onClick={() => setDecision({ org: viewing, to: 'approved' })}>
                  Approve
                </Button>
              )}
              <Button
                variant="secondary"
                icon={<Pencil className="size-4" />}
                onClick={() => {
                  setEditing(viewing);
                  setViewing(null);
                }}
              >
                Edit
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <div className="space-y-6">
            {viewing.requestNote && (
              <Notice tone={viewing.status === 'pending' ? 'info' : 'warning'} title={viewing.status === 'pending' ? 'Request note' : 'Decision note'}>
                {viewing.requestNote}
              </Notice>
            )}
            <p className="text-sm leading-6 text-charcoal">{viewing.description}</p>
            <DetailList
              columns={1}
              items={[
                { label: 'Status', value: <Pill tone={ORG_STATUS_TONE[viewing.status]}>{viewing.status}</Pill> },
                { label: 'Parent body', value: viewing.parent || '—' },
                { label: 'Coverage', value: viewing.scope === 'national' ? 'National' : viewing.regions.join(', ') },
                { label: 'Base', value: `${viewing.district}, ${viewing.region}` },
                { label: 'Head', value: viewing.head || '—' },
                { label: 'Contact (fictional)', value: `${viewing.phone} · ${viewing.email}` },
                { label: 'Registered', value: formatDate(viewing.createdAt) },
              ]}
            />
            <Section title={`Personnel (${staff(viewing.id).length})`}>
              {staff(viewing.id).length === 0 ? (
                <p className="text-sm text-muted">No personnel yet.</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {staff(viewing.id).slice(0, 25).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                      <span>
                        {p.name}
                        <span className="block text-[13px] text-muted">{ORG_ROLE_LABELS[p.role]}</span>
                      </span>
                      <Pill tone={p.status === 'active' ? 'success' : p.status === 'pending' ? 'warning' : 'neutral'}>{p.status}</Pill>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        )}
      </Drawer>

      {editing && <OrgDrawer key={editing === 'new' ? 'new' : editing.id} org={editing} onClose={() => setEditing(null)} />}
      <DecisionModal
        open={!!decision}
        title={decision ? `${cap(decision.to === 'approved' ? 'approve' : decision.to === 'rejected' ? 'reject' : 'suspend')} ${decision.org.name}?` : ''}
        requireReason={decision?.to !== 'approved'}
        confirmLabel={decision?.to === 'approved' ? 'Approve' : decision?.to === 'rejected' ? 'Reject' : 'Suspend'}
        danger={decision?.to !== 'approved'}
        onClose={() => setDecision(null)}
        onConfirm={(reason) => {
          if (!decision) return;
          setStatus(decision.org.id, decision.to, reason || undefined);
          toast.success(`${decision.org.name}: ${decision.to}`);
          setDecision(null);
          setViewing(null);
        }}
      />
    </>
  );
}

function OrgDrawer({ org, onClose }: { org: Organisation | 'new'; onClose: () => void }) {
  const addOrganisation = useStore((s) => s.addOrganisation);
  const updateOrganisation = useStore((s) => s.updateOrganisation);
  const initial: OrgForm = org === 'new' ? blankOrg() : (({ id: _id, createdAt: _c, ...rest }) => rest)(org);
  const [f, setF] = useState<OrgForm>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 4) e.name = 'Enter a name.';
    if (f.shortName.trim().length < 2) e.shortName = 'Enter a short name.';
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email.';
    if (!GH_PHONE_RE.test(f.phone.trim())) e.phone = 'Use a Ghana number format.';
    if (f.scope === 'regional' && f.regions.length === 0) e.regions = 'Choose at least one region.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const clean = { ...f, regions: f.scope === 'national' ? [] : f.regions };
    if (org === 'new') addOrganisation(clean);
    else updateOrganisation(org.id, clean);
    toast.success(org === 'new' ? `${f.name} added` : 'Organisation updated', 'Fictional demonstration record.');
    onClose();
  };
  return (
    <Drawer
      open
      onClose={onClose}
      dirty={JSON.stringify(f) !== JSON.stringify(initial)}
      title={org === 'new' ? 'Add organisation' : `Edit ${org.name}`}
      description="Do not enter details implying real affiliation. Records are fictional."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={<Save className="size-4" />} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Short name" value={f.shortName} onChange={(e) => setF({ ...f, shortName: e.target.value })} error={errors.shortName} />
          <SelectInput label="Type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as OrgType })} options={Object.entries(ORG_TYPE_LABELS).map(([value, label]) => ({ value, label }))} />
        </div>
        <TextInput label="Parent body (label)" value={f.parent} onChange={(e) => setF({ ...f, parent: e.target.value })} hint="E.g. “… (proposed participant)”. Never claim real affiliation." />
        <TextArea label="Description" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <SelectInput label="Coverage" value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value as OrgForm['scope'] })} options={[{ value: 'regional', label: 'Regional' }, { value: 'national', label: 'National' }]} />
        {f.scope === 'regional' && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-charcoal">Regions covered</legend>
            <div className="grid grid-cols-2 gap-2">
              {REGION_NAMES.map((r) => (
                <Checkbox key={r} label={r} checked={f.regions.includes(r)} onChange={() => setF({ ...f, regions: f.regions.includes(r) ? f.regions.filter((x) => x !== r) : [...f.regions, r] })} />
              ))}
            </div>
            {errors.regions && <p className="mt-1.5 text-[13px] text-critical" role="alert">{errors.regions}</p>}
          </fieldset>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput label="Base region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value, district: REGIONS[e.target.value]?.[0] ?? '' })} options={REGION_NAMES} />
          <SelectInput label="Base district" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} options={REGIONS[f.region] ?? []} />
          <TextInput label="Phone (fictional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} placeholder="+233 30 555 0100" />
          <TextInput label="Email (fictional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} placeholder="name@example.com" />
        </div>
        <TextInput label="Head of organisation" value={f.head} onChange={(e) => setF({ ...f, head: e.target.value })} />
        <TextInput label="Address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        {org === 'new' && <SelectInput label="Initial status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as OrgStatus })} options={[{ value: 'approved', label: 'Approved' }, { value: 'pending', label: 'Pending review' }]} />}
      </div>
    </Drawer>
  );
}

function DecisionModal({ open, title, requireReason, confirmLabel, danger, onClose, onConfirm, label = 'Reason' }: { open: boolean; title: string; requireReason?: boolean; confirmLabel: string; danger?: boolean; onClose: () => void; onConfirm: (reason: string) => void; label?: string }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const close = () => {
    setReason('');
    setErr('');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      dirty={!!reason}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={() => {
              if (requireReason && reason.trim().length < 5) return setErr('Please give a short reason.');
              onConfirm(reason.trim());
              setReason('');
              setErr('');
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <TextArea label={requireReason ? label : `${label} (optional)`} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} error={err} />
    </Modal>
  );
}

/* ---------------- Personnel approvals ---------------- */

export function Approvals() {
  const personnel = useStore((s) => s.personnel);
  const review = useStore((s) => s.reviewPersonnel);
  const orgLookup = useOrgLookup();
  const [tab, setTab] = useState<'pending' | 'rejected'>('pending');
  const [action, setAction] = useState<{ p: Personnel; d: 'approve' | 'reject' | 'info' } | null>(null);
  const rows = personnel.filter((p) => p.status === tab && p.approval);

  return (
    <>
      <PageHeader title="Personnel approvals" description="People who asked to join an organisation as responders. Document checks are simulated." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'pending', label: 'Awaiting decision', count: personnel.filter((p) => p.status === 'pending').length },
          { value: 'rejected', label: 'Rejected', count: personnel.filter((p) => p.status === 'rejected').length },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon={UserCheck} title={tab === 'pending' ? 'No approvals waiting' : 'No rejected requests'} />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((p) => (
            <li key={p.id} className="grid gap-4 py-5 lg:grid-cols-[1fr_auto]">
              <div className="flex gap-4">
                <Avatar name={p.name} />
                <div className="min-w-0">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-[13px] text-muted">
                    {p.title} · {ORG_ROLE_LABELS[p.role]} · {orgLookup(p.orgId)?.name}
                  </p>
                  <p className="mt-2 text-sm text-charcoal">{p.approval?.note}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                    <FileText className="size-3.5" aria-hidden />
                    {p.approval?.documents.join(', ')} (simulated)
                    <span>· requested {timeAgo(p.approval?.requestedAt ?? p.joinedAt)}</span>
                  </p>
                  {p.approval?.infoRequested && (
                    <p className="mt-2 flex items-start gap-1.5 text-[13px] text-warning">
                      <HelpCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Information requested: {p.approval.infoRequested}
                    </p>
                  )}
                </div>
              </div>
              {tab === 'pending' && (
                <div className="flex flex-wrap items-start gap-1.5">
                  <Button size="sm" icon={<Check className="size-4" />} onClick={() => setAction({ p, d: 'approve' })}>
                    Approve
                  </Button>
                  <Button size="sm" variant="secondary" icon={<HelpCircle className="size-4" />} onClick={() => setAction({ p, d: 'info' })}>
                    Request info
                  </Button>
                  <Button size="sm" variant="ghost" icon={<XCircle className="size-4" />} onClick={() => setAction({ p, d: 'reject' })}>
                    Reject
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <DecisionModal
        open={!!action}
        title={action ? `${action.d === 'approve' ? 'Approve' : action.d === 'reject' ? 'Reject' : 'Request information from'} ${action.p.name}` : ''}
        label={action?.d === 'info' ? 'What do you need?' : action?.d === 'approve' ? 'Note' : 'Reason'}
        requireReason={action?.d !== 'approve'}
        danger={action?.d === 'reject'}
        confirmLabel={action?.d === 'approve' ? 'Approve' : action?.d === 'reject' ? 'Reject' : 'Send request'}
        onClose={() => setAction(null)}
        onConfirm={(msg) => {
          if (!action) return;
          review(action.p.id, action.d, msg || undefined);
          toast.success({ approve: `${action.p.name} approved`, reject: `${action.p.name} rejected`, info: 'Information requested' }[action.d], 'Their organisation administrator was notified in-app.');
          setAction(null);
        }}
      />
    </>
  );
}

/* ---------------- Service directory ---------------- */

export function Directory() {
  const orgs = useStore((s) => s.organisations);
  const groups = useMemo(() => {
    const m = new Map<string, Organisation[]>();
    for (const o of orgs) {
      const key = o.parent || 'Independent fictional organisations';
      m.set(key, [...(m.get(key) ?? []), o]);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [orgs]);

  return (
    <>
      <PageHeader title="Emergency service directory" description="How real services could be represented, and the fictional records used in this demonstration." />
      <Notice tone="warning" title="No affiliation" className="mb-8">
        Names of real Ghanaian services appear only as <strong>proposed participants</strong> for a future, authorised deployment. Alert Bridge is not affiliated with, integrated with or endorsed by any of them. No official logos, contact numbers or data are used. Every record below is fictional.
      </Notice>
      <div className="space-y-10">
        {groups.map(([parent, list]) => {
          const proposed = /\(proposed participant\)/.test(parent);
          return (
            <Section
              key={parent}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {parent.replace(' (proposed participant)', '')}
                  {proposed ? <Pill tone="info">Proposed participant · not connected</Pill> : <Pill>Fictional</Pill>}
                </span>
              }
              description={proposed ? 'Real service, named for illustration only. Not affiliated or connected.' : undefined}
            >
              <ul className="divide-y divide-line">
                {list.map((o) => (
                  <li key={o.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{o.name}</span>
                      <span className="text-[13px] text-muted">
                        {ORG_TYPE_LABELS[o.type]} · {o.scope === 'national' ? 'National' : o.regions.join(', ')}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Pill tone="neutral">Fictional demo record</Pill>
                      <Pill tone={ORG_STATUS_TONE[o.status]}>{o.status}</Pill>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          );
        })}
      </div>
    </>
  );
}

/* ---------------- Categories ---------------- */

export function Categories() {
  const categories = useStore((s) => s.categories);
  const incidents = useStore((s) => s.incidents);
  const upsert = useStore((s) => s.upsertCategory);
  const [editing, setEditing] = useState<CategoryConfig | 'new' | null>(null);
  const [toggling, setToggling] = useState<CategoryConfig | null>(null);
  return (
    <>
      <PageHeader
        title="Emergency categories"
        description="Categories shown to the public in the report form, the questions they ask, and which organisation types they route to."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setEditing('new')}>
            Add category
          </Button>
        }
      />
      <ul className="divide-y divide-line border-y border-line">
        {categories.map((c) => (
          <li key={c.id} className={cn('flex flex-col gap-3 py-4 sm:flex-row sm:items-center', !c.active && 'opacity-70')}>
            <CategoryIcon id={c.id} className="size-6 shrink-0 text-ink" />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                {c.name} {c.active ? <Pill tone="success">Active</Pill> : <Pill>Inactive</Pill>}
              </p>
              <p className="text-[13px] text-muted">{c.description}</p>
              <p className="mt-1 text-[13px] text-muted">
                Routes to: {c.orgTypes.map((t) => ORG_TYPE_LABELS[t]).join(', ') || '—'} · {pluralise(c.fields.length, 'extra question')} · {pluralise(incidents.filter((i) => i.category === c.id).length, 'incident')}
              </p>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(c)}>
                Edit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => (c.active ? setToggling(c) : (upsert({ ...c, active: true }), toast.success(`${c.name} activated`)))}>
                {c.active ? 'Deactivate' : 'Activate'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {editing && <CategoryDrawer key={editing === 'new' ? 'new' : editing.id} category={editing} existingIds={categories.map((c) => c.id)} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        title={`Deactivate ${toggling?.name}?`}
        body="It will no longer appear in the public report form. Existing incidents keep their category."
        confirmLabel="Deactivate"
        tone="danger"
        onConfirm={() => {
          if (toggling) upsert({ ...toggling, active: false });
          toast.success(`${toggling?.name} deactivated`);
          setToggling(null);
        }}
      />
    </>
  );
}

function CategoryDrawer({ category, existingIds, onClose }: { category: CategoryConfig | 'new'; existingIds: string[]; onClose: () => void }) {
  const upsert = useStore((s) => s.upsertCategory);
  const initial = category === 'new' ? { name: '', short: '', description: '', guidance: '', orgTypes: ['police'] as OrgType[], active: true } : { name: category.name, short: category.short, description: category.description, guidance: category.guidance.join('\n'), orgTypes: category.orgTypes, active: category.active };
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    const id = category === 'new' ? f.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') : category.id;
    if (f.name.trim().length < 3) e.name = 'Enter a name.';
    else if (category === 'new' && existingIds.includes(id)) e.name = 'A category with this name already exists.';
    if (f.description.trim().length < 10) e.description = 'Describe when to use it.';
    if (f.orgTypes.length === 0) e.orgTypes = 'Choose at least one organisation type.';
    setErrors(e);
    if (Object.keys(e).length) return;
    upsert({
      id: id as CategoryId,
      name: f.name.trim(),
      short: f.short.trim() || f.name.trim(),
      description: f.description.trim(),
      guidance: f.guidance.split('\n').map((g) => g.trim()).filter(Boolean),
      orgTypes: f.orgTypes,
      active: f.active,
      fields: category === 'new' ? [] : category.fields,
    });
    toast.success(category === 'new' ? `${f.name} added` : 'Category saved', 'The public report form updates immediately.');
    onClose();
  };
  return (
    <Drawer
      open
      onClose={onClose}
      dirty={JSON.stringify(f) !== JSON.stringify(initial)}
      title={category === 'new' ? 'Add category' : `Edit ${category.name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={<Save className="size-4" />} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Short label" value={f.short} onChange={(e) => setF({ ...f, short: e.target.value })} />
        <TextArea label="Description" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} error={errors.description} />
        <TextArea label="Safety guidance (one per line)" rows={4} value={f.guidance} onChange={(e) => setF({ ...f, guidance: e.target.value })} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-charcoal">Route to organisation types</legend>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(ORG_TYPE_LABELS) as OrgType[])
              .filter((t) => t !== 'coordination')
              .map((t) => (
                <Checkbox key={t} label={ORG_TYPE_LABELS[t]} checked={f.orgTypes.includes(t)} onChange={() => setF({ ...f, orgTypes: f.orgTypes.includes(t) ? f.orgTypes.filter((x) => x !== t) : [...f.orgTypes, t] })} />
              ))}
          </div>
          {errors.orgTypes && <p className="mt-1.5 text-[13px] text-critical" role="alert">{errors.orgTypes}</p>}
        </fieldset>
        <Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Active" description="Shown in the public report form." />
        {category !== 'new' && category.fields.length > 0 && <p className="text-[13px] text-muted">Extra questions: {category.fields.map((x) => x.label).join('; ')}.</p>}
      </div>
    </Drawer>
  );
}

/* ---------------- Notification management ---------------- */

const AUDIENCE_LABELS: Record<Broadcast['audience'], string> = { all: 'Everyone', public: 'Public users', personnel: 'Emergency personnel', org_admin: 'Organisation administrators', command: 'Command centres' };

export function NotificationManagement() {
  const broadcasts = useStore((s) => s.broadcasts);
  const send = useStore((s) => s.sendBroadcast);
  const del = useStore((s) => s.deleteBroadcast);
  const [tab, setTab] = useState<Broadcast['status']>('draft');
  const [editing, setEditing] = useState<Broadcast | 'new' | null>(null);
  const [sending, setSending] = useState<Broadcast | null>(null);
  const [deleting, setDeleting] = useState<Broadcast | null>(null);
  const rows = broadcasts.filter((b) => b.status === tab);
  return (
    <>
      <PageHeader
        title="Notification management"
        description="Platform announcements delivered as in-app notifications. Email, SMS and push are not connected."
        actions={
          <Button icon={<Megaphone className="size-4" />} onClick={() => setEditing('new')}>
            New announcement
          </Button>
        }
      />
      <Tabs value={tab} onChange={setTab} tabs={(['draft', 'scheduled', 'sent'] as const).map((s) => ({ value: s, label: cap(s), count: broadcasts.filter((b) => b.status === s).length }))} />
      {rows.length === 0 ? (
        <EmptyState icon={Megaphone} title={`No ${tab} announcements`} />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((b) => (
            <li key={b.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{b.title}</p>
                <p className="mt-0.5 text-sm text-charcoal">{b.body}</p>
                <p className="mt-1 text-[13px] text-muted">
                  To {AUDIENCE_LABELS[b.audience]} · {b.status === 'sent' && b.sentAt ? `sent ${formatDateTime(b.sentAt)}` : b.status === 'scheduled' && b.scheduledFor ? `scheduled for ${formatDateTime(b.scheduledFor)}` : `created ${timeAgo(b.createdAt)}`} · {b.createdBy}
                </p>
              </div>
              {b.status !== 'sent' && (
                <div className="flex gap-1.5">
                  <Button size="sm" icon={<Send className="size-4" />} onClick={() => setSending(b)}>
                    Send now
                  </Button>
                  <Button size="sm" variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(b)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setDeleting(b)} aria-label={`Delete ${b.title}`} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && <BroadcastModal key={editing === 'new' ? 'new' : editing.id} broadcast={editing} onClose={() => setEditing(null)} onSaved={(s) => setTab(s)} />}
      <ConfirmDialog
        open={!!sending}
        onClose={() => setSending(null)}
        title="Send this announcement now?"
        body={`“${sending?.title}” will appear in the in-app notifications of ${sending ? AUDIENCE_LABELS[sending.audience].toLowerCase() : ''}. Nothing is sent by email or SMS.`}
        confirmLabel="Send"
        onConfirm={() => {
          if (sending) send(sending.id);
          toast.success('Announcement sent (in-app only)', 'Switch roles to see it in their notifications.');
          setSending(null);
          setTab('sent');
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        tone="danger"
        title="Delete this announcement?"
        body="This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleting) del(deleting.id);
          toast.info('Announcement deleted');
          setDeleting(null);
        }}
      />
    </>
  );
}

function BroadcastModal({ broadcast, onClose, onSaved }: { broadcast: Broadcast | 'new'; onClose: () => void; onSaved: (s: Broadcast['status']) => void }) {
  const upsert = useStore((s) => s.upsertBroadcast);
  const initial = broadcast === 'new' ? { title: '', body: '', audience: 'all' as Broadcast['audience'], schedule: false, scheduledFor: '' } : { title: broadcast.title, body: broadcast.body, audience: broadcast.audience, schedule: broadcast.status === 'scheduled', scheduledFor: broadcast.scheduledFor ? toLocalInput(new Date(broadcast.scheduledFor)) : '' };
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (f.title.trim().length < 4) e.title = 'Enter a title.';
    if (f.body.trim().length < 10) e.body = 'Write the message (at least 10 characters).';
    if (f.schedule && (!f.scheduledFor || Date.parse(f.scheduledFor) <= Date.now())) e.scheduledFor = 'Choose a time in the future.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const status: Broadcast['status'] = f.schedule ? 'scheduled' : 'draft';
    upsert({ id: broadcast === 'new' ? undefined : broadcast.id, title: f.title.trim(), body: f.body.trim(), audience: f.audience, status, scheduledFor: f.schedule ? new Date(f.scheduledFor).toISOString() : undefined });
    toast.success(f.schedule ? 'Announcement scheduled' : 'Draft saved', f.schedule ? 'Scheduling is simulated; use “Send now” to deliver it in the demo.' : undefined);
    onSaved(status);
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      dirty={JSON.stringify(f) !== JSON.stringify(initial)}
      title={broadcast === 'new' ? 'New announcement' : 'Edit announcement'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={<Save className="size-4" />} onClick={save}>
            {f.schedule ? 'Schedule' : 'Save draft'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} error={errors.title} />
        <TextArea label="Message" rows={4} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} error={errors.body} />
        <SelectInput label="Audience" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value as Broadcast['audience'] })} options={Object.entries(AUDIENCE_LABELS).map(([value, label]) => ({ value, label }))} />
        <Toggle checked={f.schedule} onChange={(v) => setF({ ...f, schedule: v })} label="Schedule for later" />
        {f.schedule && <TextInput label="Send at" type="datetime-local" min={toLocalInput(new Date())} value={f.scheduledFor} onChange={(e) => setF({ ...f, scheduledFor: e.target.value })} error={errors.scheduledFor} />}
      </div>
    </Modal>
  );
}

/* ---------------- Integrations ---------------- */

const INT_LABELS: Record<IntegrationStatus, string> = { not_connected: 'Not connected', demo: 'Demo mode', planned: 'Planned', configured_demo: 'Configured in demonstration' };
const INT_TONE: Record<IntegrationStatus, 'neutral' | 'info' | 'warning' | 'brand'> = { not_connected: 'neutral', demo: 'info', planned: 'warning', configured_demo: 'brand' };

export function Integrations() {
  const integrations = useStore((s) => s.integrations);
  const [editing, setEditing] = useState<Integration | null>(null);
  const groups = useMemo(() => [...new Set(integrations.map((i) => i.category))], [integrations]);
  return (
    <>
      <PageHeader title="Integration management" description="Where Alert Bridge would connect to other systems. Nothing here is a live connection." />
      <Notice tone="warning" className="mb-8" title="No live integrations">
        No external service is connected. Statuses describe the plan for each integration; “Configured in demonstration” means settings are stored in this browser only.
      </Notice>
      <div className="space-y-10">
        {groups.map((g) => (
          <Section key={g} title={g}>
            <ul className="divide-y divide-line">
              {integrations
                .filter((i) => i.category === g)
                .map((i) => (
                  <li key={i.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                    <Plug className="size-5 shrink-0 text-muted" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        {i.name} <Pill tone={INT_TONE[i.status]}>{INT_LABELS[i.status]}</Pill>
                      </p>
                      <p className="text-[13px] text-muted">{i.description}</p>
                      <p className="mt-0.5 text-xs text-subtle">Updated {timeAgo(i.updatedAt)}</p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setEditing(i)}>
                      Configure
                    </Button>
                  </li>
                ))}
            </ul>
          </Section>
        ))}
      </div>
      {editing && <IntegrationDrawer key={editing.id} integration={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function IntegrationDrawer({ integration, onClose }: { integration: Integration; onClose: () => void }) {
  const update = useStore((s) => s.updateIntegration);
  const initial = { status: integration.status, config: Object.entries(integration.config).map(([k, v]) => ({ k, v })) };
  const [f, setF] = useState(initial);
  const save = () => {
    update(integration.id, { status: f.status, config: Object.fromEntries(f.config.filter((r) => r.k.trim()).map((r) => [r.k.trim(), r.v])), updatedAt: new Date().toISOString() });
    toast.success(`${integration.name} saved`, 'Stored in this browser. No connection was made.');
    onClose();
  };
  return (
    <Drawer
      open
      onClose={onClose}
      dirty={JSON.stringify(f) !== JSON.stringify(initial)}
      title={integration.name}
      description={integration.description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={<Save className="size-4" />} onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <SelectInput label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as IntegrationStatus })} options={Object.entries(INT_LABELS).map(([value, label]) => ({ value, label }))} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-charcoal">Demonstration settings</legend>
          <div className="space-y-2">
            {f.config.map((r, n) => (
              <div key={n} className="flex items-end gap-2">
                <TextInput label="Key" value={r.k} onChange={(e) => setF({ ...f, config: f.config.map((x, j) => (j === n ? { ...x, k: e.target.value } : x)) })} wrapperClassName="flex-1" />
                <TextInput label="Value" value={r.v} onChange={(e) => setF({ ...f, config: f.config.map((x, j) => (j === n ? { ...x, v: e.target.value } : x)) })} wrapperClassName="flex-1" />
                <Button variant="ghost" size="sm" className="mb-1" aria-label="Remove setting" icon={<Trash2 className="size-4" />} onClick={() => setF({ ...f, config: f.config.filter((_, j) => j !== n) })} />
              </div>
            ))}
          </div>
          <Button variant="ghost" size="sm" className="mt-2" icon={<Plus className="size-4" />} onClick={() => setF({ ...f, config: [...f.config, { k: '', v: '' }] })}>
            Add setting
          </Button>
        </fieldset>
        <p className="text-[13px] text-muted">Never enter real API keys or secrets: this prototype stores everything in plain browser storage.</p>
      </div>
    </Drawer>
  );
}

/* ---------------- System settings ---------------- */

export function SystemSettingsPage() {
  const settings = useStore((s) => s.systemSettings);
  const [tab, setTab] = useState<'platform' | 'me'>('platform');
  return (
    <>
      <PageHeader title="System settings" description="Platform-wide configuration, and your own administrator profile." />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-8"
        tabs={[
          { value: 'platform', label: 'Platform' },
          { value: 'me', label: 'My profile' },
        ]}
      />
      <div className="max-w-2xl">{tab === 'platform' ? <SystemForm key={JSON.stringify(settings)} initial={settings} /> : <ProfileForm />}</div>
    </>
  );
}

function SystemForm({ initial }: { initial: SystemSettings }) {
  const update = useStore((s) => s.updateSystemSettings);
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const num = (k: 'maxEvidenceMb' | 'maxEvidenceFiles' | 'reportRetentionDays') => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: Number(e.target.value) });
  const save = () => {
    const e: Record<string, string> = {};
    if (f.platformName.trim().length < 3) e.platformName = 'Enter a name.';
    if (!EMAIL_RE.test(f.supportEmail)) e.supportEmail = 'Enter a valid email.';
    if (!(f.maxEvidenceMb >= 1 && f.maxEvidenceMb <= 200)) e.maxEvidenceMb = 'Between 1 and 200 MB.';
    if (!(f.maxEvidenceFiles >= 1 && f.maxEvidenceFiles <= 20)) e.maxEvidenceFiles = 'Between 1 and 20 files.';
    if (!(f.reportRetentionDays >= 30 && f.reportRetentionDays <= 3650)) e.reportRetentionDays = 'Between 30 and 3650 days.';
    setErrors(e);
    if (Object.keys(e).length) return;
    update(f);
    toast.success('System settings saved');
  };
  return (
    <div className="space-y-8">
      <Section title="General">
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <TextInput label="Platform name" value={f.platformName} onChange={(e) => setF({ ...f, platformName: e.target.value })} error={errors.platformName} />
          <TextInput label="Support email (fictional)" value={f.supportEmail} onChange={(e) => setF({ ...f, supportEmail: e.target.value })} error={errors.supportEmail} />
          <SelectInput label="Default region" value={f.defaultRegion} onChange={(e) => setF({ ...f, defaultRegion: e.target.value })} options={REGION_NAMES} />
          <TextInput label="Time zone" value={f.timezone} readOnly hint="Ghana uses GMT all year." />
        </div>
      </Section>
      <Section title="Reports & evidence">
        <div className="grid gap-4 pt-2 sm:grid-cols-3">
          <TextInput label="Max file size (MB)" type="number" value={f.maxEvidenceMb} onChange={num('maxEvidenceMb')} error={errors.maxEvidenceMb} />
          <TextInput label="Max files per report" type="number" value={f.maxEvidenceFiles} onChange={num('maxEvidenceFiles')} error={errors.maxEvidenceFiles} />
          <TextInput label="Retention (days)" type="number" value={f.reportRetentionDays} onChange={num('reportRetentionDays')} error={errors.reportRetentionDays} />
        </div>
        <div className="mt-5 space-y-5">
          <Toggle checked={f.autoRouting} onChange={(v) => setF({ ...f, autoRouting: v })} label="Automatic routing" description="Send new reports to matching organisations by category and region." />
          <Toggle checked={f.allowGuestReports} onChange={(v) => setF({ ...f, allowGuestReports: v })} label="Allow reports without an account" description="Recorded as a setting only in the prototype." />
          <Toggle checked={f.requirePhoneVerification} onChange={(v) => setF({ ...f, requirePhoneVerification: v })} label="Require phone verification" description="No SMS is sent in the prototype." />
        </div>
      </Section>
      <Section title="Maintenance">
        <Toggle checked={f.maintenanceMode} onChange={(v) => setF({ ...f, maintenanceMode: v })} label="Maintenance mode" description="Would show a maintenance notice to public users. Recorded only." />
      </Section>
      <div className="flex gap-2">
        <Button icon={<Save className="size-4" />} onClick={save} disabled={!dirty}>
          Save settings
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setF(initial)}>
            Discard changes
          </Button>
        )}
      </div>
    </div>
  );
}

/* ---------------- Security & permissions ---------------- */

export function Security() {
  const settings = useStore((s) => s.securitySettings);
  const allPerms = useMemo(() => [...new Set(ROLE_ORDER.flatMap((r) => ROLES[r].permissions))] as Permission[], []);
  return (
    <>
      <PageHeader title="Security & permissions" description="Authentication policy (recorded only) and the permission model for each platform role." />
      <Notice tone="warning" icon={ShieldCheck} className="mb-8" title="Frontend demonstration only">
        These rules are checked in the browser to show how the interface behaves. A real deployment must enforce authentication, permissions and data scope on the backend for every request.
      </Notice>
      <div className="grid gap-12 xl:grid-cols-[minmax(0,420px)_1fr]">
        <SecurityForm key={JSON.stringify(settings)} initial={settings} />
        <Section title="Permissions by platform role" description="Defined centrally in the role configuration. Organisation roles narrow personnel permissions further.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-[13px]">
              <caption className="sr-only">Permissions by platform role</caption>
              <thead>
                <tr className="border-b border-line-strong">
                  <th scope="col" className="py-2 pr-3 text-left font-semibold">
                    Permission
                  </th>
                  {ROLE_ORDER.map((r) => (
                    <th key={r} scope="col" className="px-1.5 py-2 text-center font-semibold">
                      {ROLES[r].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {allPerms.map((p) => (
                  <tr key={p} className="hover:bg-mist">
                    <th scope="row" className="py-1.5 pr-3 text-left font-mono font-normal">
                      {p}
                    </th>
                    {ROLE_ORDER.map((r) => (
                      <td key={r} className="px-1.5 py-1.5 text-center">
                        {ROLES[r].permissions.includes(p) ? <Check className="mx-auto size-4 text-success" aria-label="Allowed" /> : <span className="text-subtle" aria-label="Not allowed">·</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </div>
    </>
  );
}

function SecurityForm({ initial }: { initial: SecuritySettings }) {
  const update = useStore((s) => s.updateSecuritySettings);
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const num = (k: 'sessionTimeoutMinutes' | 'passwordMinLength' | 'lockoutAttempts' | 'auditRetentionDays') => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: Number(e.target.value) });
  const save = () => {
    const e: Record<string, string> = {};
    if (!(f.sessionTimeoutMinutes >= 5 && f.sessionTimeoutMinutes <= 720)) e.sessionTimeoutMinutes = '5 to 720 minutes.';
    if (!(f.passwordMinLength >= 8 && f.passwordMinLength <= 64)) e.passwordMinLength = '8 to 64 characters.';
    if (!(f.lockoutAttempts >= 3 && f.lockoutAttempts <= 20)) e.lockoutAttempts = '3 to 20 attempts.';
    if (!(f.auditRetentionDays >= 90)) e.auditRetentionDays = 'At least 90 days.';
    setErrors(e);
    if (Object.keys(e).length) return;
    update(f);
    toast.success('Security policy saved', 'Password length applies to the change-password form in this demo.');
  };
  return (
    <Section title="Authentication policy">
      <div className="space-y-5 pt-2">
        <Toggle checked={f.adminMfaRequired} onChange={(v) => setF({ ...f, adminMfaRequired: v })} label="Require two-step sign-in for administrators" description="Recorded only." />
        <Toggle checked={f.personnelMfaRequired} onChange={(v) => setF({ ...f, personnelMfaRequired: v })} label="Require two-step sign-in for personnel" description="Recorded only." />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Session timeout (minutes)" type="number" value={f.sessionTimeoutMinutes} onChange={num('sessionTimeoutMinutes')} error={errors.sessionTimeoutMinutes} />
          <TextInput label="Minimum password length" type="number" value={f.passwordMinLength} onChange={num('passwordMinLength')} error={errors.passwordMinLength} />
          <TextInput label="Lockout after failed attempts" type="number" value={f.lockoutAttempts} onChange={num('lockoutAttempts')} error={errors.lockoutAttempts} />
          <TextInput label="Audit log retention (days)" type="number" value={f.auditRetentionDays} onChange={num('auditRetentionDays')} error={errors.auditRetentionDays} />
        </div>
        <div className="flex gap-2">
          <Button icon={<Save className="size-4" />} onClick={save} disabled={!dirty}>
            Save policy
          </Button>
          {dirty && (
            <Button variant="ghost" onClick={() => setF(initial)}>
              Discard
            </Button>
          )}
        </div>
      </div>
    </Section>
  );
}

