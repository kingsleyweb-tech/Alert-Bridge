import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CloudOff,
  Crosshair,
  FileVideo,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { CategoryConfig, CategoryId, Evidence, Incident, ReportForm, Severity } from '@/types';
import { emptyReportForm, useStore } from '@/store/useStore';
import { useOrgLookup } from '@/hooks/useScope';
import { REGION_CENTERS, REGION_NAMES, REGIONS, TOWNS, isInsideGhana, nearestTown } from '@/data/ghana';
import { routeIncident } from '@/services/routing';
import { cn, formatBytes, formatDateTime, SEVERITY_LABELS, toLocalInput, uid } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { CATEGORY_ICONS, SeverityIndicator } from '@/components/ui/Badges';
import { DetailList, Notice, PageHeader } from '@/components/ui/Misc';
import { ConfirmDialog } from '@/components/ui/Overlay';
import { MapPicker } from '@/components/map/MapPicker';
import { toast } from '@/store/toast';

const STEPS = ['Category', 'Details', 'Location', 'Evidence', 'Review'] as const;

/** Session-only previews for videos (object URLs are never persisted). */
const sessionPreviews = new Map<string, string>();

interface Upload {
  id: string;
  progress: number;
}

type Errors = Record<string, string>;

function validate(step: number, f: ReportForm): Errors {
  const e: Errors = {};
  if (step === 0 && !f.category) e.category = 'Choose the type of emergency.';
  if (step === 1) {
    if (f.title.trim().length < 5) e.title = 'Give a short title of at least 5 characters.';
    if (f.description.trim().length < 20) e.description = 'Describe what is happening in at least 20 characters.';
    if (!f.severity) e.severity = 'Choose how serious it is.';
    if (f.occurredAt && Date.parse(f.occurredAt) > Date.now() + 60000) e.occurredAt = 'The time cannot be in the future.';
    if (f.peopleAffected && (!/^\d+$/.test(f.peopleAffected) || Number(f.peopleAffected) > 100000)) e.peopleAffected = 'Enter a whole number.';
  }
  if (step === 2) {
    if (!f.location.region) e.region = 'Choose a region.';
    if (!f.location.district) e.district = 'Choose a district.';
    if (!f.location.town.trim() && !f.location.landmark.trim()) e.town = 'Enter a town or area, or a nearby landmark.';
  }
  return e;
}

export async function makeThumbnail(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const max = 640;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ReportWizard() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const drafts = useStore((s) => s.drafts);
  const saveDraft = useStore((s) => s.saveDraft);
  const deleteDraft = useStore((s) => s.deleteDraft);
  const submitReport = useStore((s) => s.submitReport);
  const queueReport = useStore((s) => s.queueReport);
  const offline = useStore((s) => s.session.offline);
  const categories = useStore((s) => s.categories);
  const draftParam = params.get('draft');
  const initialDraft = draftParam ? drafts.find((d) => d.id === draftParam) : undefined;
  const presetCategory = params.get('category') as CategoryId | null;

  const [draftId, setDraftId] = useState<string | undefined>(initialDraft?.id);
  const [form, setForm] = useState<ReportForm>(() => {
    if (initialDraft) return structuredClone(initialDraft.form);
    const f = emptyReportForm();
    if (presetCategory && categories.some((c) => c.id === presetCategory && c.active)) f.category = presetCategory;
    return f;
  });
  const [step, setStep] = useState(initialDraft?.step ?? (form.category ? 1 : 0));
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<{ kind: 'sent'; incident: Incident } | { kind: 'queued'; id: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ack, setAck] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const initialSnapshot = useRef(JSON.stringify(form));
  const dirty = JSON.stringify(form) !== initialSnapshot.current;

  // Keep the latest state for the auto-save on leave.
  const latest = useRef({ form, step, draftId, dirty, result });
  latest.current = { form, step, draftId, dirty, result };
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (latest.current.dirty && !latest.current.result) e.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      const l = latest.current;
      if (l.dirty && !l.result) {
        useStore.getState().saveDraft({ id: l.draftId, form: l.form, step: l.step });
        toast.info('Draft saved automatically', 'Continue it any time from Drafts & Outbox.');
      }
    };
  }, []);

  useEffect(() => {
    headingRef.current?.focus();
  }, [step, result]);

  const category = categories.find((c) => c.id === form.category);
  const update = (patch: Partial<ReportForm>) => setForm((f) => ({ ...f, ...patch }));
  const updateLoc = (patch: Partial<ReportForm['location']>) => setForm((f) => ({ ...f, location: { ...f.location, ...patch } }));

  const go = (next: number) => {
    if (next > step) {
      for (let s = step; s < next; s++) {
        const e = validate(s, form);
        if (Object.keys(e).length) {
          setErrors(e);
          setStep(s);
          toast.warning('Please check the highlighted fields');
          return;
        }
      }
    }
    setErrors({});
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const doSaveDraft = () => {
    const id = saveDraft({ id: draftId, form, step });
    setDraftId(id);
    initialSnapshot.current = JSON.stringify(form);
    if (!draftParam) setParams({ draft: id }, { replace: true });
    toast.success('Draft saved', offline ? 'Saved on this device. You are offline.' : 'Saved on this device.');
  };

  const finalForm = (): ReportForm => {
    const f = structuredClone(form);
    if (f.location.lat == null || f.location.lng == null) {
      const town = TOWNS.find((t) => t.name.toLowerCase() === f.location.town.trim().toLowerCase());
      const c = town ? [town.lat, town.lng] : REGION_CENTERS[f.location.region] ?? [5.6, -0.19];
      f.location.lat = c[0];
      f.location.lng = c[1];
      f.details = { ...f.details, location_accuracy: town ? 'Approximate (town centre)' : 'Approximate (region centre)' };
    } else {
      f.details = { ...f.details, location_accuracy: f.details.location_accuracy ?? 'Pin or device location' };
    }
    if (!f.occurredAt) f.occurredAt = toLocalInput(new Date());
    return f;
  };

  const submit = async () => {
    for (let s = 0; s < 3; s++) {
      const e = validate(s, form);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    if (!ack) {
      setErrors({ ack: 'Please confirm you understand this is a demonstration.' });
      return;
    }
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 900));
    const f = finalForm();
    if (offline) {
      const id = queueReport(f, draftId);
      setResult({ kind: 'queued', id });
      toast.warning('Saved to outbox, not yet sent', 'It will be submitted when you are back online.');
    } else {
      const inc = submitReport(f);
      if (draftId) deleteDraft(draftId);
      setResult({ kind: 'sent', incident: inc });
      toast.success(`Report ${inc.ref} submitted`, 'Demonstration only: no emergency service was contacted.');
    }
    setSubmitting(false);
  };

  if (result) return <ResultScreen result={result} onAnother={() => navigate(0)} />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Report an emergency"
        description="Five short steps. Your progress is kept as a draft if you leave."
        actions={
          <>
            <Button variant="ghost" size="sm" icon={<Save className="size-4" />} onClick={doSaveDraft} disabled={!form.category}>
              Save draft
            </Button>
            {dirty && (
              <Button variant="ghost" size="sm" icon={<X className="size-4" />} onClick={() => setConfirmDiscard(true)}>
                Discard
              </Button>
            )}
          </>
        }
      />

      {offline && (
        <Notice tone="warning" icon={CloudOff} title="You are offline" className="mb-6">
          You can complete this report. When you submit, it will be saved to your outbox on this device and will <strong>not</strong> reach anyone until you reconnect.
        </Notice>
      )}

      <Stepper step={step} onStep={go} />

      <section aria-labelledby="step-heading" className="mt-8 animate-fade-up" key={step}>
        <h2 id="step-heading" ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
          <span className="mr-2 font-mono text-sm text-muted">Step {step + 1} of 5</span>
          {['What kind of emergency is it?', 'Tell us what is happening', 'Where is it?', 'Add photos or video (optional)', 'Review and submit'][step]}
        </h2>
        <div className="mt-6">
          {step === 0 && <CategoryStep categories={categories} value={form.category} onChange={(c) => { update({ category: c, details: {} }); setErrors({}); }} error={errors.category} />}
          {step === 1 && category && <DetailsStep form={form} category={category} update={update} errors={errors} />}
          {step === 2 && <LocationStep form={form} updateLoc={updateLoc} errors={errors} />}
          {step === 3 && <EvidenceStep form={form} update={update} />}
          {step === 4 && category && <ReviewStep form={form} category={category} onEdit={(s) => go(s)} ack={ack} setAck={setAck} error={errors.ack} />}
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
        <Button variant="secondary" icon={<ArrowLeft className="size-4" />} onClick={() => go(step - 1)} disabled={step === 0}>
          Back
        </Button>
        {step < 4 ? (
          <Button iconRight={<ArrowRight className="size-4" />} onClick={() => go(step + 1)}>
            {step === 3 ? 'Review report' : 'Continue'}
          </Button>
        ) : (
          <Button variant="emergency" loading={submitting} onClick={submit} icon={offline ? <CloudOff className="size-4" /> : <Check className="size-4" />}>
            {offline ? 'Save to outbox' : 'Submit report'}
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        tone="danger"
        title="Discard this report?"
        body={draftId ? 'Your changes and the saved draft will be deleted.' : 'Everything you have entered will be lost.'}
        confirmLabel="Discard report"
        onConfirm={() => {
          if (draftId) deleteDraft(draftId);
          latest.current.dirty = false;
          initialSnapshot.current = JSON.stringify(form);
          setConfirmDiscard(false);
          toast.info('Report discarded');
          navigate('/app');
        }}
      />
    </div>
  );
}

function Stepper({ step, onStep }: { step: number; onStep: (s: number) => void }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 flex-col gap-2">
          <button
            type="button"
            onClick={() => onStep(i)}
            disabled={i > step + 1}
            aria-current={i === step ? 'step' : undefined}
            className="group flex flex-col gap-2 text-left disabled:cursor-not-allowed"
          >
            <span className={cn('h-1 rounded-full transition-colors', i < step ? 'bg-brand-600' : i === step ? 'bg-ink' : 'bg-line')} />
            <span className={cn('hidden text-[13px] sm:block', i === step ? 'font-semibold text-ink' : i < step ? 'text-brand-700' : 'text-muted')}>
              {i < step && <Check className="mr-1 inline size-3.5" aria-hidden />}
              {s}
              {i < step && <span className="sr-only"> (complete)</span>}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function CategoryStep({ categories, value, onChange, error }: { categories: CategoryConfig[]; value: string; onChange: (c: CategoryId) => void; error?: string }) {
  const selected = categories.find((c) => c.id === value);
  return (
    <div>
      <div role="radiogroup" aria-label="Emergency category" aria-invalid={!!error || undefined} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {categories
          .filter((c) => c.active)
          .map((c) => {
            const Icon = CATEGORY_ICONS[c.id] ?? CATEGORY_ICONS.other;
            const on = value === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange(c.id)}
                className={cn('flex items-start gap-3.5 rounded-sm border px-4 py-3.5 text-left transition-colors', on ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-line-strong hover:border-ink')}
              >
                <Icon className={cn('mt-0.5 size-6 shrink-0', on ? 'text-brand-700' : 'text-ink')} aria-hidden />
                <span>
                  <span className="block font-semibold">{c.name}</span>
                  <span className="block text-[13px] leading-5 text-muted">{c.short}</span>
                </span>
              </button>
            );
          })}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[13px] font-medium text-critical">
          {error}
        </p>
      )}
      {selected && (
        <div className="mt-8 animate-fade-in border-l-2 border-warning-strong pl-4">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4 text-warning" aria-hidden /> Stay safe: {selected.name.toLowerCase()}
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-charcoal">
            {selected.guidance.slice(0, 4).map((g) => (
              <li key={g}>• {g}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const SEV_HELP: Record<Severity, string> = {
  critical: 'Life-threatening, or many people at immediate risk.',
  high: 'Serious injury or damage likely without quick help.',
  moderate: 'Needs a response but no immediate danger to life.',
  low: 'Minor, or the danger has passed.',
};

function DetailsStep({ form, category, update, errors }: { form: ReportForm; category: CategoryConfig; update: (p: Partial<ReportForm>) => void; errors: Errors }) {
  return (
    <div className="space-y-6">
      <TextInput label="Short title" required maxLength={90} value={form.title} onChange={(e) => update({ title: e.target.value })} error={errors.title} placeholder={`E.g. ${category.id === 'fire' ? 'Shop on fire near the lorry station' : category.id === 'road_accident' ? 'Two cars collided at the junction' : 'Describe it in a few words'}`} />
      <TextArea
        label="What is happening?"
        required
        rows={5}
        maxLength={2000}
        value={form.description}
        onChange={(e) => update({ description: e.target.value })}
        error={errors.description}
        hint={`${form.description.trim().length} characters · include what you can see, any injuries and any hazards`}
      />
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-charcoal">
          How serious is it? <span className="text-critical" aria-hidden>*</span>
        </legend>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Severity">
          {(['critical', 'high', 'moderate', 'low'] as Severity[]).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={form.severity === s}
              onClick={() => update({ severity: s })}
              className={cn('rounded-sm border px-4 py-3 text-left', form.severity === s ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-line-strong hover:border-ink')}
            >
              <SeverityIndicator severity={s} />
              <span className="mt-1 block text-[13px] text-muted">{SEV_HELP[s]}</span>
            </button>
          ))}
        </div>
        {errors.severity && (
          <p role="alert" className="mt-2 text-[13px] font-medium text-critical">
            {errors.severity}
          </p>
        )}
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="When did it happen?" type="datetime-local" max={toLocalInput(new Date())} value={form.occurredAt} onChange={(e) => update({ occurredAt: e.target.value })} error={errors.occurredAt} hint="Leave blank for “just now”." />
        <TextInput label="People affected (estimate)" inputMode="numeric" value={form.peopleAffected} onChange={(e) => update({ peopleAffected: e.target.value.replace(/[^\d]/g, '') })} error={errors.peopleAffected} />
      </div>
      {category.fields.length > 0 && (
        <fieldset className="border-t border-line pt-6">
          <legend className="mb-4 text-[15px] font-semibold">About this {category.name.toLowerCase()}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {category.fields.map((fd) => {
              const value = form.details[fd.key] ?? '';
              const set = (v: string) => update({ details: { ...form.details, [fd.key]: v } });
              if (fd.type === 'select' || fd.type === 'yesno')
                return <SelectInput key={fd.key} label={fd.label} value={value} onChange={(e) => set(e.target.value)} placeholder="Choose (optional)" options={fd.type === 'yesno' ? ['Yes', 'No', 'Not sure'] : fd.options ?? []} />;
              return <TextInput key={fd.key} label={fd.label} type={fd.type === 'number' ? 'number' : 'text'} min={0} value={value} placeholder={fd.placeholder} onChange={(e) => set(e.target.value)} />;
            })}
          </div>
        </fieldset>
      )}
      <TextArea label="Anything else responders should know? (optional)" rows={3} value={form.extraInfo} onChange={(e) => update({ extraInfo: e.target.value })} />
    </div>
  );
}

type GeoState = { kind: 'idle' } | { kind: 'locating' } | { kind: 'ok'; accuracy: number } | { kind: 'error'; message: string };

function LocationStep({ form, updateLoc, errors }: { form: ReportForm; updateLoc: (p: Partial<ReportForm['location']>) => void; errors: Errors }) {
  const [geo, setGeo] = useState<GeoState>({ kind: 'idle' });
  const loc = form.location;
  const regionTowns = useMemo(() => TOWNS.filter((t) => t.region === loc.region), [loc.region]);
  const landmarks = TOWNS.find((t) => t.name === loc.town)?.landmarks ?? [];
  const outside = loc.lat != null && loc.lng != null && !isInsideGhana(loc.lat, loc.lng);

  const applyCoords = (lat: number, lng: number) => {
    const patch: Partial<ReportForm['location']> = { lat, lng };
    if (isInsideGhana(lat, lng)) {
      const t = nearestTown(lat, lng);
      if (!loc.region) patch.region = t.region;
      if (!loc.district || (patch.region && patch.region !== loc.region)) patch.district = t.district;
      if (!loc.town) patch.town = t.name;
    }
    updateLoc(patch);
  };

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo({ kind: 'error', message: 'Your browser does not support location. Enter the location manually or place a pin.' });
      return;
    }
    setGeo({ kind: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        applyCoords(pos.coords.latitude, pos.coords.longitude);
        setGeo({ kind: 'ok', accuracy: Math.round(pos.coords.accuracy) });
      },
      (err) => {
        const message =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. No location was recorded. You can enter it manually or place a pin on the map.'
            : err.code === err.TIMEOUT
              ? 'Finding your location took too long. Try again, or enter it manually.'
              : 'Your location could not be determined. Enter it manually or place a pin.';
        setGeo({ kind: 'error', message });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" icon={geo.kind === 'locating' ? <Loader2 className="size-4 animate-spin" /> : <Crosshair className="size-4" />} onClick={locate} disabled={geo.kind === 'locating'}>
          {geo.kind === 'locating' ? 'Finding your location…' : 'Use my current location'}
        </Button>
        {geo.kind === 'ok' && (
          <p className="flex items-center gap-1.5 text-sm text-success" role="status">
            <CheckCircle2 className="size-4" aria-hidden /> Location found (accuracy about {geo.accuracy} m)
          </p>
        )}
      </div>
      {geo.kind === 'error' && (
        <Notice tone="warning" title="Location not available">
          {geo.message}
        </Notice>
      )}
      {outside && (
        <Notice tone="warning" title="This point is outside Ghana">
          The demonstration covers Ghana only. Place the pin inside Ghana or enter the location manually.
        </Notice>
      )}

      <div>
        <p className="mb-2 text-sm font-medium text-charcoal">Place a pin on the map (click or tap; drag to adjust)</p>
        <MapPicker lat={loc.lat} lng={loc.lng} onPick={(lat, lng) => applyCoords(lat, lng)} />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5" aria-hidden />
            {loc.lat != null && loc.lng != null ? `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}` : 'No pin placed. The town or region centre will be used as an approximate location.'}
          </span>
          {loc.lat != null && (
            <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => updateLoc({ lat: null, lng: null })}>
              Clear pin
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectInput label="Region" required value={loc.region} onChange={(e) => updateLoc({ region: e.target.value, district: '' })} error={errors.region} placeholder="Choose a region" options={REGION_NAMES} />
        <SelectInput label="District" required disabled={!loc.region} value={loc.district} onChange={(e) => updateLoc({ district: e.target.value })} error={errors.district} placeholder={loc.region ? 'Choose a district' : 'Choose a region first'} options={REGIONS[loc.region] ?? []} />
        <div>
          <TextInput label="Town or area" list="towns" value={loc.town} onChange={(e) => updateLoc({ town: e.target.value })} error={errors.town} placeholder="E.g. Madina" />
          <datalist id="towns">
            {regionTowns.map((t) => (
              <option key={t.name} value={t.name} />
            ))}
          </datalist>
        </div>
        <div>
          <TextInput label="Nearest landmark" list="landmarks" value={loc.landmark} onChange={(e) => updateLoc({ landmark: e.target.value })} placeholder="E.g. Madina Zongo Junction" hint="A junction, school, church, mosque or market." />
          <datalist id="landmarks">
            {landmarks.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </div>
      </div>
    </div>
  );
}

function EvidenceStep({ form, update }: { form: ReportForm; update: (p: Partial<ReportForm>) => void }) {
  const { maxEvidenceMb, maxEvidenceFiles } = useStore((s) => s.systemSettings);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const formRef = useRef(form);
  formRef.current = form;

  const addFiles = async (files: FileList | File[]) => {
    const list = [...files];
    const warn: string[] = [];
    const room = maxEvidenceFiles - formRef.current.evidence.length;
    if (list.length > room) warn.push(`Only ${maxEvidenceFiles} files can be attached. ${list.length - Math.max(room, 0)} file(s) were skipped.`);
    const accepted: File[] = [];
    for (const file of list.slice(0, Math.max(room, 0))) {
      const isImg = file.type.startsWith('image/');
      const isVid = file.type.startsWith('video/');
      if (!isImg && !isVid) {
        warn.push(`${file.name}: only photos and videos can be attached.`);
        continue;
      }
      if (file.size > maxEvidenceMb * 1024 * 1024) {
        warn.push(`${file.name} is ${formatBytes(file.size)}, which is over the ${maxEvidenceMb} MB limit.`);
        continue;
      }
      if (file.size > maxEvidenceMb * 0.6 * 1024 * 1024) warn.push(`${file.name} is large (${formatBytes(file.size)}) and may be slow to send on a weak connection.`);
      accepted.push(file);
    }
    setWarnings(warn);
    for (const file of accepted) {
      const id = uid('ev');
      const isImg = file.type.startsWith('image/');
      setUploads((u) => [...u, { id, progress: 0 }]);
      let src: string | undefined;
      try {
        if (isImg) src = await makeThumbnail(file);
        else sessionPreviews.set(id, URL.createObjectURL(file));
      } catch {
        setUploads((u) => u.filter((x) => x.id !== id));
        setWarnings((w) => [...w, `${file.name} could not be read.`]);
        continue;
      }
      // Simulated "processing" progress; files never leave the browser.
      for (let p = 20; p <= 100; p += 20) {
        await new Promise((r) => setTimeout(r, 120));
        setUploads((u) => u.map((x) => (x.id === id ? { ...x, progress: p } : x)));
      }
      const ev: Evidence = { id, kind: isImg ? 'image' : 'video', name: file.name, size: file.size, src, sessionOnly: !isImg || undefined };
      update({ evidence: [...formRef.current.evidence, ev] });
      setUploads((u) => u.filter((x) => x.id !== id));
    }
  };

  const remove = (id: string) => {
    const url = sessionPreviews.get(id);
    if (url) URL.revokeObjectURL(url);
    sessionPreviews.delete(id);
    update({ evidence: form.evidence.filter((e) => e.id !== id) });
    toast.info('Attachment removed');
  };

  return (
    <div className="space-y-5">
      <Notice tone="info">Files stay on your device in this demonstration. Nothing is uploaded. Photos are kept as small previews; videos can be previewed only during this session.</Notice>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void addFiles(e.dataTransfer.files);
        }}
        className={cn('flex flex-col items-center rounded-md border-2 border-dashed px-6 py-10 text-center transition-colors', drag ? 'border-brand-600 bg-brand-50' : 'border-line-strong')}
      >
        <Upload className="size-8 text-muted" aria-hidden />
        <p className="mt-3 font-semibold">Drag photos or videos here</p>
        <p className="mt-1 text-sm text-muted">
          Up to {maxEvidenceFiles} files, {maxEvidenceMb} MB each · JPG, PNG, HEIC, MP4, MOV
        </p>
        <Button variant="secondary" className="mt-4" icon={<ImagePlus className="size-4" />} onClick={() => input.current?.click()} disabled={form.evidence.length >= maxEvidenceFiles}>
          Choose files
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/*,video/*"
          multiple
          className="sr-only"
          aria-label="Choose photos or videos"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {warnings.length > 0 && (
        <Notice tone="warning" title="Some files need attention">
          <ul className="list-disc pl-4">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Notice>
      )}
      {(form.evidence.length > 0 || uploads.length > 0) && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {form.evidence.map((e) => {
            const video = sessionPreviews.get(e.id);
            return (
              <li key={e.id} className="group relative overflow-hidden rounded-sm bg-canvas">
                {e.kind === 'image' && e.src ? (
                  <img src={e.src} alt={`Attachment preview: ${e.name}`} className="aspect-[4/3] w-full object-cover" />
                ) : video ? (
                  <video src={video} className="aspect-[4/3] w-full bg-ink object-cover" controls muted aria-label={`Video preview: ${e.name}`} />
                ) : (
                  <div className="grid aspect-[4/3] place-items-center text-muted">
                    <FileVideo className="size-8" aria-hidden />
                  </div>
                )}
                <div className="flex items-center gap-2 px-2 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-xs">
                    {e.name}
                    <span className="block text-muted">{formatBytes(e.size)}</span>
                  </span>
                  <button type="button" onClick={() => remove(e.id)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-white hover:text-critical" aria-label={`Remove ${e.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
          {uploads.map((u) => (
            <li key={u.id} className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-sm bg-canvas px-4" aria-live="polite">
              <Loader2 className="size-6 animate-spin text-brand-600" aria-hidden />
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={u.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Processing attachment">
                <div className="h-full bg-brand-600 transition-[width]" style={{ width: `${u.progress}%` }} />
              </div>
              <span className="text-xs text-muted">Processing… {u.progress}%</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-[13px] text-muted">
        {form.evidence.length} of {maxEvidenceFiles} attached. Never put yourself at risk to take photos.
      </p>
    </div>
  );
}

function ReviewStep({ form, category, onEdit, ack, setAck, error }: { form: ReportForm; category: CategoryConfig; onEdit: (s: number) => void; ack: boolean; setAck: (v: boolean) => void; error?: string }) {
  const organisations = useStore((s) => s.organisations);
  const categories = useStore((s) => s.categories);
  const orgLookup = useOrgLookup();
  const routed = routeIncident(category.id, form.location.region, organisations, categories);
  const offline = useStore((s) => s.session.offline);
  const Block = ({ title, s, children }: { title: string; s: number; children: React.ReactNode }) => (
    <div className="border-b border-line pb-6">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{title}</h3>
        <button type="button" onClick={() => onEdit(s)} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
          <Pencil className="size-3.5" aria-hidden /> Edit <span className="sr-only">{title}</span>
        </button>
      </div>
      {children}
    </div>
  );
  return (
    <div className="space-y-6">
      <Block title="Category" s={0}>
        <p>{category.name}</p>
      </Block>
      <Block title="Details" s={1}>
        <p className="font-medium">{form.title}</p>
        <p className="mt-1 text-sm leading-6 whitespace-pre-line text-charcoal">{form.description}</p>
        <DetailList
          className="mt-4"
          items={[
            { label: 'Severity', value: form.severity ? <SeverityIndicator severity={form.severity} /> : '—' },
            { label: 'When', value: form.occurredAt ? formatDateTime(new Date(form.occurredAt).toISOString()) : 'Just now' },
            { label: 'People affected', value: form.peopleAffected || 'Not stated' },
            ...category.fields.filter((f) => form.details[f.key]).map((f) => ({ label: f.label, value: form.details[f.key] })),
          ]}
        />
      </Block>
      <Block title="Location" s={2}>
        <p>{[form.location.landmark, form.location.town, form.location.district, form.location.region].filter(Boolean).join(', ')}</p>
        <p className="mt-1 text-[13px] text-muted">{form.location.lat != null ? `GPS ${form.location.lat.toFixed(5)}, ${form.location.lng!.toFixed(5)}` : 'No pin: the approximate town or region centre will be used.'}</p>
      </Block>
      <Block title="Evidence" s={3}>
        {form.evidence.length === 0 ? (
          <p className="text-sm text-muted">No attachments.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {form.evidence.map((e) => (
              <li key={e.id}>{e.src ? <img src={e.src} alt={e.name} className="size-16 rounded-xs object-cover" /> : <span className="grid size-16 place-items-center rounded-xs bg-canvas"><FileVideo className="size-5 text-muted" aria-label={e.name} /></span>}</li>
            ))}
          </ul>
        )}
      </Block>
      <div>
        <h3 className="font-semibold">Who will receive this report (demonstration routing)</h3>
        <p className="mt-1 text-sm text-charcoal">{routed.orgIds.map((o) => orgLookup(o)?.name).filter(Boolean).join(', ') || 'Platform administrators (no matching organisation)'}</p>
        <p className="mt-1 text-[13px] text-muted">No real service will be contacted.{offline && ' You are offline, so this report will be queued until you reconnect.'}</p>
      </div>
      <div>
        <Checkbox checked={ack} onChange={(e) => setAck(e.target.checked)} label="I understand Alert Bridge is a demonstration and this report will not reach any emergency service." />
        {error && (
          <p role="alert" className="mt-1.5 text-[13px] font-medium text-critical">
            {error}
          </p>
        )}
      </div>
      <p className="text-[13px] text-muted">Severity chosen: {form.severity ? SEVERITY_LABELS[form.severity] : '—'}</p>
    </div>
  );
}

function ResultScreen({ result, onAnother }: { result: { kind: 'sent'; incident: Incident } | { kind: 'queued'; id: string }; onAnother: () => void }) {
  const orgLookup = useOrgLookup();
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  if (result.kind === 'queued')
    return (
      <div className="mx-auto max-w-2xl animate-fade-up py-6">
        <CloudOff className="size-12 text-warning" aria-hidden />
        <h1 ref={ref} tabIndex={-1} className="mt-5 text-3xl font-semibold tracking-tight outline-none">
          Saved to your outbox, not yet sent
        </h1>
        <p className="mt-3 text-lg leading-8 text-charcoal">You are offline. Your report is stored on this device and has <strong>not</strong> been delivered to anyone. It will be submitted automatically when you reconnect, and you can retry from your outbox.</p>
        <Notice tone="warning" className="mt-6">
          If this is a real emergency, do not wait. Contact your local emergency services directly.
        </Notice>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink to="/app/drafts" variant="dark">
            Open outbox
          </ButtonLink>
          <ButtonLink to="/app" variant="secondary">
            Back to dashboard
          </ButtonLink>
        </div>
      </div>
    );
  const inc = result.incident;
  return (
    <div className="mx-auto max-w-2xl animate-fade-up py-6">
      <CheckCircle2 className="size-12 text-success" aria-hidden />
      <h1 ref={ref} tabIndex={-1} className="mt-5 text-3xl font-semibold tracking-tight outline-none">
        Report submitted
      </h1>
      <p className="mt-2 text-muted">Your reference number</p>
      <p className="mt-1 font-mono text-3xl font-semibold tracking-wide text-ink">{inc.ref}</p>
      <Notice tone="warning" title="Demonstration only" className="mt-6">
        This report was saved in your browser. <strong>No emergency service has been contacted.</strong> In a real emergency, contact your local emergency services directly.
      </Notice>
      <div className="mt-6">
        <p className="text-sm font-semibold">Routed in the demo to</p>
        <ul className="mt-2 space-y-1 text-charcoal">
          {inc.orgIds.map((o) => (
            <li key={o}>
              {orgLookup(o)?.name} {o === inc.leadOrgId && <span className="text-xs text-muted">(lead)</span>}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-muted">Switch to the Emergency Personnel role to see it arrive in the incident inbox.</p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink to={`/app/reports/${inc.id}`} variant="dark" iconRight={<ArrowRight className="size-4" />}>
          Track this report
        </ButtonLink>
        <Button variant="secondary" onClick={onAnother}>
          Report another emergency
        </Button>
        <Link to="/app" className="inline-flex h-11 items-center px-2 text-sm font-semibold text-brand-700 hover:underline">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
