import { useEffect, useState } from 'react';

function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function OrderDetailsModal({ order, rider = null, riderOrders = [], onClose }) {
  const [showRiderBox, setShowRiderBox] = useState(false);

  useEffect(() => {
    setShowRiderBox(false);
  }, [order?.id]);

  useEffect(() => {
    if (!order) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const mapsDropUrl = `https://www.google.com/maps/search/?api=1&query=${order.customer_lat},${order.customer_lng}`;

  const timeline = [
    { label: 'Created at', value: order.created_at },
    { label: 'Accepted at', value: order.accepted_at },
    { label: 'Assigned at', value: order.assigned_at },
    { label: 'Picked up at', value: order.picked_up_at },
    { label: 'Delivered at', value: order.delivered_at },
    ...(order.cancelled_at
      ? [{ label: 'Cancelled at', value: order.cancelled_at }]
      : []),
  ];

  const receivedCount = riderOrders.filter((o) => o.status === 'rider_assigned').length;
  const ongoingCount = riderOrders.filter((o) => o.status === 'picked_up').length;
  const deliveredCount = riderOrders.filter((o) => o.status === 'delivered').length;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[1000] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl lg:flex-row"
      >
        <div className="relative z-10 w-full max-w-lg shrink-0 bg-white lg:w-[32rem]">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Order #{order.id} Details
              </h3>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Status: {order.status.replace('_', ' ')}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
            >
              ×
            </button>
          </div>

          <div className="space-y-4 p-5 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="font-medium text-slate-400">Store (Pickup)</div>
                <div className="mt-0.5 text-sm font-semibold text-slate-800">
                  {order.store_name}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {Number(order.store_lat).toFixed(5)}, {Number(order.store_lng).toFixed(5)}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="font-medium text-slate-400">Customer Drop Location</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-800">
                  {Number(order.customer_lat).toFixed(5)}, {Number(order.customer_lng).toFixed(5)}
                </div>
                <a
                  href={mapsDropUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block font-medium text-indigo-600 underline hover:text-indigo-800"
                >
                  View on Google Maps
                </a>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="font-medium text-slate-400">Assigned Rider</div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">
                    {order.rider_name || 'Unassigned'}
                  </span>
                  {order.rider_id && rider && (
                    <button
                      type="button"
                      onClick={() => setShowRiderBox((v) => !v)}
                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      {showRiderBox ? 'Hide Rider' : 'Rider Info'}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="font-medium text-slate-400">Order Amount</div>
                <div className="mt-0.5 text-sm font-semibold text-slate-800">
                  ₹{Number(order.amount).toFixed(2)}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 p-3">
              <div className="mb-2 font-semibold uppercase tracking-wide text-slate-500">
                Timeline
              </div>
              <dl className="divide-y divide-slate-100">
                {timeline.map((item) => (
                  <div key={item.label} className="flex items-center justify-between py-1.5">
                    <dt className="text-slate-500">{item.label}</dt>
                    <dd className="font-medium text-slate-800">
                      {formatDateTime(item.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        {rider && (
          <div
            className={`overflow-hidden transition-all duration-300 ease-out ${
              showRiderBox
                ? 'max-h-[600px] w-full max-w-lg border-t border-slate-200 opacity-100 lg:w-[32rem] lg:border-t-0 lg:border-l'
                : 'pointer-events-none max-h-0 w-0 -translate-x-6 opacity-0'
            }`}
          >
            <div className="flex h-full w-full flex-col bg-white lg:w-[32rem]">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {rider.name}
                  </h3>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Rider ID #{rider.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRiderBox(false)}
                  className="rounded-md px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4 p-5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="font-medium text-slate-400">Active Load</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-800">
                      {rider.active_order_count} / 2
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="font-medium text-slate-400">Live GPS</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-slate-800">
                      {Number(rider.lat).toFixed(5)}, {Number(rider.lng).toFixed(5)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 sm:col-span-2">
                    <div className="font-medium text-slate-400">Last Ping</div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-800">
                      {formatDateTime(rider.updated_at)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-400">Received</div>
                    <div className="mt-0.5 text-lg font-semibold text-slate-900">
                      {receivedCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-400">Ongoing</div>
                    <div className="mt-0.5 text-lg font-semibold text-slate-900">
                      {ongoingCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-400">Delivered</div>
                    <div className="mt-0.5 text-lg font-semibold text-slate-900">
                      {deliveredCount}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <div className="text-slate-400">Total Orders</div>
                    <div className="mt-0.5 text-lg font-semibold text-slate-900">
                      {riderOrders.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
