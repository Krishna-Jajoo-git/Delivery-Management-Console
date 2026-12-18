import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import { MapPanControl } from './MapPanControl';

const DEFAULT_CENTER = [21.1458, 79.0882];

const riderIcon = L.divIcon({
  className: '',
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#0f172a;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.45);">R</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const storeIcon = L.divIcon({
  className: '',
  html: `<div style="width:20px;height:20px;border-radius:4px;background:#4338ca;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4);">S</div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const dropIcon = L.divIcon({
  className: '',
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#059669;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4);">D</div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

function trimTraveledPath(path, riderLat, riderLng) {
  if (!path || path.length <= 1) return path;
  let closestIdx = 0;
  let minDistSq = Infinity;
  for (let i = 0; i < path.length; i += 1) {
    const dLat = path[i][0] - riderLat;
    const dLng = path[i][1] - riderLng;
    const dSq = dLat * dLat + dLng * dLng;
    if (dSq < minDistSq) {
      minDistSq = dSq;
      closestIdx = i;
    }
  }
  return [[riderLat, riderLng], ...path.slice(closestIdx + 1)];
}

export function RiderRouteMap({ rider, activeOrders }) {
  const center = rider ? [rider.lat, rider.lng] : DEFAULT_CENTER;
  const currentOrder = activeOrders[0] || null;
  const [roadRoutes, setRoadRoutes] = useState({});
  const fetchedKeysRef = useRef(new Set());

  useEffect(() => {
    if (!rider || !currentOrder) return;

    const key = `${currentOrder.id}:${currentOrder.status}`;
    if (fetchedKeysRef.current.has(key)) return;
    fetchedKeysRef.current.add(key);

    const isPickupLeg = currentOrder.status === 'rider_assigned';
    const destLat = isPickupLeg ? currentOrder.store_lat : currentOrder.customer_lat;
    const destLng = isPickupLeg ? currentOrder.store_lng : currentOrder.customer_lng;

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${rider.lng},${rider.lat};${destLng},${destLat}?overview=full&geometries=geojson`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const coords = data?.routes?.[0]?.geometry?.coordinates;
        if (Array.isArray(coords) && coords.length > 0) {
          const path = coords.map(([lng, lat]) => [lat, lng]);
          path.push([destLat, destLng]);
          setRoadRoutes((prev) => ({ ...prev, [key]: path }));
        }
      })
      .catch(() => {});
  }, [rider, currentOrder]);

  return (
    <div className="relative z-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">
          Live GPS Navigation
          {currentOrder ? ` — Order #${currentOrder.id}` : ''}
        </h2>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-900" /> You
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-indigo-700" /> Store
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" /> Drop
          </span>
        </div>
      </div>

      <div className="h-[340px] w-full">
        <MapContainer center={center} zoom={13} className="h-full w-full">
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {rider && (
            <Marker position={[rider.lat, rider.lng]} icon={riderIcon}>
              <Popup>
                <div className="text-xs font-semibold">{rider.name} (You)</div>
              </Popup>
            </Marker>
          )}

          {currentOrder &&
            (() => {
              const isPickupLeg = currentOrder.status === 'rider_assigned';
              const targetPos = isPickupLeg
                ? [currentOrder.store_lat, currentOrder.store_lng]
                : [currentOrder.customer_lat, currentOrder.customer_lng];
              const fallbackPath = rider
                ? [[rider.lat, rider.lng], targetPos]
                : [targetPos];
              const cached = roadRoutes[`${currentOrder.id}:${currentOrder.status}`];
              const path =
                cached && rider
                  ? trimTraveledPath(cached, rider.lat, rider.lng)
                  : fallbackPath;

              return (
                <div key={`${currentOrder.id}:${currentOrder.status}`}>
                  <Marker
                    key={`target-${currentOrder.id}:${currentOrder.status}`}
                    position={targetPos}
                    icon={isPickupLeg ? storeIcon : dropIcon}
                  >
                    <Popup>
                      <div className="text-xs">
                        <div className="font-semibold">
                          {isPickupLeg
                            ? `Pickup: ${currentOrder.store_name}`
                            : `Drop: Order #${currentOrder.id}`}
                        </div>
                        <div>{currentOrder.store_name}</div>
                      </div>
                    </Popup>
                  </Marker>

                  <Polyline
                    key={`poly-${currentOrder.id}:${currentOrder.status}`}
                    positions={path}
                    pathOptions={{
                      color: '#4f46e5',
                      weight: 5,
                      opacity: 0.95,
                      dashArray: '8 6',
                    }}
                  />
                </div>
              );
            })()}

          <MapPanControl />
        </MapContainer>
      </div>
    </div>
  );
}
