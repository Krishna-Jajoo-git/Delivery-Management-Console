const { Pool } = require('pg');
const { env, requireEnv } = require('./env');

let pool;

function getPool() {
  if (!pool) {
    const connectionString = requireEnv('DATABASE_URL', env.databaseUrl);
    const needsSsl =
      connectionString.includes('neon.tech') ||
      connectionString.includes('sslmode=require') ||
      env.nodeEnv === 'production';

    pool = new Pool({
      connectionString,
      ssl: needsSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return pool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

/**
 * Runs a callback inside a PostgreSQL transaction, committing on success
 * and rolling back on any thrown error.
 */
async function withTransaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { getPool, query, withTransaction };
