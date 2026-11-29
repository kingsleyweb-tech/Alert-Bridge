import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Download, FileSearch, RotateCcw } from 'lucide-react';
import type { Incident, IncidentStatus, RoleKey } from '@/types';
import { useStore } from '@/store/useStore';
import { incidentPath, useOrgLookup, useRole, useUnitLookup } from '@/hooks/useScope';
import { REGIONS, REGION_NAMES } from '@/data/ghana';
import {
  cn,
  downloadText,
  durationSince,
  ESCALATION_LABELS,
  formatDate,
  formatDateTime,
  SEVERITY_LABELS,
  SEVERITY_RANK,
  STATUS_LABELS,
  timeAgo,
  toCsv,
} from '@/lib/utils';
import { DataTable, useTable, type Column } from '@/components/ui/DataTable';
import { FilterSelect, SearchInput } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { SeverityBar, CategoryLabel, EscalationBadge, SeverityIndicator, StatusBadge } from '@/components/ui/Badges';
import { toast } from '@/store/toast';

export type ExplorerColumn =
  | 'ref'
  | 'title'
  | 'category'
  | 'severity'
  | 'status'
  | 'location'
  | 'region'
  | 'submitted'
  | 'age'
  | 'org'
  | 'units'
  | 'escalation'
  | 'updated'
  | 'latest';

export interface ExplorerFilters {
  q: string;
  category: string;
  severity: string;
  status: string;
  region: string;
  district: string;
  org: string;
  range: string;
  from: string;
  to: string;
}

const EMPTY: ExplorerFilters = { q: '', category: '', severity: '', status: '', region: '', district: '', org: '', range: '', from: '', to: '' };

const RANGES = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom range' },
];

export function inRange(iso: string, f: Pick<ExplorerFilters, 'range' | 'from' | 'to'>) {
  const t = Date.parse(iso);
  const now = Date.now();
  const H = 3600000;
  switch (f.range) {
    case '24h':
      return t >= now - 24 * H;
    case '7d':
      return t >= now - 7 * 24 * H;
    case '30d':
      return t >= now - 30 * 24 * H;
    case '90d':
      return t >= now - 90 * 24 * H;
    case 'custom': {
      const from = f.from ? Date.parse(f.from) : -Infinity;
      const to = f.to ? Date.parse(f.to) + 24 * H - 1 : Infinity;
      return t >= from && t <= to;
    }
    default:
      return true;
  }
}

export function IncidentExplorer({
  incidents,
  columns = ['ref', 'title', 'category', 'severity', 'status', 'location', 'submitted'],
  filters: show = ['category', 'severity', 'status', 'region', 'date'],
  statusOptions,
  pageSize = 10,
  initial,
  exportName,
  emptyTitle = 'No incidents match',
  emptyBody,
  role: roleOverride,
  highlightCritical = true,
}: {
  incidents: Incident[];
  columns?: ExplorerColumn[];
  filters?: ('category' | 'severity' | 'status' | 'region' | 'district' | 'org' | 'date')[];
  statusOptions?: IncidentStatus[];
  pageSize?: number;
  initial?: Partial<ExplorerFilters>;
  exportName?: string;
  emptyTitle?: string;
  emptyBody?: string;
  role?: RoleKey;
  highlightCritical?: boolean;
}) {
  const roleNow = useRole();
  const role = roleOverride ?? roleNow;
  const navigate = useNavigate();
  const categories = useStore((s) => s.categories);
  const orgLookup = useOrgLookup();
  const unitLookup = useUnitLookup();
  const [f, setF] = useState<ExplorerFilters>({ ...EMPTY, ...initial });
  const set = (patch: Partial<ExplorerFilters>) => setF((prev) => ({ ...prev, ...patch }));

  const orgOptions = useMemo(() => {
    const ids = new Set(incidents.flatMap((i) => i.orgIds));
    return [...ids].map((id) => ({ value: id, label: orgLookup(id)?.shortName ?? id })).sort((a, b) => a.label.localeCompare(b.label));
  }, [incidents, orgLookup]);

  const filtered = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return incidents.filter((i) => {
      if (q) {
        const hay = `${i.ref} ${i.title} ${i.description} ${i.location.town} ${i.location.landmark} ${i.location.district} ${i.reporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (f.category && i.category !== f.category) return false;
      if (f.severity && i.severity !== f.severity) return false;
      if (f.status) {
        if (f.status === '__open' && ['resolved', 'closed', 'rejected'].includes(i.status)) return false;
        if (f.status !== '__open' && i.status !== f.status) return false;
      }
      if (f.region && i.location.region !== f.region) return false;
      if (f.district && i.location.district !== f.district) return false;
      if (f.org && !i.orgIds.includes(f.org)) return false;
      if (f.range && !inRange(i.submittedAt, f)) return false;
      return true;
    });
  }, [incidents, f]);

  const colDefs: Record<ExplorerColumn, Column<Incident>> = {
    ref: { key: 'ref', header: 'Reference', sortValue: (i) => i.ref, cell: (i) => <span className="font-mono text-[13px] font-semibold whitespace-nowrap text-ink">{i.ref}</span> },
    title: {
      key: 'title',
      header: 'Incident',
      sortValue: (i) => i.title,
      className: 'min-w-[200px]',
      cell: (i) => (
        <div className="max-w-[320px]">
          <p className="truncate font-medium text-ink">{i.title}</p>
          {!columns.includes('location') && <p className="truncate text-[13px] text-muted">{i.location.town}</p>}
        </div>
      ),
    },
    category: { key: 'category', header: 'Category', sortValue: (i) => i.category, hideBelow: 'lg', cell: (i) => <CategoryLabel id={i.category} className="text-[13px]" /> },
    severity: { key: 'severity', header: 'Severity', sortValue: (i) => SEVERITY_RANK[i.severity], cell: (i) => <SeverityIndicator severity={i.severity} /> },
    status: { key: 'status', header: 'Status', sortValue: (i) => i.status, cell: (i) => <StatusBadge status={i.status} /> },
    location: {
      key: 'location',
      header: 'Location',
      sortValue: (i) => `${i.location.town}`,
      hideBelow: 'md',
      cell: (i) => (
        <div className="max-w-[200px] text-[13px]">
          <p className="truncate text-ink">{i.location.town || i.location.region}</p>
          <p className="truncate text-muted">{i.location.landmark || i.location.district}</p>
        </div>
      ),
    },
    region: { key: 'region', header: 'Region', sortValue: (i) => i.location.region, hideBelow: 'xl', cell: (i) => <span className="text-[13px] whitespace-nowrap">{i.location.region}</span> },
    submitted: { key: 'submitted', header: 'Submitted', sortValue: (i) => i.submittedAt, hideBelow: 'sm', cell: (i) => <span className="text-[13px] whitespace-nowrap text-muted" title={formatDateTime(i.submittedAt)}>{formatDate(i.submittedAt)}</span> },
    age: { key: 'age', header: 'Since submission', sortValue: (i) => i.submittedAt, hideBelow: 'sm', cell: (i) => <span className="font-mono text-[13px] whitespace-nowrap tabular-nums">{durationSince(i.submittedAt)}</span> },
    org: {
      key: 'org',
      header: 'Organisation',
      hideBelow: 'lg',
      sortValue: (i) => orgLookup(i.leadOrgId)?.shortName ?? '',
      cell: (i) => (
        <span className="text-[13px] whitespace-nowrap">
          {orgLookup(i.leadOrgId)?.shortName ?? '—'}
          {i.orgIds.length > 1 && <span className="text-muted"> +{i.orgIds.length - 1}</span>}
        </span>
      ),
    },
    units: {
      key: 'units',
      header: 'Assigned team',
      hideBelow: 'lg',
      cell: (i) =>
        i.unitIds.length ? (
          <span className="text-[13px] whitespace-nowrap">
            {unitLookup(i.unitIds[0])?.callSign ?? '—'}
            {i.unitIds.length > 1 && <span className="text-muted"> +{i.unitIds.length - 1}</span>}
          </span>
        ) : (
          <span className="text-[13px] text-subtle">Unassigned</span>
        ),
    },
    escalation: { key: 'escalation', header: 'Escalation', sortValue: (i) => ['normal', 'elevated', 'high_priority', 'critical'].indexOf(i.escalation), hideBelow: 'md', cell: (i) => <EscalationBadge level={i.escalation} /> },
    updated: { key: 'updated', header: 'Updated', sortValue: (i) => i.updatedAt, hideBelow: 'md', cell: (i) => <span className="text-[13px] whitespace-nowrap text-muted">{timeAgo(i.updatedAt)}</span> },
    latest: {
      key: 'latest',
      header: 'Latest update',
      hideBelow: 'xl',
      cell: (i) => {
        const last = [...i.timeline].reverse().find((t) => role !== 'public' || t.visibility === 'public');
        return <span className="block max-w-[220px] truncate text-[13px] text-muted">{last?.title ?? '—'}</span>;
      },
    },
  };
  const cols = columns.map((c) => colDefs[c]);
  const table = useTable(filtered, cols, { pageSize, initialSort: { key: columns.includes('submitted') || columns.includes('age') ? (columns.includes('submitted') ? 'submitted' : 'age') : 'ref', dir: 'desc' } });

  const activeCount = Object.entries(f).filter(([k, v]) => v && k !== 'from' && k !== 'to').length;

  const exportCsv = () => {
    const rows = table.sorted.map((i) => ({
      reference: i.ref,
      title: i.title,
      category: categories.find((c) => c.id === i.category)?.name ?? i.category,
      severity: SEVERITY_LABELS[i.severity],
      status: STATUS_LABELS[i.status],
      escalation: ESCALATION_LABELS[i.escalation],
      region: i.location.region,
      district: i.location.district,
      town: i.location.town,
      submitted: i.submittedAt,
      lead_organisation: orgLookup(i.leadOrgId)?.name ?? '',
      demo_record: 'yes',
    }));
    downloadText(`${exportName ?? 'alert-bridge-incidents'}-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), 'text/csv');
    toast.success('Export ready', `${rows.length} demonstration records downloaded as CSV.`);
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search reference, title, place or reporter" label="Search incidents" className="sm:max-w-sm sm:flex-1" />
          <div className="flex items-center gap-2 sm:ml-auto">
            {activeCount > 0 && (
              <Button variant="ghost" size="sm" icon={<RotateCcw className="size-3.5" />} onClick={() => setF({ ...EMPTY })}>
                Clear filters
              </Button>
            )}
            {exportName && (
              <Button variant="secondary" size="sm" icon={<Download className="size-3.5" />} onClick={exportCsv}>
                Export CSV
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filters">
          {show.includes('category') && (
            <FilterSelect label="Category" value={f.category} onChange={(category) => set({ category })} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
          )}
          {show.includes('severity') && (
            <FilterSelect label="Severity" value={f.severity} onChange={(severity) => set({ severity })} options={(['critical', 'high', 'moderate', 'low'] as const).map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))} />
          )}
          {show.includes('status') && (
            <FilterSelect
              label="Status"
              value={f.status}
              onChange={(status) => set({ status })}
              options={[{ value: '__open', label: 'All open' }, ...(statusOptions ?? (Object.keys(STATUS_LABELS) as IncidentStatus[])).map((s) => ({ value: s, label: STATUS_LABELS[s] }))]}
            />
          )}
          {show.includes('region') && <FilterSelect label="Region" value={f.region} onChange={(region) => set({ region, district: '' })} options={REGION_NAMES} />}
          {show.includes('district') && f.region && <FilterSelect label="District" value={f.district} onChange={(district) => set({ district })} options={REGIONS[f.region] ?? []} />}
          {show.includes('org') && orgOptions.length > 1 && <FilterSelect label="Organisation" value={f.org} onChange={(org) => set({ org })} options={orgOptions} />}
          {show.includes('date') && <FilterSelect label="Date" allLabel="Any time" value={f.range} onChange={(range) => set({ range })} options={RANGES} />}
          {f.range === 'custom' && (
            <div className="flex items-center gap-1.5 text-[13px]">
              <label className="sr-only" htmlFor="ex-from">
                From date
              </label>
              <input id="ex-from" type="date" value={f.from} onChange={(e) => set({ from: e.target.value })} className="h-9 rounded-full border border-line-strong px-3 text-[13px]" />
              <span className="text-muted">to</span>
              <label className="sr-only" htmlFor="ex-to">
                To date
              </label>
              <input id="ex-to" type="date" value={f.to} onChange={(e) => set({ to: e.target.value })} className="h-9 rounded-full border border-line-strong px-3 text-[13px]" />
            </div>
          )}
        </div>
        <p className="text-[13px] text-muted" aria-live="polite">
          {filtered.length} of {incidents.length} incidents
          {activeCount > 0 && ` · ${activeCount} filter${activeCount > 1 ? 's' : ''} applied`}
        </p>
      </div>
      <DataTable
        table={table}
        columns={cols}
        rowKey={(i) => i.id}
        caption="Incidents"
        onRowClick={(i) => navigate(incidentPath(role, i.id))}
        rowClassName={(i) => cn(highlightCritical && i.severity === 'critical' && !['resolved', 'closed', 'rejected'].includes(i.status) && 'bg-critical-soft/50 hover:bg-critical-soft!')}
        empty={{ title: emptyTitle, body: emptyBody ?? 'Try a different search term or clear the filters.', icon: FileSearch }}
        renderMobile={(i) => (
          <div className="flex gap-3">
            <SeverityBar severity={i.severity} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-muted">{i.ref}</span>
                <span className="text-xs text-muted">{timeAgo(i.submittedAt)}</span>
              </div>
              <p className="mt-0.5 truncate font-medium text-ink">{i.title}</p>
              <p className="truncate text-[13px] text-muted">
                {i.location.town || i.location.region}
                {i.location.landmark && ` · ${i.location.landmark}`}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <StatusBadge status={i.status} />
                <SeverityIndicator severity={i.severity} />
              </div>
            </div>
          </div>
        )}
      />
    </div>
  );
}
