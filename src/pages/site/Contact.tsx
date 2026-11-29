import { useState } from 'react';
import { CheckCircle2, ChevronDown, Mail, MessageSquare } from 'lucide-react';
import { SelectInput, TextArea, TextInput, Checkbox } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Misc';
import { cn, uid } from '@/lib/utils';
import { toast } from '@/store/toast';

export const FAQS = [
  { q: 'Does Alert Bridge send my report to emergency services?', a: 'No. This is a demonstration prototype for a university project. Reports are stored only in your browser and are never sent to any emergency service. In a real emergency, contact your local emergency services directly.' },
  { q: 'Is Alert Bridge affiliated with any Ghanaian agency?', a: 'No. Organisation names in the demo describe proposed participants for illustration, or are fictional. No agency has endorsed or integrated with this prototype.' },
  { q: 'What happens if I lose my connection while reporting?', a: 'Your report is saved as a draft or queued in the outbox on your device. It is clearly marked as not yet delivered and is sent automatically when you reconnect. You can also retry manually.' },
  { q: 'Who can see my report?', a: 'In the demo, your report is visible to personnel of the organisations it is routed to, the relevant command centre and platform administrators. Internal notes written by responders are never shown to you.' },
  { q: 'Is my location shared?', a: 'Only if you choose to use your device location or place a pin. The browser asks for permission first. If you decline, you can still enter the region, district and a landmark.' },
  { q: 'How do I reset the demonstration?', a: 'Open the “Demo” button in the bottom-right corner of the app and choose “Reset demo data”. This restores the original sample data.' },
];

export function FaqList({ items = FAQS }: { items?: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((f, i) => (
        <li key={f.q}>
          <h3>
            <button type="button" className="flex w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-semibold" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
              {f.q}
              <ChevronDown className={cn('size-5 shrink-0 text-muted transition-transform', open === i && 'rotate-180')} aria-hidden />
            </button>
          </h3>
          {open === i && <p className="animate-fade-in pb-5 leading-7 text-charcoal">{f.a}</p>}
        </li>
      ))}
    </ul>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function SupportForm({ compact }: { compact?: boolean }) {
  const empty = { name: '', email: '', topic: '', message: '', consent: false };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = 'Enter your name.';
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (!f.topic) er.topic = 'Choose a topic.';
    if (f.message.trim().length < 20) er.message = 'Tell us a little more (at least 20 characters).';
    if (!f.consent) er.consent = 'Please confirm you understand this is a demonstration.';
    setErrors(er);
    if (Object.keys(er).length) {
      document.getElementById(`sf-${Object.keys(er)[0]}`)?.focus();
      return;
    }
    setSending(true);
    await new Promise((r) => setTimeout(r, 900));
    setSending(false);
    const ref = `SUP-${uid('').slice(-6).toUpperCase()}`;
    setSent(ref);
    setF(empty);
    toast.success('Message recorded (simulated)', `Reference ${ref}. No email was sent.`);
  };

  if (sent)
    return (
      <div className="animate-fade-up">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <h3 className="mt-4 text-2xl font-semibold">Thanks, your message was recorded</h3>
        <p className="mt-2 leading-7 text-charcoal">
          Reference <span className="font-mono font-semibold">{sent}</span>. This is a simulation: nothing was sent and nobody will reply. In a real deployment this would create a support ticket.
        </p>
        <Button variant="secondary" className="mt-6" onClick={() => setSent(null)}>
          Send another message
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className={cn('grid gap-4', !compact && 'sm:grid-cols-2')}>
        <TextInput id="sf-name" label="Your name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} autoComplete="name" />
        <TextInput id="sf-email" label="Email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} error={errors.email} autoComplete="email" />
      </div>
      <SelectInput
        id="sf-topic"
        label="Topic"
        required
        value={f.topic}
        onChange={(e) => setF({ ...f, topic: e.target.value })}
        error={errors.topic}
        placeholder="Choose a topic"
        options={['General question about the project', 'Feedback on the prototype', 'Accessibility issue', 'Report a problem with the demo', 'Partnership or research enquiry']}
      />
      <TextArea id="sf-message" label="Message" required rows={5} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} error={errors.message} hint={`${f.message.trim().length}/20 characters minimum`} />
      <div>
        <Checkbox id="sf-consent" label="I understand this form is a demonstration and will not reach an emergency service." checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />
        {errors.consent && (
          <p role="alert" className="mt-1 text-[13px] text-critical">
            {errors.consent}
          </p>
        )}
      </div>
      <Button type="submit" loading={sending} icon={<MessageSquare className="size-4" />}>
        Send message
      </Button>
    </form>
  );
}

export default function Contact() {
  return (
    <>
      <section className="container-page py-16 md:py-24">
        <p className="eyebrow mb-5">Contact &amp; support</p>
        <h1 className="display max-w-3xl text-[44px] leading-[1.04] sm:text-[68px]">How can we help?</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-charcoal">Questions or feedback about the prototype go to the project team. This is not an emergency channel.</p>
      </section>
      <section className="container-page grid gap-14 pb-20 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <Notice tone="critical" title="Not for emergencies" className="mb-8">
            Messages sent here are simulated and never reach anyone. In an emergency, contact your local emergency services directly.
          </Notice>
          <SupportForm />
        </div>
        <div>
          <h2 className="text-2xl font-semibold">Frequently asked questions</h2>
          <div className="mt-5">
            <FaqList />
          </div>
          <p className="mt-8 flex items-center gap-2 text-sm text-muted">
            <Mail className="size-4" aria-hidden />
            Project email: <span className="font-mono">team@alertbridge-demo.example</span> (placeholder, does not receive mail)
          </p>
        </div>
      </section>
    </>
  );
}
