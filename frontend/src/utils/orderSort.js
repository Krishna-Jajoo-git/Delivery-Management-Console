export const ORDER_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'today', label: "Today's orders" },
  { value: 'amount_desc', label: 'Highest amount' },
];

function getOrderTimestamp(order) {
  const raw = order.delivered_at || order.cancelled_at || order.created_at;
  return raw ? new Date(raw).getTime() : 0;
}

function isSameLocalDay(timestampMs, now = new Date()) {
  if (!timestampMs) return false;
  const d = new Date(timestampMs);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function sortAndFilterOrders(orders, sortMode = 'newest') {
  const list =
    sortMode === 'today'
      ? orders.filter((o) => isSameLocalDay(getOrderTimestamp(o)))
      : [...orders];

  return list.sort((a, b) => {
    if (sortMode === 'oldest') {
      return getOrderTimestamp(a) - getOrderTimestamp(b) || a.id - b.id;
    }
    if (sortMode === 'amount_desc') {
      return Number(b.amount) - Number(a.amount) || b.id - a.id;
    }
    return getOrderTimestamp(b) - getOrderTimestamp(a) || b.id - a.id;
  });
}
