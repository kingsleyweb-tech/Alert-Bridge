import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import {
  AlertOctagon,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Lock,
  MapPin,
  MessageCircleQuestion,
  Network,
  Phone,
  Plus,
  Send,
  ShieldAlert,
  Truck,
  User,
  X,
} from 'lucide-react';
import type { EscalationLevel, Incident, IncidentStatus, RoleKey, Severity } from '@/types';
import { useStore } from '@/store/useStore';
import { useOrgLookup, usePermissions, useRole, useScopedIncidents, useScopedUnits, useUnitLookup } from '@/hooks/useScope';
import { NAVIGATION } from '@/config/navigation';
import {
  COORDINATION_LABELS,
  cn,
  durationSince,
  ESCALATION_LABELS,
  ESCALATION_ORDER,
  formatDateTime,
  SEVERITY_LABELS,
  SEVERITY_ORDER,
  STATUS_LABELS,
  timeAgo,
  UNIT_STATUS_LABELS,
} from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { CategoryLabel, DemoTag, EscalationBadge, Pill, SeverityIndicator, StatusBadge, UnitStatusBadge } from '@/components/ui/Badges';
import { DetailList, EmptyState, Notice, PageHeader, Section, Tabs } from '@/components/ui/Misc';
import { Drawer, Modal } from '@/components/ui/Overlay';
import { Checkbox, SelectInput, TextArea } from '@/components/ui/Field';
import { EvidenceGallery, IncidentTimeline } from './IncidentParts';
import { IncidentMap } from '@/components/map/IncidentMap';
import { toast } from '@/store/toast';
import { pathLabel } from '@/services/hierarchy';

const NEXT_STATUS: Record<IncidentStatus, IncidentStatus[]> = {
  submitted: ['under_review', 'verified'],
  under_review: ['verified'],
  needs_info: ['under_review', 'verified'],
  verified: ['assigned', 'in_progress'],
  assigned: ['in_progress', 'resolved'],
  in_progress: ['resolved'],
  resolved: ['closed', 'in_progress'],
  closed: [],
  rejected: ['under_review'],
};

type Tab = 'overview' | 'timeline' | 'notes' | 'evidence' | 'response';

function listPathFor(role: RoleKey) {
  const first = NAVIGATION[role][0].items[1];
  return { label: first.label, to: first.to };
}

export default function IncidentWorkspace() {
  const { id } = useParams();
  const role = useRole();
  const scoped = useScopedIncidents();
  const all = useStore((s) => s.incidents);
  const incident = scoped.find((i) => i.id === id);
  const existsElsewhere = !incident && all.some((i) => i.id === id);
  const back = listPathFor(role);

  if (!incident)
    return (
      <EmptyState
        icon={existsElsewhere ? Lock : ShieldAlert}
        title={existsElsewhere ? 'Outside your scope' : 'Incident not found'}
        body={
          existsElsewhere
            ? 'This incident exists but is not routed to your organisation or operational scope, so it cannot be shown in this role.'
            : 'The incident may have been removed when the demo data was reset.'
        }
        action={
          <Button variant="secondary" onClick={() => history.back()}>
            Go back
          </Button>
        }
      />
    );
  return <Workspace incident={incident} role={role} back={back} />;
}

function Workspace({ incident: inc, role, back }: { incident: Incident; role: RoleKey; back: { label: string; to: string } }) {
  const { can } = usePermissions();
  const orgLookup = useOrgLookup();
  const unitLookup = useUnitLookup();
  const setStatus = useStore((s) => s.setStatus);
  const [tab, setTab] = useState<Tab>('overview');
  const [params, setParams] = useSearchParams();
  const branches = useStore((s) => s.branches);
  const [modal, setModal] = useState<null | 'info' | 'reject' | 'status' | 'severity' | 'escalate' | 'assign' | 'coord' | 'request'>(() => {
    const a = params.get('action');
    if (a === 'escalate') return can('incident.escalate') ? 'escalate' : 'request';
    return null;
  });
  useEffect(() => {
    const a = params.get('action');
    if (!a) return;
    if (a === 'respond' && can('incident.review') && inc.status === 'submitted') {
      setStatus(inc.id, 'under_review');
      toast.info('Review started', `${inc.ref} is now under review.`);
    }
    setParams({}, { replace: true });
    // Run once for the action in the link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const closed = ['resolved', 'closed', 'rejected'].includes(inc.status);
  const readOnly = role === 'super_admin';
  const lead = orgLookup(inc.leadOrgId);

  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'overview', label: 'Overview' },
    { value: 'timeline', label: 'Timeline', count: inc.timeline.length },
    { value: 'notes', label: 'Internal notes', count: inc.notes.length },
    { value: 'evidence', label: 'Evidence', count: inc.evidence.length },
    { value: 'response', label: 'Response', count: inc.unitIds.length },
  ];

  const canReview = can('incident.review') && ['submitted', 'under_review', 'needs_info'].includes(inc.status);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: back.label, to: back.to }, { label: inc.ref }]}
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] font-semibold text-muted">{inc.ref}</span>
            <StatusBadge status={inc.status} />
            <SeverityIndicator severity={inc.severity} />
            {inc.escalation !== 'normal' && <EscalationBadge level={inc.escalation} />}
            {inc.source === 'seed' ? <DemoTag /> : <DemoTag>Created in this demo</DemoTag>}
          </div>
        }
        title={inc.title}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
            <CategoryLabel id={inc.category} />
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {[inc.location.landmark, inc.location.town, inc.location.region].filter(Boolean).join(', ')}
            </span>
            <span>Submitted {timeAgo(inc.submittedAt)}</span>
          </span>
        }
      />

      {readOnly && (
        <Notice tone="info" title="Oversight view" className="mb-6">
          Super administrators can see every incident and its internal record for oversight and audit, but operational actions belong to the responsible organisations and command centres.
        </Notice>
      )}
      {inc.status === 'needs_info' && inc.infoRequest && (
        <Notice tone="warning" title="Waiting for the reporter" className="mb-6">
          Requested: “{inc.infoRequest}”
        </Notice>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-6" />
          {tab === 'overview' && <OverviewTab inc={inc} />}
          {tab === 'timeline' && <IncidentTimeline events={inc.timeline} />}
          {tab === 'notes' && <NotesTab inc={inc} canAdd={can('incident.notes') && !readOnly} />}
          {tab === 'evidence' && <EvidenceGallery items={inc.evidence} />}
          {tab === 'response' && <ResponseTab inc={inc} canAssign={can('incident.assign') && !closed} onAssign={() => setModal('assign')} />}
        </div>

        <aside className="space-y-7 lg:border-l lg:border-line lg:pl-7" aria-label="Incident actions and facts">
          {!readOnly && (
            <div>
              <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Actions</h2>
              <div className="flex flex-col gap-2">
                {canReview && inc.status === 'submitted' && (
                  <Button variant="secondary" icon={<Eye className="size-4" />} onClick={() => { setStatus(inc.id, 'under_review'); toast.info('Review started', `${inc.ref} is now under review.`); }}>
                    Start review
                  </Button>
                )}
                {canReview && (
                  <>
                    <Button icon={<CheckCircle2 className="size-4" />} onClick={() => { setStatus(inc.id, 'verified'); toast.success('Incident verified', 'The reporter and every role now see the verified status.'); }}>
                      Verify report
                    </Button>
                    <Button variant="secondary" icon={<MessageCircleQuestion className="size-4" />} onClick={() => setModal('info')}>
                      Request more information
                    </Button>
                    <Button variant="ghost" className="text-critical hover:bg-critical-soft" icon={<Ban className="size-4" />} onClick={() => setModal('reject')}>
                      Reject report
                    </Button>
                  </>
                )}
                {can('incident.assign') && !closed && inc.status !== 'submitted' && (
                  <Button variant={canReview ? 'secondary' : 'primary'} icon={<Truck className="size-4" />} onClick={() => setModal('assign')}>
                    Assign units
                  </Button>
                )}
                {can('incident.updateStatus') && NEXT_STATUS[inc.status].length > 0 && (
                  <Button variant="secondary" icon={<ClipboardCheck className="size-4" />} onClick={() => setModal('status')}>
                    Update status
                  </Button>
                )}
                {(can('incident.review') || can('incident.escalate')) && !closed && (
                  <Button variant="ghost" onClick={() => setModal('severity')}>
                    Change severity
                  </Button>
                )}
                {can('incident.escalate') && !closed && (
                  <Button variant="secondary" icon={<AlertOctagon className="size-4" />} onClick={() => setModal('escalate')}>
                    Escalation level
                  </Button>
                )}
                {role === 'personnel' && !can('incident.escalate') && !closed && (
                  <Button variant="secondary" icon={<AlertOctagon className="size-4" />} onClick={() => setModal('request')}>
                    Request escalation
                  </Button>
                )}
                {can('incident.coordinate') && !closed && (
                  <Button variant="secondary" icon={<Network className="size-4" />} onClick={() => setModal('coord')}>
                    Coordination
                  </Button>
                )}
                {!can('incident.review') && !can('incident.assign') && !can('incident.updateStatus') && !can('incident.escalate') && (
                  <p className="text-sm text-muted">Your role in this organisation can view this incident and add notes, but cannot change it.</p>
                )}
                {closed && <p className="text-sm text-muted">This incident is {STATUS_LABELS[inc.status].toLowerCase()}. Most actions are no longer available.</p>}
              </div>
            </div>
          )}

          <div>
            <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Key facts</h2>
            <dl className="space-y-2.5 text-sm">
              {[
                ['Lead organisation', lead?.shortName ?? '—'],
                ['Also routed to', inc.orgIds.filter((o) => o !== inc.leadOrgId).map((o) => orgLookup(o)?.shortName ?? o).join(', ') || 'None'],
                ['Escalation', ESCALATION_LABELS[inc.escalation]],
                ['Coordination', COORDINATION_LABELS[inc.coordination]],
                ['Units committed', inc.unitIds.map((u) => unitLookup(u)?.callSign ?? u).join(', ') || 'None'],
                ['Open for', closed ? '—' : durationSince(inc.submittedAt)],
                ['Last updated', timeAgo(inc.updatedAt)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line pb-2.5 last:border-0">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {inc.routing && inc.routing.length > 0 && (
            <div>
              <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Routing (simulated)</h2>
              <ul className="space-y-3 text-sm">
                {inc.routing.map((r) => (
                  <li key={r.orgId}>
                    <p className="font-medium text-ink">{orgLookup(r.orgId)?.shortName ?? r.orgId}</p>
                    <p className="text-[13px] text-charcoal">{pathLabel(branches, r.branchId) || 'Organisation level'}</p>
                    <p className="text-xs text-muted">{r.reason}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">One shared record. Each organisation sees it at its own routed branch.</p>
            </div>
          )}

          <div>
            <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">Reporter</h2>
            {role === 'personnel' && !can('incident.review') ? (
              <p className="text-sm text-muted">Reporter contact details are limited for your role. Ask a senior colleague if you need to reach the reporter.</p>
            ) : (
            <div className="space-y-1.5 text-sm">
              <p className="flex items-center gap-2">
                <User className="size-4 text-muted" aria-hidden />
                {inc.reporterName}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="size-4 text-muted" aria-hidden />
                {inc.reporterPhone} <span className="text-xs text-muted">(fictional)</span>
              </p>
              {role !== 'public' && (
                <p className="text-xs text-muted">Contacting reporters is not available in this demonstration. A real system would use a verified callback channel.</p>
              )}
            </div>
            )}
          </div>
        </aside>
      </div>

      <InfoModal open={modal === 'info'} onClose={() => setModal(null)} inc={inc} />
      <RejectModal open={modal === 'reject'} onClose={() => setModal(null)} inc={inc} />
      <StatusModal open={modal === 'status'} onClose={() => setModal(null)} inc={inc} />
      <SeverityModal open={modal === 'severity'} onClose={() => setModal(null)} inc={inc} />
      <EscalateModal open={modal === 'escalate'} onClose={() => setModal(null)} inc={inc} />
      <RequestEscalationModal open={modal === 'request'} onClose={() => setModal(null)} inc={inc} />
      <AssignDrawer open={modal === 'assign'} onClose={() => setModal(null)} inc={inc} />
      <CoordinationModal open={modal === 'coord'} onClose={() => setModal(null)} inc={inc} />
    </div>
  );
}

function OverviewTab({ inc }: { inc: Incident }) {
  const categories = useStore((s) => s.categories);
  const cat = categories.find((c) => c.id === inc.category);
  const detailItems = Object.entries(inc.details)
    .filter(([, v]) => v)
    .map(([k, v]) => ({ label: cat?.fields.find((f) => f.key === k)?.label ?? k, value: v }));
  return (
    <div className="space-y-8">
      <Section title="Description">
        <p className="leading-7 whitespace-pre-line text-charcoal">{inc.description}</p>
        {inc.extraInfo && (
          <div className="mt-4 border-l-2 border-brand-600 pl-4">
            <p className="text-[13px] font-semibold text-muted">Additional information</p>
            <p className="mt-1 text-sm leading-6 whitespace-pre-line">{inc.extraInfo}</p>
          </div>
        )}
      </Section>
      <Section title="Incident details">
        <DetailList
          items={[
            { label: 'Occurred', value: formatDateTime(inc.occurredAt) },
            { label: 'Submitted', value: formatDateTime(inc.submittedAt) },
            { label: 'People affected', value: inc.peopleAffected ?? 'Not stated' },
            { label: 'Severity', value: <SeverityIndicator severity={inc.severity} /> },
            ...detailItems,
          ]}
        />
      </Section>
      <Section title="Location" description={`${inc.location.lat.toFixed(5)}, ${inc.location.lng.toFixed(5)}`}>
        <DetailList
          columns={3}
          className="mb-4"
          items={[
            { label: 'Region', value: inc.location.region },
            { label: 'District', value: inc.location.district },
            { label: 'Town / area', value: inc.location.town },
            { label: 'Landmark', value: inc.location.landmark || '—' },
          ]}
        />
        <IncidentMap incidents={[inc]} height={260} fitKey={inc.id} />
      </Section>
    </div>
  );
}

function NotesTab({ inc, canAdd }: { inc: Incident; canAdd: boolean }) {
  const addNote = useStore((s) => s.addNote);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 3) return setError('Write at least a few words.');
    addNote(inc.id, body.trim());
    setBody('');
    setError('');
    toast.success('Note added', 'Internal notes are never shown to the reporter.');
  };
  return (
    <div>
      <Notice tone="info" icon={Lock} className="mb-5">
        Internal notes are visible only to authorised operational roles. The reporter never sees them.
      </Notice>
      {canAdd && (
        <form onSubmit={submit} className="mb-7">
          <TextArea label="Add an internal note" value={body} onChange={(e) => setBody(e.target.value)} rows={3} error={error} placeholder="E.g. Spoke with on-scene unit; road partially blocked." />
          <div className="mt-2 flex justify-end">
            <Button type="submit" size="sm" icon={<Send className="size-3.5" />}>
              Add note
            </Button>
          </div>
        </form>
      )}
      {inc.notes.length === 0 ? (
        <EmptyState title="No internal notes" body="Notes from responders and coordinators will appear here." className="py-8" />
      ) : (
        <ul className="divide-y divide-line">
          {[...inc.notes].reverse().map((n) => (
            <li key={n.id} className="py-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-medium text-ink">{n.author}</p>
                <time className="text-xs text-muted" dateTime={n.at}>
                  {formatDateTime(n.at)}
                </time>
              </div>
              <p className="mt-1 text-sm leading-6 whitespace-pre-line text-charcoal">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResponseTab({ inc, canAssign, onAssign }: { inc: Incident; canAssign: boolean; onAssign: () => void }) {
  const unitLookup = useUnitLookup();
  const orgLookup = useOrgLookup();
  const releaseUnit = useStore((s) => s.releaseUnit);
  const units = inc.unitIds.map((u) => unitLookup(u)).filter((u) => u !== undefined);
  return (
    <div className="space-y-8">
      <Section
        title="Committed units"
        description="Unit movements are simulated. No real responders are dispatched."
        action={
          canAssign && (
            <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={onAssign}>
              Assign
            </Button>
          )
        }
      >
        {units.length === 0 ? (
          <EmptyState icon={Truck} title="No units assigned" body="Assign an available response unit once the report is verified." className="py-8" />
        ) : (
          <ul className="divide-y divide-line">
            {units.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="font-mono text-[13px] font-semibold">{u.callSign}</span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {u.name} <span className="text-muted">· {orgLookup(u.orgId)?.shortName}</span>
                </span>
                <UnitStatusBadge status={u.status} />
                {canAssign && (
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<X className="size-3.5" />}
                    onClick={() => {
                      releaseUnit(inc.id, u.id);
                      toast.info('Unit released', `${u.callSign} is available again.`);
                    }}
                  >
                    Release
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <Section title="Organisations involved">
        <ul className="divide-y divide-line">
          {inc.orgIds.map((o) => {
            const org = orgLookup(o);
            return (
              <li key={o} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{org?.name ?? o}</p>
                  <p className="truncate text-xs text-muted">{org?.parent}</p>
                </div>
                {o === inc.leadOrgId && <Pill tone="brand">Lead</Pill>}
              </li>
            );
          })}
        </ul>
      </Section>
    </div>
  );
}

/* ---------------- action dialogs ---------------- */

function InfoModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const requestInfo = useStore((s) => s.requestInfo);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const close = () => {
    setMsg('');
    setErr('');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      dirty={msg.length > 0}
      title="Request more information"
      description="The reporter will see this request on their report page (in-app only; no SMS is sent)."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (msg.trim().length < 10) return setErr('Write a clear question of at least 10 characters.');
              requestInfo(inc.id, msg.trim());
              toast.success('Request sent to reporter', 'Shown on their report page in this demo.');
              setMsg('');
              onClose();
            }}
          >
            Send request
          </Button>
        </>
      }
    >
      <TextArea label="What do you need to know?" required rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} error={err} placeholder="E.g. Can you confirm the nearest junction and whether anyone is trapped?" />
    </Modal>
  );
}

function RejectModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const reject = useStore((s) => s.rejectIncident);
  const [reason, setReason] = useState('');
  const [preset, setPreset] = useState('');
  const [err, setErr] = useState('');
  const presets = ['Duplicate of an existing report', 'Could not be verified after follow-up', 'Not an emergency', 'Outside service area', 'Test or prank report'];
  const close = () => {
    setReason('');
    setPreset('');
    setErr('');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      dirty={!!reason || !!preset}
      title="Reject this report?"
      description="The reporter sees a neutral “not progressed” update. Your reason is recorded internally only."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const full = [preset, reason.trim()].filter(Boolean).join(' — ');
              if (!full) return setErr('Choose or write a reason.');
              reject(inc.id, full);
              toast.warning('Report rejected', `${inc.ref} will not be progressed.`);
              close();
            }}
          >
            Reject report
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <SelectInput label="Reason" value={preset} onChange={(e) => setPreset(e.target.value)} options={presets} placeholder="Choose a reason" error={err && !reason ? err : undefined} />
        <TextArea label="Internal note (optional)" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
    </Modal>
  );
}

function StatusModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const setStatus = useStore((s) => s.setStatus);
  const options = NEXT_STATUS[inc.status];
  const [next, setNext] = useState<IncidentStatus | ''>('');
  const [pub, setPub] = useState('');
  const [internal, setInternal] = useState('');
  const [err, setErr] = useState('');
  const close = () => {
    setNext('');
    setPub('');
    setInternal('');
    setErr('');
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      dirty={!!next || !!pub || !!internal}
      title="Update status"
      description={`Currently: ${STATUS_LABELS[inc.status]}`}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (!next) return setErr('Choose the new status.');
              setStatus(inc.id, next, { publicDetail: pub.trim() || undefined, internalDetail: internal.trim() || undefined });
              toast.success('Status updated', `${inc.ref} is now ${STATUS_LABELS[next].toLowerCase()}. All roles see the change.`);
              close();
            }}
          >
            Save status
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">New status</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={next === o}
                onClick={() => setNext(o)}
                className={cn('rounded-full border px-3.5 py-1.5 text-sm font-medium', next === o ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-line-strong hover:border-ink')}
              >
                {STATUS_LABELS[o]}
              </button>
            ))}
          </div>
          {err && (
            <p role="alert" className="mt-2 text-[13px] text-critical">
              {err}
            </p>
          )}
        </fieldset>
        <TextArea label="Public update for the reporter (optional)" hint="Leave blank to use the standard wording." rows={2} value={pub} onChange={(e) => setPub(e.target.value)} />
        <TextArea label="Internal note (optional)" hint="Never shown to the reporter." rows={2} value={internal} onChange={(e) => setInternal(e.target.value)} />
      </div>
    </Modal>
  );
}

function SeverityModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const setSeverity = useStore((s) => s.setSeverity);
  const [sev, setSev] = useState<Severity>(inc.severity);
  const [reason, setReason] = useState('');
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Change severity"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={sev === inc.severity}
            onClick={() => {
              setSeverity(inc.id, sev, reason.trim() || undefined);
              toast.success('Severity updated', `${inc.ref} is now ${SEVERITY_LABELS[sev].toLowerCase()} severity.`);
              setReason('');
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {SEVERITY_ORDER.map((s) => (
            <button key={s} type="button" aria-pressed={sev === s} onClick={() => setSev(s)} className={cn('flex items-center justify-center rounded-sm border px-3 py-2.5', sev === s ? 'border-brand-600 bg-brand-50' : 'border-line-strong hover:border-ink')}>
              <SeverityIndicator severity={s} />
            </button>
          ))}
        </div>
        <TextArea label="Reason (internal)" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
    </Modal>
  );
}

function EscalateModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const setEscalation = useStore((s) => s.setEscalation);
  const [level, setLevel] = useState<EscalationLevel>(inc.escalation);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const desc: Record<EscalationLevel, string> = {
    normal: 'Handled by routed organisations with routine oversight.',
    elevated: 'Command monitors closely; supporting organisations on standby.',
    high_priority: 'Active command coordination across organisations.',
    critical: 'Maximum priority. All in-scope organisations notified (simulated).',
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      dirty={!!reason}
      title="Escalation level"
      description="Escalating or de-escalating notifies the organisations involved (in-app, simulated)."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={ESCALATION_ORDER.indexOf(level) > ESCALATION_ORDER.indexOf(inc.escalation) ? 'danger' : 'primary'}
            disabled={level === inc.escalation}
            onClick={() => {
              if (reason.trim().length < 5) return setErr('A reason is required for the command log.');
              setEscalation(inc.id, level, reason.trim());
              toast.success(ESCALATION_ORDER.indexOf(level) > ESCALATION_ORDER.indexOf(inc.escalation) ? 'Incident escalated' : 'Incident de-escalated', `${inc.ref}: ${ESCALATION_LABELS[level]}`);
              setReason('');
              setErr('');
              onClose();
            }}
          >
            {ESCALATION_ORDER.indexOf(level) >= ESCALATION_ORDER.indexOf(inc.escalation) ? 'Escalate' : 'De-escalate'}
          </Button>
        </>
      }
    >
      <fieldset className="space-y-2">
        <legend className="sr-only">Level</legend>
        {ESCALATION_ORDER.map((l) => (
          <label key={l} className={cn('flex cursor-pointer gap-3 rounded-sm border px-3.5 py-3', level === l ? 'border-brand-600 bg-brand-50' : 'border-line hover:border-line-strong')}>
            <input type="radio" name="esc" className="mt-1 accent-brand-600" checked={level === l} onChange={() => setLevel(l)} />
            <span>
              <span className="flex items-center gap-2 font-medium">
                {ESCALATION_LABELS[l]} {l === inc.escalation && <span className="text-xs text-muted">(current)</span>}
              </span>
              <span className="block text-[13px] text-muted">{desc[l]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <TextArea label="Reason" required rows={2} className="mt-1" wrapperClassName="mt-4" value={reason} onChange={(e) => setReason(e.target.value)} error={err} />
    </Modal>
  );
}

function AssignDrawer({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const assignUnits = useStore((s) => s.assignUnits);
  const scopedUnits = useScopedUnits();
  const orgLookup = useOrgLookup();
  const [sel, setSel] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const candidates = useMemo(
    () =>
      scopedUnits
        .filter((u) => !inc.unitIds.includes(u.id))
        .map((u) => ({ u, dist: Math.hypot(u.lat - inc.location.lat, u.lng - inc.location.lng) * 111 }))
        .sort((a, b) => Number(b.u.status === 'available') - Number(a.u.status === 'available') || a.dist - b.dist),
    [scopedUnits, inc],
  );
  const close = () => {
    setSel([]);
    setNote('');
    onClose();
  };
  return (
    <Drawer
      open={open}
      onClose={close}
      dirty={sel.length > 0}
      title="Assign response units"
      description={`${inc.ref} · ${inc.location.town}. Only available units can be committed. Distances are straight-line estimates.`}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={sel.length === 0}
            onClick={() => {
              assignUnits(inc.id, sel, note.trim() || undefined);
              toast.success(`${sel.length} unit${sel.length > 1 ? 's' : ''} assigned`, 'Simulated only: no real responders were contacted.');
              close();
            }}
          >
            Assign {sel.length > 0 ? sel.length : ''}
          </Button>
        </>
      }
    >
      {candidates.length === 0 ? (
        <EmptyState icon={Truck} title="No units in scope" body="There are no further response units in your scope." />
      ) : (
        <ul className="divide-y divide-line">
          {candidates.map(({ u, dist }) => {
            const available = u.status === 'available';
            return (
              <li key={u.id} className={cn('py-3', !available && 'opacity-60')}>
                <Checkbox
                  disabled={!available}
                  checked={sel.includes(u.id)}
                  onChange={(e) => setSel((s) => (e.target.checked ? [...s, u.id] : s.filter((x) => x !== u.id)))}
                  label={
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[13px] font-semibold">{u.callSign}</span>
                      <span>{u.name}</span>
                      <UnitStatusBadge status={u.status} />
                    </span>
                  }
                  description={`${orgLookup(u.orgId)?.shortName} · ${u.type} · ${u.personnelCount} crew · ${u.town} · ~${dist.toFixed(dist < 10 ? 1 : 0)} km${available ? '' : ` · ${UNIT_STATUS_LABELS[u.status]}`}`}
                />
              </li>
            );
          })}
        </ul>
      )}
      <TextArea label="Assignment note (internal, optional)" rows={2} wrapperClassName="mt-5" value={note} onChange={(e) => setNote(e.target.value)} />
    </Drawer>
  );
}

function CoordinationModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const setCoordination = useStore((s) => s.setCoordination);
  const addOrg = useStore((s) => s.addCoordinatingOrg);
  const organisations = useStore((s) => s.organisations);
  const [status, setStatus] = useState(inc.coordination);
  const [orgId, setOrgId] = useState('');
  const [note, setNote] = useState('');
  const candidates = organisations.filter((o) => o.status === 'approved' && !inc.orgIds.includes(o.id) && o.type !== 'coordination');
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Multi-agency coordination"
      description="Bring in additional organisations and record the coordination state."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (orgId) addOrg(inc.id, orgId);
              if (status !== inc.coordination || note.trim()) setCoordination(inc.id, status, note.trim() || undefined);
              toast.success('Coordination updated', orgId ? `${organisations.find((o) => o.id === orgId)?.shortName} added (simulated notification).` : COORDINATION_LABELS[status]);
              setOrgId('');
              setNote('');
              onClose();
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <SelectInput label="Coordination state" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} options={Object.entries(COORDINATION_LABELS).map(([value, label]) => ({ value, label }))} />
        <SelectInput label="Add an organisation (optional)" value={orgId} onChange={(e) => setOrgId(e.target.value)} placeholder="No change" options={candidates.map((o) => ({ value: o.id, label: o.name }))} />
        <TextArea label="Coordination note (internal)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <p className="text-xs text-muted">
          Proposed participating organisations are shown for demonstration only. See <Link className="link" to="/about">About</Link> for the disclaimer.
        </p>
      </div>
    </Modal>
  );
}

function RequestEscalationModal({ open, onClose, inc }: { open: boolean; onClose: () => void; inc: Incident }) {
  const request = useStore((s) => s.requestEscalation);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request escalation"
      description="Your role cannot change the escalation level itself. This asks the command centre and your organisation administrator to review it (in-app, simulated)."
      dirty={!!reason}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (reason.trim().length < 8) return setError('Explain briefly why this needs escalating.');
              request(inc.id, reason.trim());
              toast.success('Escalation requested', `${inc.ref} is flagged for the command centre.`);
              setReason('');
              onClose();
            }}
          >
            Send request
          </Button>
        </div>
      }
    >
      <TextArea label="Reason" required rows={4} value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} error={error} placeholder="For example: fire spreading to neighbouring buildings, more units needed" />
    </Modal>
  );
}
