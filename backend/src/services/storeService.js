const { query } = require('../config/db');

async function listStores() {
  const result = await query(
    'SELECT id, name, lat, lng, created_at FROM stores ORDER BY id ASC'
  );
  return result.rows;
}

async function findStoreById(id) {
  const result = await query(
    'SELECT id, name, lat, lng FROM stores WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

module.exports = { listStores, findStoreById };
