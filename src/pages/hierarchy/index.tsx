import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, HelpCircle, Mail, Network, Plus, UserCheck } from 'lucide-react';
import type { OrgBranch, OrgRoleKey, Organisation, Personnel } from '@/types';
import { useStore, type BranchInput } from '@/store/useStore';
import { DEMO_ORG_ID } from '@/data/seed';
import { REGION_NAMES, TOWNS } from '@/data/ghana';
import { ORG_ROLE_LABELS, ORG_ROLE_ORDER } from '@/config/roles';
import { childrenOf, levelsFor, pathLabel, subtreeIds } from '@/services/hierarchy';
import { usePermissions, useRole } from '@/hooks/useScope';
import { cn, pluralise, timeAgo } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Avatar, EmptyState, Notice, PageHeader, Tabs } from '@/components/ui/Misc';
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { Drawer, Modal } from '@/components/ui/Overlay';
import { UpdatesFeed } from '@/components/views/UpdatesFeed';
import { toast } from '@/store/toast';

/* ---------------- Updates & News (org admin, command, super admin) ---------------- */

export function UpdatesPage() {
  const role = useRole();
  const scope = { org_admin: 'your organisation and its branches', command: 'the regions you coordinate', super_admin: 'the whole platform' }[role as 'org_admin' | 'command' | 'super_admin'] ?? 'you';
  return (
    <>
      <PageHeader title="Updates & News" description={`Read and publish announcements for ${scope}. Publishing is simulated inside this browser.`} />
      <UpdatesFeed />
    </>
  );
}

/* ---------------- Account requests ---------------- */

type Decision = { p: Personnel; d: 'approve' | 'reject' | 'info' };

/**
 * Account requests. Org administrators see their own organisation; the super admin sees everything.
 * A request never grants access on its own: it stays pending until someone above it decides.
 * Real enforcement must live on the backend.
 */
export function AccountRequests({ scope }: { scope: 'org' | 'platform' }) {
  const personnel = useStore((s) => s.personnel);
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  const { can } = usePermissions();
  const [tab, setTab] = useState<'pending' | 'rejected'>('pending');
  const [action, setAction] = useState<Decision | null>(null);
  const mine = useMemo(() => personnel.filter((p) => p.approval && (scope === 'platform' || p.orgId === DEMO_ORG_ID)), [personnel, scope]);
  const rows = mine.filter((p) => p.status === tab).sort((a, b) => (b.approval?.requestedAt ?? '').localeCompare(a.approval?.requestedAt ?? ''));
  const allowed = scope === 'platform' || can('personnel.manage') || can('personnel.invite');

  return (
    <>
      <PageHeader
        title={scope === 'platform' ? 'Personnel approvals' : 'Account requests'}
        description={
          scope === 'platform'
            ? 'Every pending request across organisations. Administrator-level requests can only be approved here.'
            : 'People who asked to join your organisation. Check their branch and staff ID, then approve with a role, ask for more information or reject.'
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-2"
        tabs={[
          { value: 'pending', label: 'Awaiting decision', count: mine.filter((p) => p.status === 'pending').length },
          { value: 'rejected', label: 'Rejected', count: mine.filter((p) => p.status === 'rejected').length },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon={UserCheck} title={tab === 'pending' ? 'No requests waiting' : 'No rejected requests'} body={tab === 'pending' ? 'New requests from the “Request access” form appear here.' : undefined} />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((p) => {
            const org = orgs.find((o) => o.id === p.orgId);
            const requested = p.approval?.requestedRole;
            return (
              <li key={p.id} className="grid gap-4 py-5 lg:grid-cols-[1fr_auto]">
                <div className="flex gap-4">
                  <Avatar name={p.name} />
                  <div className="min-w-0">
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-[13px] text-muted">
                      {p.title}
                      {p.staffId && <> · Staff ID <span className="font-mono">{p.staffId}</span></>}
                      {scope === 'platform' && <> · {org?.shortName}</>}
                    </p>
                    <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-[12px] text-muted">Branch</dt>
                        <dd className="text-charcoal">{pathLabel(branches, p.branchId) || 'Not chosen'}</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] text-muted">Requested role</dt>
                        <dd className="text-charcoal">{requested ? ORG_ROLE_LABELS[requested] : ORG_ROLE_LABELS[p.role]}</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] text-muted">Contact</dt>
                        <dd className="truncate text-charcoal">{p.email}</dd>
                      </div>
                      <div>
                        <dt className="text-[12px] text-muted">Requested</dt>
                        <dd className="text-charcoal">
                          {timeAgo(p.approval?.requestedAt ?? p.joinedAt)}
                          {p.approval?.source === 'seed' && <span className="text-muted"> · demo record</span>}
                        </dd>
                      </div>
                    </dl>
                    {p.approval?.note && <p className="mt-3 max-w-2xl text-sm text-charcoal">“{p.approval.note}”</p>}
                    {p.approval?.infoRequested && (
                      <p className="mt-2 flex items-start gap-1.5 text-[13px] text-warning">
                        <HelpCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Information requested: {p.approval.infoRequested}
                      </p>
                    )}
                  </div>
                </div>
                {tab === 'pending' && allowed && (
                  <div className="flex flex-wrap items-start gap-1.5">
                    <Button size="sm" onClick={() => setAction({ p, d: 'approve' })}>
                      Review & approve
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setAction({ p, d: 'info' })}>
                      Request info
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAction({ p, d: 'reject' })}>
                      Reject
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 text-[13px] text-muted">Approvals are simulated in this browser. A production system must verify identity and enforce who may approve whom on the server.</p>
      {action && <DecisionDialog key={action.p.id + action.d} decision={action} scope={scope} onClose={() => setAction(null)} />}
    </>
  );
}

function DecisionDialog({ decision, scope, onClose }: { decision: Decision; scope: 'org' | 'platform'; onClose: () => void }) {
  const { p, d } = decision;
  const review = useStore((s) => s.reviewPersonnel);
  const branches = useStore((s) => s.branches);
  const orgs = useStore((s) => s.organisations);
  const org = orgs.find((o) => o.id === p.orgId);
  const levels = levelsFor(org);
  const requested = p.approval?.requestedRole ?? 'personnel';
  // Organisation administrators cannot create other administrators; that is escalated to the platform.
  const roleOptions = ORG_ROLE_ORDER.filter((r) => scope === 'platform' || r !== 'org_admin');
  const [role, setRole] = useState<OrgRoleKey>(roleOptions.includes(requested) ? requested : 'personnel');
  const [branchId, setBranchId] = useState(p.branchId ?? '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const orgBranches = branches.filter((b) => b.orgId === p.orgId && b.status === 'active');
  const title = { approve: `Approve ${p.name}`, reject: `Reject ${p.name}`, info: `Ask ${p.name} for more information` }[d];

  const confirm = () => {
    if (d !== 'approve' && msg.trim().length < 5) return setErr(d === 'info' ? 'Say what you need from them.' : 'Give a short reason.');
    if (d === 'approve' && !branchId) return setErr('Confirm the branch they belong to.');
    review(p.id, d, msg.trim() || undefined, d === 'approve' ? { role, branchId } : undefined);
    toast.success({ approve: `${p.name} approved as ${ORG_ROLE_LABELS[role]}`, reject: `${p.name} rejected`, info: 'Information requested' }[d], 'Recorded in the activity log. No email is sent in the demo.');
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={d === 'approve' ? 'Check the branch and staff details, then choose the role. Access starts only after approval.' : undefined}
      dirty={!!msg}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={d === 'reject' ? 'danger' : 'primary'} onClick={confirm}>
            {{ approve: 'Approve', reject: 'Reject', info: 'Send request' }[d]}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {d === 'approve' && (
          <>
            <SelectInput
              label="Branch"
              required
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setErr('');
              }}
              placeholder="Choose a branch"
              options={orgBranches.map((b) => ({ value: b.id, label: `${'  '.repeat(b.level)}${b.name} (${levels[b.level] ?? 'Branch'})` }))}
              hint={p.branchId ? `They asked for ${pathLabel(branches, p.branchId)}.` : undefined}
            />
            <SelectInput label="Role" required value={role} onChange={(e) => setRole(e.target.value as OrgRoleKey)} options={roleOptions.map((r) => ({ value: r, label: ORG_ROLE_LABELS[r] }))} hint={`Requested: ${ORG_ROLE_LABELS[requested]}`} />
            {scope === 'org' && requested === 'org_admin' && (
              <Notice tone="warning" title="Administrator access needs platform approval">
                You can approve this person with a lower role. Administrator access can only be granted by the platform administrator.
              </Notice>
            )}
          </>
        )}
        <TextArea
          label={d === 'approve' ? 'Note (optional)' : d === 'info' ? 'What do you need?' : 'Reason'}
          required={d !== 'approve'}
          rows={3}
          value={msg}
          onChange={(e) => {
            setMsg(e.target.value);
            setErr('');
          }}
          error={d !== 'approve' ? err : undefined}
        />
        {d === 'approve' && err && <p className="text-sm text-critical">{err}</p>}
      </div>
    </Modal>
  );
}

/* ---------------- Branch tree ---------------- */

function BranchTree({
  org,
  branches,
  personnel,
  selected,
  onSelect,
}: {
  org: Organisation;
  branches: OrgBranch[];
  personnel: Personnel[];
  selected?: string;
  onSelect: (id: string) => void;
}) {
  const levels = levelsFor(org);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const count = (id: string) => personnel.filter((p) => p.branchId === id && p.status === 'active').length;
  const render = (parentId: string | null, depth: number): React.ReactNode => {
    const kids = childrenOf(branches, parentId, org.id).sort((a, b) => a.name.localeCompare(b.name));
    if (kids.length === 0) return null;
    return (
      <ul className={cn(depth > 0 && 'ml-4 border-l border-line pl-2')} role={depth === 0 ? 'tree' : 'group'} aria-label={depth === 0 ? `${org.name} hierarchy` : undefined}>
        {kids.map((b) => {
          const hasKids = childrenOf(branches, b.id, org.id).length > 0;
          const open = !closed.has(b.id);
          return (
            <li key={b.id} role="treeitem" aria-expanded={hasKids ? open : undefined} aria-selected={selected === b.id}>
              <div className={cn('flex items-center gap-1 rounded-xl pr-2', selected === b.id ? 'bg-brand-50' : 'hover:bg-mist')}>
                <button
                  type="button"
                  className={cn('grid size-7 shrink-0 place-items-center rounded-lg text-muted', !hasKids && 'invisible')}
                  aria-label={open ? `Collapse ${b.name}` : `Expand ${b.name}`}
                  onClick={() =>
                    setClosed((s) => {
                      const n = new Set(s);
                      if (n.has(b.id)) n.delete(b.id);
                      else n.add(b.id);
                      return n;
                    })
                  }
                >
                  {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                </button>
                <button type="button" onClick={() => onSelect(b.id)} className="flex min-w-0 flex-1 items-baseline gap-2 py-2 text-left">
                  <span className={cn('truncate text-sm', selected === b.id ? 'font-semibold text-ink' : 'font-medium text-charcoal', b.status === 'inactive' && 'text-subtle line-through')}>{b.name}</span>
                  <span className="hidden shrink-0 text-xs text-muted sm:inline">{levels[b.level]}</span>
                </button>
                <span className="shrink-0 text-xs text-muted tabular-nums">{count(b.id)}</span>
              </div>
              {open && render(b.id, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  };
  return <div className="max-h-[70vh] overflow-y-auto">{render(null, 0)}</div>;
}

function BranchPeople({ people }: { people: Personnel[] }) {
  if (people.length === 0) return <p className="rounded-2xl bg-wash px-4 py-4 text-sm text-muted">Nobody is placed directly in this branch.</p>;
  return (
    <ul className="divide-y divide-line">
      {people.map((p) => (
        <li key={p.id} className="flex items-center gap-3 py-3">
          <Avatar name={p.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{p.name}</p>
            <p className="truncate text-[13px] text-muted">
              {p.title} · {ORG_ROLE_LABELS[p.role]}
            </p>
          </div>
          {p.status !== 'active' && <span className="text-xs font-medium text-warning capitalize">{p.status}</span>}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- Org admin: branches ---------------- */

export function OrgBranches() {
  const orgs = useStore((s) => s.organisations);
  const branches = useStore((s) => s.branches);
  const personnel = useStore((s) => s.personnel);
  const { can } = usePermissions();
  const org = orgs.find((o) => o.id === DEMO_ORG_ID);
  const root = branches.find((b) => b.orgId === DEMO_ORG_ID && b.parentId === null);
  const [selected, setSelected] = useState<string | undefined>(root?.id);
  const [inviting, setInviting] = useState(false);
  const sel = branches.find((b) => b.id === selected);
  const people = personnel.filter((p) => p.orgId === DEMO_ORG_ID && p.branchId === selected);
  const below = sel ? subtreeIds(branches, sel.id).size - 1 : 0;
  if (!org) return null;

  return (
    <>
      <PageHeader title="Branches" description="Your organisation’s structure. Incidents are routed to the closest active branch and are visible to that branch and every level above it." />
      <Notice tone="info" className="mb-8" title="The structure is managed by the platform administrator">
        Ask the platform administrator to add, move or close branches. You can see who works where and invite people into a branch.
      </Notice>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
        <BranchTree org={org} branches={branches} personnel={personnel} selected={selected} onSelect={setSelected} />
        {sel && (
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-muted">{levelsFor(org)[sel.level]}</p>
            <h2 className="mt-0.5 text-xl font-semibold">{sel.name}</h2>
            <p className="mt-1 text-sm text-charcoal">
              {[sel.town, sel.district, sel.region].filter(Boolean).join(', ')} · {sel.status === 'active' ? 'Active' : 'Inactive'}
              {below > 0 && ` · ${pluralise(below, 'branch', 'branches')} below`}
            </p>
            <p className="mt-1 text-[13px] text-muted">{pathLabel(branches, sel.id)}</p>
            <div className="mt-8 flex items-center justify-between gap-4">
              <h3 className="text-[15px] font-semibold">People in this branch</h3>
              {can('personnel.invite') && (
                <Button size="sm" variant="secondary" icon={<Mail className="size-4" />} onClick={() => setInviting(true)}>
                  Invite to branch
                </Button>
              )}
            </div>
            <div className="mt-2">
              <BranchPeople people={people} />
            </div>
          </div>
        )}
      </div>
      {sel && <InviteToBranch open={inviting} onClose={() => setInviting(false)} branch={sel} />}
    </>
  );
}

function InviteToBranch({ open, onClose, branch }: { open: boolean; onClose: () => void; branch: OrgBranch }) {
  const invite = useStore((s) => s.invitePersonnel);
  const [f, setF] = useState({ name: '', email: '', role: 'personnel' as OrgRoleKey });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'Enter their full name.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address.';
    setErrors(e);
    if (Object.keys(e).length) return;
    invite({ name: f.name.trim(), email: f.email.trim(), role: f.role, branchId: branch.id });
    toast.success('Invitation created (simulated)', `${f.name.trim()} will join ${branch.name} once they accept. No email was sent.`);
    setF({ name: '', email: '', role: 'personnel' });
    onClose();
  };
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Invite to ${branch.name}`}
      description="The person joins this branch with the chosen role when they accept. Simulated: nothing leaves this browser."
      dirty={!!(f.name || f.email)}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>Create invitation</Button>
        </div>
      }
    >
      <div className="space-y-5">
        <TextInput label="Full name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Official email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
        <SelectInput label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as OrgRoleKey })} options={ORG_ROLE_ORDER.filter((r) => r !== 'org_admin').map((r) => ({ value: r, label: ORG_ROLE_LABELS[r] }))} />
      </div>
    </Drawer>
  );
}

/* ---------------- Super admin: hierarchy management ---------------- */

export function AdminHierarchy() {
  const orgs = useStore((s) => s.organisations);
  const branches = useStore((s) => s.branches);
  const personnel = useStore((s) => s.personnel);
  const setBranchStatus = useStore((s) => s.setBranchStatus);
  const setBranchAdmin = useStore((s) => s.setBranchAdmin);
  const approved = useMemo(() => orgs.filter((o) => o.status === 'approved' || o.status === 'pending').sort((a, b) => a.name.localeCompare(b.name)), [orgs]);
  const [orgId, setOrgId] = useState(DEMO_ORG_ID);
  const org = orgs.find((o) => o.id === orgId) ?? approved[0];
  const root = branches.find((b) => b.orgId === org?.id && b.parentId === null);
  const [selected, setSelected] = useState<string | undefined>(root?.id);
  const sel = branches.find((b) => b.id === selected && b.orgId === org?.id) ?? root;
  const [editing, setEditing] = useState<BranchInput | null>(null);
  const [moving, setMoving] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  if (!org) return null;
  const levels = levelsFor(org);
  const people = personnel.filter((p) => p.orgId === org.id && p.branchId === sel?.id);
  const orgPeople = personnel.filter((p) => p.orgId === org.id && p.status === 'active');
  const canAddChild = sel && sel.level < levels.length - 1;

  return (
    <>
      <PageHeader
        title="Hierarchy & branches"
        description="Each organisation has its own levels and branches. Routing sends an incident to the closest active branch; people see incidents for their branch and everything below it."
        actions={
          <Button variant="secondary" onClick={() => setLevelsOpen(true)}>
            Edit levels
          </Button>
        }
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-[minmax(0,420px)_1fr] sm:items-end">
        <SelectInput
          label="Organisation"
          value={org.id}
          onChange={(e) => {
            setOrgId(e.target.value);
            setSelected(branches.find((b) => b.orgId === e.target.value && b.parentId === null)?.id);
          }}
          options={approved.map((o) => ({ value: o.id, label: o.name }))}
        />
        <p className="text-[13px] text-muted">Levels: {levels.join(' › ')}</p>
      </div>

      {!root ? (
        <EmptyState
          icon={Network}
          title="No structure yet"
          body={`Start with the top level (${levels[0]}).`}
          action={
            <Button icon={<Plus className="size-4" />} onClick={() => setEditing({ orgId: org.id, parentId: null, level: 0, name: '', region: org.region === 'National' ? 'Greater Accra' : org.region, district: '', town: '', phone: '', email: '' })}>
              Add {levels[0].toLowerCase()}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
          <BranchTree org={org} branches={branches} personnel={personnel} selected={sel?.id} onSelect={setSelected} />
          {sel && (
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-muted">{levels[sel.level]}</p>
              <h2 className="mt-0.5 text-xl font-semibold">{sel.name}</h2>
              <p className="mt-1 text-sm text-charcoal">
                {[sel.town, sel.district, sel.region].filter(Boolean).join(', ')} · <span className={sel.status === 'active' ? 'text-success' : 'text-warning'}>{sel.status === 'active' ? 'Active' : 'Inactive'}</span>
              </p>
              <p className="mt-1 text-[13px] text-muted">{pathLabel(branches, sel.id)}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {canAddChild && (
                  <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setEditing({ orgId: org.id, parentId: sel.id, level: sel.level + 1, name: '', region: sel.region, district: sel.district, town: sel.town, phone: '', email: '' })}>
                    Add {levels[sel.level + 1].toLowerCase()}
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => setEditing({ ...sel })}>
                  Edit
                </Button>
                {sel.parentId !== null && (
                  <Button size="sm" variant="secondary" onClick={() => setMoving(true)}>
                    Move
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const next = sel.status === 'active' ? 'inactive' : 'active';
                    setBranchStatus(sel.id, next);
                    toast.success(next === 'active' ? `${sel.name} activated` : `${sel.name} deactivated`, next === 'inactive' ? 'New incidents route to the next active level above.' : undefined);
                  }}
                >
                  {sel.status === 'active' ? 'Deactivate' : 'Activate'}
                </Button>
              </div>

              <div className="mt-8 max-w-md">
                <SelectInput
                  label="Branch administrator"
                  value={sel.adminId ?? ''}
                  onChange={(e) => {
                    setBranchAdmin(sel.id, e.target.value || undefined);
                    toast.success('Administrator updated', sel.parentId === null ? 'The top-level administrator manages the whole organisation.' : 'They approve requests for this branch and below.');
                  }}
                  placeholder="No administrator"
                  options={orgPeople.map((p) => ({ value: p.id, label: `${p.name} · ${p.title}` }))}
                  hint={sel.parentId === null ? 'Choosing someone here makes them the organisation administrator.' : undefined}
                />
              </div>

              <h3 className="mt-8 text-[15px] font-semibold">People in this branch ({people.length})</h3>
              <div className="mt-2">
                <BranchPeople people={people} />
              </div>
            </div>
          )}
        </div>
      )}
      <p className="mt-10 text-[13px] text-muted">Changes are validated in the browser (no loops, no duplicate names under one parent, one level at a time). A production system must enforce the same rules on the server.</p>

      {editing && <BranchEditor key={editing.id ?? `new-${editing.parentId}`} org={org} value={editing} onClose={() => setEditing(null)} onSaved={(id) => setSelected(id)} />}
      {moving && sel && <MoveBranch key={sel.id} org={org} branch={sel} onClose={() => setMoving(false)} />}
      {levelsOpen && <LevelsEditor key={org.id} org={org} onClose={() => setLevelsOpen(false)} />}
    </>
  );
}

function BranchEditor({ org, value, onClose, onSaved }: { org: Organisation; value: BranchInput; onClose: () => void; onSaved: (id: string) => void }) {
  const save = useStore((s) => s.saveBranch);
  const [f, setF] = useState<BranchInput>(value);
  const [error, setError] = useState('');
  const levels = levelsFor(org);
  const towns = TOWNS.filter((t) => t.region === f.region);
  const submit = () => {
    const res = save({ ...f, name: f.name.trim() });
    if (!res.ok) return setError(res.error);
    toast.success(value.id ? 'Branch updated' : 'Branch created', `${f.name.trim()} · ${levels[f.level]}`);
    onSaved(res.id);
    onClose();
  };
  return (
    <Drawer
      open
      onClose={onClose}
      title={value.id ? `Edit ${value.name}` : `New ${levels[f.level]?.toLowerCase() ?? 'branch'}`}
      description={`${org.name} · ${levels[f.level]}`}
      dirty={JSON.stringify(f) !== JSON.stringify(value)}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>{value.id ? 'Save changes' : 'Create branch'}</Button>
        </div>
      }
    >
      <div className="space-y-5">
        {error && (
          <Notice tone="critical" title="Cannot save">
            {error}
          </Notice>
        )}
        <TextInput label="Name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={`For example: Madina ${levels[f.level] ?? ''}`} />
        <SelectInput label="Region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value, town: '', district: '' })} options={REGION_NAMES} />
        <SelectInput
          label="Town"
          value={f.town}
          onChange={(e) => {
            const t = towns.find((x) => x.name === e.target.value);
            setF({ ...f, town: e.target.value, district: t?.district ?? f.district });
          }}
          placeholder="Choose a town"
          options={towns.map((t) => t.name)}
          hint="Used to route incidents to this branch."
        />
        <TextInput label="District" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Phone (fictional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <TextInput label="Email (fictional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </div>
      </div>
    </Drawer>
  );
}

function MoveBranch({ org, branch, onClose }: { org: Organisation; branch: OrgBranch; onClose: () => void }) {
  const branches = useStore((s) => s.branches);
  const move = useStore((s) => s.moveBranch);
  const levels = levelsFor(org);
  const blocked = subtreeIds(branches, branch.id);
  // Only branches exactly one level up are valid parents; the server must check this too.
  const options = branches.filter((b) => b.orgId === org.id && b.level === branch.level - 1 && !blocked.has(b.id) && b.status === 'active');
  const [parentId, setParentId] = useState(branch.parentId ?? '');
  const [error, setError] = useState('');
  return (
    <Modal
      open
      onClose={onClose}
      title={`Move ${branch.name}`}
      description={`Choose the new ${levels[branch.level - 1]?.toLowerCase() ?? 'parent'}. Everything below this branch moves with it.`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (parentId === branch.parentId) return onClose();
              const err = move(branch.id, parentId);
              if (err) return setError(err);
              toast.success(`${branch.name} moved`, pathLabel(useStore.getState().branches, branch.id));
              onClose();
            }}
          >
            Move branch
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <SelectInput label={`New ${levels[branch.level - 1] ?? 'parent'}`} value={parentId} onChange={(e) => { setParentId(e.target.value); setError(''); }} options={options.map((b) => ({ value: b.id, label: b.name }))} />
        {error && <p className="text-sm text-critical">{error}</p>}
      </div>
    </Modal>
  );
}

function LevelsEditor({ org, onClose }: { org: Organisation; onClose: () => void }) {
  const setOrgLevels = useStore((s) => s.setOrgLevels);
  const [levels, setLevels] = useState<string[]>(levelsFor(org));
  const [error, setError] = useState('');
  return (
    <Drawer
      open
      onClose={onClose}
      title="Hierarchy levels"
      description={`From the top of ${org.shortName} down to the smallest unit. Rename levels or add one at the bottom.`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const err = setOrgLevels(org.id, levels);
              if (err) return setError(err);
              toast.success('Levels saved', levels.filter(Boolean).join(' › '));
              onClose();
            }}
          >
            Save levels
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <Notice tone="critical" title="Cannot save">
            {error}
          </Notice>
        )}
        <ol className="space-y-3">
          {levels.map((l, i) => (
            <li key={i} className="flex items-end gap-2">
              <TextInput wrapperClassName="flex-1" label={`Level ${i + 1}`} value={l} onChange={(e) => setLevels(levels.map((x, j) => (j === i ? e.target.value : x)))} />
              {i === levels.length - 1 && levels.length > 1 && (
                <Button variant="ghost" size="sm" onClick={() => setLevels(levels.slice(0, -1))}>
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ol>
        {levels.length < 6 && (
          <Button variant="secondary" size="sm" icon={<Plus className="size-4" />} onClick={() => setLevels([...levels, ''])}>
            Add level
          </Button>
        )}
      </div>
    </Drawer>
  );
}
