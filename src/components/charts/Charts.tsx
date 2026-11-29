import { useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Table2 } from 'lucide-react';
import type { Incident } from '@/types';
import { cn, SEVERITY_LABELS, SEVERITY_ORDER, STATUS_LABELS } from '@/lib/utils';

/* Categorical series colours (fixed order, never cycled). Validated for CVD separation on white. */
export const SERIES = ['#00a3a6', '#2563c9', '#e08a00'] as const;
const BAR = '#0a7c77';
const GRID = '#e3e8ed';
const AXIS = '#5b6b7b';

export interface SeriesDef {
  key: string;
  label: string;
}

/** Wraps a chart with a heading, a legend and a chart/table toggle so data is never colour-only. */
export function ChartSection({
  title,
  description,
  children,
  table,
  legend,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  table: { headers: string[]; rows: (string | number)[][] };
  legend?: SeriesDef[];
  className?: string;
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  return (
    <section className={cn('min-w-0', className)}>
      <div className="mb-3 flex items-start justify-between gap-3 border-b border-line pb-2.5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        <div className="flex shrink-0 rounded-full border border-line-strong p-0.5" role="group" aria-label={`${title} view`}>
          {(['chart', 'table'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn('grid size-7 place-items-center rounded-full', view === v ? 'bg-ink text-white' : 'text-muted hover:text-ink')}
              aria-label={v === 'chart' ? 'Show chart' : 'Show table'}
            >
              {v === 'chart' ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
            </button>
          ))}
        </div>
      </div>
      {legend && legend.length > 1 && view === 'chart' && (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-charcoal" aria-label="Legend">
          {legend.map((s, i) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="h-[3px] w-4 rounded-full" style={{ background: SERIES[i] }} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      {view === 'chart' ? (
        children
      ) : (
        <div className="max-h-[300px] overflow-auto">
          <table className="table-base">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                {table.headers.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j} className={j > 0 ? 'tabular-nums' : undefined}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function TooltipBox({ active, payload, label, series }: { active?: boolean; payload?: { dataKey: string; value: number; color?: string }[]; label?: string; series?: SeriesDef[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-sm border border-line bg-white px-3 py-2 text-[13px] shadow-md">
      <p className="mb-1 font-semibold text-ink">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-charcoal">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          {series?.find((s) => s.key === p.dataKey)?.label ?? p.dataKey}
          <span className="ml-auto pl-3 font-semibold tabular-nums text-ink">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({ data, series, height = 240, xKey = 'label' }: { data: Record<string, string | number>[]; series: SeriesDef[]; height?: number; xKey?: string }) {
  return (
    <div style={{ height }} role="img" aria-label={`Line chart: ${series.map((s) => s.label).join(', ')} over time`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={xKey} tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={16} />
          <YAxis allowDecimals={false} tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
          <Tooltip content={<TooltipBox series={series} />} cursor={{ stroke: AXIS, strokeDasharray: '3 3' }} />
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal single-hue bars with direct value labels. */
export function HBarChart({ data, height, color = BAR }: { data: { label: string; value: number }[]; height?: number; color?: string }) {
  const h = height ?? Math.max(120, data.length * 34 + 16);
  return (
    <div style={{ height: h }} role="img" aria-label={`Bar chart: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="label" width={128} tick={{ fill: '#25313d', fontSize: 12 }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: '#f4f6f8' }} content={<TooltipBox series={[{ key: 'value', label: 'Incidents' }]} />} />
          <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false} label={{ position: 'right', fill: '#25313d', fontSize: 12 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const SEV_FILL: Record<string, string> = { critical: '#c42b2b', high: '#d4531c', moderate: '#e08a00', low: '#1d7a45' };

/** Severity distribution uses the reserved status ramp, always with text labels. */
export function SeverityBars({ incidents }: { incidents: Incident[] }) {
  const data = SEVERITY_ORDER.map((s) => ({ key: s, label: SEVERITY_LABELS[s], value: incidents.filter((i) => i.severity === s).length }));
  return (
    <div style={{ height: 180 }} role="img" aria-label={`Severity: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 18, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#25313d', fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
          <YAxis allowDecimals={false} tick={{ fill: AXIS, fontSize: 12 }} tickLine={false} axisLine={false} width={44} />
          <Tooltip cursor={{ fill: '#f4f6f8' }} content={<TooltipBox series={[{ key: 'value', label: 'Incidents' }]} />} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} label={{ position: 'top', fill: '#25313d', fontSize: 12 }}>
            {data.map((d) => (
              <Cell key={d.key} fill={SEV_FILL[d.key]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------------- analytics helpers ---------------- */

const DAY = 86400000;

export function dailySeries(incidents: Incident[], days: number) {
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  const end = now.getTime();
  const start = end - days * DAY + 1;
  const buckets = Array.from({ length: days }, (_, i) => {
    const d = new Date(start + i * DAY);
    return { label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), reported: 0, resolved: 0, critical: 0 };
  });
  for (const i of incidents) {
    const t = Date.parse(i.submittedAt);
    if (t < start || t > end) continue;
    const b = buckets[Math.floor((t - start) / DAY)];
    b.reported += 1;
    if (i.severity === 'critical') b.critical += 1;
  }
  for (const i of incidents) {
    if (!['resolved', 'closed'].includes(i.status)) continue;
    const ev = [...i.timeline].reverse().find((e) => e.status === 'resolved' || e.status === 'closed');
    const t = ev ? Date.parse(ev.at) : Date.parse(i.updatedAt);
    if (t < start || t > end) continue;
    buckets[Math.floor((t - start) / DAY)].resolved += 1;
  }
  return buckets;
}

export function countBy<T>(rows: T[], key: (r: T) => string, labels?: Record<string, string>) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
  return [...m.entries()].map(([k, value]) => ({ key: k, label: labels?.[k] ?? k, value })).sort((a, b) => b.value - a.value);
}

/** Minutes from submission to the first verification/assignment event. */
export function responseMinutes(i: Incident) {
  const ev = i.timeline.find((e) => e.status === 'verified' || e.status === 'assigned');
  if (!ev) return null;
  return Math.max(0, Math.round((Date.parse(ev.at) - Date.parse(i.submittedAt)) / 60000));
}

export function median(nums: number[]) {
  if (nums.length === 0) return null;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function formatMinutes(m: number | null) {
  if (m == null) return '—';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

export const STATUS_TABLE = (incidents: Incident[]) => countBy(incidents, (i) => i.status, STATUS_LABELS);
