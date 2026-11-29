import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, ClipboardCheck, Lock, LogOut, PlayCircle } from 'lucide-react';
import type { Incident } from '@/types';
import { useStore } from '@/store/useStore';
import { ORG_ROLE_LABELS } from '@/config/roles';
import { levelsFor } from '@/services/hierarchy';
import { incidentPath, useMe, useMyPlacement, usePermissions, useScopedAnnouncements, useScopedIncidents, useScopedLogs, useScopedUnits } from '@/hooks/useScope';
import { ACTIVE_STATUSES, OPEN_STATUSES, formatDate, formatDateTime, greeting, SEVERITY_RANK, STATUS_LABELS, timeAgo, todayLabel } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CategoryLabel, SeverityIndicator, StatusBadge } from '@/components/ui/Badges';
import { DetailList, EmptyState, Notice, PageHeader, Section, SectionLink, StatStrip, Tabs } from '@/components/ui/Misc';
import { IncidentExplorer } from '@/components/incidents/IncidentExplorer';
import { EvidenceGallery } from '@/components/incidents/IncidentParts';
import { RequirePermission } from '@/components/layout/RequireRole';
import { IncidentList, MapExplorer } from '@/components/views/MapExplorer';
import { UnitsView } from '@/components/views/UnitsView';
import { CommsCentre } from '@/components/views/CommsCentre';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { ActivityLogView } from '@/components/views/ActivityLogView';
import { RecentActivity } from '@/components/views/RecentActivity';
import { UpdatesFeed, UpdatesList } from '@/components/views/UpdatesFeed';
import { PreferencesForm, ProfileForm } from '@/components/views/ProfileSettings';
import { toast } from '@/store/toast';

const INBOX_STATUSES = ['submitted', 'under_review', 'needs_info'] as const;
const DONE_STATUSES = ['resolved', 'closed', 'rejected'] as const;
const bySeverity = (a: Incident, b: Incident) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || b.submittedAt.localeCompare(a.submittedAt);

/** The single most urgent open critical incident, shown prominently but calmly. */
function CriticalAlert({ incidents }: { incidents: Incident[] }) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const critical = incidents.filter((i) => i.severity === 'critical' && OPEN_STATUSES.includes(i.status)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const inc = critical[0];
  if (!inc) return null;
  const path = incidentPath('personnel', inc.id);
  return (
    <section aria-labelledby="critical-alert" className="mb-10 rounded-[24px] border border-critical/25 bg-critical-soft/60 px-5 py-5 sm:px-7 sm:py-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p id="critical-alert" className="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-critical uppercase">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-critical opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-critical" />
            </span>
            Critical alert{critical.length > 1 ? ` · ${critical.length} open` : ''}
          </p>
          <h2 className="mt-2 text-xl font-semibold text-ink sm:text-2xl">{inc.title}</h2>
          <p className="mt-1.5 text-sm text-charcoal">
            {[inc.location.landmark, inc.location.town].filter(Boolean).join(', ')} · {timeAgo(inc.submittedAt)} · {STATUS_LABELS[inc.status]} · <span className="font-mono text-xs">{inc.ref}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <ButtonLink to={path} variant="danger">
            View incident
          </ButtonLink>
          {(can('incident.review') || can('incident.updateStatus')) && (
            <Button variant="secondary" onClick={() => navigate(`${path}?action=respond`)}>
              Respond
            </Button>
          )}
          <Button variant="ghost" className="text-critical hover:bg-white" onClick={() => navigate(`${path}?action=escalate`)}>
            Escalate
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Overview() {
  const { me, org, branch, levelName } = useMyPlacement();
  const incidents = useScopedIncidents();
  const updates = useScopedAnnouncements();
  const logs = useScopedLogs();
  const { can } = usePermissions();
  const weekAgo = Date.now() - 7 * 86400000;
  const incoming = useMemo(() => incidents.filter((i) => (INBOX_STATUSES as readonly string[]).includes(i.status)).sort(bySeverity), [incidents]);
  const active = incidents.filter((i) => ACTIVE_STATUSES.includes(i.status));
  const critical = incidents.filter((i) => i.severity === 'critical' && OPEN_STATUSES.includes(i.status));
  const resolved = incidents.filter((i) => (i.status === 'resolved' || i.status === 'closed') && Date.parse(i.updatedAt) >= weekAgo);
  const important = useMemo(() => [...updates].sort((a, b) => Number(a.read) - Number(b.read) || b.publishedAt.localeCompare(a.publishedAt)), [updates]);

  return (
    <>
      <PageHeader
        eyebrow={<span className="text-[13px] font-medium text-muted">{todayLabel()} · {org?.name}</span>}
        title={`${greeting()}, ${me?.name.split(' ')[0] ?? ''}`}
        description={`${me?.title ?? ''} · ${branch?.name ?? org?.name ?? ''}${levelName ? ` (${levelName.toLowerCase()})` : ''}`}
        actions={
          <ButtonLink to="/personnel/incidents" iconRight={<ArrowRight className="size-4" />}>
            Open incidents
          </ButtonLink>
        }
      />
      {me?.status !== 'active' ? (
        <Notice tone="warning" icon={Lock} className="mb-6" title="Your account is not active">
          You can view incidents but cannot act on them until an administrator activates your account.
        </Notice>
      ) : (
        !can('incident.review') && (
          <Notice tone="info" icon={Lock} className="mb-6" title="Some actions are restricted for your role">
            Your organisation administrator controls which actions your role can take. Restricted actions are hidden or disabled.
          </Notice>
        )
      )}

      <CriticalAlert incidents={incidents} />

      <StatStrip
        stats={[
          { label: 'New', value: incoming.length, hint: 'Waiting for review', to: '/personnel/incidents' },
          { label: 'Active', value: active.length, hint: 'Being responded to', to: '/personnel/incidents?tab=active' },
          { label: 'Critical', value: critical.length, tone: critical.length ? 'critical' : 'default', hint: 'Open now', to: '/personnel/incidents?tab=active' },
          { label: 'Resolved', value: resolved.length, tone: 'success', hint: 'Last 7 days', to: '/personnel/incidents?tab=resolved' },
        ]}
      />

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Section title="Needs your attention" action={<SectionLink to="/personnel/incidents">All incidents</SectionLink>}>
          <IncidentList incidents={incoming} empty="Nothing is waiting for review." limit={6} />
        </Section>
        <div className="min-w-0 space-y-10">
          <Section title="Updates & News" action={<SectionLink to="/personnel/updates">All updates</SectionLink>}>
            <UpdatesList items={important} limit={4} />
          </Section>
          <Section title="Your recent activity" action={<SectionLink to="/personnel/activity">History</SectionLink>}>
            <RecentActivity logs={logs} limit={4} />
          </Section>
        </div>
      </div>
    </>
  );
}

type IncidentTab = 'incoming' | 'assigned' | 'active' | 'resolved' | 'all';

export function Incidents() {
  const incidents = useScopedIncidents();
  const { me, branch, org } = useMyPlacement();
  const initialTab = (new URLSearchParams(window.location.search).get('tab') as IncidentTab | null) ?? 'incoming';
  const [tab, setTab] = useState<IncidentTab>(initialTab);
  const groups: Record<IncidentTab, Incident[]> = useMemo(
    () => ({
      incoming: incidents.filter((i) => (INBOX_STATUSES as readonly string[]).includes(i.status)),
      assigned: incidents.filter((i) => i.personnelIds.includes(me?.id ?? '') && OPEN_STATUSES.includes(i.status)),
      active: incidents.filter((i) => ACTIVE_STATUSES.includes(i.status)),
      resolved: incidents.filter((i) => (DONE_STATUSES as readonly string[]).includes(i.status)),
      all: incidents,
    }),
    [incidents, me],
  );
  const labels: Record<IncidentTab, string> = { incoming: 'Incoming', assigned: 'Assigned to me', active: 'Active', resolved: 'Resolved', all: 'All' };
  return (
    <>
      <PageHeader title="Incidents" description={`Incidents routed to ${branch && branch.parentId !== null ? `${branch.name} and the branches below it` : org?.name ?? 'your organisation'}. Critical incidents are highlighted.`} />
      <Tabs value={tab} onChange={setTab} className="mb-6" tabs={(Object.keys(labels) as IncidentTab[]).map((t) => ({ value: t, label: labels[t], count: groups[t].length }))} />
      <IncidentExplorer
        key={tab}
        incidents={groups[tab]}
        columns={tab === 'resolved' ? ['ref', 'title', 'category', 'severity', 'status', 'location', 'updated'] : ['ref', 'title', 'category', 'severity', 'status', 'location', 'age']}
        filters={['category', 'severity', 'district', 'date']}
        highlightCritical={tab !== 'resolved'}
        emptyTitle={tab === 'incoming' ? 'Nothing waiting for review' : 'No incidents here'}
        emptyBody={tab === 'incoming' ? 'New reports routed to your branch appear here immediately.' : 'Try another tab or clear the filters.'}
      />
    </>
  );
}

export function Updates() {
  return (
    <>
      <PageHeader title="Updates & News" description="Announcements for your organisation, branch and region." />
      <UpdatesFeed />
    </>
  );
}

export function Inbox() {
  const incidents = useScopedIncidents();
  const rows = useMemo(() => incidents.filter((i) => (INBOX_STATUSES as readonly string[]).includes(i.status)), [incidents]);
  return (
    <>
      <PageHeader title="Incident inbox" description="Reports routed to your branch that have not been verified yet. Critical reports are highlighted." />
      <IncidentExplorer
        incidents={rows}
        statusOptions={[...INBOX_STATUSES]}
        columns={['ref', 'title', 'category', 'severity', 'status', 'location', 'age']}
        filters={['category', 'severity', 'status', 'district', 'date']}
        highlightCritical
        emptyTitle="Inbox clear"
        emptyBody="No reports are waiting for review. New public reports appear here immediately."
      />
    </>
  );
}

export function Assigned() {
  const incidents = useScopedIncidents();
  const me = useMe();
  const rows = useMemo(() => incidents.filter((i) => i.personnelIds.includes(me?.id ?? '')), [incidents, me]);
  return (
    <>
      <PageHeader title="Assigned to me" description="Incidents you are part of, including your unit's assignments." />
      <IncidentExplorer
        incidents={rows}
        columns={['ref', 'title', 'severity', 'status', 'location', 'units', 'updated']}
        initial={{ status: '__open' }}
        statusOptions={['assigned', 'in_progress', 'verified', 'resolved', 'closed']}
        emptyTitle="No assignments"
        emptyBody="When a unit you belong to is assigned, the incident appears here."
      />
    </>
  );
}

export function Review() {
  return (
    <RequirePermission perm="incident.review" title="Incident review is not enabled for your role">
      <ReviewQueue />
    </RequirePermission>
  );
}

function ReviewQueue() {
  const incidents = useScopedIncidents();
  const setStatus = useStore((s) => s.setStatus);
  const queue = useMemo(() => incidents.filter((i) => i.status === 'submitted' || i.status === 'under_review').sort(bySeverity), [incidents]);
  const [selected, setSelected] = useState<string | undefined>();
  const current = queue.find((i) => i.id === selected) ?? queue[0];

  return (
    <>
      <PageHeader title="Incident review" description="Work through new reports in order of severity. Verify, ask for more information or reject from the full review." />
      {queue.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="Review queue is empty" body="Submit a report as the public user to see it arrive here." action={<ButtonLink to="/personnel/incidents" variant="secondary">Go to incidents</ButtonLink>} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
          <ol className="divide-y divide-line border-y border-line" aria-label="Review queue">
            {queue.map((i, n) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => setSelected(i.id)}
                  aria-current={current?.id === i.id || undefined}
                  className={`flex w-full items-start gap-3 px-2 py-3 text-left transition-colors ${current?.id === i.id ? 'bg-brand-50' : 'hover:bg-mist'}`}
                >
                  <span className="w-5 pt-0.5 font-mono text-xs text-muted">{n + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{i.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <SeverityIndicator severity={i.severity} compact /> <StatusBadge status={i.status} /> {timeAgo(i.submittedAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {current && (
            <article className="min-w-0 animate-fade-in" key={current.id}>
              <p className="font-mono text-sm text-muted">{current.ref}</p>
              <h2 className="mt-1 text-xl font-semibold">{current.title}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <CategoryLabel id={current.category} /> · <SeverityIndicator severity={current.severity} /> · <StatusBadge status={current.status} />
              </p>
              <p className="mt-4 leading-7 whitespace-pre-line text-charcoal">{current.description}</p>
              <DetailList
                className="mt-5"
                items={[
                  { label: 'Location', value: [current.location.landmark, current.location.town, current.location.district].filter(Boolean).join(', ') },
                  { label: 'Reported', value: formatDateTime(current.submittedAt) },
                  { label: 'Reporter', value: current.reporterName },
                  { label: 'People affected', value: current.peopleAffected ?? 'Not stated' },
                ]}
              />
              {current.evidence.length > 0 && (
                <div className="mt-6">
                  <EvidenceGallery items={current.evidence} />
                </div>
              )}
              <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5">
                {current.status === 'submitted' && (
                  <Button
                    variant="secondary"
                    icon={<PlayCircle className="size-4" />}
                    onClick={() => {
                      setStatus(current.id, 'under_review');
                      toast.success(`${current.ref} is now under review`, 'The reporter sees “Under review”.');
                    }}
                  >
                    Start review
                  </Button>
                )}
                <ButtonLink to={incidentPath('personnel', current.id)} iconRight={<ArrowRight className="size-4" />}>
                  Open full review
                </ButtonLink>
              </div>
            </article>
          )}
        </div>
      )}
    </>
  );
}

export function Active() {
  const incidents = useScopedIncidents();
  const rows = useMemo(() => incidents.filter((i) => ACTIVE_STATUSES.includes(i.status)), [incidents]);
  return (
    <>
      <PageHeader title="Active incidents" description="Verified incidents that are being responded to." />
      <IncidentExplorer incidents={rows} statusOptions={ACTIVE_STATUSES} columns={['ref', 'title', 'severity', 'status', 'location', 'units', 'age']} highlightCritical emptyTitle="No active incidents" />
    </>
  );
}

export function MapPage() {
  const incidents = useScopedIncidents();
  const units = useScopedUnits();
  return (
    <>
      <PageHeader title="Incident map" description="Incidents routed to your branch. This map is simulated: positions are placed around the reported locations and are not live tracking." />
      <MapExplorer incidents={incidents} units={units} />
    </>
  );
}

export function Teams() {
  const { can } = usePermissions();
  return (
    <>
      <PageHeader title="Response teams" description={can('units.manage') ? 'Your organisation’s units. You can update availability.' : 'Your organisation’s units and their current availability.'} />
      <UnitsView manage={can('units.manage')} showMap />
    </>
  );
}

export function Comms() {
  return (
    <>
      <PageHeader title="Communication centre" description="Messages within your organisation. Simulated: nothing is sent outside this browser." />
      <CommsCentre />
    </>
  );
}

export function Analytics() {
  const incidents = useScopedIncidents();
  return (
    <>
      <PageHeader title="Analytics" description="Incidents handled by your branch, generated from the demonstration data." />
      <AnalyticsView incidents={incidents} breakdown="town" exportName="personnel-analytics" />
    </>
  );
}

export function Activity() {
  const logs = useScopedLogs();
  return (
    <>
      <PageHeader title="Activity history" description="Actions you have taken. Every change in this demo is recorded here." />
      <ActivityLogView logs={logs} showActorRole={false} exportName="my-activity" />
    </>
  );
}

/** Organisation, branch and role are assigned by administrators and cannot be edited here. */
function Placement() {
  const { me, org, branch, path, levelName } = useMyPlacement();
  const levels = useMemo(() => levelsFor(org), [org]);
  const chain = path.map((b) => ({ label: levels[b.level] ?? 'Branch', value: b.name }));
  return (
    <section aria-labelledby="placement" className="mb-10 max-w-3xl rounded-[22px] bg-cream px-5 py-5 sm:px-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="placement" className="text-[17px] font-semibold">Organisation & position</h2>
          <p className="mt-0.5 text-[13px] text-muted">Set by your administrator. You cannot change these yourself.</p>
        </div>
        <Lock className="mt-1 size-4 shrink-0 text-muted" aria-hidden />
      </div>
      <DetailList
        className="mt-5"
        items={[
          { label: 'Organisation', value: org?.name },
          { label: 'Region', value: branch?.region ?? org?.region },
          ...chain.filter((c) => c.value !== branch?.name),
          { label: levelName || 'Branch', value: branch?.name ?? 'Organisation level' },
          { label: 'Role', value: me ? ORG_ROLE_LABELS[me.role] : '' },
          { label: 'Rank / title', value: me?.title },
          { label: 'Staff ID', value: me?.staffId ?? me?.badge },
          { label: 'Account status', value: me?.status === 'active' ? 'Active' : me?.status },
          { label: 'Member since', value: me ? formatDate(me.joinedAt) : '' },
        ]}
      />
      <p className="mt-5 border-t border-line pt-4 text-[13px] text-charcoal">
        Moved to another station or need different privileges? Ask your organisation administrator. Changes are approved by the administrator at the level above you.
      </p>
    </section>
  );
}

export function Settings() {
  const [tab, setTab] = useState<'profile' | 'notifications' | 'security'>('profile');
  const signOut = useStore((s) => s.signOut);
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        title="Profile & settings"
        actions={
          <Button
            variant="ghost"
            icon={<LogOut className="size-4" />}
            onClick={() => {
              signOut();
              navigate('/');
            }}
          >
            Sign out
          </Button>
        }
      />
      <Placement />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-8"
        tabs={[
          { value: 'profile', label: 'Profile' },
          { value: 'notifications', label: 'Notifications' },
          { value: 'security', label: 'Security' },
        ]}
      />
      <div className="max-w-2xl">
        {tab === 'profile' && <ProfileForm />}
        {tab === 'notifications' && <PreferencesForm />}
        {tab === 'security' && (
          <div className="space-y-4">
            <Notice tone="info" icon={Lock} title="Security settings are simulated">
              This demonstration has no real accounts or passwords. A production system would offer password changes, two-step verification and active-session management, all enforced by the server.
            </Notice>
            <DetailList
              columns={1}
              items={[
                { label: 'Sign-in method', value: 'Demo role switcher (no password)' },
                { label: 'Two-step verification', value: 'Not available in the demo' },
                { label: 'Active sessions', value: 'This browser only' },
              ]}
            />
          </div>
        )}
      </div>
    </>
  );
}
