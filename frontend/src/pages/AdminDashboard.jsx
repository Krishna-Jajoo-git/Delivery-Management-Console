import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { usePolling } from '../hooks/usePolling';
import { AdminHeader } from '../components/AdminHeader';
import { CreateOrderForm } from '../components/CreateOrderForm';
import { OrderColumns } from '../components/OrderColumns';
import { RiderMap } from '../components/RiderMap';
import { RiderPanel } from '../components/RiderPanel';
import { OrderDetailsModal } from '../components/OrderDetailsModal';
import { AdminIncomingToast } from '../components/AdminIncomingToast';

export function AdminDashboard() {
  const [stores, setStores] = useState([]);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [actionError, setActionError] = useState('');

  const [selectedRider, setSelectedRider] = useState(null);
  const [riderOrders, setRiderOrders] = useState([]);
  const [riderLoading, setRiderLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchLive = useCallback(async () => {
    const [ordersRes, ridersRes] = await Promise.all([
      apiClient.get('/orders'),
      apiClient.get('/riders'),
    ]);
    return {
      orders: ordersRes.data.orders,
      riders: ridersRes.data.riders,
    };
  }, []);

  const { data, error, lastUpdated, connected, refresh } = usePolling(fetchLive);

  useEffect(() => {
    apiClient
      .get('/stores')
      .then((res) => setStores(res.data.stores))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedRider) return;
    let isFirstLoad = riderOrders.length === 0;
    if (isFirstLoad) setRiderLoading(true);
    apiClient
      .get(`/riders/${selectedRider.id}/orders`)
      .then((res) => setRiderOrders(res.data.orders))
      .catch(() => setRiderOrders([]))
      .finally(() => setRiderLoading(false));
  }, [selectedRider, data]);

  async function handleAccept(orderId) {
    setActionError('');
    setBusyOrderId(orderId);
    try {
      await apiClient.post(`/orders/${orderId}/accept`);
      await refresh();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to accept order');
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleCancel(orderId) {
    setActionError('');
    setBusyOrderId(orderId);
    try {
      await apiClient.post(`/orders/${orderId}/cancel`);
      await refresh();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to cancel order');
    } finally {
      setBusyOrderId(null);
    }
  }

  const orders = data?.orders || [];
  const riders = data?.riders || [];
  const incomingOrders = orders.filter((o) => o.status === 'placed');
  const activeDeliveriesCount = orders.filter(
    (o) => o.status === 'rider_assigned' || o.status === 'picked_up'
  ).length;
  const freeRidersCount = riders.filter((r) => r.active_order_count < 2).length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const liveSelectedRider = selectedRider
    ? riders.find((r) => r.id === selectedRider.id) || selectedRider
    : null;
  const liveSelectedOrder = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;
  const orderRider = liveSelectedOrder?.rider_id
    ? riders.find((r) => r.id === liveSelectedOrder.rider_id) || null
    : null;
  const orderRiderOrders = orderRider
    ? orders.filter((o) => o.rider_id === orderRider.id)
    : [];

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminHeader
        connected={connected}
        lastUpdated={lastUpdated}
        incomingCount={incomingOrders.length}
      />

      <main className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-6">
        {(error || actionError) && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            <span>{actionError || error}</span>
            {actionError && (
              <button
                type="button"
                onClick={() => setActionError('')}
                aria-label="Dismiss warning"
                className="rounded px-1.5 py-0.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                ×
              </button>
            )}
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Incoming Orders
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900">
                {incomingOrders.length}
              </span>
              <span className="text-[11px] font-medium text-amber-600">
                Needs Accept
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              In Transit
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900">
                {activeDeliveriesCount}
              </span>
              <span className="text-[11px] font-medium text-indigo-600">
                Live on Map
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Free Riders
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900">
                {freeRidersCount} / {riders.length}
              </span>
              <span className="text-[11px] font-medium text-emerald-600">
                &lt; 2 active
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Delivered
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900">
                {deliveredCount}
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                of {orders.length} total
              </span>
            </div>
          </div>
        </section>

        <CreateOrderForm stores={stores} onCreated={refresh} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <RiderMap
              stores={stores}
              riders={riders}
              selectedRiderId={liveSelectedRider?.id || null}
              onSelectRider={setSelectedRider}
            />
          </div>
          <div>
            <RiderPanel
              rider={liveSelectedRider}
              orders={riderOrders}
              loading={riderLoading}
              onClose={() => setSelectedRider(null)}
              onSelectOrder={setSelectedOrder}
            />
          </div>
        </div>

        <OrderColumns
          orders={orders}
          busyOrderId={busyOrderId}
          onAccept={handleAccept}
          onCancel={handleCancel}
          onSelectOrder={setSelectedOrder}
        />
      </main>

      <OrderDetailsModal
        order={liveSelectedOrder}
        rider={orderRider}
        riderOrders={orderRiderOrders}
        onClose={() => setSelectedOrder(null)}
      />

      <AdminIncomingToast
        incomingOrders={incomingOrders}
        busyOrderId={busyOrderId}
        onAccept={handleAccept}
        onReject={handleCancel}
      />
    </div>
  );
}
