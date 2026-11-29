import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Clock } from 'lucide-react';
import type { OrgRoleKey } from '@/types';
import { useStore } from '@/store/useStore';
import { ORG_ROLE_LABELS } from '@/config/roles';
import { childrenOf, levelsFor, pathLabel } from '@/services/hierarchy';
import { cn, ORG_TYPE_LABELS } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Misc';
import { GH_PHONE_RE } from '@/components/views/ProfileSettings';
import { AuthLayout } from '@/pages/auth/Auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REQUESTABLE: OrgRoleKey[] = ['personnel', 'senior', 'incident_manager', 'read_only', 'org_admin'];
const STEPS = ['Organisation', 'Branch', 'Your details', 'Submitted'];

/**
 * Staff account request. Creates a pending record only: nobody gets access until an
 * administrator above the chosen branch approves it. Simulated; a backend must verify identity.
 */
export default function RequestAccess() {
  const orgs = useStore((s) => s.organisations);
  const branches = useStore((s) => s.branches);
  const requestAccount = useStore((s) => s.requestAccount);
  const [step, setStep] = useState(0);
  const [orgId, setOrgId] = useState('');
  const [trail, setTrail] = useState<string[]>([]);
  const [f, setF] = useState({ name: '', staffId: '', email: '', phone: '', rank: '', requestedRole: 'personnel' as OrgRoleKey, note: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const approved = useMemo(() => orgs.filter((o) => o.status === 'approved').sort((a, b) => a.name.localeCompare(b.name)), [orgs]);
  const org = orgs.find((o) => o.id === orgId);
  const levels = levelsFor(org);
  const current = trail[trail.length - 1] ?? null;
  const options = org ? childrenOf(branches, current, org.id).filter((b) => b.status === 'active').sort((a, b) => a.name.localeCompare(b.name)) : [];
  const chosen = branches.find((b) => b.id === current);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 3) er.name = 'Enter your full name.';
    if (f.staffId.trim().length < 3) er.staffId = 'Enter your staff or service number.';
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter your official email address.';
    if (!GH_PHONE_RE.test(f.phone.trim())) er.phone = 'Enter a Ghana phone number, for example 024 000 0000.';
    if (f.rank.trim().length < 2) er.rank = 'Enter your rank or job title.';
    setErrors(er);
    if (Object.keys(er).length || !org || !current) return;
    requestAccount({ ...f, orgId: org.id, branchId: current });
    setStep(3);
  };

  return (
    <AuthLayout title="Request staff access" subtitle="For responders and staff of a registered organisation. Your request goes to the administrator above your branch.">
      <ol className="mb-8 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className={cn('flex items-center gap-2', i === step ? 'font-semibold text-ink' : i < step ? 'text-brand-700' : 'text-subtle')} aria-current={i === step ? 'step' : undefined}>
            {i > 0 && <span className="text-subtle">/</span>}
            {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-5">
          <SelectInput
            label="Organisation"
            required
            value={orgId}
            onChange={(e) => {
              setOrgId(e.target.value);
              setTrail([]);
            }}
            placeholder="Choose your organisation"
            options={approved.map((o) => ({ value: o.id, label: `${o.name} (${ORG_TYPE_LABELS[o.type]})` }))}
          />
          <Button className="w-full" disabled={!org} onClick={() => setStep(1)}>
            Continue
          </Button>
        </div>
      )}

      {step === 1 && org && (
        <div>
          <p className="text-sm font-medium">{org.name}</p>
          {chosen ? (
            <p className="mt-1 text-[13px] text-charcoal">
              Selected: <span className="font-semibold">{pathLabel(branches, chosen.id)}</span>
            </p>
          ) : (
            <p className="mt-1 text-[13px] text-muted">Choose the {levels[0].toLowerCase()} you belong to, then go down to your own station or office.</p>
          )}
          {options.length > 0 && (
            <>
              <p className="mt-5 mb-2 text-[13px] font-semibold text-muted">{chosen ? `Or choose a ${levels[chosen.level + 1]?.toLowerCase() ?? 'branch'} under it` : levels[0]}</p>
              <ul className="divide-y divide-line rounded-2xl border border-line">
                {options.map((b) => (
                  <li key={b.id}>
                    <button type="button" onClick={() => setTrail([...trail, b.id])} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-mist">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{b.name}</span>
                        <span className="block text-xs text-muted">{[b.town, b.region].filter(Boolean).join(', ')}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-6 flex gap-2">
            <Button variant="ghost" onClick={() => (trail.length ? setTrail(trail.slice(0, -1)) : setStep(0))}>
              Back
            </Button>
            <Button className="flex-1" disabled={!chosen} onClick={() => setStep(2)}>
              {chosen ? `This is my ${levels[chosen.level]?.toLowerCase() ?? 'branch'}` : 'Choose a branch'}
            </Button>
          </div>
        </div>
      )}

      {step === 2 && org && chosen && (
        <form onSubmit={submit} noValidate className="space-y-5">
          <p className="rounded-2xl bg-wash px-4 py-3 text-[13px] text-charcoal">
            {org.shortName} · {pathLabel(branches, chosen.id)}
          </p>
          <TextInput label="Full name" required autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Staff ID" required value={f.staffId} onChange={(e) => setF({ ...f, staffId: e.target.value })} error={errors.staffId} />
            <TextInput label="Rank or title" required value={f.rank} onChange={(e) => setF({ ...f, rank: e.target.value })} error={errors.rank} />
          </div>
          <TextInput label="Official email" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
          <TextInput label="Phone" type="tel" required autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} />
          <SelectInput label="Role you are requesting" value={f.requestedRole} onChange={(e) => setF({ ...f, requestedRole: e.target.value as OrgRoleKey })} options={REQUESTABLE.map((r) => ({ value: r, label: ORG_ROLE_LABELS[r] }))} hint="Your administrator decides the final role." />
          <TextArea label="Note for the administrator (optional)" rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button type="submit" className="flex-1">
              Send request
            </Button>
          </div>
        </form>
      )}

      {step === 3 && org && chosen && (
        <div>
          <Notice tone="warning" icon={Clock} title="Pending approval">
            Your request for {pathLabel(branches, chosen.id)} has been recorded. You do not have access yet. An administrator of {org.shortName} will approve it, ask for more information or decline it.
          </Notice>
          <p className="mt-5 text-sm text-charcoal">In this demo you can see the request in the organisation administrator’s <span className="font-semibold">Account Requests</span> page.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/demo" className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-charcoal">
              Open the demo roles
            </Link>
            <Link to="/" className="inline-flex h-11 items-center px-3 text-sm font-semibold text-brand-700 hover:underline">
              Back to home
            </Link>
          </div>
        </div>
      )}

      {step < 3 && (
        <p className="mt-8 text-[13px] text-muted">
          Simulated: no identity checks are made and no email is sent. Real staff verification must happen on a secure backend. Reporting an emergency does not need an account: <Link to="/app/report" className="link">report now</Link>.
        </p>
      )}
    </AuthLayout>
  );
}
