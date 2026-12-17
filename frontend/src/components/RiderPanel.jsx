export function RiderPanel({ rider, orders, loading, onClose, onSelectOrder }) {
  if (!rider) {
    return (
      <div className="flex h-full min-h-[200px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
        Click any rider on the map to inspect their assigned orders.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{rider.name}</h3>
          <p className="text-xs text-slate-500">
            Active: {rider.active_order_count}/2 · ({rider.lat.toFixed(4)}, {rider.lng.toFixed(4)})
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
        >
          Close
        </button>
      </div>

      <div className="max-h-[360px] flex-1 space-y-2 overflow-y-auto p-3">
        {loading ? (
          <p className="py-6 text-center text-xs text-slate-400">Loading rider orders...</p>
        ) : orders.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">No orders for this rider.</p>
        ) : (
          orders.map((o) => (
            <div
              key={o.id}
              className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
            >
              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>Order #{o.id}</span>
                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] uppercase">
                  {o.status.replace('_', ' ')}
                </span>
              </div>
              <div className="mt-1 text-slate-700">{o.store_name}</div>
              <div className="mt-1 flex items-center justify-between gap-2 text-slate-500">
                <span>
                  Customer: ({o.customer_lat.toFixed(4)}, {o.customer_lng.toFixed(4)}) · ₹{Number(o.amount).toFixed(0)}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectOrder?.(o)}
                  className="shrink-0 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
