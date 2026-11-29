import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Pencil, Plus, Trash2, Truck, Users } from 'lucide-react';
import type { ResponseUnit, UnitStatus } from '@/types';
import { useStore } from '@/store/useStore';
import { incidentPath, useOrgLookup, useRole, useScopedIncidents, useScopedUnits } from '@/hooks/useScope';
import { DEMO_ORG_ID } from '@/data/seed';
import { TOWNS } from '@/data/ghana';
import { UNIT_STATUS_LABELS } from '@/lib/utils';
import { DataTable, useTable, type Column } from '@/components/ui/DataTable';
import { FilterSelect, SearchInput, SelectInput, TextInput } from '@/components/ui/Field';
import { Button, IconButton } from '@/components/ui/Button';
import { UnitStatusBadge } from '@/components/ui/Badges';
import { StatStrip } from '@/components/ui/Misc';
import { ConfirmDialog, Drawer } from '@/components/ui/Overlay';
import { IncidentMap } from '@/components/map/IncidentMap';
import { toast } from '@/store/toast';

const STATUSES = Object.keys(UNIT_STATUS_LABELS) as UnitStatus[];
const MANUAL: UnitStatus[] = ['available', 'off_duty', 'maintenance', 'en_route', 'on_scene'];

export function UnitsView({ manage = false, showMap = false, showOrg = false }: { manage?: boolean; showMap?: boolean; showOrg?: boolean }) {
  const role = useRole();
  const units = useScopedUnits();
  const incidents = useScopedIncidents();
  const allIncidents = useStore((s) => s.incidents);
  const personnel = useStore((s) => s.personnel);
  const setUnitStatus = useStore((s) => s.setUnitStatus);
  const deleteUnit = useStore((s) => s.deleteUnit);
  const orgLookup = useOrgLookup();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [org, setOrg] = useState('');
  const [editing, setEditing] = useState<ResponseUnit | 'new' | null>(null);
  const [deleting, setDeleting] = useState<ResponseUnit | null>(null);

  const assignment = useMemo(() => {
    const m = new Map<string, { id: string; ref: string }>();
    for (const i of allIncidents) if (!['resolved', 'closed', 'rejected'].includes(i.status)) for (const u of i.unitIds) m.set(u, { id: i.id, ref: i.ref });
    return m;
  }, [allIncidents]);

  const filtered = units.filter(
    (u) => (!q || `${u.name} ${u.callSign} ${u.town} ${u.type}`.toLowerCase().includes(q.toLowerCase())) && (!status || u.status === status) && (!org || u.orgId === org),
  );
  const orgs = [...new Set(units.map((u) => u.orgId))];

  const cols: Column<ResponseUnit>[] = [
    { key: 'cs', header: 'Call sign', sortValue: (u) => u.callSign, cell: (u) => <span className="font-mono text-[13px] font-semibold">{u.callSign}</span> },
    { key: 'name', header: 'Unit', sortValue: (u) => u.name, cell: (u) => <div><p className="font-medium">{u.name}</p><p className="text-[13px] text-muted">{u.type}</p></div> },
    ...(showOrg ? [{ key: 'org', header: 'Organisation', hideBelow: 'lg' as const, sortValue: (u: ResponseUnit) => orgLookup(u.orgId)?.shortName ?? '', cell: (u: ResponseUnit) => <span className="text-[13px]">{orgLookup(u.orgId)?.shortName}</span> }] : []),
    { key: 'base', header: 'Base', hideBelow: 'md', sortValue: (u) => u.town, cell: (u) => <span className="text-[13px]">{u.town}, {u.region}</span> },
    { key: 'crew', header: 'Crew', hideBelow: 'md', sortValue: (u) => u.personnelCount, cell: (u) => <span className="inline-flex items-center gap-1 text-[13px] tabular-nums"><Users className="size-3.5 text-muted" aria-hidden />{u.personnelCount}</span> },
    {
      key: 'status',
      header: 'Status',
      sortValue: (u) => u.status,
      cell: (u) =>
        manage ? (
          <select
            aria-label={`Status for ${u.callSign}`}
            value={u.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              setUnitStatus(u.id, e.target.value as UnitStatus);
              toast.success('Unit status updated', `${u.callSign}: ${UNIT_STATUS_LABELS[e.target.value as UnitStatus]}`);
            }}
            className="h-8 rounded-full border border-line-strong bg-white px-2.5 text-[13px]"
          >
            {(MANUAL.includes(u.status) ? MANUAL : [u.status, ...MANUAL]).map((s) => (
              <option key={s} value={s}>
                {UNIT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        ) : (
          <UnitStatusBadge status={u.status} />
        ),
    },
    {
      key: 'inc',
      header: 'Current incident',
      hideBelow: 'lg',
      cell: (u) => {
        const a = assignment.get(u.id);
        const visible = a && incidents.some((i) => i.id === a.id);
        return a ? (visible ? <Link to={incidentPath(role, a.id)} className="font-mono text-[13px] font-semibold text-brand-700 hover:underline">{a.ref}</Link> : <span className="font-mono text-[13px]">{a.ref}</span>) : <span className="text-[13px] text-subtle">—</span>;
      },
    },
    ...(manage
      ? [
          {
            key: 'actions',
            header: <span className="sr-only">Actions</span>,
            cell: (u: ResponseUnit) => (
              <div className="flex justify-end gap-0.5">
                <IconButton label={`Edit ${u.callSign}`} onClick={() => setEditing(u)}>
                  <Pencil className="size-4" />
                </IconButton>
                <IconButton label={`Delete ${u.callSign}`} onClick={() => setDeleting(u)} disabled={assignment.has(u.id)}>
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            ),
          },
        ]
      : []),
  ];
  const table = useTable(filtered, cols, { pageSize: 12, initialSort: { key: 'cs', dir: 'asc' } });
  const count = (s: UnitStatus[]) => units.filter((u) => s.includes(u.status)).length;

  return (
    <div className="space-y-8">
      <StatStrip
        stats={[
          { label: 'Units', value: units.length, icon: Truck },
          { label: 'Available', value: count(['available']), tone: 'success' },
          { label: 'Committed', value: count(['assigned', 'en_route', 'on_scene']), tone: 'brand' },
          { label: 'Unavailable', value: count(['off_duty', 'maintenance']) },
        ]}
      />
      {showMap && <IncidentMap incidents={[]} units={filtered} height={340} />}
      <div>
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search call sign, name or base" label="Search units" className="sm:max-w-xs sm:flex-1" />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: UNIT_STATUS_LABELS[s] }))} />
          {showOrg && orgs.length > 1 && <FilterSelect label="Organisation" value={org} onChange={setOrg} options={orgs.map((o) => ({ value: o, label: orgLookup(o)?.shortName ?? o }))} />}
          {manage && (
            <Button size="sm" className="sm:ml-auto" icon={<Plus className="size-3.5" />} onClick={() => setEditing('new')}>
              Add unit
            </Button>
          )}
        </div>
        <DataTable
          table={table}
          columns={cols}
          rowKey={(u) => u.id}
          caption="Response units"
          empty={{ title: 'No units found', icon: Truck }}
          renderMobile={(u) => (
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-semibold text-muted">{u.callSign}</p>
                <p className="truncate font-medium">{u.name}</p>
                <p className="text-[13px] text-muted">
                  {u.town} · {u.personnelCount} crew
                </p>
              </div>
              <UnitStatusBadge status={u.status} />
              {manage && (
                <IconButton label={`Edit ${u.callSign}`} onClick={() => setEditing(u)}>
                  <Pencil className="size-4" />
                </IconButton>
              )}
            </div>
          )}
        />
      </div>
      {manage && <UnitDrawer key={editing === 'new' ? 'new' : editing?.id ?? 'none'} unit={editing} onClose={() => setEditing(null)} personnelCount={personnel.filter((p) => p.orgId === DEMO_ORG_ID).length} />}
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        tone="danger"
        title={`Delete ${deleting?.callSign}?`}
        body="The unit will be removed from your organisation’s roster in this demo. This cannot be undone without resetting the demo."
        confirmLabel="Delete unit"
        onConfirm={() => {
          if (deleting) {
            deleteUnit(deleting.id);
            toast.success('Unit deleted', deleting.callSign);
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}

function UnitDrawer({ unit, onClose, personnelCount }: { unit: ResponseUnit | 'new' | null; onClose: () => void; personnelCount: number }) {
  const upsert = useStore((s) => s.upsertUnit);
  const org = useStore((s) => s.organisations.find((o) => o.id === DEMO_ORG_ID));
  const existing = unit && unit !== 'new' ? unit : null;
  const towns = TOWNS.filter((t) => org?.regions.includes(t.region) ?? true);
  const [f, setF] = useState({
    name: existing?.name ?? '',
    callSign: existing?.callSign ?? '',
    type: existing?.type ?? 'Fire tender',
    town: existing?.town ?? towns[0]?.name ?? 'Accra',
    personnelCount: String(existing?.personnelCount ?? 4),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const dirty = existing ? f.name !== existing.name || f.callSign !== existing.callSign : !!f.name || !!f.callSign;
  const save = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 3) e.name = 'Enter a unit name.';
    if (!/^[A-Z0-9-]{3,12}$/.test(f.callSign.trim())) e.callSign = 'Use 3–12 capital letters, numbers or dashes, e.g. GA-FT-09.';
    const n = Number(f.personnelCount);
    if (!Number.isInteger(n) || n < 1 || n > 30) e.personnelCount = 'Crew must be between 1 and 30.';
    setErrors(e);
    if (Object.keys(e).length) return;
    const town = TOWNS.find((t) => t.name === f.town)!;
    upsert({
      id: existing?.id,
      orgId: DEMO_ORG_ID,
      name: f.name.trim(),
      callSign: f.callSign.trim(),
      type: f.type,
      town: town.name,
      region: town.region,
      lat: existing?.town === town.name ? existing.lat : town.lat + (Math.random() - 0.5) * 0.02,
      lng: existing?.town === town.name ? existing.lng : town.lng + (Math.random() - 0.5) * 0.02,
      personnelCount: n,
      personnelIds: existing?.personnelIds ?? [],
      status: existing?.status ?? 'available',
    });
    toast.success(existing ? 'Unit updated' : 'Unit added', f.callSign.trim());
    onClose();
  };
  return (
    <Drawer
      open={unit !== null}
      onClose={onClose}
      dirty={dirty}
      title={existing ? `Edit ${existing.callSign}` : 'Add response unit'}
      description={`${personnelCount} personnel in your organisation (demo).`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>{existing ? 'Save changes' : 'Add unit'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <TextInput label="Unit name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={errors.name} />
        <TextInput label="Call sign" required value={f.callSign} onChange={(e) => setF({ ...f, callSign: e.target.value.toUpperCase() })} error={errors.callSign} />
        <SelectInput label="Type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} options={['Fire tender', 'Rescue tender', 'Water tanker', 'Hazmat unit', 'Command vehicle', 'Ambulance', 'Patrol vehicle']} />
        <SelectInput label="Base" value={f.town} onChange={(e) => setF({ ...f, town: e.target.value })} options={towns.map((t) => ({ value: t.name, label: `${t.name}, ${t.region}` }))} />
        <TextInput label="Crew size" type="number" min={1} max={30} value={f.personnelCount} onChange={(e) => setF({ ...f, personnelCount: e.target.value })} error={errors.personnelCount} />
      </div>
    </Drawer>
  );
}
