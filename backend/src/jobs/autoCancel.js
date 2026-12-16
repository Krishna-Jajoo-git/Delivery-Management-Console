const { query } = require('../config/db');
const { transitionOrder } = require('../services/orderStatus');
const { AppError } = require('../utils/errors');

const AUTO_CANCEL_INTERVAL_MS = 5000;

async function runAutoCancelSweep() {
  const res = await query(
    `SELECT id
     FROM orders
     WHERE status = 'placed'
       AND created_at <= NOW() - INTERVAL '2 minutes'
     ORDER BY id ASC`
  );

  for (const row of res.rows) {
    try {
      await transitionOrder(row.id, 'cancelled');
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 409) {
        continue;
      }
      console.error(`autoCancel failed for order ${row.id}:`, err.message);
    }
  }
}

function startAutoCancelJob() {
  let timer = null;
  let stopped = false;

  const scheduleNext = () => {
    if (stopped) return;
    timer = setTimeout(async () => {
      try {
        await runAutoCancelSweep();
      } catch (err) {
        console.error('autoCancel sweep error:', err.message);
      } finally {
        scheduleNext();
      }
    }, AUTO_CANCEL_INTERVAL_MS);
    if (timer.unref) timer.unref();
  };

  scheduleNext();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}

module.exports = { runAutoCancelSweep, startAutoCancelJob };
