import { useState } from 'react';
import { ORDER_SORT_OPTIONS, sortAndFilterOrders } from '../utils/orderSort';

const COLUMNS = [
  {
    key: 'placed',
    label: 'Incoming Orders',
    badge: 'bg-amber-100 text-amber-800',
    emptyText: 'No incoming orders waiting. New orders will appear here.',
  },
  {
    key: 'accepted',
    label: 'Accepted',
    badge: 'bg-blue-100 text-blue-800',
    emptyText: 'No accepted orders waiting for a free rider.',
  },
  {
    key: 'rider_assigned',
    label: 'Rider Assigned',
    badge: 'bg-indigo-100 text-indigo-800',
    emptyText: 'No orders currently heading to a store for pickup.',
  },
  {
    key: 'picked_up',
    label: 'Picked Up',
    badge: 'bg-purple-100 text-purple-800',
    emptyText: 'No orders currently out for delivery.',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    badge: 'bg-emerald-100 text-emerald-800',
    emptyText: 'No delivered orders match this filter.',
  },
  {
    key: 'cancelled',
    label: 'Cancelled',
    badge: 'bg-slate-200 text-slate-700',
    emptyText: 'No cancelled orders match this filter.',
  },
];

const PANEL_PAGE_SIZE = 9;

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OrderColumns({
  orders,
  busyOrderId,
  onAccept,
  onCancel,
  onSelectOrder,
}) {
  const [activeTab, setActiveTab] = useState('placed');
  const [sortByStatus, setSortByStatus] = useState({});
  const [pageByStatus, setPageByStatus] = useState({});

  const groupedRaw = Object.fromEntries(COLUMNS.map((c) => [c.key, []]));
  for (const order of orders) {
    if (groupedRaw[order.status]) {
      groupedRaw[order.status].push(order);
    }
  }

  const activeCol = COLUMNS.find((c) => c.key === activeTab) || COLUMNS[0];
  const activeSort = sortByStatus[activeTab] || 'newest';
  const filteredList = sortAndFilterOrders(groupedRaw[activeTab], activeSort);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PANEL_PAGE_SIZE));
  const currentPage = Math.min(pageByStatus[activeTab] || 1, totalPages);
  const startIdx = (currentPage - 1) * PANEL_PAGE_SIZE;
  const visibleOrders = filteredList.slice(startIdx, startIdx + PANEL_PAGE_SIZE);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {COLUMNS.map((col) => {
            const count = groupedRaw[col.key].length;
            const isActive = col.key === activeTab;
            return (
              <button
                key={col.key}
                type="button"
                onClick={() => setActiveTab(col.key)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{col.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                    isActive ? 'bg-white/20 text-white' : col.badge
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <select
          value={activeSort}
          onChange={(e) => {
            const nextSort = e.target.value;
            setSortByStatus((prev) => ({ ...prev, [activeTab]: nextSort }));
            setPageByStatus((prev) => ({ ...prev, [activeTab]: 1 }));
          }}
          aria-label={`Sort ${activeCol.label} orders`}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
        >
          {ORDER_SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="p-4">
        {visibleOrders.length === 0 ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
            <div className="text-sm font-semibold uppercase tracking-widest text-slate-300">
              {activeCol.label}
            </div>
            <p className="mt-1 text-xs text-slate-400">{activeCol.emptyText}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {visibleOrders.map((order) => {
              const isBusy = busyOrderId === order.id;
              const canAccept = order.status === 'placed';
              const canCancel = order.status === 'placed' || order.status === 'accepted';

              return (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs transition-transform hover:-translate-y-0.5"
                >
                  <div>
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span className="text-sm">#{order.id}</span>
                      <span className="text-sm">₹{Number(order.amount).toFixed(0)}</span>
                    </div>
                    <div className="mt-1 truncate font-medium text-slate-800">
                      {order.store_name}
                    </div>
                    {order.rider_name && (
                      <div className="mt-0.5 truncate text-slate-600">
                        Rider: <span className="font-medium">{order.rider_name}</span>
                      </div>
                    )}
                    <div className="mt-1 text-[11px] text-slate-400">
                      {formatTime(order.delivered_at || order.cancelled_at || order.created_at)}
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    {canAccept && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onAccept(order.id)}
                        className="flex-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {isBusy ? '...' : 'Accept'}
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onCancel(order.id)}
                        className="flex-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectOrder?.(order)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {filteredList.length > PANEL_PAGE_SIZE && (
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
          <span>
            Showing {startIdx + 1}–{Math.min(startIdx + PANEL_PAGE_SIZE, filteredList.length)} of{' '}
            {filteredList.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() =>
                setPageByStatus((prev) => ({
                  ...prev,
                  [activeTab]: Math.max(1, currentPage - 1),
                }))
              }
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-medium text-slate-700">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() =>
                setPageByStatus((prev) => ({
                  ...prev,
                  [activeTab]: Math.min(totalPages, currentPage + 1),
                }))
              }
              className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
