import { useState } from 'react';
import { KeyRound, Save, ShieldCheck } from 'lucide-react';
import type { Preferences } from '@/types';
import { getPreferences, useStore } from '@/store/useStore';
import { useActor, useRole } from '@/hooks/useScope';
import { REGION_NAMES } from '@/data/ghana';
import { ROLES, ORG_ROLE_LABELS } from '@/config/roles';
import { formatDate } from '@/lib/utils';
import { Avatar, DetailList, Notice, Section } from '@/components/ui/Misc';
import { PasswordInput, SelectInput, TextInput, Toggle } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Overlay';
import { DemoTag } from '@/components/ui/Badges';
import { toast } from '@/store/toast';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const GH_PHONE_RE = /^(\+233|0)\s?[235]\d(\s?\d){7}$/;

function useProfileRecord() {
  const actor = useActor();
  const users = useStore((s) => s.users);
  const personnel = useStore((s) => s.personnel);
  const superAdmin = useStore((s) => s.superAdmin);
  const organisations = useStore((s) => s.organisations);
  if (actor.role === 'public') {
    const u = users.find((x) => x.id === actor.id)!;
    return { name: u.name, email: u.email, phone: u.phone, region: u.region, meta: [{ label: 'Member since', value: formatDate(u.joinedAt) }, { label: 'Phone verified', value: u.verified ? 'Yes (simulated)' : 'No' }] };
  }
  if (actor.role === 'super_admin') return { name: superAdmin.name, email: superAdmin.email, phone: superAdmin.phone, region: '', meta: [{ label: 'Title', value: superAdmin.title }, { label: 'Scope', value: 'Entire platform' }] };
  const p = personnel.find((x) => x.id === actor.id)!;
  const org = organisations.find((o) => o.id === p.orgId);
  return {
    name: p.name,
    email: p.email,
    phone: p.phone,
    region: p.region,
    meta: [
      { label: 'Organisation', value: org?.name ?? '—' },
      { label: 'Organisation role', value: ORG_ROLE_LABELS[p.role] },
      { label: 'Title', value: p.title },
      { label: 'Service number', value: p.badge },
      { label: 'Joined', value: formatDate(p.joinedAt) },
    ],
  };
}

export function ProfileForm() {
  const role = useRole();
  const rec = useProfileRecord();
  const updateProfile = useStore((s) => s.updateProfile);
  const [f, setF] = useState({ name: rec.name, email: rec.email, phone: rec.phone, region: rec.region });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState(false);
  const dirty = f.name !== rec.name || f.email !== rec.email || f.phone !== rec.phone || f.region !== rec.region;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 3) er.name = 'Enter your full name.';
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!GH_PHONE_RE.test(f.phone.trim())) er.phone = 'Use a Ghana number, e.g. 024 555 0123 or +233 24 555 0123.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    await new Promise((r) => setTimeout(r, 500));
    updateProfile({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), region: f.region || undefined });
    setSaving(false);
    toast.success('Profile saved', 'Stored in this browser only.');
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <form onSubmit={save} className="space-y-8" noValidate>
        <Section title="Personal details" description="Fictional demonstration identity. Changes are stored in this browser.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Full name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} autoComplete="name" />
            <TextInput label="Email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} autoComplete="email" />
            <TextInput label="Phone" type="tel" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} autoComplete="tel" />
            {role === 'public' && <SelectInput label="Home region" value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} options={REGION_NAMES} />}
          </div>
        </Section>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={saving} disabled={!dirty} icon={<Save className="size-4" />}>
            Save changes
          </Button>
          {dirty && (
            <Button variant="ghost" onClick={() => setF({ name: rec.name, email: rec.email, phone: rec.phone, region: rec.region })}>
              Discard
            </Button>
          )}
        </div>
        <Section title="Security">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Authentication is simulated in this prototype. No password is stored.</p>
            <Button variant="secondary" size="sm" icon={<KeyRound className="size-3.5" />} onClick={() => setPw(true)}>
              Change password
            </Button>
          </div>
        </Section>
      </form>
      <aside className="space-y-5">
        <div className="flex items-center gap-3">
          <Avatar name={rec.name} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{rec.name}</p>
            <p className="text-sm text-muted">{ROLES[role].label}</p>
          </div>
        </div>
        <DetailList columns={1} items={rec.meta} />
        <DemoTag>Fictional account</DemoTag>
      </aside>
      <PasswordModal open={pw} onClose={() => setPw(false)} />
    </div>
  );
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const minLen = useStore((s) => s.securitySettings.passwordMinLength);
  const close = () => {
    setF({ current: '', next: '', confirm: '' });
    setErrors({});
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={close}
      size="sm"
      dirty={!!(f.current || f.next)}
      title="Change password"
      description="Simulated: nothing is sent or stored."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const e: Record<string, string> = {};
              if (!f.current) e.current = 'Enter your current password.';
              if (f.next.length < minLen) e.next = `Use at least ${minLen} characters.`;
              else if (!/[0-9]/.test(f.next) || !/[A-Za-z]/.test(f.next)) e.next = 'Include letters and numbers.';
              if (f.confirm !== f.next) e.confirm = 'Passwords do not match.';
              setErrors(e);
              if (Object.keys(e).length) return;
              toast.success('Password updated (simulated)', 'In a real system this would be handled by the authentication service.');
              close();
            }}
          >
            Update password
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PasswordInput label="Current password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} error={errors.current} autoComplete="current-password" />
        <PasswordInput label="New password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} error={errors.next} autoComplete="new-password" hint={`At least ${minLen} characters, with letters and numbers.`} />
        <PasswordInput label="Confirm new password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errors.confirm} autoComplete="new-password" />
      </div>
    </Modal>
  );
}

export function PreferencesForm({ showPrivacy = false }: { showPrivacy?: boolean }) {
  const actor = useActor();
  const stored = useStore((s) => getPreferences(s.preferences, actor.id));
  const setPreferences = useStore((s) => s.setPreferences);
  const [p, setP] = useState<Preferences>(stored);
  const dirty = JSON.stringify(p) !== JSON.stringify(stored);
  const n = (patch: Partial<Preferences['notifications']>) => setP({ ...p, notifications: { ...p.notifications, ...patch } });
  const pr = (patch: Partial<Preferences['privacy']>) => setP({ ...p, privacy: { ...p.privacy, ...patch } });
  const ac = (patch: Partial<Preferences['account']>) => setP({ ...p, account: { ...p.account, ...patch } });
  return (
    <div className="max-w-2xl space-y-9">
      <Section title="Notifications" description="Email and SMS delivery are not connected in this demonstration. Toggles are saved, but only in-app notifications are produced.">
        <div className="divide-y divide-line">
          <Toggle label="In-app notifications" description="Show updates in the notification centre." checked={p.notifications.inApp} onChange={(v) => n({ inApp: v })} />
          <Toggle label="Email notifications" description="Not connected (would require an email service)." checked={p.notifications.email} onChange={(v) => n({ email: v })} />
          <Toggle label="SMS notifications" description="Not connected (would require an SMS gateway)." checked={p.notifications.sms} onChange={(v) => n({ sms: v })} />
          <Toggle label="Status updates" description="Notify when an incident’s status changes." checked={p.notifications.statusUpdates} onChange={(v) => n({ statusUpdates: v })} />
          <Toggle label="Critical incidents only" description="Mute lower-severity updates." checked={p.notifications.criticalOnly} onChange={(v) => n({ criticalOnly: v })} />
        </div>
        <SelectInput
          label="Summary digest"
          wrapperClassName="mt-4 max-w-xs"
          value={p.notifications.digest}
          onChange={(e) => n({ digest: e.target.value as Preferences['notifications']['digest'] })}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
          ]}
        />
      </Section>
      {showPrivacy && (
        <Section title="Privacy" description="Controls how your details are shared with responders in this demonstration.">
          <div className="divide-y divide-line">
            <Toggle label="Share precise location with reports" description="When off, only region, district and landmark are attached." checked={p.privacy.shareLocation} onChange={(v) => pr({ shareLocation: v })} />
            <Toggle label="Show my name to responders" checked={p.privacy.showNameToResponders} onChange={(v) => pr({ showNameToResponders: v })} />
            <Toggle label="Allow follow-up contact" description="Responders may request more information through the app." checked={p.privacy.allowFollowUpContact} onChange={(v) => pr({ allowFollowUpContact: v })} />
          </div>
        </Section>
      )}
      <Section title="Display and language">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            label="Language"
            hint="Only English content is available in this prototype."
            value={p.account.language}
            onChange={(e) => ac({ language: e.target.value as Preferences['account']['language'] })}
            options={[
              { value: 'en', label: 'English' },
              { value: 'tw', label: 'Twi (planned)' },
              { value: 'ee', label: 'Ewe (planned)' },
              { value: 'ga', label: 'Ga (planned)' },
            ]}
          />
        </div>
        <div className="mt-2 divide-y divide-line">
          <Toggle label="Compact tables" description="Saved as a preference for a future release." checked={p.account.compactTables} onChange={(v) => ac({ compactTables: v })} />
        </div>
      </Section>
      <div className="flex gap-2">
        <Button
          disabled={!dirty}
          icon={<ShieldCheck className="size-4" />}
          onClick={() => {
            setPreferences(p);
            toast.success('Preferences saved');
          }}
        >
          Save preferences
        </Button>
        {dirty && (
          <Button variant="ghost" onClick={() => setP(stored)}>
            Discard
          </Button>
        )}
      </div>
      {p.account.language !== 'en' && <Notice tone="info">Translations are planned. The interface remains in English for this demonstration.</Notice>}
    </div>
  );
}
