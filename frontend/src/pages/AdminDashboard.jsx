import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { usePolling } from '../hooks/usePolling';
import { CreateOrderForm } from '../components/CreateOrderForm';
import { OrderColumns } from '../components/OrderColumns';
import { RiderMap } from '../components/RiderMap';
import { RiderPanel } from '../components/RiderPanel';
import { OrderDetailsModal } from '../components/OrderDetailsModal';

export function AdminDashboard() {
  const { user, logout } = useAuth();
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
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Ops Admin Console</h1>
          <p className="text-xs text-slate-500">
            {user?.email}
            {connected ? ' · Real-time (Socket.IO)' : ' · Syncing...'}
            {lastUpdated ? ` · ${lastUpdated.toLocaleTimeString()}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Logout
        </button>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 p-4 sm:p-6">
        {(error || actionError) && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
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
    </div>
  );
}
