const { withTransaction } = require('../config/db');
const { findOrderById } = require('./orderService');
const { transitionOrder } = require('./orderStatus');
const { haversineDistanceKm } = require('../utils/haversine');
const { AppError } = require('../utils/errors');

const MAX_ACTIVE_ORDERS_PER_RIDER = 2;

/**
 * Attempts to assign an `accepted` order to the nearest rider with fewer than 2
 * active orders (`rider_assigned` or `picked_up`).
 *
 * Locks all rider rows in deterministic `id ASC` order before reading active
 * order counts so concurrent accepts cannot exceed the 2-order limit or deadlock.
 * Returns the order (remaining `accepted` if no free rider is available).
 */
async function assignNearestRider(orderId) {
  return withTransaction(async (tx) => {
    const orderRes = await tx.query(
      'SELECT id, store_id, status FROM orders WHERE id = $1 FOR UPDATE',
      [orderId]
    );
    const order = orderRes.rows[0];
    if (!order) {
      throw new AppError(404, 'Order not found');
    }

    if (order.status !== 'accepted') {
      return findOrderById(orderId, tx);
    }

    const storeRes = await tx.query(
      'SELECT id, lat, lng FROM stores WHERE id = $1',
      [order.store_id]
    );
    const store = storeRes.rows[0];
    if (!store) {
      throw new AppError(404, 'Store not found');
    }

    const ridersRes = await tx.query(
      'SELECT id, lat, lng FROM riders ORDER BY id ASC FOR UPDATE'
    );
    if (ridersRes.rows.length === 0) {
      return findOrderById(orderId, tx);
    }

    const countsRes = await tx.query(
      `SELECT rider_id, COUNT(*)::int AS active_count
       FROM orders
       WHERE status IN ('rider_assigned', 'picked_up')
         AND rider_id IS NOT NULL
       GROUP BY rider_id`
    );
    const activeCountByRider = new Map(
      countsRes.rows.map((row) => [row.rider_id, row.active_count])
    );

    let bestRider = null;
    let bestDistance = Infinity;

    for (const rider of ridersRes.rows) {
      const activeCount = activeCountByRider.get(rider.id) || 0;
      if (activeCount >= MAX_ACTIVE_ORDERS_PER_RIDER) continue;

      const dist = haversineDistanceKm(
        rider.lat,
        rider.lng,
        store.lat,
        store.lng
      );
      if (dist < bestDistance) {
        bestDistance = dist;
        bestRider = rider;
      }
    }

    if (!bestRider) {
      return findOrderById(orderId, tx);
    }

    return transitionOrder(orderId, 'rider_assigned', {
      riderId: bestRider.id,
      client: tx,
    });
  });
}

module.exports = { MAX_ACTIVE_ORDERS_PER_RIDER, assignNearestRider };
