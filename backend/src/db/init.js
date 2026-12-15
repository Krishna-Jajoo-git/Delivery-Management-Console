const fs = require('fs');
const path = require('path');
const { getPool, query } = require('../config/db');

async function initDb() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await query(sql);
  console.log('Database schema initialized successfully.');
}

initDb()
  .catch((err) => {
    console.error('Failed to initialize database schema:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // Pool was never created (e.g. missing DATABASE_URL)
    }
  });
