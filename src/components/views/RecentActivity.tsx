import type { ActivityLog, ResponseUnit, UnitStatus } from '@/types';
import { cn, timeAgo, UNIT_STATUS_LABELS } from '@/lib/utils';
import { Avatar } from '@/components/ui/Misc';

/** Compact activity feed for dashboards: who did what, as list rows with an avatar. */
export function RecentActivity({ logs, limit = 5 }: { logs: ActivityLog[]; limit?: number }) {
  if (logs.length === 0) return <p className="rounded-2xl bg-wash px-4 py-4 text-sm text-muted">No activity yet.</p>;
  return (
    <ul className="-mx-2">
      {logs.slice(0, limit).map((l) => (
        <li key={l.id} className="group/row flex items-center gap-3 rounded-2xl px-2">
          <Avatar name={l.actor} />
          <div className="min-w-0 flex-1 border-b border-line py-3 group-last/row:border-transparent">
            <p className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{l.actor}</span>
              <span className="shrink-0 text-xs text-muted">{timeAgo(l.at)}</span>
            </p>
            <p className="mt-0.5 truncate text-[13px] text-muted">
              {l.action} · {l.target}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const UNIT_BAR: Partial<Record<UnitStatus, string>> = {
  available: 'bg-success',
  assigned: 'bg-brand-600',
  en_route: 'bg-brand-500',
  on_scene: 'bg-brand-800',
  off_duty: 'bg-line-strong',
  maintenance: 'bg-warning-strong',
};

/** One stacked bar of unit availability with a labelled legend (counts are always in text). */
export function UnitReadiness({ units }: { units: ResponseUnit[] }) {
  const order: UnitStatus[] = ['available', 'assigned', 'en_route', 'on_scene', 'off_duty', 'maintenance'];
  const counts = order.map((s) => ({ s, n: units.filter((u) => u.status === s).length })).filter((c) => c.n > 0);
  if (units.length === 0) return <p className="rounded-2xl bg-wash px-4 py-4 text-sm text-muted">No units registered.</p>;
  return (
    <div className="rounded-[22px] bg-cream p-5">
      <p className="text-sm text-charcoal">
        <span className="text-2xl font-semibold text-ink tabular-nums">{units.filter((u) => u.status === 'available').length}</span> of {units.length} units ready
      </p>
      <div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={counts.map((c) => `${UNIT_STATUS_LABELS[c.s]}: ${c.n}`).join(', ')}>
        {counts.map((c) => (
          <span key={c.s} className={cn('h-full first:rounded-l-full last:rounded-r-full', UNIT_BAR[c.s])} style={{ width: `${(c.n / units.length) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
        {counts.map((c) => (
          <li key={c.s} className="flex items-center gap-2">
            <span className={cn('size-2.5 rounded-full', UNIT_BAR[c.s])} aria-hidden />
            <span className="flex-1 text-charcoal">{UNIT_STATUS_LABELS[c.s]}</span>
            <span className="font-semibold tabular-nums">{c.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
