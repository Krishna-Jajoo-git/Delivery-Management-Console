const { query, withTransaction } = require('../config/db');
const { ORDER_SELECT } = require('./orderService');
const { hashPassword } = require('./userService');
const { AppError } = require('../utils/errors');

async function listRiders() {
  const result = await query(
    `SELECT
       r.id,
       r.user_id,
       r.name,
       u.email,
       r.lat,
       r.lng,
       r.updated_at,
       COUNT(o.id) FILTER (WHERE o.status IN ('rider_assigned', 'picked_up'))::int AS active_order_count
     FROM riders r
     JOIN users u ON u.id = r.user_id
     LEFT JOIN orders o ON o.rider_id = r.id
     GROUP BY r.id, u.email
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

async function createRider({ name, email, password, lat, lng }) {
  const passwordHash = await hashPassword(password);

  return withTransaction(async (tx) => {
    const existing = await tx.query(
      'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
      [email]
    );
    if (existing.rows[0]) {
      throw new AppError(409, 'A user with this email already exists');
    }

    const userRes = await tx.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, LOWER($2), $3, 'rider')
       RETURNING id, email`,
      [name, email, passwordHash]
    );
    const user = userRes.rows[0];

    const riderRes = await tx.query(
      `INSERT INTO riders (user_id, name, lat, lng)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, name, lat, lng, updated_at`,
      [user.id, name, lat, lng]
    );

    return {
      ...riderRes.rows[0],
      email: user.email,
      active_order_count: 0,
    };
  });
}

module.exports = {
  listRiders,
  findRiderById,
  getRiderProfileByUserId,
  listOrdersForRider,
  createRider,
};
