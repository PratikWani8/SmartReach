import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';

// Fix default Leaflet marker icons in Vite bundlers using inline SVG divIcon
function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'smartreach-map-pin',
    html: `<div style="background:${color};color:#fff;border:2px solid #fff;border-radius:9999px;width:26px;height:26px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export interface MapPoint {
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  type?: 'origin' | 'destination' | 'vehicle' | 'stop' | 'depot';
}

interface LogisticsMapProps {
  points: MapPoint[];
  polyline?: Array<[number, number]>;
  height?: string;
}

export const LogisticsMap: React.FC<LogisticsMapProps> = ({
  points,
  polyline,
  height = '340px',
}) => {
  const validPoints = points.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  const center: [number, number] = validPoints.length
    ? [validPoints[0].lat, validPoints[0].lng]
    : [19.5, 73.5];

  const lineCoords: Array<[number, number]> =
    polyline && polyline.length > 1
      ? polyline
      : validPoints.map((p) => [p.lat, p.lng] as [number, number]);

  return (
    <div className="rounded-xl overflow-hidden border border-light-border shadow-subtle bg-light-surface">
      <MapContainer center={center} zoom={7} style={{ height, width: '100%' }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {lineCoords.length >= 2 && (
          <Polyline positions={lineCoords} pathOptions={{ color: '#344332', weight: 4, dashArray: '6 4' }} />
        )}
        {validPoints.map((pt, idx) => {
          const color =
            pt.type === 'origin'
              ? '#7B9268'
              : pt.type === 'destination'
                ? '#344332'
                : pt.type === 'vehicle'
                  ? '#9CB687'
                  : '#7B9268';
          const badge = pt.type === 'vehicle' ? 'T' : String(idx + 1);
          return (
            <Marker key={`${pt.label}-${idx}`} position={[pt.lat, pt.lng]} icon={createPinIcon(color, badge)}>
              <Popup>
                <div className="text-xs">
                  <p className="font-semibold text-dark-olive">{pt.label}</p>
                  {pt.sublabel && <p className="text-muted-text mt-0.5">{pt.sublabel}</p>}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
