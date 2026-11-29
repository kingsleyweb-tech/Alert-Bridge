import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { GHANA_CENTER } from '@/data/ghana';
import { useStore } from '@/store/useStore';
import { ATTRIBUTION, TILE_URL } from './tiles';

const pin = L.divIcon({
  className: '',
  html: '<span class="ab-marker is-active" style="background:#0a7c77">•</span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

function Recenter({ lat, lng }: { lat: number | null; lng: number | null }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) map.setView([lat, lng], Math.max(map.getZoom(), 13));
  }, [lat, lng, map]);
  return null;
}

/** Click (or tap) the map to place the incident pin. Drag the pin to adjust. */
export function MapPicker({ lat, lng, onPick, height = 320 }: { lat: number | null; lng: number | null; onPick: (lat: number, lng: number) => void; height?: number }) {
  const offline = useStore((s) => s.session.offline);
  return (
    <div className="relative isolate overflow-hidden rounded-sm border border-line-strong bg-mist" style={{ height }}>
      <MapContainer center={lat != null && lng != null ? [lat, lng] : GHANA_CENTER} zoom={lat != null ? 13 : 7} className="h-full w-full">
        {!offline && (
          <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
        )}
        <ClickHandler onPick={onPick} />
        <Recenter lat={lat} lng={lng} />
        {lat != null && lng != null && (
          <Marker
            position={[lat, lng]}
            icon={pin}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const p = (e.target as L.Marker).getLatLng();
                onPick(p.lat, p.lng);
              },
            }}
          />
        )}
      </MapContainer>
      {offline && (
        <p className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] rounded-sm bg-white/95 px-3 py-2 text-[13px] text-charcoal">
          Offline: map tiles are unavailable, but you can still click to place a pin or enter the location manually.
        </p>
      )}
    </div>
  );
}
