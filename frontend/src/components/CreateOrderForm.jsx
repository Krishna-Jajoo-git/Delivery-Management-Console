import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

export function CreateOrderForm({ stores, onCreated }) {
  const [storeId, setStoreId] = useState('');
  const [customerLat, setCustomerLat] = useState('21.1520');
  const [customerLng, setCustomerLng] = useState('79.0920');
  const [amount, setAmount] = useState('250');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!storeId && stores.length > 0) {
      setStoreId(String(stores[0].id));
    }
  }, [stores, storeId]);

  function randomizeNearStore() {
    const store = stores.find((s) => String(s.id) === String(storeId)) || stores[0];
    if (!store) return;
    const dLat = (Math.random() - 0.5) * 0.025;
    const dLng = (Math.random() - 0.5) * 0.025;
    setCustomerLat((store.lat + dLat).toFixed(5));
    setCustomerLng((store.lng + dLng).toFixed(5));
    setAmount(String(Math.floor(120 + Math.random() * 480)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiClient.post('/orders', {
        store_id: Number(storeId),
        customer_lat: Number(customerLat),
        customer_lng: Number(customerLng),
        amount: Number(amount),
      });
      await onCreated();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create order');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Create New Order</h2>
        <button
          type="button"
          onClick={randomizeNearStore}
          disabled={stores.length === 0}
          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Randomize near store
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="block text-xs font-medium text-slate-600">Store</label>
          <select
            required
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600">Customer Lat</label>
          <input
            type="number"
            step="any"
            required
            value={customerLat}
            onChange={(e) => setCustomerLat(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600">Customer Lng</label>
          <input
            type="number"
            step="any"
            required
            value={customerLng}
            onChange={(e) => setCustomerLng(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600">Amount (₹)</label>
          <input
            type="number"
            step="0.01"
            min="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting || !storeId}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Order'}
          </button>
        </div>
      </div>
    </form>
  );
}
