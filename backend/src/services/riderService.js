const { query } = require('../config/db');
const { ORDER_SELECT } = require('./orderService');

async function listRiders() {
  const result = await query(
    `SELECT
       r.id,
       r.user_id,
       r.name,
       r.lat,
       r.lng,
       r.updated_at,
       COUNT(o.id) FILTER (WHERE o.status IN ('rider_assigned', 'picked_up'))::int AS active_order_count
     FROM riders r
     LEFT JOIN orders o ON o.rider_id = r.id
     GROUP BY r.id
     ORDER BY r.id ASC`
  );
  return result.rows;
}

async function findRiderById(riderId) {
  const result = await query(
    `SELECT
       r.id,
       r.user_id,
       r.name,
       r.lat,
       r.lng,
       r.updated_at,
       COUNT(o.id) FILTER (WHERE o.status IN ('rider_assigned', 'picked_up'))::int AS active_order_count
     FROM riders r
     LEFT JOIN orders o ON o.rider_id = r.id
     WHERE r.id = $1
     GROUP BY r.id`,
    [riderId]
  );
  return result.rows[0] || null;
}

async function getRiderProfileByUserId(userId) {
  const result = await query(
    `SELECT
       r.id,
       r.user_id,
       r.name,
       r.lat,
       r.lng,
       r.updated_at,
       COUNT(o.id) FILTER (WHERE o.status IN ('rider_assigned', 'picked_up'))::int AS active_order_count
     FROM riders r
     LEFT JOIN orders o ON o.rider_id = r.id
     WHERE r.user_id = $1
     GROUP BY r.id`,
    [userId]
  );
  return result.rows[0] || null;
}

async function listOrdersForRider(riderId) {
  const result = await query(
    `${ORDER_SELECT}
     WHERE o.rider_id = $1
     ORDER BY
       CASE WHEN o.status IN ('rider_assigned', 'picked_up') THEN 0 ELSE 1 END,
       CASE WHEN o.status IN ('rider_assigned', 'picked_up') THEN o.assigned_at END ASC NULLS LAST,
       COALESCE(o.delivered_at, o.cancelled_at, o.created_at) DESC,
       o.id DESC`,
    [riderId]
  );
  return result.rows;
}

module.exports = {
  listRiders,
  findRiderById,
  getRiderProfileByUserId,
  listOrdersForRider,
};
