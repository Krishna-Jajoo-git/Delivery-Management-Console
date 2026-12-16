const { withTransaction } = require('../config/db');
const { findOrderById } = require('./orderService');
const { AppError } = require('../utils/errors');

const TRANSITIONS = Object.freeze({
  placed: ['accepted', 'cancelled'],
  accepted: ['rider_assigned', 'cancelled'],
  rider_assigned: ['picked_up'],
  picked_up: ['delivered'],
  delivered: [],
  cancelled: [],
});

const TIMESTAMP_COLUMNS = Object.freeze({
  accepted: 'accepted_at',
  rider_assigned: 'assigned_at',
  picked_up: 'picked_up_at',
  delivered: 'delivered_at',
  cancelled: 'cancelled_at',
});

function canTransition(fromStatus, toStatus) {
  const allowed = TRANSITIONS[fromStatus];
  return Array.isArray(allowed) && allowed.includes(toStatus);
}

/**
 * Enforces single-step order status transitions inside a row-locked transaction.
 * Optionally accepts an existing transaction `client` so callers like auto-assign
 * can compose additional locked queries atomically.
 */
async function transitionOrder(orderId, targetStatus, { riderId = null, client = null } = {}) {
  const run = async (tx) => {
    const currentRes = await tx.query(
      'SELECT id, status, rider_id FROM orders WHERE id = $1 FOR UPDATE',
      [orderId]
    );
    const current = currentRes.rows[0];
    if (!current) {
      throw new AppError(404, 'Order not found');
    }

    if (!canTransition(current.status, targetStatus)) {
      throw new AppError(
        409,
        `Cannot transition order from '${current.status}' to '${targetStatus}'`
      );
    }

    const tsCol = TIMESTAMP_COLUMNS[targetStatus];
    const params = [targetStatus, orderId];
    let setClauses = `status = $1, ${tsCol} = NOW()`;

    if (targetStatus === 'rider_assigned') {
      if (!riderId) {
        throw new AppError(400, 'riderId is required when assigning an order');
      }
      params.push(riderId);
      setClauses += `, rider_id = $3`;
    }

    await tx.query(`UPDATE orders SET ${setClauses} WHERE id = $2`, params);
    return findOrderById(orderId, tx);
  };

  if (client) {
    return run(client);
  }
  return withTransaction(run);
}

module.exports = { TRANSITIONS, canTransition, transitionOrder };
