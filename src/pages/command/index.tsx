import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowDown, ArrowRight, ArrowUp, Download, Eye, FilePlus2, Pause, Play, Radio, Save, Settings2, Workflow } from 'lucide-react';
import type { CommandScope, CoordinationStatus, EscalationLevel, Incident, SituationReport } from '@/types';
import { useStore } from '@/store/useStore';
import { REGION_NAMES, REGIONS } from '@/data/ghana';
import { incidentPath, useOrgLookup, useScopedIncidents, useScopedLogs, useScopedUnits } from '@/hooks/useScope';
import {
  COORDINATION_LABELS,
  downloadText,
  durationSince,
  ESCALATION_LABELS,
  ESCALATION_ORDER,
  formatDateTime,
  formatTime,
  OPEN_STATUSES,
  pluralise,
  SEVERITY_LABELS,
  SEVERITY_ORDER,
  SEVERITY_RANK,
  timeAgo,
  todayLabel,
} from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, FilterSelect, Segmented, SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { EscalationBadge, SeverityIndicator, StatusBadge } from '@/components/ui/Badges';
import { DetailList, EmptyState, KeyFigures, Notice, PageHeader, Section, SectionLink, StatStrip, Tabs } from '@/components/ui/Misc';
import { Modal } from '@/components/ui/Overlay';
import { IncidentMap, MapLegend } from '@/components/map/IncidentMap';
import { IncidentList, MapExplorer } from '@/components/views/MapExplorer';
import { UnitsView } from '@/components/views/UnitsView';
import { CommsCentre } from '@/components/views/CommsCentre';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { ActivityLogView } from '@/components/views/ActivityLogView';
import { ProfileForm } from '@/components/views/ProfileSettings';
import { toast } from '@/store/toast';

const ESC_RANK: Record<EscalationLevel, number> = { normal: 0, elevated: 1, high_priority: 2, critical: 3 };
const byPriority = (a: Incident, b: Incident) => ESC_RANK[b.escalation] - ESC_RANK[a.escalation] || SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || b.updatedAt.localeCompare(a.updatedAt);

export function useScopeLabel() {
  const scope = useStore((s) => s.commandScope);
  const orgLookup = useOrgLookup();
  if (scope.type === 'regional') return `Regional: ${scope.regions.join(', ') || 'none selected'}`;
  if (scope.type === 'district') return `District: ${scope.districts.join(', ') || 'none selected'}`;
  const names = scope.orgIds.map((o) => orgLookup(o)?.shortName).filter(Boolean);
  return `${scope.type === 'organisation' ? 'Organisation' : 'Multi-organisation'}: ${names.join(', ') || 'none selected'}`;
}

function useOpen() {
  const incidents = useScopedIncidents();
  return useMemo(() => incidents.filter((i) => OPEN_STATUSES.includes(i.status)).sort(byPriority), [incidents]);
}

/* ---------------- Overview ---------------- */

export function Overview() {
  const open = useOpen();
  const units = useScopedUnits();
  const scopeLabel = useScopeLabel();
  const escalated = open.filter((i) => i.escalation !== 'normal');
  const awaiting = open.filter((i) => i.coordination === 'awaiting' && i.orgIds.length > 1);
  const committed = units.filter((u) => ['assigned', 'en_route', 'on_scene'].includes(u.status)).length;
  const critical = open.filter((i) => i.severity === 'critical').length;

  return (
    <>
      <PageHeader
        eyebrow={<span className="text-[13px] font-medium text-muted">{todayLabel()} · {scopeLabel}</span>}
        title="Command overview"
        description="The operational picture across your scope. Coordination only: platform administration is not available to this role."
        actions={
          <ButtonLink to="/command/settings" variant="secondary" icon={<Settings2 className="size-4" />}>
            Change scope
          </ButtonLink>
        }
      />
      <KeyFigures
        lead={{
          label: 'Open incidents in scope',
          value: open.length,
          pulse: critical > 0,
          body: `${pluralise(critical, 'critical incident')} and ${escalated.length} escalated. ${pluralise(committed, 'unit')} committed out of ${units.length}.`,
          action: (
            <ButtonLink to="/command/live" iconRight={<ArrowRight className="size-4" />}>
              Live monitoring
            </ButtonLink>
          ),
        }}
        figures={[
          { label: 'Escalated', value: escalated.length, tone: escalated.length ? 'warning' : 'default', hint: `${escalated.filter((i) => i.escalation === 'critical').length} at the critical level`, to: '/command/escalation' },
          { label: 'Awaiting coordination', value: awaiting.length, hint: 'Multi-agency incidents', to: '/command/coordination' },
        ]}
      />
      <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
        <Section title="Regional picture" action={<SectionLink to="/command/map">Full map</SectionLink>}>
          <div className="overflow-hidden rounded-[22px]">
            <IncidentMap incidents={open} units={units} height={440} linkFor={(i) => incidentPath('command', i.id)} />
          </div>
          <div className="mt-3">
            <MapLegend showUnits />
          </div>
        </Section>
        <div className="space-y-10">
          <Section title="Escalated incidents" action={<SectionLink to="/command/escalation">Manage</SectionLink>}>
            <IncidentList incidents={escalated} empty="No escalated incidents." limit={4} />
          </Section>
          <Section title="Awaiting coordination" action={<SectionLink to="/command/coordination">Coordinate</SectionLink>}>
            <IncidentList incidents={awaiting} empty="Nothing awaiting coordination." limit={3} />
          </Section>
        </div>
      </div>
    </>
  );
}

/* ---------------- Live monitoring ---------------- */

export function Live() {
  const open = useOpen();
  const orgLookup = useOrgLookup();
  const [live, setLive] = useState(true);
  const [tick, setTick] = useState(() => Date.now());
  const [severity, setSeverity] = useState('');
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => setTick(Date.now()), 10000);
    return () => window.clearInterval(t);
  }, [live]);
  const rows = useMemo(() => [...open].filter((i) => !severity || i.severity === severity).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [open, severity]);

  return (
    <>
      <PageHeader
        title="Live incident monitoring"
        description="Open incidents in your scope, most recently updated first. Ages refresh every 10 seconds."
        actions={
          <Button variant={live ? 'secondary' : 'primary'} icon={live ? <Pause className="size-4" /> : <Play className="size-4" />} onClick={() => setLive((v) => !v)}>
            {live ? 'Pause updates' : 'Resume updates'}
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className={`inline-flex items-center gap-2 text-[13px] font-medium ${live ? 'text-success' : 'text-muted'}`} role="status">
          <span className={`size-2 rounded-full ${live ? 'animate-pulse bg-success' : 'bg-subtle'}`} aria-hidden />
          {live ? `Live · refreshed ${formatTime(new Date(tick).toISOString())}` : 'Paused'}
        </span>
        <FilterSelect label="Severity" value={severity} onChange={setSeverity} options={SEVERITY_ORDER.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))} />
        <span className="text-[13px] text-muted">{rows.length} open</span>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon={Radio} title="No open incidents in scope" />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((i) => (
            <li key={i.id} className={i.severity === 'critical' ? 'border-l-2 border-critical' : undefined}>
              <Link to={incidentPath('command', i.id)} className="grid gap-2 px-3 py-3.5 transition-colors hover:bg-mist md:grid-cols-[1fr_160px_150px_110px] md:items-center">
                <span className="flex min-w-0 items-start gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{i.title}</span>
                    <span className="mt-0.5 block text-[13px] text-muted">
                      <span className="font-mono">{i.ref}</span> · {i.location.town}, {i.location.region} · {orgLookup(i.leadOrgId)?.shortName}
                    </span>
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <SeverityIndicator severity={i.severity} compact /> <StatusBadge status={i.status} />
                </span>
                <span>{i.escalation !== 'normal' ? <EscalationBadge level={i.escalation} /> : <span className="text-[13px] text-muted">Normal</span>}</span>
                <span className="text-[13px] text-muted tabular-nums">
                  Open {durationSince(i.submittedAt, tick)}
                  <span className="block">upd. {timeAgo(i.updatedAt, tick)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ---------------- Map ---------------- */

export function MapPage() {
  const incidents = useScopedIncidents();
  const units = useScopedUnits();
  return (
    <>
      <PageHeader title="Regional incident map" description="Filter by category, severity, organisation and status. Unit and incident positions are simulated." />
      <MapExplorer incidents={incidents} units={units} filters={['category', 'severity', 'org', 'status', 'region']} />
    </>
  );
}

/* ---------------- Coordination ---------------- */

export function Coordination() {
  const open = useOpen();
  const orgLookup = useOrgLookup();
  const setCoordination = useStore((s) => s.setCoordination);
  const [tab, setTab] = useState<CoordinationStatus>('awaiting');
  const rows = open.filter((i) => i.coordination === tab);
  const NEXT: Partial<Record<CoordinationStatus, { to: CoordinationStatus; label: string }[]>> = {
    awaiting: [
      { to: 'coordinating', label: 'Start coordinating' },
      { to: 'stood_down', label: 'Not needed' },
    ],
    coordinating: [{ to: 'coordinated', label: 'Mark coordinated' }],
    coordinated: [{ to: 'coordinating', label: 'Reopen' }],
    stood_down: [{ to: 'awaiting', label: 'Reinstate' }],
  };

  return (
    <>
      <PageHeader title="Incident coordination" description="Bring organisations together on multi-agency incidents. Open an incident to add organisations or record coordination notes." />
      <Tabs value={tab} onChange={setTab} tabs={(Object.keys(COORDINATION_LABELS) as CoordinationStatus[]).map((c) => ({ value: c, label: COORDINATION_LABELS[c], count: open.filter((i) => i.coordination === c).length }))} />
      {rows.length === 0 ? (
        <EmptyState icon={Workflow} title={`No incidents ${COORDINATION_LABELS[tab].toLowerCase()}`} />
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((i) => (
            <li key={i.id} className="flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <Link to={incidentPath('command', i.id)} className="font-medium hover:underline">
                  {i.title}
                </Link>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                  <span className="font-mono">{i.ref}</span>
                  <SeverityIndicator severity={i.severity} compact />
                  <StatusBadge status={i.status} />
                  {i.escalation !== 'normal' && <EscalationBadge level={i.escalation} />}
                </p>
                <p className="mt-1 text-[13px] text-charcoal">
                  {i.orgIds.length} organisation{i.orgIds.length === 1 ? '' : 's'}: {i.orgIds.map((o) => orgLookup(o)?.shortName).join(', ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {NEXT[tab]?.map((n) => (
                  <Button
                    key={n.to}
                    size="sm"
                    variant={n.to === 'stood_down' ? 'ghost' : 'secondary'}
                    onClick={() => {
                      setCoordination(i.id, n.to);
                      toast.success(`${i.ref}: ${COORDINATION_LABELS[n.to]}`);
                    }}
                  >
                    {n.label}
                  </Button>
                ))}
                <Link to={incidentPath('command', i.id)} className="inline-flex h-9 items-center gap-1 px-2 text-sm font-medium text-brand-700 hover:underline">
                  Open <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ---------------- Escalation ---------------- */

export function Escalation() {
  const open = useOpen();
  const [target, setTarget] = useState<{ inc: Incident; level: EscalationLevel } | null>(null);
  return (
    <>
      <PageHeader title="Escalation management" description="Raise or lower the operational priority of incidents. Every change needs a reason and is logged." />
      <div className="space-y-10">
        {[...ESCALATION_ORDER].reverse().map((lvl) => {
          const rows = open.filter((i) => i.escalation === lvl);
          const idx = ESCALATION_ORDER.indexOf(lvl);
          return (
            <Section key={lvl} title={<span className="flex items-center gap-2">{lvl === 'normal' ? 'Normal' : <EscalationBadge level={lvl} />} <span className="font-normal text-muted">({rows.length})</span></span>}>
              {rows.length === 0 ? (
                <p className="py-2 text-sm text-muted">None.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {rows.slice(0, lvl === 'normal' ? 8 : 50).map((i) => (
                    <li key={i.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                      <Link to={incidentPath('command', i.id)} className="min-w-0 flex-1 hover:underline">
                        <span className="block truncate text-sm font-medium">{i.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <span className="font-mono">{i.ref}</span> <SeverityIndicator severity={i.severity} compact /> {i.location.town} · {timeAgo(i.submittedAt)}
                        </span>
                      </Link>
                      <div className="flex gap-1.5">
                        {idx < 3 && (
                          <Button size="sm" variant="secondary" icon={<ArrowUp className="size-4" />} onClick={() => setTarget({ inc: i, level: ESCALATION_ORDER[idx + 1] })}>
                            Escalate
                          </Button>
                        )}
                        {idx > 0 && (
                          <Button size="sm" variant="ghost" icon={<ArrowDown className="size-4" />} onClick={() => setTarget({ inc: i, level: ESCALATION_ORDER[idx - 1] })}>
                            De-escalate
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                  {lvl === 'normal' && rows.length > 8 && <li className="py-3 text-[13px] text-muted">and {rows.length - 8} more at normal priority. Use Live monitoring to find others.</li>}
                </ul>
              )}
            </Section>
          );
        })}
      </div>
      <EscalationModal target={target} onClose={() => setTarget(null)} />
    </>
  );
}

function EscalationModal({ target, onClose }: { target: { inc: Incident; level: EscalationLevel } | null; onClose: () => void }) {
  const setEscalation = useStore((s) => s.setEscalation);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const close = () => {
    setReason('');
    setErr('');
    onClose();
  };
  const up = target ? ESC_RANK[target.level] > ESC_RANK[target.inc.escalation] : true;
  return (
    <Modal
      open={!!target}
      onClose={close}
      dirty={!!reason}
      title={target ? `${up ? 'Escalate' : 'De-escalate'} ${target.inc.ref}` : ''}
      description={target ? `${ESCALATION_LABELS[target.inc.escalation]} → ${ESCALATION_LABELS[target.level]}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            variant={up ? 'primary' : 'dark'}
            onClick={() => {
              if (!target) return;
              if (reason.trim().length < 8) return setErr('Give a reason of at least 8 characters.');
              setEscalation(target.inc.id, target.level, reason.trim());
              toast.success(`${target.inc.ref} ${up ? 'escalated' : 'de-escalated'} to ${ESCALATION_LABELS[target.level]}`, 'Organisations involved were notified in-app.');
              close();
            }}
          >
            Confirm
          </Button>
        </>
      }
    >
      <TextArea label="Reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} error={err} hint="Visible to operational staff only, never to the public." />
    </Modal>
  );
}

/* ---------------- Units / comms / analytics / activity ---------------- */

export function Units() {
  return (
    <>
      <PageHeader title="Response unit monitoring" description="Units across every organisation in your scope. Availability is managed by each organisation." />
      <UnitsView showOrg showMap />
    </>
  );
}

export function Comms() {
  return (
    <>
      <PageHeader title="Operational communications" description="Command channels shared with organisations. Simulated: nothing leaves this browser." />
      <CommsCentre />
    </>
  );
}

export function Analytics() {
  const incidents = useScopedIncidents();
  return (
    <>
      <PageHeader title="Operational analytics" description="Volume, severity and response across your scope, by organisation." />
      <AnalyticsView incidents={incidents} breakdown="org" exportName="command-analytics" />
    </>
  );
}

export function Activity() {
  const logs = useScopedLogs();
  return (
    <>
      <PageHeader title="Command activity" description="Escalations, coordination and scope changes, plus incident actions in your scope." />
      <ActivityLogView logs={logs} exportName="command-activity" />
    </>
  );
}

/* ---------------- Situation reports ---------------- */

function sitrepText(s: SituationReport) {
  return [
    `ALERT BRIDGE — SITUATION REPORT (DEMONSTRATION, FICTIONAL DATA)`,
    s.title,
    `Generated ${formatDateTime(s.createdAt)} by ${s.createdBy}`,
    `Scope: ${s.scopeLabel} · Period: last ${s.periodHours} hours`,
    '',
    'SUMMARY',
    s.summary,
    '',
    'FIGURES',
    `Active incidents: ${s.stats.active}`,
    `Critical: ${s.stats.critical}`,
    `Resolved in period: ${s.stats.resolved}`,
    `Units available: ${s.stats.unitsAvailable}`,
    `Units committed: ${s.stats.unitsCommitted}`,
    '',
    'CRITICAL INCIDENTS',
    ...(s.criticalRefs.length ? s.criticalRefs : ['None']),
    '',
    'BY REGION',
    ...s.regional.map((r) => `${r.region}: ${r.count}`),
  ].join('\n');
}

export function Sitreps() {
  const sitreps = useStore((s) => s.sitreps);
  const [viewing, setViewing] = useState<SituationReport | null>(null);
  const [creating, setCreating] = useState(false);
  const download = (s: SituationReport) => {
    downloadText(`${s.title.replace(/[^\w]+/g, '-').toLowerCase()}.txt`, sitrepText(s));
    toast.success('Situation report downloaded');
  };
  return (
    <>
      <PageHeader
        title="Situation reports"
        description="Snapshots of the operational picture, generated from live demo data."
        actions={
          <Button icon={<FilePlus2 className="size-4" />} onClick={() => setCreating(true)}>
            Generate report
          </Button>
        }
      />
      {sitreps.length === 0 ? (
        <EmptyState title="No situation reports yet" action={<Button onClick={() => setCreating(true)}>Generate the first one</Button>} />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {sitreps.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{s.title}</p>
                <p className="mt-0.5 text-[13px] text-muted">
                  {formatDateTime(s.createdAt)} · {s.createdBy} · {s.scopeLabel} · {s.stats.active} active, {s.stats.critical} critical
                </p>
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="secondary" icon={<Eye className="size-4" />} onClick={() => setViewing(s)}>
                  View
                </Button>
                <Button size="sm" variant="ghost" icon={<Download className="size-4" />} onClick={() => download(s)}>
                  Download
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        size="lg"
        title={viewing?.title ?? ''}
        description={viewing ? `${formatDateTime(viewing.createdAt)} · ${viewing.scopeLabel}` : undefined}
        footer={
          viewing && (
            <>
              <Button variant="secondary" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button icon={<Download className="size-4" />} onClick={() => download(viewing)}>
                Download
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <div className="space-y-6">
            <p className="leading-7 text-charcoal">{viewing.summary}</p>
            <StatStrip
              stats={[
                { label: 'Active', value: viewing.stats.active },
                { label: 'Critical', value: viewing.stats.critical, tone: 'critical' },
                { label: 'Resolved', value: viewing.stats.resolved, tone: 'success' },
                { label: 'Units available', value: viewing.stats.unitsAvailable },
                { label: 'Units committed', value: viewing.stats.unitsCommitted },
              ]}
            />
            <DetailList
              items={[
                { label: 'Critical incidents', value: viewing.criticalRefs.join(', ') || 'None' },
                { label: 'By region', value: viewing.regional.map((r) => `${r.region} (${r.count})`).join(', ') || '—' },
              ]}
            />
            <Notice tone="warning">Demonstration report built from fictional data.</Notice>
          </div>
        )}
      </Modal>
      <GenerateSitrep
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(s) => {
          setCreating(false);
          setViewing(s);
        }}
      />
    </>
  );
}

function GenerateSitrep({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (s: SituationReport) => void }) {
  const incidents = useScopedIncidents();
  const units = useScopedUnits();
  const scopeLabel = useScopeLabel();
  const createSitrep = useStore((s) => s.createSitrep);
  const [hours, setHours] = useState('12');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    const h = Number(hours);
    const since = Date.now() - h * 3600000;
    const open = incidents.filter((i) => OPEN_STATUSES.includes(i.status));
    const critical = open.filter((i) => i.severity === 'critical');
    const resolved = incidents.filter((i) => i.status === 'resolved' && Date.parse(i.updatedAt) >= since);
    const newer = incidents.filter((i) => Date.parse(i.submittedAt) >= since);
    const regional = Object.entries(open.reduce<Record<string, number>>((m, i) => ((m[i.location.region] = (m[i.location.region] ?? 0) + 1), m), {}))
      .map(([region, count]) => ({ region, count }))
      .sort((a, b) => b.count - a.count);
    const stamp = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    const s = createSitrep({
      title: title.trim() || `Situation report · ${stamp}`,
      periodHours: h,
      scopeLabel,
      summary: `${newer.length} new incident${newer.length === 1 ? '' : 's'} reported in the last ${h} hours. ${open.length} open across scope, ${critical.length} at critical severity. ${resolved.length} resolved in the period.${notes.trim() ? ` ${notes.trim()}` : ''}`,
      stats: {
        active: open.length,
        critical: critical.length,
        resolved: resolved.length,
        unitsAvailable: units.filter((u) => u.status === 'available').length,
        unitsCommitted: units.filter((u) => ['assigned', 'en_route', 'on_scene'].includes(u.status)).length,
      },
      criticalRefs: critical.map((i) => `${i.ref} · ${i.title}`),
      regional,
    });
    setBusy(false);
    setTitle('');
    setNotes('');
    toast.success('Situation report generated');
    onCreated(s);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      dirty={!!(title || notes)}
      title="Generate situation report"
      description={`Built from current data in your scope (${scopeLabel}).`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} icon={<FilePlus2 className="size-4" />} onClick={generate}>
            Generate
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Situation report · evening" />
        <div>
          <p className="mb-2 text-sm font-medium text-charcoal">Reporting period</p>
          <Segmented
            label="Reporting period"
            value={hours}
            onChange={setHours}
            options={[
              { value: '6', label: '6 hours' },
              { value: '12', label: '12 hours' },
              { value: '24', label: '24 hours' },
              { value: '72', label: '3 days' },
            ]}
          />
        </div>
        <TextArea label="Commander’s notes (optional)" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  );
}

/* ---------------- Settings ---------------- */

export function Settings() {
  const scope = useStore((s) => s.commandScope);
  const [tab, setTab] = useState<'scope' | 'me'>('scope');
  return (
    <>
      <PageHeader title="Profile & settings" description="Operational scope for this command centre, and your own profile." />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-8"
        tabs={[
          { value: 'scope', label: 'Operational scope' },
          { value: 'me', label: 'My profile' },
        ]}
      />
      <div className="max-w-3xl">{tab === 'scope' ? <ScopeForm key={JSON.stringify(scope)} initial={scope} /> : <ProfileForm />}</div>
    </>
  );
}

function ScopeForm({ initial }: { initial: CommandScope }) {
  const setScope = useStore((s) => s.setCommandScope);
  const organisations = useStore((s) => s.organisations);
  const [f, setF] = useState<CommandScope>(initial);
  const [region, setRegion] = useState(initial.regions[0] ?? 'Greater Accra');
  const dirty = JSON.stringify(f) !== JSON.stringify(initial);
  const toggle = (key: 'regions' | 'districts' | 'orgIds', v: string, multi = true) =>
    setF((x) => ({ ...x, [key]: x[key].includes(v) ? x[key].filter((y) => y !== v) : multi ? [...x[key], v] : [v] }));
  const empty = (f.type === 'regional' && !f.regions.length) || (f.type === 'district' && !f.districts.length) || ((f.type === 'organisation' || f.type === 'multi_org') && !f.orgIds.length);
  const orgs = organisations.filter((o) => o.status === 'approved' && o.type !== 'coordination');

  return (
    <div className="space-y-6">
      <SelectInput
        label="Scope type"
        value={f.type}
        onChange={(e) => {
          const type = e.target.value as CommandScope['type'];
          setF((x) => ({ ...x, type, orgIds: type === 'organisation' ? x.orgIds.slice(0, 1) : x.orgIds }));
        }}
        options={[
          { value: 'regional', label: 'Regional: one or more regions' },
          { value: 'district', label: 'District: specific districts' },
          { value: 'organisation', label: 'Organisation: a single organisation' },
          { value: 'multi_org', label: 'Multi-organisation: selected organisations' },
        ]}
      />
      {f.type === 'regional' && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium text-charcoal">Regions</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {REGION_NAMES.map((r) => (
              <Checkbox key={r} label={r} checked={f.regions.includes(r)} onChange={() => toggle('regions', r)} />
            ))}
          </div>
        </fieldset>
      )}
      {f.type === 'district' && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium text-charcoal">Districts</legend>
          <SelectInput label="Show districts in" value={region} onChange={(e) => setRegion(e.target.value)} options={REGION_NAMES} wrapperClassName="mb-4 max-w-xs" />
          <div className="grid gap-2 sm:grid-cols-2">
            {(REGIONS[region] ?? []).map((d) => (
              <Checkbox key={d} label={d} checked={f.districts.includes(d)} onChange={() => toggle('districts', d)} />
            ))}
          </div>
          {f.districts.length > 0 && <p className="mt-3 text-[13px] text-muted">Selected: {f.districts.join(', ')}</p>}
        </fieldset>
      )}
      {(f.type === 'organisation' || f.type === 'multi_org') && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium text-charcoal">{f.type === 'organisation' ? 'Organisation (choose one)' : 'Organisations'}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {orgs.map((o) => (
              <Checkbox key={o.id} label={o.name} description={o.regions.join(', ')} checked={f.orgIds.includes(o.id)} onChange={() => toggle('orgIds', o.id, f.type === 'multi_org')} />
            ))}
          </div>
        </fieldset>
      )}
      {empty && <Notice tone="warning">Select at least one item, otherwise this command centre will see no incidents.</Notice>}
      <Notice tone="info">Scope limits what the command centre sees and coordinates. It does not grant platform administration rights.</Notice>
      <div className="flex gap-2">
        <Button
          icon={<Save className="size-4" />}
          disabled={!dirty || empty}
          onClick={() => {
            setScope(f);
            toast.success('Operational scope updated', 'Every command page now uses the new scope.');
          }}
        >
          Save scope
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
