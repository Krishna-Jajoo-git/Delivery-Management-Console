const { query } = require('../config/db');
const { findStoreById } = require('./storeService');
const { AppError } = require('../utils/errors');

const ORDER_SELECT = `
  SELECT
    o.id,
    o.store_id,
    s.name AS store_name,
    s.lat AS store_lat,
    s.lng AS store_lng,
    o.customer_lat,
    o.customer_lng,
    o.amount::float8 AS amount,
    o.status,
    o.rider_id,
    r.name AS rider_name,
    o.created_at,
    o.accepted_at,
    o.assigned_at,
    o.picked_up_at,
    o.delivered_at,
    o.cancelled_at
  FROM orders o
  JOIN stores s ON s.id = o.store_id
  LEFT JOIN riders r ON r.id = o.rider_id
`;

async function createOrder({ storeId, customerLat, customerLng, amount }) {
  const store = await findStoreById(storeId);
  if (!store) {
    throw new AppError(400, 'Unknown store_id');
  }

  const inserted = await query(
    `INSERT INTO orders (store_id, customer_lat, customer_lng, amount)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [storeId, customerLat, customerLng, amount]
  );

  return findOrderById(inserted.rows[0].id);
}

async function listOrders({ status } = {}) {
  const params = [];
  let whereClause = '';

  if (status) {
    params.push(status);
    whereClause = 'WHERE o.status = $1';
  }

  const result = await query(
    `${ORDER_SELECT} ${whereClause} ORDER BY o.created_at DESC, o.id DESC`,
    params
  );
  return result.rows;
}

async function findOrderById(id, client = null) {
  const executor = client ? (text, params) => client.query(text, params) : query;
  const result = await executor(`${ORDER_SELECT} WHERE o.id = $1`, [id]);
  return result.rows[0] || null;
}

async function findRiderByUserId(userId) {
  const result = await query(
    'SELECT id, user_id, name, lat, lng, updated_at FROM riders WHERE user_id = $1',
    [userId]
  );
  return result.rows[0] || null;
}

module.exports = {
  ORDER_SELECT,
  createOrder,
  listOrders,
  findOrderById,
  findRiderByUserId,
};
