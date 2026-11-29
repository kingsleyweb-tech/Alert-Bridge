import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, CheckCircle2, MailCheck } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Button } from '@/components/ui/Button';
import { Checkbox, PasswordInput, SelectInput, TextInput } from '@/components/ui/Field';
import { ImageWithFallback, Notice } from '@/components/ui/Misc';
import { Logo } from '@/components/layout/Logo';
import { DemoStrip } from '@/components/layout/DemoControls';
import { REGION_NAMES } from '@/data/ghana';
import { GH_PHONE_RE } from '@/components/views/ProfileSettings';
import { toast } from '@/store/toast';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthLayout({ title, subtitle, children, image = '/images/ambulance-clinic-ghana.jpg' }: { title: string; subtitle: ReactNode; children: ReactNode; image?: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <DemoStrip />
      <div className="grid flex-1 lg:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
          <div className="flex items-center justify-between">
            <Link to="/" aria-label="Alert Bridge home">
              <Logo />
            </Link>
            <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
              <ArrowLeft className="size-4" aria-hidden /> Home
            </Link>
          </div>
          <main className="mx-auto flex w-full max-w-[420px] flex-1 animate-fade-up flex-col justify-center py-12">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </main>
        </div>
        <div className="relative hidden lg:block">
          <ImageWithFallback src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-10 pt-32 text-white">
            <p className="max-w-md text-2xl leading-snug font-semibold">Clear reports. The right responders. One shared picture.</p>
            <p className="mt-2 text-sm text-white/75">Demonstration prototype. Not connected to emergency services.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SignIn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const enterRole = useStore((s) => s.enterRole);
  const [f, setF] = useState({ email: 'ama.mensah@example.com', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (f.password.length < 6) er.password = 'Enter your password (any 6+ characters in this demo).';
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 700));
    enterRole('public');
    toast.success('Signed in (simulated)', 'Welcome back, Ama.');
    const next = params.get('next');
    navigate(next?.startsWith('/app') ? next : '/app');
  };
  return (
    <AuthLayout title="Sign in" subtitle="Sign in to report emergencies and track your reports.">
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextInput label="Email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
        <PasswordInput label="Password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errors.password} />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="link text-sm">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>
      <Notice tone="info" className="mt-6">
        Authentication is simulated. Any password of 6 or more characters signs you in as the fictional public user. Responders and administrators can be explored from the <Link to="/demo" className="link">role selection screen</Link>.
      </Notice>
      <p className="mt-6 text-sm text-muted">
        New to Alert Bridge?{' '}
        <Link to="/register" className="link">
          Create an account
        </Link>
      </p>
      <p className="mt-2 text-sm text-muted">
        Work for a response organisation?{' '}
        <Link to="/request-access" className="link">
          Request staff access
        </Link>
      </p>
    </AuthLayout>
  );
}

export function Register() {
  const navigate = useNavigate();
  const enterRole = useStore((s) => s.enterRole);
  const updateProfile = useStore((s) => s.updateProfile);
  const [f, setF] = useState({ name: '', email: '', phone: '', region: '', password: '', confirm: '', terms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().split(/\s+/).length < 2) er.name = 'Enter your first and last name.';
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!GH_PHONE_RE.test(f.phone.trim())) er.phone = 'Use a Ghana number, e.g. 024 555 0123.';
    if (!f.region) er.region = 'Choose your region.';
    if (f.password.length < 10) er.password = 'Use at least 10 characters.';
    else if (!/\d/.test(f.password) || !/[A-Za-z]/.test(f.password)) er.password = 'Include letters and numbers.';
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match.';
    if (!f.terms) er.terms = 'You must accept the draft terms to continue.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 900));
    enterRole('public');
    updateProfile({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), region: f.region });
    toast.success('Account created (simulated)', 'The demo public profile now uses your details.');
    navigate('/app');
  };
  return (
    <AuthLayout title="Create an account" subtitle="Register to report emergencies and receive updates." image="/images/accra-skyline.jpg">
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextInput label="Full name" autoComplete="name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Email" type="email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Phone" type="tel" autoComplete="tel" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} error={errors.phone} placeholder="024 555 0123" />
          <SelectInput label="Region" required value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} error={errors.region} placeholder="Choose" options={REGION_NAMES} />
        </div>
        <PasswordInput label="Password" autoComplete="new-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} error={errors.password} hint="At least 10 characters with letters and numbers." />
        <PasswordInput label="Confirm password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errors.confirm} />
        <div>
          <Checkbox
            checked={f.terms}
            onChange={(e) => setF({ ...f, terms: e.target.checked })}
            label={
              <>
                I accept the draft <Link to="/terms" className="link">terms</Link> and <Link to="/privacy" className="link">privacy policy</Link>, and understand this is a demonstration.
              </>
            }
          />
          {errors.terms && (
            <p role="alert" className="mt-1 text-[13px] text-critical">
              {errors.terms}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-sm text-muted">
        Already registered?{' '}
        <Link to="/sign-in" className="link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <AuthLayout title="Reset your password" subtitle="Enter the email you registered with and we will show you the next step.">
      {sent ? (
        <div className="animate-fade-up">
          <MailCheck className="size-10 text-success" aria-hidden />
          <p className="mt-4 text-lg font-semibold">Check your email (simulated)</p>
          <p className="mt-2 leading-7 text-charcoal">
            If an account exists for <strong>{email}</strong>, a reset link would be sent. In this demonstration no email is sent.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<CheckCircle2 className="size-4" />}
              onClick={() => {
                setSent(false);
                toast.info('Reset link resent (simulated)');
                setSent(true);
              }}
            >
              Resend
            </Button>
            <Link to="/sign-in" className="inline-flex h-11 items-center px-3 text-sm font-semibold text-brand-700 hover:underline">
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!EMAIL_RE.test(email.trim())) return setError('Enter a valid email address.');
            setError('');
            setLoading(true);
            await new Promise((r) => setTimeout(r, 800));
            setLoading(false);
            setSent(true);
          }}
        >
          <TextInput label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Send reset link
          </Button>
          <p className="text-sm text-muted">
            Remembered it?{' '}
            <Link to="/sign-in" className="link">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
