import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { ImageWithFallback, Tabs } from '@/components/ui/Misc';
import { DEFAULT_CATEGORIES } from '@/config/categories';
import { ORG_TYPE_LABELS } from '@/lib/utils';

type Flow = 'public' | 'personnel' | 'admin';

const FLOWS: Record<Flow, { title: string; intro: string; image: string; alt: string; steps: { t: string; b: string }[] }> = {
  public: {
    title: 'Reporting an emergency',
    intro: 'Members of the public report in five guided steps and follow progress with a reference number.',
    image: '/images/ambulance-clinic-ghana.jpg',
    alt: 'An ambulance parked outside a clinic in Ghana',
    steps: [
      { t: 'Choose a category', b: 'Road accident, fire, medical, crime, missing person, flooding, natural disaster or other. Each shows safety guidance.' },
      { t: 'Describe what is happening', b: 'Title, description, severity, time and people affected, plus questions specific to the category.' },
      { t: 'Confirm the location', b: 'Region, district, town and a landmark. Use your device location if you allow it, or drop a pin on the map.' },
      { t: 'Add evidence', b: 'Attach photos or short videos. Previews stay on your device in this demonstration.' },
      { t: 'Review, submit and track', b: 'You receive a reference such as AB-2026-10871. Status updates appear on your report page. Offline? It is queued and sent when you reconnect.' },
    ],
  },
  personnel: {
    title: 'Responding as emergency personnel',
    intro: 'Authorised personnel see reports routed to their organisation and work them through a clear lifecycle.',
    image: '/images/hero-firefighters.jpg',
    alt: 'Firefighters operating a hose',
    steps: [
      { t: 'Triage the inbox', b: 'New reports arrive sorted by severity and age, with critical incidents highlighted.' },
      { t: 'Review and verify', b: 'Verify the report, request more information from the reporter, or reject it with an internal reason.' },
      { t: 'Assign response units', b: 'Commit available units, nearest first. Unit status changes to en route and the reporter sees that help is assigned.' },
      { t: 'Update and resolve', b: 'Move the incident to in progress and then resolved. Internal notes stay private; public updates go to the reporter.' },
      { t: 'Coordinate', b: 'Use internal threads and the incident map, and see escalations raised by the command centre.' },
    ],
  },
  admin: {
    title: 'Administering an organisation',
    intro: 'Organisation administrators manage their own people and resources; super administrators look after the platform.',
    image: '/images/rescue-workers.jpg',
    alt: 'Rescue workers at a building',
    steps: [
      { t: 'Set up the organisation', b: 'Maintain the organisation profile, coverage regions and contact details.' },
      { t: 'Invite and manage personnel', b: 'Send invitations, assign organisation roles, edit details and deactivate accounts.' },
      { t: 'Control permissions', b: 'A roles and permissions matrix decides what incident managers, senior personnel, personnel and read-only staff can do.' },
      { t: 'Manage response units', b: 'Create units, set crew and base, and change availability.' },
      { t: 'Report and audit', b: 'Organisation analytics, exports and an activity log of every action taken.' },
    ],
  },
};

export default function HowItWorks() {
  const [flow, setFlow] = useState<Flow>('public');
  const f = FLOWS[flow];
  return (
    <>
      <section className="container-page py-16 md:py-24">
        <p className="eyebrow mb-5">How it works</p>
        <h1 className="display max-w-4xl text-[44px] leading-[1.04] sm:text-[68px]">One report. The right responders. A shared picture.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-charcoal">Choose a perspective to see each step in the demonstration.</p>
        <Tabs
          className="mt-10"
          value={flow}
          onChange={setFlow}
          tabs={[
            { value: 'public', label: 'Members of the public' },
            { value: 'personnel', label: 'Emergency personnel' },
            { value: 'admin', label: 'Organisation administrators' },
          ]}
        />
      </section>

      <section key={flow} className="container-page grid animate-fade-in gap-12 pb-20 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ImageWithFallback src={f.image} alt={f.alt} className="aspect-[4/3] w-full rounded-[32px] object-cover" />
        </div>
        <div>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{f.title}</h2>
          <p className="mt-4 text-lg leading-8 text-charcoal">{f.intro}</p>
          <ol className="mt-10 space-y-9">
            {f.steps.map((s, i) => (
              <li key={s.t} className="grid grid-cols-[48px_1fr] gap-4">
                <span className="font-mono text-2xl font-semibold text-brand-600 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="text-xl font-semibold">{s.t}</h3>
                  <p className="mt-2 leading-7 text-muted">{s.b}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page">
        <div className="rounded-[40px] bg-cream px-6 py-14 sm:px-12 lg:py-16">
          <h2 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">How reports are routed</h2>
          <p className="mt-4 max-w-2xl leading-7 text-charcoal">Each category maps to types of organisation. Alert Bridge prefers a regional organisation covering the incident location and falls back to a national one.</p>
          <div className="mt-10 overflow-x-auto">
            <table className="table-base overflow-hidden rounded-2xl bg-white">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Routed to (in order)</th>
                </tr>
              </thead>
              <tbody>
                {DEFAULT_CATEGORIES.map((c) => (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}</td>
                    <td className="text-muted">{c.orgTypes.map((t) => ORG_TYPE_LABELS[t]).join(' → ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[13px] text-muted">Organisation types describe proposed participants for illustration. No real service receives reports from this prototype.</p>
        </div>
      </section>

      <section className="container-page flex flex-col items-start justify-between gap-6 py-20 md:flex-row md:items-center">
        <h2 className="text-3xl font-semibold tracking-tight">Try each flow yourself.</h2>
        <ButtonLink to="/demo" size="lg" iconRight={<ArrowRight className="size-4" />}>
          Explore the demo
        </ButtonLink>
      </section>
    </>
  );
}
