import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { usePolling } from '../hooks/usePolling';
import { AdminHeader } from '../components/AdminHeader';
import { RiderInfoDrawer } from '../components/RiderInfoDrawer';
import { AdminIncomingToast } from '../components/AdminIncomingToast';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminRidersPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Rider@123');
  const [lat, setLat] = useState('21.1458');
  const [lng, setLng] = useState('79.0882');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [selectedRiderId, setSelectedRiderId] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');

  useEffect(() => {
    if (!addModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setAddModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addModalOpen]);

  useEffect(() => {
    if (!bannerSuccess) return undefined;
    const timer = setTimeout(() => setBannerSuccess(''), 5000);
    return () => clearTimeout(timer);
  }, [bannerSuccess]);

  const fetchFleet = useCallback(async () => {
    const [ridersRes, ordersRes] = await Promise.all([
      apiClient.get('/riders'),
      apiClient.get('/orders'),
    ]);
    return {
      riders: ridersRes.data.riders,
      orders: ordersRes.data.orders,
    };
  }, []);

  const { data, error, lastUpdated, connected, refresh } = usePolling(fetchFleet);

  function randomizeLocation() {
    const dLat = (Math.random() - 0.5) * 0.05;
    const dLng = (Math.random() - 0.5) * 0.05;
    setLat((21.1458 + dLat).toFixed(5));
    setLng((79.0882 + dLng).toFixed(5));
  }

  async function handleAddRider(e) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await apiClient.post('/riders', {
        name: name.trim(),
        email: email.trim(),
        password,
        lat: Number(lat),
        lng: Number(lng),
      });
      setBannerSuccess(`Added rider "${res.data.rider.name}" (#${res.data.rider.id})`);
      setName('');
      setEmail('');
      setAddModalOpen(false);
      await refresh();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to add rider');
    } finally {
      setSubmitting(false);
    }
  }

  const riders = data?.riders || [];
  const orders = data?.orders || [];
  const incomingOrders = orders.filter((o) => o.status === 'placed');

  async function handleAcceptOrder(orderId) {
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

  async function handleRejectOrder(orderId) {
    setActionError('');
    setBusyOrderId(orderId);
    try {
      await apiClient.post(`/orders/${orderId}/cancel`);
      await refresh();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to reject order');
    } finally {
      setBusyOrderId(null);
    }
  }

  const drawerRider = selectedRiderId
    ? riders.find((r) => r.id === selectedRiderId) || null
    : null;
  const drawerRiderOrders = selectedRiderId
    ? orders.filter((o) => o.rider_id === selectedRiderId)
    : [];

  return (
    <div className="min-h-screen bg-slate-100">
      <AdminHeader
        connected={connected}
        lastUpdated={lastUpdated}
        incomingCount={incomingOrders.length}
      />

      <main className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6">
        {(error || actionError) && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            <span>{actionError || error}</span>
            {actionError && (
              <button
                type="button"
                onClick={() => setActionError('')}
                className="rounded px-1.5 py-0.5 text-xs font-bold text-red-700 hover:bg-red-100"
              >
                ×
              </button>
            )}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              All Riders ({riders.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setAddModalOpen(true);
              }}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              + Add Rider
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">ID</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Active Load</th>
                  <th className="px-4 py-2.5 font-medium">Live GPS</th>
                  <th className="px-4 py-2.5 font-medium">Last Ping</th>
                  <th className="px-4 py-2.5 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {riders.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono font-semibold text-slate-700">
                      #{r.id}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{r.name}</td>
                    <td className="px-4 py-2.5 text-slate-600">{r.email}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          r.active_order_count >= 2
                            ? 'bg-red-100 text-red-700'
                            : r.active_order_count === 1
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {r.active_order_count} / 2
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {Number(r.lat).toFixed(5)}, {Number(r.lng).toFixed(5)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {formatTime(r.updated_at)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedRiderId(r.id)}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Rider Info
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {addModalOpen && (
        <div
          onClick={() => setAddModalOpen(false)}
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Add New Rider</h3>
                <p className="text-xs text-slate-500">
                  Creates a rider account with starting GPS coordinates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-md px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddRider} className="space-y-4 p-5 text-xs">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-slate-600">Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Vikram Joshi"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rider11@delivery.local"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-600">Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600">Start Lat</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-600">Start Lng</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={randomizeLocation}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Randomize location
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(false)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    {submitting ? 'Adding...' : 'Add Rider'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <RiderInfoDrawer
        open={Boolean(drawerRider)}
        onClose={() => setSelectedRiderId(null)}
        rider={drawerRider}
        email={drawerRider?.email}
        orders={drawerRiderOrders}
      />

      <AdminIncomingToast
        incomingOrders={incomingOrders}
        busyOrderId={busyOrderId}
        onAccept={handleAcceptOrder}
        onReject={handleRejectOrder}
      />

      {bannerSuccess && (
        <div
          className="fixed top-16 right-4 z-[1150] w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border-2 shadow-2xl"
          style={{
            borderColor: 'var(--dmc-accent)',
            backgroundColor: 'var(--dmc-surface)',
          }}
        >
          <div
            className="flex items-center justify-between px-3.5 py-2"
            style={{
              backgroundColor: 'var(--dmc-accent)',
              color: 'var(--dmc-accent-text)',
            }}
          >
            <span className="text-xs font-bold uppercase tracking-wide">
              Rider Added
            </span>
            <button
              type="button"
              onClick={() => setBannerSuccess('')}
              aria-label="Close notification"
              className="rounded px-1.5 py-0.5 text-xs font-bold opacity-90 hover:bg-white/20"
            >
              ×
            </button>
          </div>
          <div className="p-3.5 text-xs font-medium text-slate-800">
            {bannerSuccess}
          </div>
        </div>
      )}
    </div>
  );
}
