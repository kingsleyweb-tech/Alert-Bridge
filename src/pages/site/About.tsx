import { ExternalLink } from 'lucide-react';
import { ImageWithFallback, Notice } from '@/components/ui/Misc';
import { ButtonLink } from '@/components/ui/Button';
import { PHOTO_CREDITS } from '@/data/credits';

export default function About() {
  return (
    <>
      <section className="container-page py-16 md:py-24">
        <p className="eyebrow mb-5">About Alert Bridge</p>
        <h1 className="display max-w-4xl text-[44px] leading-[1.04] sm:text-[68px]">A bridge between people in need and the people who respond.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-charcoal">
          Alert Bridge is a university group project. It explores how emergency reporting, verification and multi-agency coordination could work together on one platform designed for Ghana.
        </p>
      </section>

      <section className="container-page grid items-center gap-12 pb-20 lg:grid-cols-2 lg:gap-20">
        <ImageWithFallback src="/images/accra-skyline.jpg" alt="The Accra skyline seen from above" className="aspect-[4/3] w-full rounded-[32px] object-cover" />
        <div className="space-y-6 text-[17px] leading-8 text-charcoal">
          <h2 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Why we built it</h2>
          <p>When something goes wrong, the first report is often incomplete: an unclear location, no photos, and no way to follow up. Responders lose time confirming basics, and different organisations may each hold part of the picture.</p>
          <p>Alert Bridge shows a different flow. A structured report with location and evidence is routed automatically to the relevant organisations. It is verified by authorised personnel and coordinated by a command centre with oversight across agencies.</p>
        </div>
      </section>

      <section className="container-page">
        <div className="grid gap-10 rounded-[40px] bg-cream px-6 py-14 sm:px-12 lg:grid-cols-3 lg:py-16">
          {[
            ['Mission', 'Help reports reach the right responders faster, with the information they need to act.'],
            ['Approach', 'Design for weak connectivity, plain language, accessibility and clear accountability through audit trails.'],
            ['Status', 'A frontend-only demonstration. There is no backend, no real authentication and no real dispatch.'],
          ].map(([t, b]) => (
            <div key={t}>
              <h3 className="text-xl font-semibold">{t}</h3>
              <p className="mt-3 leading-7 text-muted">{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-20">
        <div className="max-w-3xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Important disclaimer</h2>
          <Notice tone="warning" className="mt-6">
            Alert Bridge is not affiliated with, endorsed by, integrated with or operated by any Ghanaian government agency, emergency service or organisation. Organisation names shown in the demo describe <strong>proposed participants</strong> for illustration only, or are fictional. No official logos are used. All incidents, people, phone numbers and units in the demonstration are fictional.
          </Notice>
          <p className="mt-6 leading-7 text-charcoal">In a real emergency, contact your local emergency services directly. Do not rely on this prototype.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/how-it-works" variant="outline">
              How it works
            </ButtonLink>
            <ButtonLink to="/contact" variant="ghost">
              Contact the project team
            </ButtonLink>
          </div>
        </div>
      </section>

      <section id="credits" className="scroll-mt-24">
        <div className="container-page py-16">
          <h2 className="text-2xl font-semibold">Photo credits</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">Photographs are sourced from Wikimedia Commons under the licences shown and are used for illustration. They do not depict Alert Bridge operations.</p>
          <ul className="mt-6 divide-y divide-line border-y border-line">
            {PHOTO_CREDITS.map((c) => (
              <li key={c.file} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:gap-6">
                <span className="font-mono text-xs text-muted sm:w-56">{c.file}</span>
                <span className="flex-1">
                  {c.artist} · <span className="text-muted">{c.license}</span>
                </span>
                <a href={c.source} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                  Source <ExternalLink className="size-3.5" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
