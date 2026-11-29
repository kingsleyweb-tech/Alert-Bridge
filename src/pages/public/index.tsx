import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CloudOff,
  Eye,
  FileEdit,
  FileText,
  MapPin,
  MessageSquareReply,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Siren,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { Draft, Incident, OutboxItem } from '@/types';
import { useStore } from '@/store/useStore';
import { DEMO_IDS } from '@/data/seed';
import { useScopedIncidents } from '@/hooks/useScope';
import { cn, DONE_STATUSES, formatDateTime, greeting, OPEN_STATUSES, pluralise, timeAgo, todayLabel } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { TextArea, TextInput } from '@/components/ui/Field';
import { CategoryLabel, SeverityBar, SeverityIndicator, StatusBadge } from '@/components/ui/Badges';
import { DetailList, EmptyState, ImageWithFallback, Notice, PageHeader, Section, SectionLink, Tabs } from '@/components/ui/Misc';
import { ConfirmDialog, Modal } from '@/components/ui/Overlay';
import { IncidentExplorer } from '@/components/incidents/IncidentExplorer';
import { EvidenceGallery, IncidentTimeline, StatusRail } from '@/components/incidents/IncidentParts';
import { EmergencyInfoContent } from '@/pages/site/EmergencyInformation';
import { FaqList, SupportForm } from '@/pages/site/Contact';
import { PreferencesForm, ProfileForm } from '@/components/views/ProfileSettings';
import { toast } from '@/store/toast';

function latestPublic(inc: Incident) {
  return [...inc.timeline].filter((e) => e.visibility === 'public').sort((a, b) => b.at.localeCompare(a.at))[0];
}

/* ---------------- Dashboard ---------------- */

export function Dashboard() {
  const user = useStore((s) => s.users.find((u) => u.id === DEMO_IDS.public));
  const drafts = useStore((s) => s.drafts);
  const outbox = useStore((s) => s.outbox);
  const mine = useScopedIncidents('public');
  const sorted = useMemo(() => [...mine].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [mine]);
  const open = mine.filter((i) => OPEN_STATUSES.includes(i.status));
  const resolved = mine.filter((i) => DONE_STATUSES.includes(i.status));
  const needsInfo = mine.filter((i) => i.status === 'needs_info');
  const first = user?.name.split(' ')[0] ?? 'there';

  const glance = [
    { icon: FileText, label: 'Open reports', value: open.length, to: '/app/reports', tone: 'text-brand-700' },
    { icon: CheckCircle2, label: 'Resolved', value: resolved.length, to: '/app/reports', tone: 'text-success' },
    { icon: CloudOff, label: 'Waiting to send', value: outbox.length, to: '/app/drafts', tone: outbox.length ? 'text-warning' : 'text-muted' },
  ];

  return (
    <>
      <PageHeader
        eyebrow={<span className="text-[13px] font-medium text-muted">{todayLabel()}</span>}
        title={`${greeting()}, ${first}`}
        description="Report an emergency, follow your reports and see updates from responders."
      />

      <section className="grid animate-fade-up overflow-hidden rounded-[28px] bg-ink text-white lg:grid-cols-[1.25fr_1fr]">
        <div className="p-7 sm:p-10">
          <p className="text-[13px] font-semibold text-brand-200">Something happening right now?</p>
          <h2 className="mt-3 text-3xl leading-[1.1] font-semibold tracking-[-0.02em] text-white sm:text-[40px]">Report it in five short steps.</h2>
          <p className="mt-4 max-w-md leading-7 text-white/75">What it is, what is happening, where, any photos, then submit. You can save a draft at any point, even without a signal.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink to="/app/report" variant="emergency" size="lg" icon={<Siren className="size-5" />}>
              Report an emergency
            </ButtonLink>
            <ButtonLink to="/app/emergency-info" variant="outlineLight" size="lg" icon={<BookOpen className="size-4" />}>
              Safety guidance
            </ButtonLink>
          </div>
          <p className="mt-6 flex max-w-md gap-2 text-xs leading-5 text-white/60">
            <ShieldAlert className="size-4 shrink-0 text-warning-strong" aria-hidden />
            Demonstration only. Reports stay in this browser and no emergency service is contacted. In a real emergency, contact your local emergency services directly.
          </p>
        </div>
        <ImageWithFallback src="/images/hero-firefighters.jpg" alt="Firefighters directing a hose during a training exercise" className="hidden h-full min-h-[280px] w-full object-cover lg:block" />
      </section>

      {needsInfo.length > 0 && (
        <Notice tone="warning" icon={MessageSquareReply} title={`Responders need more information on ${pluralise(needsInfo.length, 'report')}`} className="mt-8">
          <ul className="mt-1 space-y-1">
            {needsInfo.map((i) => (
              <li key={i.id}>
                <Link to={`/app/reports/${i.id}`} className="link">
                  {i.ref}: {i.title}
                </Link>
              </li>
            ))}
          </ul>
        </Notice>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.6fr_1fr]">
        <Section title="Recent reports" action={<SectionLink to="/app/reports">View all</SectionLink>}>
          {sorted.length === 0 ? (
            <EmptyState icon={FileText} title="No reports yet" body="Reports you submit will appear here with live status updates." action={<ButtonLink to="/app/report">Report an emergency</ButtonLink>} />
          ) : (
            <ul className="-mx-2">
              {sorted.slice(0, 5).map((i) => {
                const ev = latestPublic(i);
                return (
                  <li key={i.id} className="group/row">
                    <Link to={`/app/reports/${i.id}`} className="flex items-stretch gap-3 rounded-2xl px-2 transition-colors hover:bg-wash">
                      <SeverityBar severity={i.severity} className="my-3.5" />
                      <span className="flex min-w-0 flex-1 flex-col gap-1 border-b border-line py-3.5 group-last/row:border-transparent">
                        <span className="flex items-baseline gap-3">
                          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{i.title}</span>
                          <span className="shrink-0 text-xs text-muted tabular-nums">{timeAgo(i.updatedAt)}</span>
                        </span>
                        <span className="flex items-center gap-2 text-[13px] text-muted">
                          <span className="min-w-0 flex-1 truncate">{ev ? ev.title : `${i.ref} · ${i.location.town}`}</span>
                          <StatusBadge status={i.status} className="shrink-0" />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <div className="space-y-10">
          <Section title="At a glance">
            <ul className="overflow-hidden rounded-[22px] bg-cream">
              {glance.map((g) => (
                <li key={g.label} className="border-b border-cream-deep last:border-0">
                  <Link to={g.to} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#f3efe7]">
                    <span className="flex-1 text-sm font-medium text-charcoal">{g.label}</span>
                    <span className={cn('text-xl font-semibold tabular-nums', g.tone === 'text-muted' ? 'text-ink' : g.tone)}>{g.value}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Drafts and outbox" action={<SectionLink to="/app/drafts">Manage</SectionLink>}>
            {drafts.length + outbox.length === 0 ? (
              <p className="rounded-2xl bg-wash px-4 py-4 text-sm text-muted">No unfinished or queued reports.</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {outbox.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 py-3">
                    <span className="min-w-0 flex-1 truncate font-medium">{o.form.title || 'Untitled report'}</span>
                    <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">{o.status === 'failed' ? 'Failed' : 'Not sent'}</span>
                  </li>
                ))}
                {drafts.map((d) => (
                  <li key={d.id}>
                    <Link to={`/app/report?draft=${d.id}`} className="flex items-center gap-3 py-3 hover:text-brand-700">
                      <span className="grid size-8 place-items-center rounded-full bg-wash text-muted">
                        <FileEdit className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{d.form.title || 'Untitled draft'}</span>
                      <span className="text-xs text-muted">Step {d.step + 1} of 5</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Track a report">
            <p className="text-sm text-muted">Have a reference number such as AB-2026-00042?</p>
            <ButtonLink to="/app/track" variant="secondary" size="sm" className="mt-3" icon={<Search className="size-4" />}>
              Track by reference
            </ButtonLink>
          </Section>
        </div>
      </div>
    </>
  );
}

/* ---------------- My reports ---------------- */

export function MyReports() {
  const mine = useScopedIncidents('public');
  return (
    <>
      <PageHeader
        title="My reports"
        description="Every report you have submitted. Select one to follow its progress."
        actions={
          <ButtonLink to="/app/report" variant="emergency" icon={<Siren className="size-4" />}>
            New report
          </ButtonLink>
        }
      />
      <IncidentExplorer
        incidents={mine}
        role="public"
        columns={['ref', 'title', 'category', 'status', 'location', 'submitted', 'updated']}
        filters={['category', 'status', 'date']}
        emptyTitle="No reports match"
        emptyBody="Try a different search or filter, or submit a new report."
      />
    </>
  );
}

/* ---------------- Report detail ---------------- */

export function ReportDetail() {
  const { id } = useParams();
  const inc = useStore((s) => s.incidents.find((i) => i.id === id));
  const respond = useStore((s) => s.respondToInfoRequest);
  const offline = useStore((s) => s.session.offline);
  const [reply, setReply] = useState('');
  const [err, setErr] = useState('');

  if (!inc || inc.reporterId !== DEMO_IDS.public)
    return <EmptyState icon={FileText} title="Report not found" body="This report does not exist or does not belong to your account." action={<ButtonLink to="/app/reports">Back to my reports</ButtonLink>} />;

  const sendReply = () => {
    if (reply.trim().length < 5) return setErr('Write a short reply of at least 5 characters.');
    if (offline) return setErr('You are offline. Replies cannot be sent until you reconnect.');
    respond(inc.id, reply.trim());
    setReply('');
    setErr('');
    toast.success('Reply sent to responders (simulated)');
  };

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'My reports', to: '/app/reports' }, { label: inc.ref }]}
        eyebrow={<span className="font-mono text-sm text-muted">{inc.ref}</span>}
        title={inc.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge status={inc.status} /> <CategoryLabel id={inc.category} /> · submitted {formatDateTime(inc.submittedAt)}
          </span>
        }
      />
      <StatusRail incident={inc} />

      {inc.status === 'needs_info' && (
        <section className="mt-8 border-l-2 border-warning-strong pl-5" aria-labelledby="info-h">
          <h2 id="info-h" className="flex items-center gap-2 font-semibold">
            <MessageSquareReply className="size-4 text-warning" aria-hidden /> Responders asked for more information
          </h2>
          <p className="mt-1.5 text-charcoal">“{inc.infoRequest}”</p>
          <TextArea label="Your reply" rows={3} className="mt-3" wrapperClassName="mt-3 max-w-2xl" value={reply} onChange={(e) => setReply(e.target.value)} error={err} />
          <Button className="mt-3" icon={<Send className="size-4" />} onClick={sendReply}>
            Send reply
          </Button>
        </section>
      )}
      {inc.status === 'rejected' && (
        <Notice tone="info" className="mt-8" title="This report was closed without a response">
          Responders could not act on this report. If the situation is still happening, submit a new report with as much detail as possible.
        </Notice>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Updates" description="Updates from responders appear here. Internal operational notes are not shown.">
          <IncidentTimeline events={inc.timeline} publicOnly />
        </Section>
        <div className="space-y-10">
          <Section title="What you reported">
            <p className="text-sm leading-6 whitespace-pre-line text-charcoal">{inc.description}</p>
            <DetailList
              className="mt-4"
              columns={1}
              items={[
                { label: 'Severity you chose', value: <SeverityIndicator severity={inc.severity} /> },
                { label: 'When', value: formatDateTime(inc.occurredAt) },
                { label: 'People affected', value: inc.peopleAffected ?? 'Not stated' },
                {
                  label: 'Location',
                  value: (
                    <span className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
                      {[inc.location.landmark, inc.location.town, inc.location.district, inc.location.region].filter(Boolean).join(', ')}
                    </span>
                  ),
                },
              ]}
            />
          </Section>
          {inc.evidence.length > 0 && (
            <Section title={`Your attachments (${inc.evidence.length})`}>
              <EvidenceGallery items={inc.evidence} />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------------- Track a report ---------------- */

export function TrackReport() {
  const incidents = useStore((s) => s.incidents);
  const [q, setQ] = useState('');
  const [searched, setSearched] = useState<string | null>(null);
  const [error, setError] = useState('');
  const found = searched ? incidents.find((i) => i.ref.toLowerCase() === searched.toLowerCase()) : undefined;

  return (
    <>
      <PageHeader title="Track a report" description="Enter a reference number to see its current status. Only public progress is shown." />
      <form
        className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-start"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const v = q.trim().toUpperCase();
          if (!/^AB-\d{4}-\d{5}$/.test(v)) {
            setError('Use the format AB-2026-00042.');
            setSearched(null);
            return;
          }
          setError('');
          setSearched(v);
        }}
      >
        <TextInput label="Reference number" wrapperClassName="flex-1" value={q} onChange={(e) => setQ(e.target.value)} error={error} placeholder="AB-2026-00042" className="font-mono uppercase" />
        <Button type="submit" className="sm:mt-7" icon={<Search className="size-4" />}>
          Track
        </Button>
      </form>
      <p className="mt-3 text-[13px] text-muted">
        Try one of your own:{' '}
        {incidents
          .filter((i) => i.reporterId === DEMO_IDS.public)
          .slice(0, 3)
          .map((i, n) => (
            <span key={i.id}>
              {n > 0 && ', '}
              <button
                type="button"
                className="font-mono text-brand-700 hover:underline"
                onClick={() => {
                  setQ(i.ref);
                  setSearched(i.ref);
                  setError('');
                }}
              >
                {i.ref}
              </button>
            </span>
          ))}
      </p>

      {searched && !found && <EmptyState icon={Search} title="No report found" body={`No report matches ${searched}. Check the reference and try again.`} className="mt-6" />}
      {found && (
        <div className="mt-10 max-w-3xl animate-fade-up">
          <p className="font-mono text-sm text-muted">{found.ref}</p>
          <h2 className="mt-1 flex flex-wrap items-center gap-3 text-xl font-semibold">
            <CategoryLabel id={found.category} /> <StatusBadge status={found.status} />
          </h2>
          <p className="mt-1 text-sm text-muted">
            {found.location.town}, {found.location.region} · submitted {formatDateTime(found.submittedAt)}
          </p>
          <StatusRail incident={found} />
          <Section title="Public updates" className="mt-8">
            <IncidentTimeline events={found.timeline} publicOnly />
          </Section>
          {found.reporterId === DEMO_IDS.public ? (
            <ButtonLink to={`/app/reports/${found.id}`} variant="secondary" className="mt-6" iconRight={<ArrowRight className="size-4" />}>
              Open full report
            </ButtonLink>
          ) : (
            <p className="mt-6 text-[13px] text-muted">This report was submitted by someone else, so only its public status is shown.</p>
          )}
        </div>
      )}
    </>
  );
}

/* ---------------- Drafts & outbox ---------------- */

export function Drafts() {
  const drafts = useStore((s) => s.drafts);
  const outbox = useStore((s) => s.outbox);
  const deleteDraft = useStore((s) => s.deleteDraft);
  const removeOutbox = useStore((s) => s.removeOutbox);
  const syncOutbox = useStore((s) => s.syncOutbox);
  const session = useStore((s) => s.session);
  const navigate = useNavigate();
  const [tab, setTab] = useState<'drafts' | 'outbox'>(outbox.length ? 'outbox' : 'drafts');
  const [view, setView] = useState<Draft | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'draft' | 'outbox'; id: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const retry = async (ids?: string[]) => {
    setBusy(ids?.[0] ?? 'all');
    const r = await syncOutbox(ids);
    setBusy(null);
    if (r.failed) toast.error('Could not send', session.offline ? 'You are still offline. Reports stay in your outbox.' : 'Sending failed. Try again shortly.');
    else if (r.sent) toast.success(`${pluralise(r.sent, 'report')} submitted`, 'Demonstration only: no emergency service was contacted.');
  };

  const complete = (d: Draft) => !!(d.form.category && d.form.title.trim().length >= 5 && d.form.description.trim().length >= 20 && d.form.severity && d.form.location.region && d.form.location.district);

  const submitDraft = (d: Draft) => {
    if (complete(d)) {
      // Jump straight to the review step; submission is always confirmed there.
      useStore.getState().saveDraft({ id: d.id, form: d.form, step: 4 });
      toast.info('Review your draft, then submit', 'Confirm everything on the review step.');
    } else toast.warning('This draft is incomplete', 'Opening it so you can finish the missing steps.');
    navigate(`/app/report?draft=${d.id}`);
  };

  return (
    <>
      <PageHeader title="Drafts & outbox" description="Unfinished reports, and reports saved while offline that have not been sent yet." />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'drafts', label: 'Saved drafts', count: drafts.length },
          { value: 'outbox', label: 'Outbox', count: outbox.length },
        ]}
      />
      {tab === 'drafts' ? (
        drafts.length === 0 ? (
          <EmptyState icon={FileEdit} title="No saved drafts" body="If you leave a report part-way through, it is saved here automatically." action={<ButtonLink to="/app/report">Start a report</ButtonLink>} />
        ) : (
          <ul className="divide-y divide-line">
            {[...drafts]
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
              .map((d) => (
                <li key={d.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{d.form.title || 'Untitled draft'}</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {d.form.category ? <CategoryLabel id={d.form.category} /> : 'No category yet'} · step {d.step + 1} of 5 · saved {timeAgo(d.updatedAt)}
                      {!complete(d) && <span className="text-warning"> · incomplete</span>}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="ghost" icon={<Eye className="size-4" />} onClick={() => setView(d)}>
                      View
                    </Button>
                    <ButtonLink to={`/app/report?draft=${d.id}`} size="sm" variant="secondary" icon={<Play className="size-4" />}>
                      Continue
                    </ButtonLink>
                    <Button size="sm" icon={<Send className="size-4" />} onClick={() => submitDraft(d)}>
                      Submit
                    </Button>
                    <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setConfirm({ kind: 'draft', id: d.id })} aria-label={`Delete draft ${d.form.title || 'untitled'}`}>
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
          </ul>
        )
      ) : (
        <div>
          <div className="flex flex-col gap-3 border-b border-line py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-charcoal">
              {session.offline ? (
                <span className="flex items-center gap-1.5 text-warning">
                  <CloudOff className="size-4" aria-hidden /> Offline. Queued reports will send when you reconnect.
                </span>
              ) : (
                'Online.'
              )}{' '}
              <span className="text-muted">Last successful sync: {session.lastSyncAt ? formatDateTime(session.lastSyncAt) : 'not yet'}</span>
            </p>
            {outbox.length > 0 && (
              <Button size="sm" variant="secondary" icon={<RefreshCw className={cn('size-4', busy === 'all' && 'animate-spin')} />} onClick={() => retry()} disabled={!!busy}>
                Send all now
              </Button>
            )}
          </div>
          {outbox.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Outbox is empty" body="Reports you submit while offline wait here until they can be sent. They are never shown as delivered until they are." />
          ) : (
            <ul className="divide-y divide-line">
              {outbox.map((o) => (
                <OutboxRow key={o.id} item={o} busy={busy === o.id || o.status === 'syncing'} onRetry={() => retry([o.id])} onRemove={() => setConfirm({ kind: 'outbox', id: o.id })} />
              ))}
            </ul>
          )}
          <Notice tone="warning" className="mt-6">
            Items in the outbox have <strong>not</strong> reached any responder. In a real emergency, do not rely on a queued report.
          </Notice>
        </div>
      )}

      <Modal
        open={!!view}
        onClose={() => setView(null)}
        title={view?.form.title || 'Untitled draft'}
        description={view ? `Saved ${formatDateTime(view.updatedAt)}` : undefined}
        footer={
          view && (
            <>
              <Button variant="secondary" onClick={() => setView(null)}>
                Close
              </Button>
              <ButtonLink to={`/app/report?draft=${view.id}`}>Continue editing</ButtonLink>
            </>
          )
        }
      >
        {view && (
          <DetailList
            columns={1}
            items={[
              { label: 'Category', value: view.form.category ? <CategoryLabel id={view.form.category} /> : '—' },
              { label: 'Description', value: view.form.description || '—' },
              { label: 'Severity', value: view.form.severity ? <SeverityIndicator severity={view.form.severity} /> : '—' },
              { label: 'Location', value: [view.form.location.landmark, view.form.location.town, view.form.location.district, view.form.location.region].filter(Boolean).join(', ') || '—' },
              { label: 'Attachments', value: view.form.evidence.length },
            ]}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        tone="danger"
        title={confirm?.kind === 'draft' ? 'Delete this draft?' : 'Remove from outbox?'}
        body={confirm?.kind === 'draft' ? 'The draft will be permanently deleted.' : 'This report has not been sent. Removing it deletes it permanently.'}
        confirmLabel={confirm?.kind === 'draft' ? 'Delete draft' : 'Remove report'}
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === 'draft') deleteDraft(confirm.id);
          else removeOutbox(confirm.id);
          setConfirm(null);
          toast.info(confirm.kind === 'draft' ? 'Draft deleted' : 'Removed from outbox');
        }}
      />
    </>
  );
}

function OutboxRow({ item, busy, onRetry, onRemove }: { item: OutboxItem; busy: boolean; onRetry: () => void; onRemove: () => void }) {
  const failed = item.status === 'failed';
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', failed ? 'bg-critical-50 text-critical' : 'bg-warning-50 text-warning')}>{failed ? <XCircle className="size-4" aria-hidden /> : busy ? <RefreshCw className="size-4 animate-spin" aria-hidden /> : <CloudOff className="size-4" aria-hidden />}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{item.form.title || 'Untitled report'}</p>
        <p className="mt-0.5 text-[13px] text-muted">
          {busy ? 'Sending…' : failed ? `Failed: ${item.error ?? 'could not send'}` : 'Waiting to send'} · queued {timeAgo(item.createdAt)} · {pluralise(item.attempts, 'attempt')}
          {item.lastAttemptAt && ` · last tried ${timeAgo(item.lastAttemptAt)}`}
        </p>
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" icon={<RefreshCw className="size-4" />} onClick={onRetry} disabled={busy}>
          Retry
        </Button>
        <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={onRemove} disabled={busy}>
          Remove
        </Button>
      </div>
    </li>
  );
}

/* ---------------- Simple pages ---------------- */

export function EmergencyInfoApp() {
  return (
    <>
      <PageHeader title="Emergency information" description="What to do while you wait for help. General guidance only." />
      <EmergencyInfoContent compact />
    </>
  );
}

export function Help() {
  return (
    <>
      <PageHeader title="Help & support" description="Answers to common questions, or send the demo team a message." />
      <div className="grid gap-12 lg:grid-cols-[1.2fr_1fr]">
        <Section title="Frequently asked questions">
          <FaqList />
        </Section>
        <Section title="Contact support">
          <SupportForm compact />
        </Section>
      </div>
    </>
  );
}

export function Profile() {
  return (
    <>
      <PageHeader title="Profile" description="Your contact details help responders follow up on reports." />
      <div className="max-w-2xl">
        <ProfileForm />
      </div>
    </>
  );
}

export function Settings() {
  return (
    <>
      <PageHeader title="Settings" description="Notifications, privacy and account preferences." />
      <div className="max-w-2xl">
        <PreferencesForm showPrivacy />
      </div>
    </>
  );
}
