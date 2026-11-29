import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, ImageOff, Info, Inbox, TriangleAlert, X } from 'lucide-react';
import { useToastStore } from '@/store/toast';
import { cn, initials } from '@/lib/utils';

/* ---------------- Toasts ---------------- */

export function Toaster() {
  const { toasts, dismiss } = useToastStore();
  return createPortal(
    <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed inset-x-0 bottom-3 z-[1100] flex flex-col items-center gap-2 px-3 sm:right-4 sm:bottom-4 sm:left-auto sm:items-end">
      {toasts.map((t) => {
        const Icon = { success: CheckCircle2, info: Info, warning: TriangleAlert, error: AlertCircle }[t.tone];
        const color = { success: 'text-success', info: 'text-info', warning: 'text-warning', error: 'text-critical' }[t.tone];
        return (
          <div key={t.id} role="status" className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-md bg-ink px-4 py-3 text-white shadow-xl">
            <Icon className={cn('mt-0.5 size-5 shrink-0', color, 'brightness-150')} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.body && <p className="mt-0.5 text-[13px] text-white/75">{t.body}</p>}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} className="-mr-1 grid size-7 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" aria-label="Dismiss notification">
              <X className="size-4" />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

/* ---------------- Page structure ---------------- */

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  breadcrumbs,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  breadcrumbs?: { label: string; to?: string }[];
  className?: string;
}) {
  return (
    <header className={cn('mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="min-w-0">
        {breadcrumbs && (
          <nav aria-label="Breadcrumb" className="mb-2">
            <ol className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
              {breadcrumbs.map((b, i) => (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                  {b.to ? (
                    <Link to={b.to} className="hover:text-ink hover:underline">
                      {b.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-charcoal">
                      {b.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold sm:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Open section with a heading and optional action — the default way to group content without boxes. */
export function Section({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('min-w-0', className)}>
      {(title || action) && (
        <div className="mb-3 flex items-end justify-between gap-4">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>}
            {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
          </div>
          {action && <div className="shrink-0 text-sm">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export interface Stat {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'default' | 'critical' | 'warning' | 'success' | 'brand';
  icon?: LucideIcon;
  to?: string;
}

const STAT_TONE = { default: 'text-ink', critical: 'text-critical', warning: 'text-warning', success: 'text-success', brand: 'text-brand-700' };

/** A quiet band of figures on a warm surface. Keep it short: three or four figures at most. */
export function StatStrip({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-1 rounded-[22px] bg-cream p-1.5', stats.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3', stats.length > 4 && 'sm:grid-cols-3 lg:grid-cols-6', className)}>
      {stats.map((s, i) => {
        const inner = (
          <>
            <dt className="flex items-center gap-1.5 text-[13px] font-medium text-muted">
              {s.icon && <s.icon className="size-3.5" aria-hidden />}
              {s.label}
            </dt>
            <dd className={cn('mt-2 text-[26px] leading-none font-semibold tracking-tight tabular-nums', STAT_TONE[s.tone ?? 'default'])}>{s.value}</dd>
            {s.hint && <dd className="mt-1.5 text-xs text-muted">{s.hint}</dd>}
          </>
        );
        return (
          <div key={i} className="min-w-0 animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
            {s.to ? (
              <Link to={s.to} className="block h-full rounded-[17px] px-4 py-3.5 transition-colors hover:bg-white focus-visible:outline-2">
                {inner}
                <span className="sr-only">View details</span>
              </Link>
            ) : (
              <div className="h-full px-4 py-3.5">{inner}</div>
            )}
          </div>
        );
      })}
    </dl>
  );
}

/**
 * Dashboard headline: one lead figure that says what needs attention, plus at most two supporting figures.
 * Replaces rows of stat cards on every role overview.
 */
export function KeyFigures({
  lead,
  figures,
  className,
}: {
  lead: { label: string; value: ReactNode; body?: ReactNode; tone?: Stat['tone']; action?: ReactNode; pulse?: boolean };
  figures: Stat[];
  className?: string;
}) {
  return (
    <section aria-label="Key figures" className={cn('grid overflow-hidden rounded-[28px] bg-cream md:grid-cols-[1.5fr_1fr_1fr]', className)}>
      <div className="flex animate-fade-up flex-col p-6 sm:p-7">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-charcoal">
          {lead.pulse && (
            <span className="relative flex size-2" aria-hidden>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-critical opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-critical" />
            </span>
          )}
          {lead.label}
        </p>
        <p className={cn('mt-3 text-[56px] leading-[0.9] font-semibold tracking-[-0.04em] tabular-nums', STAT_TONE[lead.tone ?? 'default'])}>{lead.value}</p>
        {lead.body && <p className="mt-3 max-w-sm text-sm leading-6 text-charcoal">{lead.body}</p>}
        {lead.action && <div className="mt-5">{lead.action}</div>}
      </div>
      {figures.slice(0, 2).map((f, i) => {
        const inner = (
          <>
            <p className="text-[13px] font-semibold text-charcoal">
              {f.label}
            </p>
            <p className={cn('mt-4 text-[34px] leading-none font-semibold tracking-[-0.03em] tabular-nums', STAT_TONE[f.tone ?? 'default'])}>{f.value}</p>
            {f.hint && <p className="mt-2 text-[13px] text-muted">{f.hint}</p>}
            {f.to && (
              <span className="mt-auto inline-flex items-center gap-1 pt-5 text-[13px] font-semibold text-brand-700">
                View
                <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            )}
          </>
        );
        const cls = 'flex h-full flex-col border-t border-cream-deep p-6 sm:p-7 md:border-t-0 md:border-l';
        return (
          <div key={i} className="animate-fade-up" style={{ animationDelay: `${(i + 1) * 60}ms` }}>
            {f.to ? (
              <Link to={f.to} className={cn(cls, 'group transition-colors hover:bg-[#f3efe7]')}>
                {inner}
              </Link>
            ) : (
              <div className={cls}>{inner}</div>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** Small "See all" style link used in section headers. */
export function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-brand-50">
      {children}
      <ChevronRight className="size-3.5" aria-hidden />
    </Link>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, body, action, className }: { icon?: LucideIcon; title: string; body?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center px-4 py-14 text-center', className)}>
      <span className="grid size-12 place-items-center rounded-full bg-canvas text-muted">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', body, action }: { title?: string; body?: ReactNode; action?: ReactNode }) {
  return <EmptyState icon={AlertCircle} title={title} body={body} action={action} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xs bg-canvas', className)} aria-hidden />;
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line py-3.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="hidden h-4 w-28 sm:block" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Brief simulated load so skeletons are visible on first mount (mirrors a future API call). */
export function useSimulatedLoading(ms = 350) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

/* ---------------- Pagination ---------------- */

export function Pagination({ page, pageCount, onPage, total, pageSize }: { page: number; pageCount: number; onPage: (p: number) => void; total: number; pageSize: number }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const pages: (number | '…')[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (p === 1 || p === pageCount || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 pt-4 text-sm sm:flex-row">
      <p className="text-muted">
        Showing <span className="font-medium text-ink">{from}</span>–<span className="font-medium text-ink">{to}</span> of <span className="font-medium text-ink">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className="grid size-9 place-items-center rounded-full text-charcoal hover:bg-canvas disabled:opacity-35" aria-label="Previous page">
          <ChevronLeft className="size-4" />
        </button>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="px-1 text-muted">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPage(p)}
              aria-current={p === page ? 'page' : undefined}
              className={cn('h-9 min-w-9 rounded-full px-2 text-[13px] font-semibold tabular-nums', p === page ? 'bg-ink text-white' : 'text-charcoal hover:bg-canvas')}
            >
              {p}
            </button>
          ),
        )}
        <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pageCount} className="grid size-9 place-items-center rounded-full text-charcoal hover:bg-canvas disabled:opacity-35" aria-label="Next page">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}

/* ---------------- Tabs ---------------- */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" className={cn('-mx-1 flex gap-2 overflow-x-auto px-1 pb-1', className)}>
      {tabs.map((t, i) => (
        <button
          key={t.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={`${id}-${t.value}`}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          tabIndex={value === t.value ? 0 : -1}
          onClick={() => onChange(t.value)}
          onKeyDown={(e) => onKey(e, i)}
          className={cn(
            'flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors',
            value === t.value ? 'bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-200' : 'bg-wash text-charcoal hover:bg-[#e6e9e8] hover:text-ink',
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={cn('rounded-full px-1.5 text-[11px] font-semibold tabular-nums', value === t.value ? 'bg-brand-600 text-white' : 'bg-white text-muted')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Avatar ---------------- */

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const s = { sm: 'size-7 text-[11px]', md: 'size-9 text-xs', lg: 'size-14 text-lg' }[size];
  // Deterministic, palette-safe background (teal/navy/slate family only).
  const palette = ['bg-brand-700', 'bg-ink-soft', 'bg-brand-600', 'bg-charcoal', 'bg-brand-800'];
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-full font-semibold text-white', s, palette[idx], className)} aria-hidden>
      {initials(name)}
    </span>
  );
}

/* ---------------- Dropdown menu ---------------- */

export function Dropdown({
  trigger,
  children,
  align = 'right',
  label,
  width = 'w-64',
}: {
  trigger: (props: { open: boolean; toggle: () => void; id: string }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  label: string;
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((v) => !v), id })}
      {open && (
        <div
          id={id}
          role="menu"
          aria-label={label}
          className={cn('absolute top-full z-50 mt-2 max-w-[calc(100vw-1.5rem)] origin-top animate-scale-in overflow-hidden rounded-md border border-line bg-white shadow-xl', width, align === 'right' ? 'right-0' : 'left-0')}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon: Icon, children, onClick, danger, to }: { icon?: LucideIcon; children: ReactNode; onClick?: () => void; danger?: boolean; to?: string }) {
  const cls = cn('flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors hover:bg-canvas', danger ? 'text-critical' : 'text-charcoal');
  if (to)
    return (
      <Link role="menuitem" to={to} onClick={onClick} className={cls}>
        {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
        {children}
      </Link>
    );
  return (
    <button role="menuitem" type="button" onClick={onClick} className={cls}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
    </button>
  );
}

/* ---------------- Images ---------------- */

export function ImageWithFallback({ src, alt, className, fallbackLabel }: { src: string; alt: string; className?: string; fallbackLabel?: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (failed) {
    return (
      <div role="img" aria-label={alt} className={cn('flex flex-col items-center justify-center gap-2 bg-ink-soft text-white/70', className)}>
        <ImageOff className="size-7" aria-hidden />
        <span className="px-4 text-center text-xs">{fallbackLabel ?? 'Image unavailable'}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={cn('bg-canvas object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0', className)}
    />
  );
}

/* ---------------- Key/value list ---------------- */

export function DetailList({ items, className, columns = 2 }: { items: { label: string; value: ReactNode }[]; className?: string; columns?: 1 | 2 | 3 }) {
  const grid = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' }[columns];
  return (
    <dl className={cn('grid gap-x-8 gap-y-4', grid, className)}>
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="text-[13px] text-muted">{it.label}</dt>
          <dd className="mt-0.5 text-sm font-medium break-words text-ink">{it.value || <span className="text-subtle">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Notice({ tone = 'info', title, children, icon: IconProp, className, action }: { tone?: 'info' | 'warning' | 'critical' | 'success'; title?: ReactNode; children?: ReactNode; icon?: LucideIcon; className?: string; action?: ReactNode }) {
  const map = {
    info: { cls: 'border-info/30 bg-info-soft text-info', Icon: Info },
    warning: { cls: 'border-warning/30 bg-warning-soft text-warning', Icon: TriangleAlert },
    critical: { cls: 'border-critical/30 bg-critical-soft text-critical', Icon: AlertCircle },
    success: { cls: 'border-success/30 bg-success-soft text-success', Icon: CheckCircle2 },
  }[tone];
  const Icon = IconProp ?? map.Icon;
  return (
    <div role={tone === 'critical' ? 'alert' : 'note'} className={cn('flex gap-3 border-l-[3px] px-4 py-3', map.cls, className)}>
      <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn('text-charcoal', title && 'mt-0.5')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
