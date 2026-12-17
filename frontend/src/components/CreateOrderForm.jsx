import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

function buildRandomOrderPayload(stores) {
  const store = stores[Math.floor(Math.random() * stores.length)];
  const dLat = (Math.random() - 0.5) * 0.035;
  const dLng = (Math.random() - 0.5) * 0.035;
  return {
    store_id: store.id,
    customer_lat: Number((store.lat + dLat).toFixed(5)),
    customer_lng: Number((store.lng + dLng).toFixed(5)),
    amount: Math.floor(120 + Math.random() * 480),
  };
}

export function CreateOrderForm({ stores, onCreated }) {
  const [storeId, setStoreId] = useState('');
  const [customerLat, setCustomerLat] = useState('21.1520');
  const [customerLng, setCustomerLng] = useState('79.0920');
  const [amount, setAmount] = useState('250');
  const [submitting, setSubmitting] = useState(false);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!storeId && stores.length > 0) {
      setStoreId(String(stores[0].id));
    }
  }, [stores, storeId]);

  function randomizeAreaAndLocation() {
    if (stores.length === 0) return;
    const payload = buildRandomOrderPayload(stores);
    setStoreId(String(payload.store_id));
    setCustomerLat(String(payload.customer_lat));
    setCustomerLng(String(payload.customer_lng));
    setAmount(String(payload.amount));
  }

  async function createRandomBatch(count = 5) {
    if (stores.length === 0) return;
    setError('');
    setBulkSubmitting(true);
    try {
      await Promise.all(
        Array.from({ length: count }, () =>
          apiClient.post('/orders', buildRandomOrderPayload(stores))
        )
      );
      await onCreated();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create random orders');
    } finally {
      setBulkSubmitting(false);
    }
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
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={randomizeAreaAndLocation}
            disabled={stores.length === 0 || submitting || bulkSubmitting}
            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Randomize area & location
          </button>
          <button
            type="button"
            onClick={() => createRandomBatch(5)}
            disabled={stores.length === 0 || submitting || bulkSubmitting}
            className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
          >
            {bulkSubmitting ? 'Creating 5...' : 'Create 5 random orders'}
          </button>
        </div>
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
            disabled={submitting || bulkSubmitting || !storeId}
            className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Order'}
          </button>
        </div>
      </div>
    </form>
  );
}
