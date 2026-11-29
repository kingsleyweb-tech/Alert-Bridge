import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { Check, CloudOff, Crosshair, ImagePlus, Loader2, Mic, MicOff, Phone, X } from 'lucide-react';
import type { CategoryId, Evidence, Incident, ReportForm, Severity } from '@/types';
import { emptyReportForm, useStore } from '@/store/useStore';
import { useOrgLookup } from '@/hooks/useScope';
import { REGION_NAMES, REGIONS, TOWNS, isInsideGhana, nearestTown } from '@/data/ghana';
import { pathLabel } from '@/services/hierarchy';
import { cn, formatDateTime, STATUS_LABELS, uid } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { SelectInput, TextArea } from '@/components/ui/Field';
import { CATEGORY_ICONS } from '@/components/ui/Badges';
import { Notice } from '@/components/ui/Misc';
import { makeThumbnail } from '@/pages/public/ReportWizard';
import { toast } from '@/store/toast';

/** Tiles shown first, in this order. Anything else active stays reachable under "Other". */
const QUICK: CategoryId[] = ['fire', 'medical', 'road_accident', 'crime', 'flooding', 'building_collapse'];

const URGENCY: { value: Severity; label: string; hint: string }[] = [
  { value: 'critical', label: 'Life in danger', hint: 'Someone could die or be badly hurt now' },
  { value: 'high', label: 'Serious', hint: 'Needs a response quickly' },
  { value: 'moderate', label: 'Not urgent', hint: 'No one is in immediate danger' },
];

type Geo = { kind: 'idle' } | { kind: 'locating' } | { kind: 'ok'; accuracy: number } | { kind: 'error'; message: string };

/* Minimal typing for the browser speech API (not in the TS DOM lib everywhere). */
interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
function getRecognition(): Recognition | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

/**
 * Quick emergency report: pick a type, confirm location, press send.
 * Everything else is optional. A report saved offline is never shown as delivered.
 */
export default function QuickReport() {
  const [params] = useSearchParams();
  const categories = useStore((s) => s.categories);
  const offline = useStore((s) => s.session.offline);
  const submitReport = useStore((s) => s.submitReport);
  const queueReport = useStore((s) => s.queueReport);
  const preset = params.get('category') as CategoryId | null;
  const [category, setCategory] = useState<CategoryId | ''>(preset ?? '');
  const [showAll, setShowAll] = useState(false);
  const [severity, setSeverity] = useState<Severity>('high');
  const [loc, setLoc] = useState<ReportForm['location']>(emptyReportForm().location);
  const [geo, setGeo] = useState<Geo>({ kind: 'idle' });
  const [manual, setManual] = useState(false);
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ kind: 'sent'; id: string } | { kind: 'queued'; id: string; form: ReportForm } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const active = categories.filter((c) => c.active);
  const quick = QUICK.map((id) => active.find((c) => c.id === id)).filter(Boolean) as typeof active;
  const rest = active.filter((c) => !QUICK.includes(c.id));
  const chosen = active.find((c) => c.id === category);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ kind: 'error', message: 'This browser cannot share your location. Choose it below instead.' });
      setManual(true);
      return;
    }
    setGeo({ kind: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        if (!isInsideGhana(lat, lng)) {
          setGeo({ kind: 'error', message: 'Your position appears to be outside Ghana. Choose the location below.' });
          setManual(true);
          return;
        }
        const t = nearestTown(lat, lng);
        setLoc((l) => ({ ...l, lat, lng, region: t.region, district: t.district, town: t.name }));
        setGeo({ kind: 'ok', accuracy: Math.round(accuracy) });
      },
      (err) => {
        setGeo({ kind: 'error', message: err.code === err.PERMISSION_DENIED ? 'Location permission was denied. Choose the location below.' : 'Your location could not be found. Choose it below.' });
        setManual(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  };

  // Try GPS straight away; the manual fallback is always available.
  useEffect(() => {
    locate();
  }, []);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const next: Evidence[] = [];
    for (const file of Array.from(files).slice(0, 3 - evidence.length)) {
      if (!file.type.startsWith('image/')) continue;
      try {
        next.push({ id: uid('ev'), kind: 'image', name: file.name, size: file.size, src: await makeThumbnail(file) });
      } catch {
        toast.error('Could not read that photo', file.name);
      }
    }
    setEvidence((e) => [...e, ...next]);
  };

  const send = async () => {
    const e: Record<string, string> = {};
    if (!chosen) e.category = 'Choose what is happening.';
    if (!loc.region || !loc.town) e.location = 'We need a location. Allow location access or choose the region and town.';
    setErrors(e);
    if (Object.keys(e).length || !chosen) {
      document.getElementById(e.category ? 'quick-category' : 'quick-location')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSending(true);
    const form: ReportForm = {
      ...emptyReportForm(),
      category: chosen.id,
      title: `${chosen.short ?? chosen.name} at ${loc.landmark || loc.town}`.slice(0, 80),
      description: description.trim() || `${chosen.name} reported using the quick report. No further description was given.`,
      severity,
      occurredAt: new Date().toISOString().slice(0, 16),
      location: { ...loc, district: loc.district || REGIONS[loc.region]?.[0] || '' },
      evidence,
    };
    await new Promise((r) => setTimeout(r, 600));
    if (offline) {
      const id = queueReport(form);
      setResult({ kind: 'queued', id, form });
      toast.warning('Saved on this device, not sent', 'It will be sent automatically when you are back online.');
    } else {
      const inc = submitReport(form);
      setResult({ kind: 'sent', id: inc.id });
      toast.success(`Report ${inc.ref} submitted`, 'Demonstration only: no emergency service was contacted.');
    }
    setSending(false);
  };

  // Drafts belong to the detailed form.
  if (params.get('draft')) return <Navigate to={`/app/report/detailed?${params.toString()}`} replace />;
  if (result) return <QuickResult result={result} />;

  const regionTowns = TOWNS.filter((t) => t.region === loc.region);

  return (
    <div className="mx-auto max-w-2xl pb-8">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight">Report an emergency</h1>
          <p className="mt-1 text-sm text-muted">Three taps: what, where, send. Everything else is optional.</p>
        </div>
        <Link to="/app/emergency-info" className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px] font-semibold text-charcoal hover:bg-wash">
          <Phone className="size-3.5" aria-hidden /> Emergency contacts
        </Link>
      </div>

      <Notice tone="warning" className="mb-6" title="Demonstration only">
        Alert Bridge is a prototype and is not connected to any emergency service. In a real emergency, call the official emergency numbers published by Ghana’s authorities.
      </Notice>
      {offline && (
        <Notice tone="warning" icon={CloudOff} className="mb-6" title="You are offline">
          You can still prepare the report. It will be saved on this device and will <strong>not</strong> reach anyone until you reconnect.
        </Notice>
      )}

      {/* 1. What */}
      <fieldset id="quick-category" className="scroll-mt-24">
        <legend className="mb-3 text-[15px] font-semibold">1. What is happening?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[...quick, ...(showAll ? rest : [])].map((c) => {
            const Icon = CATEGORY_ICONS[c.id];
            const on = category === c.id;
            return (
              <label key={c.id} className={cn('relative flex cursor-pointer flex-col items-start gap-3 rounded-2xl border px-4 py-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600', on ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-charcoal/40')}>
                <input type="radio" name="category" value={c.id} checked={on} onChange={() => { setCategory(c.id); setErrors((x) => ({ ...x, category: '' })); }} className="sr-only" />
                <Icon className={cn('size-6', on ? 'text-white' : 'text-charcoal')} aria-hidden />
                <span className="text-[15px] leading-tight font-semibold">{c.name}</span>
                {on && <Check className="absolute top-3 right-3 size-4" aria-hidden />}
              </label>
            );
          })}
        </div>
        {rest.length > 0 && !showAll && (
          <button type="button" onClick={() => setShowAll(true)} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
            Something else ({rest.length} more types)
          </button>
        )}
        {errors.category && <p className="mt-2 text-sm text-critical">{errors.category}</p>}
      </fieldset>

      <fieldset className="mt-8">
        <legend className="mb-3 text-[15px] font-semibold">How serious is it?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {URGENCY.map((u) => (
            <label key={u.value} className={cn('cursor-pointer rounded-2xl border px-4 py-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-600', severity === u.value ? (u.value === 'critical' ? 'border-critical bg-critical-soft' : 'border-ink bg-wash') : 'border-line hover:border-charcoal/40')}>
              <input type="radio" name="severity" value={u.value} checked={severity === u.value} onChange={() => setSeverity(u.value)} className="sr-only" />
              <span className={cn('block text-sm font-semibold', u.value === 'critical' && severity === u.value && 'text-critical')}>{u.label}</span>
              <span className="mt-0.5 block text-xs text-muted">{u.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* 2. Where */}
      <section id="quick-location" className="mt-8 scroll-mt-24" aria-labelledby="quick-where">
        <h2 id="quick-where" className="mb-3 text-[15px] font-semibold">2. Where?</h2>
        <div className="rounded-2xl border border-line px-4 py-4">
          {geo.kind === 'locating' && (
            <p className="flex items-center gap-2 text-sm text-charcoal" role="status">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Finding your location…
            </p>
          )}
          {geo.kind === 'ok' && (
            <p className="text-sm text-charcoal" role="status">
              <span className="font-semibold text-ink">{loc.town}</span>, {loc.district}, {loc.region} <span className="text-muted">· GPS, about {geo.accuracy} m</span>
            </p>
          )}
          {geo.kind === 'error' && <p className="text-sm text-warning">{geo.message}</p>}
          {geo.kind === 'idle' && <p className="text-sm text-muted">Location not set yet.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {geo.kind !== 'locating' && (
              <Button size="sm" variant="secondary" icon={<Crosshair className="size-4" />} onClick={locate}>
                {geo.kind === 'ok' ? 'Locate again' : 'Use my location'}
              </Button>
            )}
            {!manual && (
              <Button size="sm" variant="ghost" onClick={() => setManual(true)}>
                Choose manually
              </Button>
            )}
          </div>
          {manual && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <SelectInput label="Region" value={loc.region} onChange={(e) => { setLoc({ ...loc, region: e.target.value, town: '', district: '', lat: null, lng: null }); setGeo({ kind: 'idle' }); }} placeholder="Choose region" options={REGION_NAMES} />
              <SelectInput
                label="Town or area"
                value={loc.town}
                disabled={!loc.region}
                onChange={(e) => {
                  const t = regionTowns.find((x) => x.name === e.target.value);
                  setLoc({ ...loc, town: e.target.value, district: t?.district ?? '', lat: t?.lat ?? null, lng: t?.lng ?? null });
                  setErrors((x) => ({ ...x, location: '' }));
                }}
                placeholder="Choose town"
                options={regionTowns.map((t) => t.name)}
              />
            </div>
          )}
          {loc.town && (
            <div className="mt-4">
              <SelectInput label="Nearby landmark (optional)" value={loc.landmark} onChange={(e) => setLoc({ ...loc, landmark: e.target.value })} placeholder="None" options={TOWNS.find((t) => t.name === loc.town)?.landmarks ?? []} />
            </div>
          )}
        </div>
        {errors.location && <p className="mt-2 text-sm text-critical">{errors.location}</p>}
      </section>

      {/* Optional */}
      <section className="mt-8" aria-labelledby="quick-optional">
        <h2 id="quick-optional" className="mb-3 text-[15px] font-semibold">
          Add details <span className="font-normal text-muted">(optional)</span>
        </h2>
        <DescribeField value={description} onChange={setDescription} />
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {evidence.map((ev) => (
            <span key={ev.id} className="relative">
              <img src={ev.src} alt={ev.name} className="size-16 rounded-xl object-cover" />
              <button type="button" aria-label={`Remove ${ev.name}`} onClick={() => setEvidence((e) => e.filter((x) => x.id !== ev.id))} className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-ink text-white">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          {evidence.length < 3 && (
            <Button size="sm" variant="secondary" icon={<ImagePlus className="size-4" />} onClick={() => fileRef.current?.click()}>
              Add photo
            </Button>
          )}
          <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple className="sr-only" tabIndex={-1} onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
        </div>
      </section>

      <div className="sticky bottom-20 z-10 mt-10 lg:bottom-4">
        <button
          type="button"
          onClick={send}
          disabled={sending}
          className="flex h-16 w-full items-center justify-center gap-2 rounded-full bg-critical text-[17px] font-bold tracking-wide text-white shadow-lg shadow-critical/20 hover:brightness-95 focus-visible:ring-4 focus-visible:ring-critical/40 focus-visible:outline-none disabled:opacity-70"
        >
          {sending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
          {sending ? 'Sending…' : offline ? 'SAVE EMERGENCY REPORT' : 'SEND EMERGENCY REPORT'}
        </button>
      </div>
      <p className="mt-4 text-center text-[13px] text-muted">
        Need to give more detail up front? <Link to="/app/report/detailed" className="link">Use the detailed form</Link>
      </p>
    </div>
  );
}

function DescribeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const recRef = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);
  const supported = useMemo(() => typeof window !== 'undefined' && !!getRecognition(), []);
  const toggle = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = getRecognition();
    if (!rec) return;
    rec.lang = 'en-GH';
    rec.interimResults = false;
    rec.continuous = false;
    const base = value;
    rec.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(' ');
      onChange(`${base}${base ? ' ' : ''}${text}`.trim());
    };
    rec.onerror = () => toast.warning('Voice input stopped', 'Type the description instead.');
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };
  return (
    <div>
      <TextArea label="What can you see?" rows={3} value={value} onChange={(e) => onChange(e.target.value)} placeholder="For example: smoke coming from a two-storey shop, people outside" />
      {supported && (
        <Button size="sm" variant="ghost" className="mt-2" icon={listening ? <MicOff className="size-4" /> : <Mic className="size-4" />} onClick={toggle} aria-pressed={listening}>
          {listening ? 'Stop voice input' : 'Speak instead'}
        </Button>
      )}
    </div>
  );
}

/* ---------------- Result ---------------- */

function QuickResult({ result }: { result: { kind: 'sent'; id: string } | { kind: 'queued'; id: string; form: ReportForm } }) {
  const incident = useStore((s) => (result.kind === 'sent' ? s.incidents.find((i) => i.id === result.id) : undefined));
  const outboxItem = useStore((s) => (result.kind === 'queued' ? s.outbox.find((o) => o.id === result.id) : undefined));
  const categories = useStore((s) => s.categories);
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);

  if (result.kind === 'queued') {
    const cat = categories.find((c) => c.id === result.form.category);
    const gone = !outboxItem;
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-bold tracking-[0.08em] text-warning uppercase">{gone ? 'Sent from this device' : 'Not sent yet'}</p>
        <h1 ref={ref} tabIndex={-1} className="mt-2 text-[28px] font-semibold tracking-tight outline-none">
          {gone ? 'Your saved report has left this device' : 'Saved on this device, not sent'}
        </h1>
        <p className="mt-3 leading-7 text-charcoal">
          {gone
            ? 'It was submitted when you reconnected. Open My reports to see its reference and whether an organisation has received it.'
            : 'You are offline. Nobody has received this report. It will be submitted automatically when you reconnect, and you can retry from your outbox.'}
        </p>
        <Ladder steps={[{ label: 'Saved on this device', done: true }, { label: 'Submitted to Alert Bridge', done: gone, note: outboxItem?.status === 'failed' ? outboxItem.error : outboxItem?.status === 'syncing' ? 'Sending now…' : undefined }, { label: 'Received by an organisation', done: false }]} />
        <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
          <Item label="Type" value={cat?.name} />
          <Item label="Location" value={[result.form.location.landmark, result.form.location.town, result.form.location.region].filter(Boolean).join(', ')} />
          <Item label="Status" value={gone ? 'Submitted' : outboxItem?.status === 'failed' ? 'Failed to send, will retry' : 'Waiting for connection'} />
        </dl>
        <div className="mt-8 flex flex-wrap gap-2">
          <ButtonLink to={gone ? '/app/reports' : '/app/drafts'}>{gone ? 'My reports' : 'Open outbox'}</ButtonLink>
          <ButtonLink to="/app/emergency-info" variant="secondary">
            What to do now
          </ButtonLink>
        </div>
      </div>
    );
  }

  if (!incident) return <Navigate to="/app/reports" replace />;
  return <SentResult incident={incident} headingRef={ref} />;
}

function SentResult({ incident, headingRef }: { incident: Incident; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const orgLookup = useOrgLookup();
  const branches = useStore((s) => s.branches);
  const categories = useStore((s) => s.categories);
  const addInfo = useStore((s) => s.addReportInfo);
  const [more, setMore] = useState('');
  const [added, setAdded] = useState(0);
  const cat = categories.find((c) => c.id === incident.category);
  const received = incident.status !== 'submitted';
  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-bold tracking-[0.08em] text-success uppercase">Submitted</p>
      <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-[28px] font-semibold tracking-tight outline-none">
        Report {incident.ref} submitted
      </h1>
      <p className="mt-3 leading-7 text-charcoal">
        Your report is in the system. {received ? 'An organisation has opened it.' : 'It has not been opened by an organisation yet; this page updates when it is.'} This is a demonstration: no real emergency service was contacted.
      </p>
      <Ladder
        steps={[
          { label: 'Saved on this device', done: true },
          { label: 'Submitted to Alert Bridge', done: true, note: formatDateTime(incident.submittedAt) },
          { label: 'Received by an organisation', done: received, note: received ? STATUS_LABELS[incident.status] : 'Waiting for an organisation to open it' },
        ]}
      />
      <dl className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
        <Item label="Reference" value={<span className="font-mono">{incident.ref}</span>} />
        <Item label="Type" value={cat?.name} />
        <Item label="Location" value={[incident.location.landmark, incident.location.town, incident.location.region].filter(Boolean).join(', ')} />
        <Item label="Status" value={STATUS_LABELS[incident.status]} />
      </dl>
      {incident.routing && incident.routing.length > 0 && (
        <div className="mt-8">
          <h2 className="text-[15px] font-semibold">Routed to (simulated)</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {incident.routing.map((r) => (
              <li key={r.orgId} className="py-3 text-sm">
                <p className="font-medium">{orgLookup(r.orgId)?.name}</p>
                <p className="text-[13px] text-muted">{pathLabel(branches, r.branchId) || 'Organisation level'}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Routing is simulated. Organisations are fictional demo records and are not affiliated with any real service.</p>
        </div>
      )}

      <div className="mt-8 rounded-2xl bg-wash px-4 py-4">
        <TextArea label="Add more information to this report" rows={3} value={more} onChange={(e) => setMore(e.target.value)} placeholder="For example: the fire has spread to the next shop" />
        <div className="mt-3 flex items-center gap-3">
          <Button
            size="sm"
            disabled={more.trim().length < 3}
            onClick={() => {
              addInfo(incident.id, more.trim());
              setMore('');
              setAdded((n) => n + 1);
              toast.success('Added to your report', `${incident.ref} was updated. Responders see it in the timeline.`);
            }}
          >
            Add to report
          </Button>
          {added > 0 && <span className="text-[13px] text-success">{added === 1 ? 'Update added' : `${added} updates added`}</span>}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <ButtonLink to={`/app/reports/${incident.id}`}>Track this report</ButtonLink>
        <ButtonLink to="/app/emergency-info" variant="secondary">
          What to do now
        </ButtonLink>
      </div>
    </div>
  );
}

function Ladder({ steps }: { steps: { label: string; done: boolean; note?: string }[] }) {
  return (
    <ol className="mt-6 space-y-0" aria-label="Report progress">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
          {i < steps.length - 1 && <span className={cn('absolute top-6 left-[11px] h-[calc(100%-24px)] w-0.5', s.done && steps[i + 1].done ? 'bg-success' : 'bg-line')} aria-hidden />}
          <span className={cn('relative grid size-6 shrink-0 place-items-center rounded-full border-2', s.done ? 'border-success bg-success text-white' : 'border-line bg-white')}>{s.done && <Check className="size-3.5" aria-hidden />}</span>
          <div>
            <p className={cn('text-sm', s.done ? 'font-semibold text-ink' : 'font-medium text-muted')}>
              {s.label}
              <span className="sr-only">{s.done ? ' (done)' : ' (not yet)'}</span>
            </p>
            {s.note && <p className="text-[13px] text-muted">{s.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink">{value || '—'}</dd>
    </div>
  );
}
