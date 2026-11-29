import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import type { Incident, ResponseUnit } from '@/types';
import { useStore } from '@/store/useStore';
import { incidentPath, useRole } from '@/hooks/useScope';
import { cn, OPEN_STATUSES, SEVERITY_LABELS, SEVERITY_ORDER, SEVERITY_RANK, STATUS_LABELS, timeAgo } from '@/lib/utils';
import { FilterSelect, Toggle } from '@/components/ui/Field';
import { SeverityBar, SeverityIndicator, StatusBadge } from '@/components/ui/Badges';
import { EmptyState } from '@/components/ui/Misc';
import { IncidentMap, MapLegend } from '@/components/map/IncidentMap';

type FilterKey = 'category' | 'severity' | 'status' | 'org' | 'region';

/** Map with a filter bar and a synced incident list. Selecting either side highlights the other. */
export function MapExplorer({
  incidents,
  units = [],
  filters = ['category', 'severity', 'status'],
  height = 560,
}: {
  incidents: Incident[];
  units?: ResponseUnit[];
  filters?: FilterKey[];
  height?: number;
}) {
  const role = useRole();
  const categories = useStore((s) => s.categories);
  const organisations = useStore((s) => s.organisations);
  const [f, setF] = useState({ category: '', severity: '', status: 'open', org: '', region: '' });
  const [showUnits, setShowUnits] = useState(units.length > 0);
  const [active, setActive] = useState<string | undefined>();

  const orgOptions = useMemo(() => {
    const ids = new Set(incidents.flatMap((i) => i.orgIds));
    return organisations.filter((o) => ids.has(o.id)).map((o) => ({ value: o.id, label: o.shortName }));
  }, [incidents, organisations]);
  const regionOptions = useMemo(() => [...new Set(incidents.map((i) => i.location.region))].sort(), [incidents]);

  const shown = useMemo(
    () =>
      incidents
        .filter((i) => {
          if (f.category && i.category !== f.category) return false;
          if (f.severity && i.severity !== f.severity) return false;
          if (f.status === 'open' && !OPEN_STATUSES.includes(i.status)) return false;
          if (f.status && f.status !== 'open' && i.status !== f.status) return false;
          if (f.org && !i.orgIds.includes(f.org)) return false;
          if (f.region && i.location.region !== f.region) return false;
          return true;
        })
        .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || b.submittedAt.localeCompare(a.submittedAt)),
    [incidents, f],
  );
  const shownUnits = useMemo(() => (showUnits ? units.filter((u) => !f.org || u.orgId === f.org) : []), [units, showUnits, f.org]);
  const fitKey = JSON.stringify(f);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {filters.includes('category') && <FilterSelect label="Category" value={f.category} onChange={set('category')} options={categories.map((c) => ({ value: c.id, label: c.name }))} />}
        {filters.includes('severity') && <FilterSelect label="Severity" value={f.severity} onChange={set('severity')} options={SEVERITY_ORDER.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))} />}
        {filters.includes('status') && (
          <FilterSelect
            label="Status"
            allLabel="Any"
            value={f.status}
            onChange={set('status')}
            options={[{ value: 'open', label: 'All open' }, ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))]}
          />
        )}
        {filters.includes('org') && <FilterSelect label="Organisation" value={f.org} onChange={set('org')} options={orgOptions} />}
        {filters.includes('region') && <FilterSelect label="Region" value={f.region} onChange={set('region')} options={regionOptions} />}
        {(f.category || f.severity || f.status !== 'open' || f.org || f.region) && (
          <button type="button" className="px-2 text-[13px] font-medium text-brand-700 hover:underline" onClick={() => setF({ category: '', severity: '', status: 'open', org: '', region: '' })}>
            Reset filters
          </button>
        )}
        {units.length > 0 && (
          <div className="ml-auto">
            <Toggle checked={showUnits} onChange={setShowUnits} label="Show units" />
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <IncidentMap incidents={shown} units={shownUnits} height={height} activeId={active} onSelect={(i) => setActive(i.id)} linkFor={(i) => incidentPath(role, i.id)} fitKey={fitKey} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <MapLegend showUnits={showUnits && units.length > 0} />
            <p className="text-[13px] text-muted">
              {shown.length} incident{shown.length === 1 ? '' : 's'}
              {showUnits && units.length > 0 && ` · ${shownUnits.length} units`}
            </p>
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="border-b border-line pb-2.5 text-[15px] font-semibold">Incidents on the map</h2>
          {shown.length === 0 ? (
            <EmptyState icon={MapPin} title="No incidents match" body="Change the filters to see more." />
          ) : (
            <ul className="max-h-[520px] divide-y divide-line overflow-y-auto" aria-label="Incidents shown on the map">
              {shown.map((i) => (
                <li key={i.id}>
                  <div className={cn('flex items-start gap-3 px-1 py-3 transition-colors', active === i.id ? 'bg-brand-50' : 'hover:bg-mist')}>
                    <button type="button" onClick={() => setActive(i.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-pressed={active === i.id}>
                      <SeverityBar severity={i.severity} className="min-h-9" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{i.title}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                          <SeverityIndicator severity={i.severity} compact /> <StatusBadge status={i.status} /> {i.location.town} · {timeAgo(i.submittedAt)}
                        </span>
                      </span>
                    </button>
                    <Link to={incidentPath(role, i.id)} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-white hover:text-ink" aria-label={`Open ${i.ref}`}>
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/** Compact list of incidents used on overview pages. */
export function IncidentList({ incidents, empty = 'Nothing here right now.', limit = 6 }: { incidents: Incident[]; empty?: string; limit?: number }) {
  const role = useRole();
  if (incidents.length === 0)
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-wash px-4 py-5 text-sm text-muted">
        <CheckCircle2 className="size-5 text-success" aria-hidden />
        {empty}
      </div>
    );
  return (
    <ul className="-mx-2">
      {incidents.slice(0, limit).map((i) => (
        <li key={i.id} className="group/row">
          <Link to={incidentPath(role, i.id)} className="flex items-stretch gap-3 rounded-2xl px-2 transition-colors hover:bg-wash">
            <SeverityBar severity={i.severity} className="my-3" />
            <span className="flex min-w-0 flex-1 flex-col gap-1 border-b border-line py-3 group-last/row:border-transparent">
              <span className="flex items-baseline gap-3">
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{i.title}</span>
                <span className={cn('shrink-0 text-xs tabular-nums', i.severity === 'critical' ? 'font-semibold text-critical' : 'text-muted')}>{timeAgo(i.updatedAt)}</span>
              </span>
              <span className="flex items-center gap-2 text-[13px] text-muted">
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-mono text-xs">{i.ref}</span> · {SEVERITY_LABELS[i.severity]} · {i.location.town}
                </span>
                <StatusBadge status={i.status} className="shrink-0" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
