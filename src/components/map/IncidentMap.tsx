import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router';
import { Crosshair, Minus, Plus, WifiOff } from 'lucide-react';
import type { Incident, ResponseUnit, Severity } from '@/types';
import { GHANA_CENTER } from '@/data/ghana';
import { cn, SEVERITY_LABELS, STATUS_LABELS, timeAgo, UNIT_STATUS_LABELS } from '@/lib/utils';
import { useStore } from '@/store/useStore';
import { ATTRIBUTION, TILE_URL } from './tiles';


const SEV_LETTER: Record<Severity, string> = { critical: 'C', high: 'H', moderate: 'M', low: 'L' };
const SEV_BG: Record<Severity, string> = { critical: '#c42b2b', high: '#d4531c', moderate: '#e08a00', low: '#1d7a45' };

function incidentIcon(inc: Incident, active: boolean) {
  const closed = ['resolved', 'closed', 'rejected'].includes(inc.status);
  return L.divIcon({
    className: '',
    html: `<span class="ab-marker${inc.severity === 'critical' && !closed ? ' is-critical' : ''}${active ? ' is-active' : ''}" style="background:${closed ? '#8a96a3' : SEV_BG[inc.severity]}" aria-label="${SEVERITY_LABELS[inc.severity]} severity">${SEV_LETTER[inc.severity]}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function unitIcon(u: ResponseUnit) {
  const busy = ['assigned', 'en_route', 'on_scene'].includes(u.status);
  return L.divIcon({
    className: '',
    html: `<span class="ab-marker is-unit" style="background:${busy ? '#0b1d2e' : u.status === 'available' ? '#0a7c77' : '#8a96a3'}">U</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -11],
  });
}

function FitBounds({ points, fitKey }: { points: [number, number][]; fitKey: string }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0], 13);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 12 });
    // fit only when the filter set changes, not on every data update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);
  return null;
}

function TileWatcher({ onError }: { onError: () => void }) {
  useMapEvents({});
  const map = useMap();
  useEffect(() => {
    let errors = 0;
    const handler = () => {
      errors += 1;
      if (errors > 4) onError();
    };
    map.eachLayer((l) => {
      if (l instanceof L.TileLayer) l.on('tileerror', handler);
    });
    return () => {
      map.eachLayer((l) => {
        if (l instanceof L.TileLayer) l.off('tileerror', handler);
      });
    };
  }, [map, onError]);
  return null;
}

function ZoomControls() {
  const map = useMap();
  return (
    <div className="absolute top-3 right-3 z-[500] flex flex-col overflow-hidden rounded-sm border border-line-strong bg-white">
      <button type="button" onClick={() => map.zoomIn()} className="grid size-9 place-items-center hover:bg-canvas" aria-label="Zoom in">
        <Plus className="size-4" />
      </button>
      <button type="button" onClick={() => map.zoomOut()} className="grid size-9 place-items-center border-t border-line hover:bg-canvas" aria-label="Zoom out">
        <Minus className="size-4" />
      </button>
      <button type="button" onClick={() => map.setView(GHANA_CENTER, 7)} className="grid size-9 place-items-center border-t border-line hover:bg-canvas" aria-label="Reset view to Ghana">
        <Crosshair className="size-4" />
      </button>
    </div>
  );
}

export function MapLegend({ showUnits }: { showUnits?: boolean }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-charcoal" aria-label="Map legend">
      {(['critical', 'high', 'moderate', 'low'] as Severity[]).map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span className="grid size-4 place-items-center rounded-full text-[9px] font-bold text-white" style={{ background: SEV_BG[s] }} aria-hidden>
            {SEV_LETTER[s]}
          </span>
          {SEVERITY_LABELS[s]}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className="size-4 rounded-full bg-[#8a96a3]" aria-hidden />
        Resolved / closed
      </li>
      {showUnits && (
        <li className="flex items-center gap-1.5">
          <span className="size-3.5 rounded-[3px] bg-brand-600" aria-hidden />
          Response unit
        </li>
      )}
    </ul>
  );
}

export function IncidentMap({
  incidents,
  units = [],
  height = 480,
  activeId,
  onSelect,
  linkFor,
  fitKey,
  className,
}: {
  incidents: Incident[];
  units?: ResponseUnit[];
  height?: number | string;
  activeId?: string;
  onSelect?: (inc: Incident) => void;
  linkFor?: (inc: Incident) => string;
  fitKey?: string;
  className?: string;
}) {
  const offline = useStore((s) => s.session.offline);
  const [tilesFailed, setTilesFailed] = useState(false);
  const points = useMemo(() => incidents.map((i) => [i.location.lat, i.location.lng] as [number, number]), [incidents]);
  const key = fitKey ?? String(incidents.length);

  return (
    <div className={cn('relative isolate overflow-hidden rounded-sm border border-line bg-mist', className)} style={{ height }}>
      <MapContainer center={GHANA_CENTER} zoom={7} zoomControl={false} scrollWheelZoom className="h-full w-full" attributionControl>
        {!offline && <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />}
        <TileWatcher onError={() => setTilesFailed(true)} />
        <FitBounds points={points} fitKey={key} />
        <ZoomControls />
        {units.map((u) => (
          <Marker key={u.id} position={[u.lat, u.lng]} icon={unitIcon(u)} keyboard>
            <Popup>
              <div className="min-w-[180px] text-[13px]">
                <p className="font-mono text-xs font-semibold text-muted">{u.callSign}</p>
                <p className="font-semibold text-ink">{u.name}</p>
                <p className="text-muted">
                  {UNIT_STATUS_LABELS[u.status]} · {u.town}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
        {incidents.map((i) => (
          <Marker key={i.id} position={[i.location.lat, i.location.lng]} icon={incidentIcon(i, i.id === activeId)} eventHandlers={{ click: () => onSelect?.(i) }} keyboard title={`${i.ref} ${i.title}`}>
            {!onSelect && (
              <Popup>
                <div className="min-w-[200px] text-[13px]">
                  <p className="font-mono text-xs font-semibold text-muted">{i.ref}</p>
                  <p className="font-semibold text-ink">{i.title}</p>
                  <p className="text-muted">
                    {SEVERITY_LABELS[i.severity]} · {STATUS_LABELS[i.status]} · {timeAgo(i.submittedAt)}
                  </p>
                  <p className="text-muted">{i.location.town}</p>
                  {linkFor && (
                    <Link to={linkFor(i)} className="mt-1 inline-block font-semibold text-brand-700">
                      Open incident
                    </Link>
                  )}
                </div>
              </Popup>
            )}
          </Marker>
        ))}
      </MapContainer>
      {(offline || tilesFailed) && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] flex items-center gap-2 rounded-sm bg-white/95 px-3 py-2 text-[13px] text-charcoal shadow-sm">
          <WifiOff className="size-4 shrink-0 text-warning" aria-hidden />
          {offline ? 'Offline: base map tiles are unavailable. Markers still show positions from local data.' : 'Map tiles could not load. Markers still show positions from local data.'}
        </div>
      )}
      <span className="pointer-events-none absolute top-3 left-3 z-[500] rounded-xs bg-white/90 px-2 py-1 text-[11px] font-semibold tracking-wide text-warning uppercase">Simulated positions</span>
    </div>
  );
}
