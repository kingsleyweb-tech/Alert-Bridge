import { useState } from 'react';
import { AlertTriangle, ChevronDown, PhoneOff } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { CATEGORY_ICONS } from '@/components/ui/Badges';
import { cn } from '@/lib/utils';

/** Safety guidance per category. Shared by the public site and the public user interface. */
export function EmergencyInfoContent({ compact }: { compact?: boolean }) {
  const categories = useStore((s) => s.categories);
  const [open, setOpen] = useState<string | null>(categories[0]?.id ?? null);
  return (
    <div>
      <div className="flex gap-4 rounded-md border-2 border-critical bg-critical-soft p-5 sm:p-6" role="alert">
        <AlertTriangle className="mt-0.5 size-7 shrink-0 text-critical" aria-hidden />
        <div>
          <p className="text-lg font-semibold text-ink">This is a demonstration. It will not send help.</p>
          <p className="mt-1.5 leading-7 text-charcoal">
            Alert Bridge is a student prototype and is not connected to any emergency service. If you or someone else is in danger, contact your local emergency services directly using official channels. This page does not list phone numbers. Always use numbers published by the relevant official service.
          </p>
        </div>
      </div>

      <div className={cn('grid gap-10', compact ? 'mt-8' : 'mt-14 lg:grid-cols-[1fr_1.4fr] lg:gap-20')}>
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">General safety first</h2>
          <ul className="mt-5 space-y-3 leading-7 text-charcoal">
            {[
              'Make sure you are safe before helping anyone else.',
              'Move away from immediate danger: fire, smoke, floodwater, traffic or unstable structures.',
              'Note the exact location: landmark, junction, building or GPS coordinates.',
              'Do not move seriously injured people unless they are in immediate danger.',
              'Keep phone lines free for emergency services where possible.',
              'Do not put yourself at risk to take photos or videos.',
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-600" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-start gap-2 text-sm text-muted">
            <PhoneOff className="mt-0.5 size-4 shrink-0" aria-hidden />
            We deliberately do not display emergency numbers in this prototype so that no unverified number is ever relied upon.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">By type of emergency</h2>
          <ul className="mt-5 divide-y divide-line border-y border-line">
            {categories
              .filter((c) => c.active)
              .map((c) => {
                const Icon = CATEGORY_ICONS[c.id] ?? CATEGORY_ICONS.other;
                const isOpen = open === c.id;
                return (
                  <li key={c.id}>
                    <h3>
                      <button type="button" aria-expanded={isOpen} aria-controls={`g-${c.id}`} onClick={() => setOpen(isOpen ? null : c.id)} className="flex w-full items-center gap-4 py-4 text-left">
                        <Icon className="size-6 shrink-0 text-ink" aria-hidden />
                        <span className="flex-1 text-[17px] font-semibold">{c.name}</span>
                        <ChevronDown className={cn('size-5 text-muted transition-transform', isOpen && 'rotate-180')} aria-hidden />
                      </button>
                    </h3>
                    {isOpen && (
                      <div id={`g-${c.id}`} className="animate-fade-in pb-5 pl-10">
                        <p className="text-muted">{c.description}</p>
                        <ul className="mt-3 space-y-2 text-charcoal">
                          {c.guidance.map((g) => (
                            <li key={g} className="flex gap-3">
                              <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink" aria-hidden />
                              {g}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
          </ul>
          <p className="mt-4 text-[13px] text-muted">General guidance written for this project. It is not official advice and does not replace instructions from emergency services.</p>
        </div>
      </div>
    </div>
  );
}

export default function EmergencyInformation() {
  return (
    <div className="container-page py-16 md:py-20">
      <p className="eyebrow mb-5">Emergency information</p>
      <h1 className="display max-w-3xl text-[44px] leading-[1.04] sm:text-[68px]">Stay safe while help is on the way.</h1>
      <div className="mt-10">
        <EmergencyInfoContent />
      </div>
    </div>
  );
}
