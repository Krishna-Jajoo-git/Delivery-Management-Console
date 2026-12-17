import { useState } from 'react';

const COLUMNS = [
  { key: 'placed', label: 'Placed', badge: 'bg-amber-100 text-amber-800' },
  { key: 'accepted', label: 'Accepted', badge: 'bg-blue-100 text-blue-800' },
  { key: 'rider_assigned', label: 'Rider Assigned', badge: 'bg-indigo-100 text-indigo-800' },
  { key: 'picked_up', label: 'Picked Up', badge: 'bg-purple-100 text-purple-800' },
  { key: 'delivered', label: 'Delivered', badge: 'bg-emerald-100 text-emerald-800' },
  { key: 'cancelled', label: 'Cancelled', badge: 'bg-slate-200 text-slate-700' },
];

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function OrderColumns({ orders, busyOrderId, onAccept, onCancel }) {
  const [showAllTerminal, setShowAllTerminal] = useState(false);

  const grouped = Object.fromEntries(COLUMNS.map((c) => [c.key, []]));
  for (const order of orders) {
    if (grouped[order.status]) {
      grouped[order.status].push(order);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">
          Orders by Status ({orders.length})
        </h2>
        <button
          type="button"
          onClick={() => setShowAllTerminal((v) => !v)}
          className="text-xs font-medium text-slate-600 underline hover:text-slate-900"
        >
          {showAllTerminal ? 'Limit delivered/cancelled to 20' : 'Show all delivered/cancelled'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {COLUMNS.map((col) => {
          const list = grouped[col.key];
          const isTerminal = col.key === 'delivered' || col.key === 'cancelled';
          const visible = isTerminal && !showAllTerminal ? list.slice(0, 20) : list;

          return (
            <div
              key={col.key}
              className="flex max-h-[34rem] flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  {col.label}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${col.badge}`}>
                  {list.length}
                </span>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
                {visible.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">No orders</p>
                ) : (
                  visible.map((order) => {
                    const isBusy = busyOrderId === order.id;
                    const canAccept = order.status === 'placed';
                    const canCancel = order.status === 'placed' || order.status === 'accepted';

                    return (
                      <div
                        key={order.id}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-semibold text-slate-900">
                          <span>#{order.id}</span>
                          <span>₹{Number(order.amount).toFixed(0)}</span>
                        </div>
                        <div className="mt-1 truncate font-medium text-slate-700">
                          {order.store_name}
                        </div>
                        {order.rider_name && (
                          <div className="mt-0.5 truncate text-slate-600">
                            Rider: <span className="font-medium">{order.rider_name}</span>
                          </div>
                        )}
                        <div className="mt-1 text-[11px] text-slate-400">
                          {formatTime(order.created_at)}
                        </div>

                        {(canAccept || canCancel) && (
                          <div className="mt-2 flex gap-1.5">
                            {canAccept && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onAccept(order.id)}
                                className="flex-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {isBusy ? '...' : 'Accept'}
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => onCancel(order.id)}
                                className="flex-1 rounded-md border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
