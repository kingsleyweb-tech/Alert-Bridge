import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Building2, Check, Mail, Pencil, RefreshCw, RotateCcw, Save, ShieldAlert, UserCheck, UserPlus, UserX, Users, XCircle } from 'lucide-react';
import type { Invitation, OrgRoleKey, OrgSettings, Personnel, PersonnelStatus } from '@/types';
import { useStore } from '@/store/useStore';
import { DEMO_IDS, DEMO_ORG_ID, DEFAULT_ORG_SETTINGS } from '@/data/seed';
import { ORG_PERMISSIONS, ORG_ROLE_LABELS, ORG_ROLE_ORDER } from '@/config/roles';
import { REGION_NAMES, REGIONS } from '@/data/ghana';
import { useOrganisation, usePermissions, useScopedIncidents, useScopedLogs, useScopedUnits } from '@/hooks/useScope';
import { cn, formatDate, formatDateTime, OPEN_STATUSES, ORG_TYPE_LABELS, pluralise, timeAgo, todayLabel } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { FilterSelect, SearchInput, SelectInput, TextArea, TextInput, Toggle } from '@/components/ui/Field';
import { Pill } from '@/components/ui/Badges';
import { Avatar, DetailList, EmptyState, KeyFigures, Notice, PageHeader, Section, SectionLink, Tabs } from '@/components/ui/Misc';
import { DataTable, useTable, type Column } from '@/components/ui/DataTable';
import { ConfirmDialog, Drawer, Modal } from '@/components/ui/Overlay';
import { IncidentExplorer } from '@/components/incidents/IncidentExplorer';
import { IncidentList } from '@/components/views/MapExplorer';
import { UnitsView } from '@/components/views/UnitsView';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { ActivityLogView } from '@/components/views/ActivityLogView';
import { RecentActivity, UnitReadiness } from '@/components/views/RecentActivity';
import { GH_PHONE_RE, ProfileForm } from '@/components/views/ProfileSettings';
import { toast } from '@/store/toast';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ROLE_OPTIONS = ORG_ROLE_ORDER.map((r) => ({ value: r, label: ORG_ROLE_LABELS[r] }));
const STATUS_TONE: Record<PersonnelStatus, 'success' | 'neutral' | 'warning' | 'critical'> = { active: 'success', inactive: 'neutral', pending: 'warning', rejected: 'critical' };

function useOrgPersonnel() {
  const personnel = useStore((s) => s.personnel);
  return useMemo(() => personnel.filter((p) => p.orgId === DEMO_ORG_ID), [personnel]);
}

function effectiveInviteStatus(i: Invitation): Invitation['status'] {
  return i.status === 'pending' && Date.parse(i.expiresAt) < Date.now() ? 'expired' : i.status;
}

/* ---------------- Overview ---------------- */

export function Overview() {
  const org = useOrganisation(DEMO_ORG_ID);
  const incidents = useScopedIncidents();
  const units = useScopedUnits();
  const people = useOrgPersonnel();
  const invitations = useStore((s) => s.invitations);
  const pendingInv = invitations.filter((i) => i.orgId === DEMO_ORG_ID && effectiveInviteStatus(i) === 'pending').length;
  const open = useMemo(() => incidents.filter((i) => OPEN_STATUSES.includes(i.status)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)), [incidents]);
  const critical = open.filter((i) => i.severity === 'critical').length;
  const logs = useScopedLogs();
  const activePeople = people.filter((p) => p.status === 'active').length;

  return (
    <>
      <PageHeader
        eyebrow={<span className="text-[13px] font-medium text-muted">{todayLabel()} · Organisation administration</span>}
        title={org?.name ?? 'Organisation'}
        description={`${org ? ORG_TYPE_LABELS[org.type] : ''} · ${org?.regions.join(', ')} · fictional demonstration organisation`}
        actions={
          <ButtonLink to="/org/invitations" variant="secondary" icon={<UserPlus className="size-4" />}>
            Invite personnel
          </ButtonLink>
        }
      />
      <KeyFigures
        lead={{
          label: 'Open incidents',
          value: open.length,
          pulse: critical > 0,
          body: critical ? `${pluralise(critical, 'critical incident')} open right now. Your teams are working on the rest.` : 'No critical incidents open. Your teams are working on the rest.',
          action: (
            <ButtonLink to="/org/incidents" iconRight={<ArrowRight className="size-4" />}>
              View incidents
            </ButtonLink>
          ),
        }}
        figures={[
          { label: 'Active personnel', value: activePeople, hint: `${people.length} on the roster in total`, to: '/org/personnel' },
          { label: 'Pending invitations', value: pendingInv, tone: pendingInv ? 'warning' : 'default', hint: 'Waiting to be accepted', to: '/org/invitations' },
        ]}
      />
      <div className="mt-12 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Latest open incidents" action={<SectionLink to="/org/incidents">All incidents</SectionLink>}>
          <IncidentList incidents={open} limit={6} />
        </Section>
        <div className="space-y-10">
          <Section title="Unit readiness" action={<SectionLink to="/org/units">Manage units</SectionLink>}>
            <UnitReadiness units={units} />
          </Section>
          <Section title="Recent activity" action={<SectionLink to="/org/activity">All activity</SectionLink>}>
            <RecentActivity logs={logs} limit={4} />
          </Section>
        </div>
      </div>
    </>
  );
}

/* ---------------- Incidents / units / reports ---------------- */

export function Incidents() {
  const incidents = useScopedIncidents();
  return (
    <>
      <PageHeader title="Organisation incidents" description="Every incident routed to your organisation, as lead or supporting service." />
      <IncidentExplorer incidents={incidents} columns={['ref', 'title', 'category', 'severity', 'status', 'location', 'units', 'submitted']} filters={['category', 'severity', 'status', 'district', 'date']} exportName="organisation-incidents" />
    </>
  );
}

export function Units() {
  return (
    <>
      <PageHeader title="Response units" description="Create, edit and set the availability of your organisation’s units." />
      <UnitsView manage showMap />
    </>
  );
}

export function Reports() {
  const incidents = useScopedIncidents();
  return (
    <>
      <PageHeader title="Organisation reports" description="Performance and workload for your organisation. Export any table as CSV." />
      <AnalyticsView incidents={incidents} breakdown="town" exportName="organisation-report" />
    </>
  );
}

/* ---------------- Personnel ---------------- */

type PersonForm = { name: string; email: string; phone: string; title: string; role: OrgRoleKey; unitId: string; region: string };

export function PersonnelPage() {
  const people = useOrgPersonnel();
  const units = useScopedUnits();
  const setPersonnelStatus = useStore((s) => s.setPersonnelStatus);
  const { can } = usePermissions();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [unit, setUnit] = useState('');
  const [editing, setEditing] = useState<Personnel | 'new' | null>(null);
  const [viewing, setViewing] = useState<Personnel | null>(null);
  const [toggling, setToggling] = useState<Personnel | null>(null);
  const unitName = (id?: string) => units.find((u) => u.id === id)?.callSign;

  const rows = useMemo(
    () =>
      people.filter(
        (p) =>
          (!q || `${p.name} ${p.email} ${p.badge} ${p.title}`.toLowerCase().includes(q.toLowerCase())) &&
          (!role || p.role === role) &&
          (!status || p.status === status) &&
          (!unit || (unit === 'none' ? !p.unitId : p.unitId === unit)),
      ),
    [people, q, role, status, unit],
  );

  const cols: Column<Personnel>[] = [
    {
      key: 'name',
      header: 'Name',
      sortValue: (p) => p.name,
      cell: (p) => (
        <span className="flex items-center gap-3">
          <Avatar name={p.name} size="sm" />
          <span>
            <span className="block font-medium">{p.name}</span>
            <span className="block text-[13px] text-muted">{p.title}</span>
          </span>
        </span>
      ),
    },
    { key: 'role', header: 'Role', sortValue: (p) => p.role, cell: (p) => <span className="text-[13px]">{ORG_ROLE_LABELS[p.role]}</span> },
    { key: 'badge', header: 'Badge', hideBelow: 'lg', sortValue: (p) => p.badge, cell: (p) => <span className="font-mono text-[13px]">{p.badge}</span> },
    { key: 'unit', header: 'Unit', hideBelow: 'md', sortValue: (p) => unitName(p.unitId) ?? '', cell: (p) => <span className="text-[13px]">{unitName(p.unitId) ?? '—'}</span> },
    { key: 'status', header: 'Status', sortValue: (p) => p.status, cell: (p) => <Pill tone={STATUS_TONE[p.status]}>{p.status}</Pill> },
    { key: 'active', header: 'Last active', hideBelow: 'xl', sortValue: (p) => p.lastActive, cell: (p) => <span className="text-[13px] text-muted">{timeAgo(p.lastActive)}</span> },
  ];
  const table = useTable(rows, cols, { initialSort: { key: 'name', dir: 'asc' } });

  return (
    <>
      <PageHeader
        title="Personnel"
        description={`${pluralise(people.filter((p) => p.status === 'active').length, 'active member')} in your organisation.`}
        actions={
          can('personnel.manage') && (
            <Button icon={<UserPlus className="size-4" />} onClick={() => setEditing('new')}>
              Add personnel
            </Button>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or badge" className="w-full sm:w-72" />
        <FilterSelect label="Role" value={role} onChange={setRole} options={ROLE_OPTIONS} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={['active', 'inactive', 'pending'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
        <FilterSelect label="Unit" value={unit} onChange={setUnit} options={[{ value: 'none', label: 'No unit' }, ...units.map((u) => ({ value: u.id, label: u.callSign }))]} />
      </div>
      <DataTable
        table={table}
        columns={cols}
        rowKey={(p) => p.id}
        onRowClick={setViewing}
        caption="Organisation personnel"
        empty={{ title: 'No personnel match', icon: Users }}
        renderMobile={(p) => (
          <span className="flex items-center gap-3">
            <Avatar name={p.name} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{p.name}</span>
              <span className="block text-[13px] text-muted">
                {ORG_ROLE_LABELS[p.role]} · {p.status}
              </span>
            </span>
          </span>
        )}
      />

      <Drawer
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? ''}
        description={viewing ? `${viewing.title} · ${ORG_ROLE_LABELS[viewing.role]}` : undefined}
        footer={
          viewing &&
          can('personnel.manage') && (
            <>
              {viewing.id !== DEMO_IDS.org_admin && viewing.status !== 'pending' && (
                <Button variant={viewing.status === 'active' ? 'danger' : 'secondary'} icon={viewing.status === 'active' ? <UserX className="size-4" /> : <UserCheck className="size-4" />} onClick={() => setToggling(viewing)}>
                  {viewing.status === 'active' ? 'Deactivate' : 'Reactivate'}
                </Button>
              )}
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
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={viewing.name} size="lg" />
              <Pill tone={STATUS_TONE[viewing.status]}>{viewing.status}</Pill>
            </div>
            <DetailList
              columns={1}
              items={[
                { label: 'Email', value: viewing.email },
                { label: 'Phone', value: viewing.phone },
                { label: 'Badge number', value: <span className="font-mono">{viewing.badge}</span> },
                { label: 'Unit', value: unitName(viewing.unitId) ?? 'Not assigned' },
                { label: 'Region', value: viewing.region },
                { label: 'Joined', value: formatDate(viewing.joinedAt) },
                { label: 'Last active', value: formatDateTime(viewing.lastActive) },
              ]}
            />
            {viewing.approval && (
              <Notice tone="info" title="Platform approval record">
                {viewing.approval.note}
              </Notice>
            )}
            {viewing.id === DEMO_IDS.org_admin && <p className="text-[13px] text-muted">This is your own account. You cannot deactivate yourself.</p>}
          </div>
        )}
      </Drawer>

      <PersonDrawer person={editing} units={units} onClose={() => setEditing(null)} />

      <ConfirmDialog
        open={!!toggling}
        onClose={() => setToggling(null)}
        tone={toggling?.status === 'active' ? 'danger' : 'primary'}
        title={toggling?.status === 'active' ? `Deactivate ${toggling?.name}?` : `Reactivate ${toggling?.name}?`}
        body={toggling?.status === 'active' ? 'They will lose access to the personnel interface. Their history is kept.' : 'They will regain access with their current role.'}
        confirmLabel={toggling?.status === 'active' ? 'Deactivate' : 'Reactivate'}
        onConfirm={() => {
          if (!toggling) return;
          const next = toggling.status === 'active' ? 'inactive' : 'active';
          setPersonnelStatus(toggling.id, next);
          toast.success(`${toggling.name} ${next === 'active' ? 'reactivated' : 'deactivated'}`);
          setToggling(null);
          setViewing(null);
        }}
      />
    </>
  );
}

function PersonDrawer({ person, units, onClose }: { person: Personnel | 'new' | null; units: { id: string; callSign: string; name: string }[]; onClose: () => void }) {
  const addPersonnel = useStore((s) => s.addPersonnel);
  const updatePersonnel = useStore((s) => s.updatePersonnel);
  const org = useOrganisation(DEMO_ORG_ID);
  const initial: PersonForm =
    person && person !== 'new'
      ? { name: person.name, email: person.email, phone: person.phone, title: person.title, role: person.role, unitId: person.unitId ?? '', region: person.region }
      : { name: '', email: '', phone: '', title: '', role: 'personnel', unitId: '', region: org?.region ?? '' };
  const key = person === 'new' ? 'new' : person?.id ?? 'none';
  return person ? <PersonFormDrawer key={key} isNew={person === 'new'} id={person === 'new' ? undefined : person.id} initial={initial} units={units} onClose={onClose} onSave={(f, id) => (id ? updatePersonnel(id, { ...f, unitId: f.unitId || undefined }) : addPersonnel({ ...f, unitId: f.unitId || undefined, orgId: DEMO_ORG_ID, status: 'active' }))} /> : null;
}

function PersonFormDrawer({ isNew, id, initial, units, onClose, onSave }: { isNew: boolean; id?: string; initial: PersonForm; units: { id: string; callSign: string; name: string }[]; onClose: () => void; onSave: (f: PersonForm, id?: string) => void }) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const isSelf = id === DEMO_IDS.org_admin;
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().split(/\s+/).length < 2) e.name = 'Enter first and last name.';
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email.';
    if (!GH_PHONE_RE.test(f.phone.trim())) e.phone = 'Use a Ghana number, e.g. 020 555 0123.';
    if (f.title.trim().length < 2) e.title = 'Enter a job title.';
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({ ...f, name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), title: f.title.trim() }, id);
    toast.success(isNew ? `${f.name} added` : 'Changes saved', isNew ? 'No email or account was created outside this demo.' : undefined);
    onClose();
  };
  return (
    <Drawer
      open
      onClose={onClose}
      dirty={dirty}
      title={isNew ? 'Add personnel' : `Edit ${initial.name}`}
      description="Simulated: no account invitation or email is sent."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={<Save className="size-4" />} onClick={save}>
            {isNew ? 'Add person' : 'Save changes'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Full name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
        <TextInput label="Phone" type="tel" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} />
        <TextInput label="Job title" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} error={errors.title} placeholder="E.g. Firefighter" />
        <SelectInput label="Organisation role" value={f.role} disabled={isSelf} hint={isSelf ? 'You cannot change your own role.' : 'Controls what they can do. See Roles & permissions.'} onChange={(e) => setF({ ...f, role: e.target.value as OrgRoleKey })} options={ROLE_OPTIONS} />
        <SelectInput label="Unit" value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })} placeholder="Not assigned" options={units.map((u) => ({ value: u.id, label: `${u.callSign} · ${u.name}` }))} />
        <SelectInput label="Region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} options={REGION_NAMES} />
      </div>
    </Drawer>
  );
}

/* ---------------- Invitations ---------------- */

export function Invitations() {
  const all = useStore((s) => s.invitations);
  const units = useScopedUnits();
  const setInvitationStatus = useStore((s) => s.setInvitationStatus);
  const resendInvitation = useStore((s) => s.resendInvitation);
  const { can } = usePermissions();
  const mine = useMemo(() => all.filter((i) => i.orgId === DEMO_ORG_ID).map((i) => ({ ...i, status: effectiveInviteStatus(i) })), [all]);
  const [tab, setTab] = useState<Invitation['status']>('pending');
  const [open, setOpen] = useState(false);
  const [revoking, setRevoking] = useState<Invitation | null>(null);
  const rows = mine.filter((i) => i.status === tab);
  const count = (s: Invitation['status']) => mine.filter((i) => i.status === s).length;

  return (
    <>
      <PageHeader
        title="Invitations"
        description="Invite people to join your organisation. Invitations are simulated: no email is sent."
        actions={
          can('personnel.invite') && (
            <Button icon={<Mail className="size-4" />} onClick={() => setOpen(true)}>
              Invite personnel
            </Button>
          )
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={(['pending', 'accepted', 'expired', 'revoked'] as const).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: count(s) }))}
      />
      {rows.length === 0 ? (
        <EmptyState icon={Mail} title={`No ${tab} invitations`} body={tab === 'pending' ? 'Send an invitation to add someone to your organisation.' : undefined} />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((i) => (
            <li key={i.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <Avatar name={i.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{i.name}</p>
                <p className="text-[13px] text-muted">
                  {i.email} · {ORG_ROLE_LABELS[i.role]}
                  {i.unitId && ` · ${units.find((u) => u.id === i.unitId)?.callSign ?? ''}`}
                </p>
                <p className="text-[13px] text-muted">
                  Sent {formatDate(i.sentAt)} by {i.invitedBy} · {i.status === 'pending' ? `expires ${formatDate(i.expiresAt)}` : i.status === 'expired' ? `expired ${formatDate(i.expiresAt)}` : i.status}
                </p>
              </div>
              {can('personnel.invite') && (
                <div className="flex flex-wrap gap-1.5">
                  {i.status === 'pending' && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Check className="size-4" />}
                        onClick={() => {
                          setInvitationStatus(i.id, 'accepted');
                          toast.success(`${i.name} accepted (simulated)`, 'They now appear in your personnel directory.');
                        }}
                      >
                        Simulate accept
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<RefreshCw className="size-4" />}
                        onClick={() => {
                          resendInvitation(i.id);
                          toast.info('Invitation resent (simulated)', 'Expiry extended by 7 days.');
                        }}
                      >
                        Resend
                      </Button>
                      <Button size="sm" variant="ghost" icon={<XCircle className="size-4" />} onClick={() => setRevoking(i)}>
                        Revoke
                      </Button>
                    </>
                  )}
                  {(i.status === 'expired' || i.status === 'revoked') && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<RefreshCw className="size-4" />}
                      onClick={() => {
                        resendInvitation(i.id);
                        toast.info('Invitation sent again (simulated)');
                        setTab('pending');
                      }}
                    >
                      Send again
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <InviteModal open={open} onClose={() => setOpen(false)} units={units} existing={mine} />
      <ConfirmDialog
        open={!!revoking}
        onClose={() => setRevoking(null)}
        tone="danger"
        title="Revoke invitation?"
        body={`${revoking?.name} will no longer be able to join with this invitation.`}
        confirmLabel="Revoke"
        onConfirm={() => {
          if (revoking) setInvitationStatus(revoking.id, 'revoked');
          toast.info('Invitation revoked');
          setRevoking(null);
        }}
      />
    </>
  );
}

function InviteModal({ open, onClose, units, existing }: { open: boolean; onClose: () => void; units: { id: string; callSign: string; name: string }[]; existing: Invitation[] }) {
  const invite = useStore((s) => s.invitePersonnel);
  const people = useOrgPersonnel();
  const blank = { name: '', email: '', role: 'personnel' as OrgRoleKey, unitId: '' };
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(f) !== JSON.stringify(blank);
  const close = () => {
    setF(blank);
    setErrors({});
    onClose();
  };
  const submit = () => {
    const e: Record<string, string> = {};
    const email = f.email.trim().toLowerCase();
    if (f.name.trim().length < 3) e.name = 'Enter their name.';
    if (!EMAIL_RE.test(email)) e.email = 'Enter a valid email.';
    else if (people.some((p) => p.email.toLowerCase() === email)) e.email = 'This person is already a member.';
    else if (existing.some((i) => i.email.toLowerCase() === email && i.status === 'pending')) e.email = 'A pending invitation already exists for this email.';
    setErrors(e);
    if (Object.keys(e).length) return;
    invite({ name: f.name.trim(), email, role: f.role, unitId: f.unitId || undefined });
    toast.success(`Invitation created for ${f.name.trim()}`, 'Simulated: no email was sent.');
    close();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      dirty={dirty}
      title="Invite personnel"
      description="The invitation is recorded in this demo only."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button icon={<Mail className="size-4" />} onClick={submit}>
            Send invitation
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Work email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} placeholder="name@example.com" />
        <SelectInput label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as OrgRoleKey })} options={ROLE_OPTIONS} />
        <SelectInput label="Unit (optional)" value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })} placeholder="No unit" options={units.map((u) => ({ value: u.id, label: `${u.callSign} · ${u.name}` }))} />
      </div>
    </Modal>
  );
}

/* ---------------- Roles & permissions ---------------- */

export function Roles() {
  const matrix = useStore((s) => s.orgRolePermissions[DEMO_ORG_ID]);
  const setRolePermission = useStore((s) => s.setRolePermission);
  const resetRolePermissions = useStore((s) => s.resetRolePermissions);
  const people = useOrgPersonnel();
  const kofiRole = people.find((p) => p.id === DEMO_IDS.personnel)?.role;
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <PageHeader
        title="Roles & permissions"
        description="Choose what each organisation role can do. Changes apply immediately across the personnel interface."
        actions={
          <Button variant="secondary" icon={<RotateCcw className="size-4" />} onClick={() => setConfirmReset(true)}>
            Reset to defaults
          </Button>
        }
      />
      <Notice tone="info" icon={ShieldAlert} className="mb-6" title="Try it">
        Kofi Boateng (the demo personnel user) is a <strong>{kofiRole ? ORG_ROLE_LABELS[kofiRole] : '—'}</strong>. Remove “Review and verify incidents” from that role, then switch to the Emergency Personnel role: the review actions disappear. In a real system these rules must also be enforced by the backend.
      </Notice>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <caption className="sr-only">Permission matrix by organisation role</caption>
          <thead>
            <tr className="border-b border-line-strong text-left">
              <th scope="col" className="py-3 pr-4 font-semibold">
                Permission
              </th>
              {ORG_ROLE_ORDER.map((r) => (
                <th key={r} scope="col" className="px-2 py-3 text-center text-[13px] font-semibold">
                  {ORG_ROLE_LABELS[r].replace(' Personnel', '')}
                  <span className="block text-[11px] font-normal text-muted">{pluralise(people.filter((p) => p.role === r && p.status === 'active').length, 'person', 'people')}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ORG_PERMISSIONS.map((perm) => (
              <tr key={perm.key} className="hover:bg-mist">
                <th scope="row" className="py-3 pr-4 text-left font-normal">
                  <span className="block font-medium">{perm.label}</span>
                  <span className="block text-[13px] text-muted">{perm.description}</span>
                </th>
                {ORG_ROLE_ORDER.map((r) => {
                  const on = matrix?.[r]?.includes(perm.key) ?? false;
                  const locked = r === 'org_admin';
                  return (
                    <td key={r} className="px-2 py-3 text-center">
                      <input
                        type="checkbox"
                        className={cn('size-4.5 accent-brand-600', locked && 'opacity-50')}
                        checked={on}
                        disabled={locked}
                        aria-label={`${perm.label} for ${ORG_ROLE_LABELS[r]}`}
                        onChange={(e) => {
                          setRolePermission(DEMO_ORG_ID, r, perm.key, e.target.checked);
                          toast.success(`${e.target.checked ? 'Granted' : 'Removed'}: ${perm.label}`, ORG_ROLE_LABELS[r]);
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[13px] text-muted">Organisation Administrator permissions are fixed so the organisation can never lock itself out.</p>
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset all roles to defaults?"
        body="Every custom permission change for your organisation will be undone."
        confirmLabel="Reset permissions"
        tone="danger"
        onConfirm={() => {
          resetRolePermissions(DEMO_ORG_ID);
          setConfirmReset(false);
          toast.success('Permissions reset to defaults');
        }}
      />
    </>
  );
}

/* ---------------- Activity ---------------- */

export function Activity() {
  const logs = useScopedLogs();
  return (
    <>
      <PageHeader title="Activity logs" description="Everything done within your organisation: incidents, personnel, units and settings." />
      <ActivityLogView logs={logs} exportName="organisation-activity" />
    </>
  );
}

/* ---------------- Profile ---------------- */

export function Profile() {
  const org = useOrganisation(DEMO_ORG_ID);
  const update = useStore((s) => s.updateOrganisation);
  const { can } = usePermissions();
  if (!org) return <EmptyState icon={Building2} title="Organisation not found" />;
  return (
    <>
      <PageHeader title="Organisation profile" description="Fictional demonstration organisation. Details shown to other organisations and the command centre." />
      <OrgProfileForm key={org.id + org.name} org={org} editable={can('org.profile')} onSave={(patch) => update(org.id, patch)} />
    </>
  );
}

function OrgProfileForm({ org, editable, onSave }: { org: NonNullable<ReturnType<typeof useOrganisation>>; editable: boolean; onSave: (p: Partial<typeof org>) => void }) {
  const initial = { name: org.name, shortName: org.shortName, description: org.description, district: org.district, address: org.address, phone: org.phone, email: org.email, head: org.head };
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 4) e.name = 'Enter the organisation name.';
    if (f.shortName.trim().length < 2) e.shortName = 'Enter a short name.';
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email.';
    if (!GH_PHONE_RE.test(f.phone.trim())) e.phone = 'Use a Ghana number format.';
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave(f);
    toast.success('Organisation profile saved');
  };
  return (
    <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr]">
      <fieldset disabled={!editable} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <TextInput label="Organisation name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
          <TextInput label="Short name" value={f.shortName} onChange={(e) => setF({ ...f, shortName: e.target.value })} error={errors.shortName} />
        </div>
        <TextArea label="Description" rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput label="District" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} options={REGIONS[org.region] ?? [f.district]} />
          <TextInput label="Head of organisation" value={f.head} onChange={(e) => setF({ ...f, head: e.target.value })} />
          <TextInput label="Phone (fictional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} />
          <TextInput label="Email (fictional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
        </div>
        <TextInput label="Address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        {editable && (
          <div className="flex gap-2 pt-2">
            <Button icon={<Save className="size-4" />} onClick={save} disabled={!dirty}>
              Save profile
            </Button>
            {dirty && (
              <Button variant="ghost" onClick={() => setF(initial)}>
                Discard changes
              </Button>
            )}
          </div>
        )}
      </fieldset>
      <div>
        <DetailList
          columns={1}
          items={[
            { label: 'Type', value: ORG_TYPE_LABELS[org.type] },
            { label: 'Parent body (fictional)', value: org.parent },
            { label: 'Coverage', value: `${org.scope === 'national' ? 'National' : 'Regional'} · ${org.regions.join(', ')}` },
            { label: 'Platform status', value: <Pill tone="success">{org.status}</Pill> },
            { label: 'Registered', value: formatDate(org.createdAt) },
          ]}
        />
        <p className="mt-4 text-[13px] text-muted">Type, coverage and platform status are managed by the platform administrator.</p>
      </div>
    </div>
  );
}

/* ---------------- Settings ---------------- */

export function Settings() {
  const stored = useStore((s) => s.orgSettings[DEMO_ORG_ID]);
  const [tab, setTab] = useState<'org' | 'me'>('org');
  return (
    <>
      <PageHeader title="Settings" description="Organisation workflow settings and your own account." />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-8"
        tabs={[
          { value: 'org', label: 'Organisation' },
          { value: 'me', label: 'My profile' },
        ]}
      />
      <div className="max-w-2xl">{tab === 'org' ? <OrgSettingsForm key={JSON.stringify(stored)} initial={{ ...DEFAULT_ORG_SETTINGS, ...stored }} /> : <ProfileForm />}</div>
    </>
  );
}

function OrgSettingsForm({ initial }: { initial: OrgSettings }) {
  const update = useStore((s) => s.updateOrgSettings);
  const [f, setF] = useState(initial);
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  return (
    <div className="space-y-6">
      <Section title="Incident workflow">
        <div className="space-y-5 pt-2">
          <Toggle checked={f.autoAcceptRouting} onChange={(v) => setF({ ...f, autoAcceptRouting: v })} label="Automatically accept routed incidents" description="Reports routed to your organisation go straight into the inbox." />
          <Toggle checked={f.requireSecondReview} onChange={(v) => setF({ ...f, requireSecondReview: v })} label="Require a second reviewer for critical incidents" description="Shown as guidance to personnel in this demo." />
          <Toggle checked={f.notifyOnCritical} onChange={(v) => setF({ ...f, notifyOnCritical: v })} label="Notify administrators about critical incidents" description="In-app notifications only." />
          <SelectInput
            label="Shift pattern"
            value={f.shiftPattern}
            onChange={(e) => setF({ ...f, shiftPattern: e.target.value as OrgSettings['shiftPattern'] })}
            options={[
              { value: '8h', label: '8-hour shifts' },
              { value: '12h', label: '12-hour shifts' },
              { value: '24h', label: '24-hour shifts' },
            ]}
          />
        </div>
      </Section>
      <Section title="Public communication">
        <TextArea label="Default public update" rows={3} value={f.publicUpdateTemplate} onChange={(e) => setF({ ...f, publicUpdateTemplate: e.target.value })} hint="Suggested text when personnel post an update to the reporter." wrapperClassName="pt-2" />
      </Section>
      <p className="text-[13px] text-muted">Settings are saved in this browser only. A real deployment would store them on the server.</p>
      <div className="flex gap-2">
        <Button
          icon={<Save className="size-4" />}
          disabled={!dirty}
          onClick={() => {
            update(DEMO_ORG_ID, f);
            toast.success('Organisation settings saved');
          }}
        >
          Save settings
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setF(initial)}>
            Discard changes
          </Button>
        )}
      </div>
      <Link to="/org/roles" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
        Manage roles & permissions <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
