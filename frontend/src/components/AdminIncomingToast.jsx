import { useState } from 'react';

export function AdminIncomingToast({
  incomingOrders,
  busyOrderId,
  onAccept,
  onReject,
}) {
  const [dismissedIds, setDismissedIds] = useState([]);

  const visible = incomingOrders
    .filter((o) => !dismissedIds.includes(o.id))
    .slice(0, 3);

  if (visible.length === 0) return null;

  return (
    <div className="fixed right-4 bottom-4 z-[1100] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2.5">
      {visible.map((order) => {
        const isBusy = busyOrderId === order.id;
        return (
          <div
            key={order.id}
            className="overflow-hidden rounded-xl border-2 bg-white shadow-2xl"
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
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wide">
                  Incoming Order #{order.id}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDismissedIds((prev) => [...prev, order.id])}
                aria-label="Dismiss notification"
                className="rounded px-1.5 py-0.5 text-xs font-bold text-white/90 hover:bg-white/20"
              >
                ×
              </button>
            </div>

            <div className="p-3.5">
              <div className="text-sm font-semibold text-slate-900">
                {order.store_name}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                Amount: ₹{Number(order.amount).toFixed(0)} · Auto-cancels in 2m
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onAccept(order.id)}
                  className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isBusy ? '...' : 'Accept'}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onReject(order.id)}
                  className="flex-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
