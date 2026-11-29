import { useState } from 'react';
import { AlertOctagon, ChevronLeft, ChevronRight, EyeOff, FileVideo, Gauge, Lock, MessageSquare, Network, StickyNote, Truck } from 'lucide-react';
import type { Evidence, Incident, TimelineEvent } from '@/types';
import { cn, formatBytes, formatDateTime, timeAgo } from '@/lib/utils';
import { Modal } from '@/components/ui/Overlay';
import { Pill } from '@/components/ui/Badges';
import { EmptyState, ImageWithFallback } from '@/components/ui/Misc';
import { StatusBadge } from '@/components/ui/Badges';

const KIND_ICON = { note: StickyNote, assignment: Truck, severity: Gauge, escalation: AlertOctagon, coordination: Network, system: MessageSquare } as const;

/** Vertical timeline. Pass `publicOnly` for the reporter's view: internal events are never rendered. */
export function IncidentTimeline({ events, publicOnly, className }: { events: TimelineEvent[]; publicOnly?: boolean; className?: string }) {
  const list = [...events].filter((e) => !publicOnly || e.visibility === 'public').reverse();
  if (list.length === 0) return <p className="text-sm text-muted">No updates yet.</p>;
  return (
    <ol className={cn('relative', className)}>
      {list.map((e, idx) => {
        const Icon = e.kind === 'status' ? null : KIND_ICON[e.kind];
        const last = idx === list.length - 1;
        return (
          <li key={e.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last && <span className="absolute top-7 bottom-0 left-[13px] w-px bg-line" aria-hidden />}
            <span
              className={cn(
                'relative z-[1] mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2 border-white',
                idx === 0 ? 'bg-brand-600 text-white' : e.visibility === 'internal' ? 'bg-canvas text-charcoal' : 'bg-brand-50 text-brand-700',
              )}
              aria-hidden
            >
              {Icon ? <Icon className="size-3.5" /> : <span className="size-2 rounded-full bg-current" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="font-medium text-ink">{e.title}</p>
                {e.status && e.kind === 'status' && <StatusBadge status={e.status} className="scale-90" />}
                {!publicOnly && e.visibility === 'internal' && (
                  <Pill tone="neutral" icon={Lock} className="text-[11px]">
                    Internal
                  </Pill>
                )}
              </div>
              {e.detail && <p className="mt-0.5 text-sm leading-6 whitespace-pre-line text-charcoal">{e.detail}</p>}
              <p className="mt-0.5 text-xs text-muted">
                <time dateTime={e.at} title={formatDateTime(e.at)}>
                  {formatDateTime(e.at)} · {timeAgo(e.at)}
                </time>
                {!publicOnly && ` · ${e.actor}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function EvidenceGallery({ items }: { items: Evidence[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const images = items.filter((e) => e.kind === 'image' && e.src);
  if (items.length === 0) return <EmptyState title="No evidence attached" body="The reporter did not attach photos or videos." className="py-8" />;
  const current = open != null ? images[open] : null;
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((e) => {
          const imgIndex = images.indexOf(e);
          return (
            <li key={e.id} className="min-w-0">
              {e.kind === 'image' && e.src ? (
                <button type="button" onClick={() => setOpen(imgIndex)} className="group block w-full overflow-hidden rounded-sm bg-canvas text-left">
                  <ImageWithFallback src={e.src} alt={`Evidence: ${e.name}`} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                  <span className="block truncate px-2 py-1.5 text-xs text-muted">
                    {e.name} · {formatBytes(e.size)}
                  </span>
                </button>
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-sm bg-canvas px-3 text-center">
                  {e.kind === 'video' ? <FileVideo className="size-7 text-muted" aria-hidden /> : <EyeOff className="size-7 text-muted" aria-hidden />}
                  <p className="w-full truncate text-xs font-medium text-charcoal">{e.name}</p>
                  <p className="text-[11px] text-muted">{e.sessionOnly ? 'Preview was only available in the reporter’s browser session (demo).' : formatBytes(e.size)}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Modal open={current != null} onClose={() => setOpen(null)} title={current?.name ?? ''} description="Demonstration evidence. Files never leave this browser." size="xl">
        {current && (
          <div className="relative">
            <img src={current.src} alt={`Evidence: ${current.name}`} className="max-h-[65vh] w-full rounded-sm bg-ink object-contain" />
            {images.length > 1 && (
              <div className="mt-3 flex items-center justify-between">
                <button type="button" className="inline-flex items-center gap-1 text-sm font-medium hover:text-brand-700" onClick={() => setOpen((i) => ((i ?? 0) - 1 + images.length) % images.length)}>
                  <ChevronLeft className="size-4" /> Previous
                </button>
                <span className="text-sm text-muted">
                  {(open ?? 0) + 1} of {images.length}
                </span>
                <button type="button" className="inline-flex items-center gap-1 text-sm font-medium hover:text-brand-700" onClick={() => setOpen((i) => ((i ?? 0) + 1) % images.length)}>
                  Next <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

/** Small progress rail showing where an incident is in its lifecycle. */
export function StatusRail({ incident }: { incident: Incident }) {
  const steps = [
    { key: 'submitted', label: 'Submitted' },
    { key: 'under_review', label: 'Reviewed' },
    { key: 'verified', label: 'Verified' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'in_progress', label: 'In progress' },
    { key: 'resolved', label: 'Resolved' },
  ];
  const pos = incident.status === 'needs_info' ? 1 : incident.status === 'closed' ? 5 : steps.findIndex((s) => s.key === incident.status);
  if (incident.status === 'rejected')
    return <p className="rounded-sm bg-canvas px-3 py-2 text-sm text-charcoal">This report was reviewed and not progressed.</p>;
  return (
    <ol className="flex w-full items-start" aria-label="Report progress">
      {steps.map((s, i) => {
        const done = i <= pos;
        return (
          <li key={s.key} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className={cn('absolute top-[7px] right-1/2 h-0.5 w-full', i <= pos ? 'bg-brand-600' : 'bg-line')} aria-hidden />}
            <span className={cn('relative z-[1] size-4 rounded-full border-2', done ? 'border-brand-600 bg-brand-600' : 'border-line-strong bg-white', i === pos && 'ring-4 ring-brand-100')} aria-hidden />
            <span className={cn('mt-1.5 text-[11px] leading-tight sm:text-xs', done ? 'font-semibold text-ink' : 'text-muted')}>
              {s.label}
              <span className="sr-only">{done ? ' (complete)' : ' (pending)'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
