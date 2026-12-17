import { useState } from 'react';
import { ORDER_SORT_OPTIONS, sortAndFilterOrders } from '../utils/orderSort';

const COLUMNS = [
  { key: 'placed', label: 'Placed', badge: 'bg-amber-100 text-amber-800' },
  { key: 'accepted', label: 'Accepted', badge: 'bg-blue-100 text-blue-800' },
  { key: 'rider_assigned', label: 'Rider Assigned', badge: 'bg-indigo-100 text-indigo-800' },
  { key: 'picked_up', label: 'Picked Up', badge: 'bg-purple-100 text-purple-800' },
  { key: 'delivered', label: 'Delivered', badge: 'bg-emerald-100 text-emerald-800' },
  { key: 'cancelled', label: 'Cancelled', badge: 'bg-slate-200 text-slate-700' },
];

const COLUMN_PAGE_SIZE = 6;

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function OrderColumns({
  orders,
  busyOrderId,
  onAccept,
  onCancel,
  onSelectOrder,
}) {
  const [sortMode, setSortMode] = useState('newest');
  const [pageByStatus, setPageByStatus] = useState({});

  const sortedOrders = sortAndFilterOrders(orders, sortMode);
  const grouped = Object.fromEntries(COLUMNS.map((c) => [c.key, []]));
  for (const order of sortedOrders) {
    if (grouped[order.status]) {
      grouped[order.status].push(order);
    }
  }

  function setColumnPage(statusKey, nextPage) {
    setPageByStatus((prev) => ({ ...prev, [statusKey]: nextPage }));
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">
          Orders by Status ({sortedOrders.length})
        </h2>
        <select
          value={sortMode}
          onChange={(e) => {
            setSortMode(e.target.value);
            setPageByStatus({});
          }}
          aria-label="Sort orders"
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
        >
          {ORDER_SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {COLUMNS.map((col) => {
          const list = grouped[col.key];
          const totalPages = Math.max(1, Math.ceil(list.length / COLUMN_PAGE_SIZE));
          const currentPage = Math.min(pageByStatus[col.key] || 1, totalPages);
          const startIdx = (currentPage - 1) * COLUMN_PAGE_SIZE;
          const visible = list.slice(startIdx, startIdx + COLUMN_PAGE_SIZE);

          return (
            <div
              key={col.key}
              className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  {col.label}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${col.badge}`}>
                  {list.length}
                </span>
              </div>

              <div className="flex-1 space-y-2 p-2.5">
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
                          <button
                            type="button"
                            onClick={() => onSelectOrder?.(order)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {list.length > COLUMN_PAGE_SIZE && (
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setColumnPage(col.key, Math.max(1, currentPage - 1))}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-medium hover:bg-slate-100 disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="font-medium">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setColumnPage(col.key, Math.min(totalPages, currentPage + 1))
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 font-medium hover:bg-slate-100 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
