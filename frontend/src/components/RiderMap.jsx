import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { MapPanControl } from './MapPanControl';

const DEFAULT_CENTER = [21.1458, 79.0882];

function FocusRiderControl({ riders, onSelectRider }) {
  const map = useMap();
  const controlRef = useRef(null);
  const [riderIdx, setRiderIdx] = useState(-1);

  useEffect(() => {
    if (!controlRef.current) return;
    L.DomEvent.disableClickPropagation(controlRef.current);
    L.DomEvent.disableScrollPropagation(controlRef.current);
  }, []);

  if (riders.length === 0) return null;

  function handleNextRider() {
    const nextIdx = (riderIdx + 1) % riders.length;
    const rider = riders[nextIdx];
    setRiderIdx(nextIdx);
    map.setView([rider.lat, rider.lng], 15);
    onSelectRider?.(rider);
  }

  return (
    <div
      ref={controlRef}
      style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 1000 }}
      className="pointer-events-auto"
    >
      <button
        type="button"
        onClick={handleNextRider}
        className="rounded-lg border border-slate-400/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm hover:bg-white active:bg-slate-100"
      >
        {riderIdx >= 0
          ? `Next Rider (${(riderIdx % riders.length) + 1}/${riders.length}) →`
          : `Focus Rider (1/${riders.length}) →`}
      </button>
    </div>
  );
}

function createStoreIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:18px;height:18px;border-radius:4px;background:#4338ca;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function createRiderIcon(activeCount, isSelected) {
  const bg = activeCount >= 2 ? '#dc2626' : activeCount === 1 ? '#d97706' : '#059669';
  const ring = isSelected ? 'outline:3px solid #0f172a;' : '';
  return L.divIcon({
    className: '',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${bg};color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,0.45);${ring}">${activeCount}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

const storeIcon = createStoreIcon();

export function RiderMap({ stores, riders, selectedRiderId, onSelectRider }) {
  const center =
    stores.length > 0 ? [stores[0].lat, stores[0].lng] : DEFAULT_CENTER;

  return (
    <div className="relative z-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">
          Live Fleet Map ({riders.length} riders)
        </h2>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-indigo-700" /> Store
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" /> Free (0/2)
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" /> 1/2
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600" /> Full (2/2)
          </span>
        </div>
      </div>

      <div className="h-[400px] w-full">
        <MapContainer center={center} zoom={12} className="h-full w-full">
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {stores.map((store) => (
            <Marker
              key={`store-${store.id}`}
              position={[store.lat, store.lng]}
              icon={storeIcon}
            >
              <Popup>
                <div className="text-xs">
                  <div className="font-semibold">{store.name}</div>
                  <div className="text-slate-500">Store #{store.id}</div>
                </div>
              </Popup>
            </Marker>
          ))}

          {riders.map((rider) => (
            <Marker
              key={`rider-${rider.id}`}
              position={[rider.lat, rider.lng]}
              icon={createRiderIcon(rider.active_order_count, selectedRiderId === rider.id)}
              eventHandlers={{
                click: () => onSelectRider(rider),
              }}
            >
              <Popup>
                <div className="text-xs">
                  <div className="font-semibold">{rider.name}</div>
                  <div>Active orders: {rider.active_order_count}/2</div>
                </div>
              </Popup>
            </Marker>
          ))}

          <FocusRiderControl riders={riders} onSelectRider={onSelectRider} />
          <MapPanControl />
        </MapContainer>
      </div>
    </div>
  );
}
