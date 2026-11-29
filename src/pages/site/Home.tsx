import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight, Building2, CheckCheck, CloudOff, MapPin, RadioTower, ShieldCheck, Siren, UserRound } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { ImageWithFallback } from '@/components/ui/Misc';
import { CATEGORY_ICONS } from '@/components/ui/Badges';
import { DEFAULT_CATEGORIES } from '@/config/categories';
import { ROLE_ORDER, ROLES } from '@/config/roles';
import { cn } from '@/lib/utils';

const ROLE_ICON = { public: UserRound, personnel: Siren, org_admin: Building2, command: RadioTower, super_admin: ShieldCheck } as const;

/** Small floating interface chip laid over photos (illustrative, fictional content). */
function FloatChip({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('absolute max-w-[280px] animate-fade-up rounded-2xl bg-white p-3.5 shadow-[0_12px_32px_-12px_rgba(11,29,46,0.35)]', className)}>{children}</div>;
}

function Feature({
  eyebrow,
  title,
  body,
  link,
  image,
  alt,
  reverse,
  tint = 'bg-cream',
  chip,
}: {
  eyebrow: string;
  title: string;
  body: string;
  link: { to: string; label: string };
  image: string;
  alt: string;
  reverse?: boolean;
  tint?: string;
  chip?: ReactNode;
}) {
  return (
    <section className="container-page py-12 md:py-20">
      <div className={cn('grid items-center gap-10 lg:grid-cols-2 lg:gap-20', reverse && 'lg:[&>*:first-child]:order-2')}>
        <div className={cn('relative rounded-[36px] p-5 sm:p-8', tint)}>
          <ImageWithFallback src={image} alt={alt} className="aspect-[4/3] w-full rounded-[26px] object-cover" />
          {chip}
        </div>
        <div className="max-w-xl">
          <p className="mb-4 text-[15px] font-semibold text-brand-700">{eyebrow}</p>
          <h2 className="display text-4xl leading-[1.08] sm:text-[52px]">{title}</h2>
          <p className="mt-6 text-lg leading-8 text-charcoal">{body}</p>
          <Link to={link.to} className="arrow-link mt-8 text-[17px]">
            {link.label}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="container-page pt-4 pb-10 md:pb-16">
        <div className="grid items-center gap-10 overflow-hidden rounded-[40px] bg-cream px-6 py-12 sm:px-10 md:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-16 lg:py-20">
          <div className="animate-fade-up">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-brand-800">
              <MapPin className="size-3.5" aria-hidden />
              Emergency reporting and coordination · Ghana
            </p>
            <h1 className="display text-[44px] leading-[1.02] sm:text-6xl lg:text-[76px]">
              Every second counts. Every report <span className="text-brand-600">connects.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-charcoal">
              Report an emergency with a precise location and photos. Alert Bridge shows how the right organisations could verify it, coordinate and respond, all from one shared picture.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink to="/demo" size="lg" iconRight={<ArrowUpRight className="size-4" />}>
                Explore the demo
              </ButtonLink>
              <ButtonLink to="/how-it-works" size="lg" variant="outline">
                How it works
              </ButtonLink>
            </div>
            <p className="mt-7 max-w-lg text-[13px] leading-5 text-muted">
              A university project demonstration. Reports are not sent to any emergency service. In a real emergency, contact your local emergency services directly.
            </p>
          </div>
          <div className="relative animate-fade-in pb-8 lg:pb-0">
            <ImageWithFallback src="/images/hero-firefighters.jpg" alt="Firefighters directing a hose during a training exercise" className="aspect-[4/5] w-full rounded-[30px] object-cover sm:aspect-[5/4] lg:aspect-[4/5]" />
            <FloatChip className="-bottom-2 left-3 sm:left-6 lg:-left-8 lg:bottom-16">
              <p className="flex items-center gap-2 text-xs font-semibold text-critical">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-critical opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-critical" />
                </span>
                Simulated incident · Critical
              </p>
              <p className="mt-1.5 text-sm font-semibold text-ink">Market stall fire, Kaneshie</p>
              <p className="mt-0.5 text-xs text-muted">Verified · 2 units en route</p>
            </FloatChip>
            <FloatChip className="top-5 right-3 hidden sm:block lg:-right-6">
              <p className="text-xs text-muted">Status update · 2 min ago</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
                Fire and ambulance coordinating
                <CheckCheck className="size-4 text-brand-600" aria-hidden />
              </p>
            </FloatChip>
          </div>
        </div>
      </section>

      <Feature
        eyebrow="For the public"
        title="Report in five clear steps."
        body="Choose what is happening, describe it, mark where it is, add photos or video, then review and submit. Every report gets a reference number you can track, with updates from responders."
        link={{ to: '/how-it-works', label: 'See the reporting flow' }}
        image="/images/ambulance-sagnarigu.jpg"
        alt="An ambulance parked on a street in Sagnarigu, Northern Region of Ghana"
        chip={
          <FloatChip className="right-4 -bottom-5 sm:right-10">
            <p className="text-xs text-muted">Reference</p>
            <p className="font-mono text-sm font-semibold text-ink">AB-2026-10288</p>
            <p className="mt-1 text-xs text-success">Report verified</p>
          </FloatChip>
        }
      />

      <Feature
        reverse
        tint="bg-brand-50"
        eyebrow="For responders and coordinators"
        title="From the first report to the last unit home."
        body="Personnel verify and assign. Organisation administrators manage people, units and permissions. Command centres watch the whole region, escalate and coordinate across agencies."
        link={{ to: '/demo', label: 'Try a responder role' }}
        image="/images/rescue-workers.jpg"
        alt="Rescue workers in helmets coordinating at a damaged building"
        chip={
          <FloatChip className="-bottom-5 left-4 sm:left-10">
            <p className="text-xs text-muted">Unit FR-12 · Accra Central</p>
            <p className="mt-1 text-sm font-semibold text-ink">On scene, assessing</p>
          </FloatChip>
        }
      />

      <Feature
        eyebrow="Built for weak signal"
        title="Never lost. Never sent before it is."
        body="Drafts save as you go. Without a connection a report waits in an outbox, clearly marked as not yet sent, and goes out as soon as the signal returns."
        link={{ to: '/emergency-information', label: 'Safety information' }}
        image="/images/flood-rescue.jpg"
        alt="A rescue boat moving through flood water"
        chip={
          <FloatChip className="right-4 -bottom-5 sm:right-10">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-warning">
              <CloudOff className="size-3.5" aria-hidden />
              Saved to your outbox
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">Not yet sent</p>
          </FloatChip>
        }
      />

      {/* Categories */}
      <section className="container-page py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[15px] font-semibold text-brand-700">Emergency categories</p>
          <h2 className="display text-4xl leading-[1.08] sm:text-[52px]">Eight categories, each with the right questions.</h2>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {DEFAULT_CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c.id] ?? CATEGORY_ICONS.other;
            return (
              <li key={c.id} className="rounded-[26px] bg-cream p-5 sm:p-6">
                <span className="grid size-11 place-items-center rounded-full bg-white text-brand-700">
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="mt-4 font-semibold">{c.name}</p>
                <p className="mt-1 text-sm leading-6 text-muted">{c.description}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Roles */}
      <section className="container-page py-12 md:py-20">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="mb-4 text-[15px] font-semibold text-brand-700">Five interfaces, one platform</p>
            <h2 className="display text-4xl leading-[1.08] sm:text-[52px]">Built around who does what.</h2>
          </div>
          <ButtonLink to="/demo" variant="outline" iconRight={<ArrowRight className="size-4" />}>
            Choose a role
          </ButtonLink>
        </div>
        <ul className="mt-12 divide-y divide-line border-y border-line">
          {ROLE_ORDER.map((r) => {
            const Icon = ROLE_ICON[r];
            return (
              <li key={r}>
                <Link to="/demo" className="group grid gap-3 py-6 transition-colors md:grid-cols-[56px_280px_1fr_24px] md:items-center md:gap-8">
                  <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-xl font-semibold">{ROLES[r].label}</span>
                  <span className="leading-7 text-muted">{ROLES[r].summary}</span>
                  <ArrowRight className="hidden size-5 text-subtle transition-transform group-hover:translate-x-1 group-hover:text-ink md:block" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* CTA */}
      <section className="container-page pt-8 pb-20 md:pb-28">
        <div className="relative overflow-hidden rounded-[40px] bg-brand-700 px-6 py-14 text-white sm:px-12 md:py-20">
          <div className="max-w-2xl">
            <h2 className="display text-4xl leading-[1.08] text-white sm:text-[56px]">See it working, end to end.</h2>
            <p className="mt-5 max-w-xl text-lg leading-8 text-white/80">Submit a report as a member of the public, then switch to the personnel view and verify it. Every role shares the same demonstration data.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink to="/demo" size="lg" variant="dark" iconRight={<ArrowUpRight className="size-4" />}>
                Explore the demo
              </ButtonLink>
              <ButtonLink to="/emergency-information" size="lg" variant="outlineLight">
                Safety information
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
