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

export function RiderRouteMap({ rider, activeOrders }) {
  const center = rider ? [rider.lat, rider.lng] : DEFAULT_CENTER;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h2 className="text-sm font-semibold text-slate-900">
          Live GPS Navigation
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

          {activeOrders.map((order) => {
            const riderPos = rider ? [rider.lat, rider.lng] : null;
            const storePos = [order.store_lat, order.store_lng];
            const dropPos = [order.customer_lat, order.customer_lng];
            const path =
              order.status === 'rider_assigned' && riderPos
                ? [riderPos, storePos, dropPos]
                : riderPos
                  ? [riderPos, dropPos]
                  : [storePos, dropPos];

            return (
              <div key={order.id}>
                {order.status === 'rider_assigned' && (
                  <Marker position={storePos} icon={storeIcon}>
                    <Popup>
                      <div className="text-xs">
                        <div className="font-semibold">Pickup: {order.store_name}</div>
                        <div>Order #{order.id}</div>
                      </div>
                    </Popup>
                  </Marker>
                )}

                <Marker position={dropPos} icon={dropIcon}>
                  <Popup>
                    <div className="text-xs">
                      <div className="font-semibold">Drop: Order #{order.id}</div>
                      <div>{order.store_name}</div>
                    </div>
                  </Popup>
                </Marker>

                <Polyline
                  positions={path}
                  pathOptions={{
                    color: order.status === 'picked_up' ? '#059669' : '#4338ca',
                    weight: 3,
                    dashArray: '6 6',
                  }}
                />
              </div>
            );
          })}

          <MapPanControl />
        </MapContainer>
      </div>
    </div>
  );
}
