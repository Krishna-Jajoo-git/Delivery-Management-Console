import { useEffect } from 'react';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function RiderInfoDrawer({
  open,
  onClose,
  rider,
  email,
  orders = [],
  onLogout,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const receivedCount = orders.filter((o) => o.status === 'rider_assigned').length;
  const ongoingCount = orders.filter((o) => o.status === 'picked_up').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-[1050] bg-slate-900/40 transition-opacity duration-300 ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className={`fixed inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Rider Profile</h2>
            <p className="text-xs text-slate-500">Live account & shift details</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm font-semibold text-slate-500 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          <div className="rounded-lg bg-slate-50 p-3.5">
            <div className="text-sm font-semibold text-slate-900">
              {rider?.name || 'Rider'}
            </div>
            {email && <div className="mt-0.5 text-slate-500">{email}</div>}
            {rider && (
              <div
                className="mt-2 inline-block rounded px-2 py-0.5 font-mono text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--dmc-accent)',
                  color: 'var(--dmc-accent-text)',
                }}
              >
                Rider ID #{rider.id}
              </div>
            )}
          </div>

          {rider && (
            <div className="space-y-2 rounded-lg border border-slate-200 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Active Load</span>
                <span className="font-semibold text-slate-900">
                  {rider.active_order_count} / 2
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Current GPS</span>
                <span className="font-mono font-medium text-slate-800">
                  {Number(rider.lat).toFixed(5)}, {Number(rider.lng).toFixed(5)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Last Ping</span>
                <span className="font-medium text-slate-800">
                  {formatTime(rider.updated_at)}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-400">Received</div>
              <div className="mt-0.5 text-lg font-semibold text-slate-900">
                {receivedCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-400">Ongoing</div>
              <div className="mt-0.5 text-lg font-semibold text-slate-900">
                {ongoingCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-400">Delivered</div>
              <div className="mt-0.5 text-lg font-semibold text-slate-900">
                {deliveredCount}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="text-slate-400">Total Orders</div>
              <div className="mt-0.5 text-lg font-semibold text-slate-900">
                {orders.length}
              </div>
            </div>
          </div>
        </div>

        {onLogout && (
          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={onLogout}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Logout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
