import { useMemo, useState } from 'react';
import { Download, ScrollText } from 'lucide-react';
import type { ActivityLog, LogCategory } from '@/types';
import { downloadText, formatDateTime, timeAgo, toCsv } from '@/lib/utils';
import { DataTable, useTable, type Column } from '@/components/ui/DataTable';
import { FilterSelect, SearchInput } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Badges';
import { ROLES } from '@/config/roles';
import { inRange } from '@/components/incidents/IncidentExplorer';
import { toast } from '@/store/toast';

const CAT_LABELS: Record<LogCategory, string> = {
  incident: 'Incident',
  personnel: 'Personnel',
  organisation: 'Organisation',
  user: 'User',
  system: 'System',
  security: 'Security',
  coordination: 'Coordination',
};

export function ActivityLogView({ logs, showActorRole = true, exportName }: { logs: ActivityLog[]; showActorRole?: boolean; exportName?: string }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [actor, setActor] = useState('');
  const [range, setRange] = useState('');
  const actors = useMemo(() => [...new Set(logs.map((l) => l.actor))].sort(), [logs]);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (!s || `${l.action} ${l.target} ${l.details} ${l.actor}`.toLowerCase().includes(s)) &&
        (!cat || l.category === cat) &&
        (!actor || l.actor === actor) &&
        (!range || inRange(l.at, { range, from: '', to: '' })),
    );
  }, [logs, q, cat, actor, range]);

  const cols: Column<ActivityLog>[] = [
    { key: 'at', header: 'When', sortValue: (l) => l.at, cell: (l) => <span className="text-[13px] whitespace-nowrap text-muted" title={formatDateTime(l.at)}>{formatDateTime(l.at)}</span> },
    {
      key: 'actor',
      header: 'Actor',
      sortValue: (l) => l.actor,
      cell: (l) => (
        <div className="text-[13px]">
          <p className="font-medium whitespace-nowrap text-ink">{l.actor}</p>
          {showActorRole && <p className="whitespace-nowrap text-muted">{ROLES[l.actorRole]?.short}</p>}
        </div>
      ),
    },
    { key: 'action', header: 'Action', sortValue: (l) => l.action, cell: (l) => <span className="text-[13px] font-medium">{l.action}</span> },
    { key: 'target', header: 'Target', hideBelow: 'md', cell: (l) => <span className="font-mono text-[12px] whitespace-nowrap">{l.target}</span> },
    { key: 'details', header: 'Details', hideBelow: 'lg', cell: (l) => <span className="block max-w-[340px] truncate text-[13px] text-muted" title={l.details}>{l.details}</span> },
    { key: 'cat', header: 'Category', hideBelow: 'xl', sortValue: (l) => l.category, cell: (l) => <Pill tone={l.category === 'security' ? 'critical' : 'neutral'}>{CAT_LABELS[l.category]}</Pill> },
  ];
  const table = useTable(filtered, cols, { pageSize: 15, initialSort: { key: 'at', dir: 'desc' } });

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search actions, targets or details" label="Search activity" className="sm:max-w-xs sm:flex-1" />
        <FilterSelect label="Category" value={cat} onChange={setCat} options={Object.entries(CAT_LABELS).map(([value, label]) => ({ value, label }))} />
        {actors.length > 1 && <FilterSelect label="Actor" value={actor} onChange={setActor} options={actors} />}
        <FilterSelect label="Date" allLabel="Any time" value={range} onChange={setRange} options={[{ value: '24h', label: 'Last 24 hours' }, { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }]} />
        {exportName && (
          <Button
            variant="secondary"
            size="sm"
            className="sm:ml-auto"
            icon={<Download className="size-3.5" />}
            onClick={() => {
              downloadText(`${exportName}.csv`, toCsv(table.sorted.map((l) => ({ at: l.at, actor: l.actor, role: l.actorRole, action: l.action, target: l.target, details: l.details, category: l.category }))), 'text/csv');
              toast.success('Log exported', `${table.sorted.length} entries.`);
            }}
          >
            Export
          </Button>
        )}
      </div>
      <p className="mb-3 text-[13px] text-muted" aria-live="polite">
        {filtered.length} entries
      </p>
      <DataTable
        table={table}
        columns={cols}
        rowKey={(l) => l.id}
        caption="Activity log"
        empty={{ title: 'No activity found', body: 'Actions you and others take in this demo are recorded here.', icon: ScrollText }}
        renderMobile={(l) => (
          <div>
            <div className="flex justify-between gap-2 text-xs text-muted">
              <span>{l.actor}</span>
              <span>{timeAgo(l.at)}</span>
            </div>
            <p className="mt-0.5 text-sm font-medium">{l.action}</p>
            <p className="text-[13px] text-muted">
              <span className="font-mono">{l.target}</span> · {l.details}
            </p>
          </div>
        )}
      />
    </div>
  );
}
