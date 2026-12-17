import { useCallback, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { usePolling } from '../hooks/usePolling';
import { RiderRouteMap } from '../components/RiderRouteMap';
import { OrderDetailsModal } from '../components/OrderDetailsModal';
import { RiderInfoDrawer } from '../components/RiderInfoDrawer';
import { ORDER_SORT_OPTIONS, sortAndFilterOrders } from '../utils/orderSort';

const STATUS_STYLE = {
  rider_assigned: 'bg-indigo-100 text-indigo-800',
  picked_up: 'bg-purple-100 text-purple-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-slate-200 text-slate-700',
};

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function OrderCard({ order, rider, onSelectOrder }) {
  const isPickupLeg = order.status === 'rider_assigned';
  const destLat = isPickupLeg ? order.store_lat : order.customer_lat;
  const destLng = isPickupLeg ? order.store_lng : order.customer_lng;
  const mapsUrl = rider
    ? `https://www.google.com/maps/dir/?api=1&origin=${rider.lat},${rider.lng}&destination=${destLat},${destLng}`
    : `https://www.google.com/maps/search/?api=1&query=${destLat},${destLng}`;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-900">Order #{order.id}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
            STATUS_STYLE[order.status] || 'bg-slate-100 text-slate-700'
          }`}
        >
          {order.status.replace('_', ' ')}
        </span>
      </div>

      <div className="mt-2 text-sm font-medium text-slate-800">{order.store_name}</div>
      <div className="mt-1 text-xs text-slate-500">
        {isPickupLeg ? 'Pickup at Store:' : 'Drop Location:'}{' '}
        <span className="font-mono font-medium text-slate-700">
          {destLat.toFixed(4)}, {destLng.toFixed(4)}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
        <span>Amount: ₹{Number(order.amount).toFixed(0)}</span>
        <span>Assigned: {formatTime(order.assigned_at)}</span>
      </div>

      <div className="mt-3 flex gap-2">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Open GPS ({isPickupLeg ? 'to Store' : 'to Drop'})
        </a>
        <button
          type="button"
          onClick={() => onSelectOrder(order)}
          className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Details
        </button>
      </div>
    </div>
  );
}

const HISTORY_PAGE_SIZE = 10;

export function RiderPage() {
  const { user, logout } = useAuth();
  const [historySort, setHistorySort] = useState('newest');
  const [historyPage, setHistoryPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);

  const fetchRiderData = useCallback(async () => {
    const [meRes, ordersRes] = await Promise.all([
      apiClient.get('/rider/me'),
      apiClient.get('/rider/orders'),
    ]);
    return {
      rider: meRes.data.rider,
      orders: ordersRes.data.orders,
    };
  }, []);

  const { data, error, loading, lastUpdated, connected } = usePolling(fetchRiderData);

  const rider = data?.rider;
  const orders = data?.orders || [];
  const liveSelectedOrder = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;
  const receivedOrders = orders.filter((o) => o.status === 'rider_assigned');
  const ongoingOrders = orders.filter((o) => o.status === 'picked_up');
  const activeOrders = [...receivedOrders, ...ongoingOrders];
  const pastOrders = sortAndFilterOrders(
    orders.filter((o) => o.status !== 'rider_assigned' && o.status !== 'picked_up'),
    historySort
  );
  const totalHistoryPages = Math.max(1, Math.ceil(pastOrders.length / HISTORY_PAGE_SIZE));
  const currentHistoryPage = Math.min(historyPage, totalHistoryPages);
  const historyStartIdx = (currentHistoryPage - 1) * HISTORY_PAGE_SIZE;
  const pagedPastOrders = pastOrders.slice(
    historyStartIdx,
    historyStartIdx + HISTORY_PAGE_SIZE
  );

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Rider Console {rider ? `— ${rider.name}` : ''}
          </h1>
          <p className="text-xs text-slate-500">
            {user?.email}
            {connected ? ' · Real-time (Socket.IO)' : ' · Syncing...'}
            {lastUpdated ? ` · ${lastUpdated.toLocaleTimeString()}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setInfoDrawerOpen(true)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Rider Info
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {rider && (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Active Load
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">
                {rider.active_order_count} / 2
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Live Location
              </div>
              <div className="mt-1 font-mono text-sm font-medium text-slate-800">
                {rider.lat.toFixed(5)}, {rider.lng.toFixed(5)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Received / Ongoing
              </div>
              <div className="mt-1 text-2xl font-semibold text-slate-900">
                {receivedOrders.length} / {ongoingOrders.length}
              </div>
            </div>
          </section>
        )}

        <RiderRouteMap rider={rider} activeOrders={activeOrders} />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Current Orders Received ({receivedOrders.length})
            </h2>
            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
                Loading...
              </div>
            ) : receivedOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No newly assigned orders.
              </div>
            ) : (
              <div className="space-y-3">
                {receivedOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    rider={rider}
                    onSelectOrder={setSelectedOrder}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Ongoing Deliveries ({ongoingOrders.length})
            </h2>
            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
                Loading...
              </div>
            ) : ongoingOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No ongoing deliveries right now.
              </div>
            ) : (
              <div className="space-y-3">
                {ongoingOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    rider={rider}
                    onSelectOrder={setSelectedOrder}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Delivery History ({pastOrders.length})
            </h2>
            <select
              value={historySort}
              onChange={(e) => {
                setHistorySort(e.target.value);
                setHistoryPage(1);
              }}
              aria-label="Sort delivery history"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              {ORDER_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {pastOrders.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-400">No past deliveries.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Order</th>
                      <th className="px-4 py-2.5 font-medium">Store</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5 font-medium">Amount</th>
                      <th className="px-4 py-2.5 font-medium">Delivered</th>
                      <th className="px-4 py-2.5 font-medium text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedPastOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">#{o.id}</td>
                        <td className="px-4 py-2.5 text-slate-700">{o.store_name}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                              STATUS_STYLE[o.status] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {o.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">
                          ₹{Number(o.amount).toFixed(0)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {formatTime(o.delivered_at || o.created_at)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {pastOrders.length > HISTORY_PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                <span>
                  Showing {historyStartIdx + 1}–
                  {Math.min(historyStartIdx + HISTORY_PAGE_SIZE, pastOrders.length)} of{' '}
                  {pastOrders.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentHistoryPage <= 1}
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100 disabled:opacity-50"
                  >
                    Prev
                  </button>
                  <span className="font-medium text-slate-700">
                    Page {currentHistoryPage} of {totalHistoryPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentHistoryPage >= totalHistoryPages}
                    onClick={() =>
                      setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))
                    }
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 font-medium hover:bg-slate-100 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <OrderDetailsModal
        order={liveSelectedOrder}
        onClose={() => setSelectedOrder(null)}
      />

      <RiderInfoDrawer
        open={infoDrawerOpen}
        onClose={() => setInfoDrawerOpen(false)}
        rider={rider}
        email={user?.email}
        orders={orders}
        onLogout={logout}
      />
    </div>
  );
}
