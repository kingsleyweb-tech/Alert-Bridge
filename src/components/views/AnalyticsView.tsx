import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { Incident } from '@/types';
import { useStore } from '@/store/useStore';
import { useOrgLookup } from '@/hooks/useScope';
import { downloadText, SEVERITY_LABELS, STATUS_LABELS, toCsv } from '@/lib/utils';
import { ChartSection, countBy, dailySeries, formatMinutes, HBarChart, median, responseMinutes, SeverityBars, TrendChart } from '@/components/charts/Charts';
import { StatStrip } from '@/components/ui/Misc';
import { Segmented } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { DemoTag } from '@/components/ui/Badges';
import { toast } from '@/store/toast';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
] as const;

export function AnalyticsView({ incidents, breakdown = 'region', exportName = 'analytics' }: { incidents: Incident[]; breakdown?: 'region' | 'org' | 'town'; exportName?: string }) {
  const [range, setRange] = useState<'7' | '30' | '90'>('30');
  const categories = useStore((s) => s.categories);
  const orgLookup = useOrgLookup();
  const days = Number(range);
  const windowed = useMemo(() => incidents.filter((i) => Date.parse(i.submittedAt) >= Date.now() - days * 86400000), [incidents, days]);

  const series = useMemo(() => dailySeries(incidents, days), [incidents, days]);
  const catLabels = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const byCategory = countBy(windowed, (i) => i.category, catLabels);
  const byStatus = countBy(windowed, (i) => i.status, STATUS_LABELS);
  const byArea =
    breakdown === 'org'
      ? countBy(windowed, (i) => orgLookup(i.leadOrgId)?.shortName ?? i.leadOrgId)
      : breakdown === 'town'
        ? countBy(windowed, (i) => i.location.town || i.location.district)
        : countBy(windowed, (i) => i.location.region);
  const responseTimes = windowed.map(responseMinutes).filter((m): m is number => m != null);
  const resolved = windowed.filter((i) => ['resolved', 'closed'].includes(i.status)).length;
  const rejected = windowed.filter((i) => i.status === 'rejected').length;
  const resolutionRate = windowed.length ? Math.round((resolved / windowed.length) * 100) : 0;

  const exportCsv = () => {
    const rows = series.map((d) => ({ date: d.label, reported: d.reported, resolved: d.resolved, critical: d.critical }));
    downloadText(`${exportName}-${range}d.csv`, toCsv(rows), 'text/csv');
    toast.success('Analytics exported', 'Daily figures for the selected period (demonstration data).');
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Segmented label="Period" value={range} onChange={setRange} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} />
          <DemoTag>Simulated figures</DemoTag>
        </div>
        <Button variant="secondary" size="sm" icon={<Download className="size-3.5" />} onClick={exportCsv}>
          Export CSV
        </Button>
      </div>

      <StatStrip
        stats={[
          { label: 'Reports in period', value: windowed.length },
          { label: 'Critical', value: windowed.filter((i) => i.severity === 'critical').length, tone: 'critical' },
          { label: 'Resolved or closed', value: resolved, tone: 'success' },
          { label: 'Resolution rate', value: `${resolutionRate}%` },
          { label: 'Median time to verify', value: formatMinutes(median(responseTimes)), hint: `${responseTimes.length} measured` },
          { label: 'Not progressed', value: rejected },
        ]}
      />

      <ChartSection
        title="Reports and resolutions per day"
        description={`Last ${days} days`}
        legend={[
          { key: 'reported', label: 'Reported' },
          { key: 'resolved', label: 'Resolved' },
          { key: 'critical', label: 'Critical reported' },
        ]}
        table={{ headers: ['Date', 'Reported', 'Resolved', 'Critical'], rows: series.map((d) => [d.label, d.reported, d.resolved, d.critical]) }}
      >
        <TrendChart
          data={series}
          series={[
            { key: 'reported', label: 'Reported' },
            { key: 'resolved', label: 'Resolved' },
            { key: 'critical', label: 'Critical reported' },
          ]}
        />
      </ChartSection>

      <div className="grid gap-10 lg:grid-cols-2">
        <ChartSection title="By category" table={{ headers: ['Category', 'Incidents'], rows: byCategory.map((d) => [d.label, d.value]) }}>
          <HBarChart data={byCategory} />
        </ChartSection>
        <ChartSection title="By severity" table={{ headers: ['Severity', 'Incidents'], rows: (['critical', 'high', 'moderate', 'low'] as const).map((s) => [SEVERITY_LABELS[s], windowed.filter((i) => i.severity === s).length]) }}>
          <SeverityBars incidents={windowed} />
        </ChartSection>
        <ChartSection title="By status" table={{ headers: ['Status', 'Incidents'], rows: byStatus.map((d) => [d.label, d.value]) }}>
          <HBarChart data={byStatus} color="#2563c9" />
        </ChartSection>
        <ChartSection
          title={breakdown === 'org' ? 'By lead organisation' : breakdown === 'town' ? 'By town or area' : 'By region'}
          table={{ headers: [breakdown === 'org' ? 'Organisation' : breakdown === 'town' ? 'Area' : 'Region', 'Incidents'], rows: byArea.map((d) => [d.label, d.value]) }}
        >
          <HBarChart data={byArea.slice(0, 8)} />
        </ChartSection>
      </div>
    </div>
  );
}
