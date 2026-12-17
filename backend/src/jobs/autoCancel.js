const { query } = require('../config/db');
const { transitionOrder } = require('../services/orderStatus');
const { emitSync } = require('../config/socket');
const { AppError } = require('../utils/errors');

const AUTO_CANCEL_INTERVAL_MS = 5000;

/**
 * Cancels `placed` orders older than 2 minutes using DB `created_at` so pending
 * expirations survive server restarts (unlike in-memory `setTimeout`).
 */
async function runAutoCancelSweep() {
  const res = await query(
    `SELECT id
     FROM orders
     WHERE status = 'placed'
       AND created_at <= NOW() - INTERVAL '2 minutes'
     ORDER BY id ASC`
  );

  let changed = false;
  for (const row of res.rows) {
    try {
      await transitionOrder(row.id, 'cancelled');
      changed = true;
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 409) {
        continue;
      }
      console.error(`autoCancel failed for order ${row.id}:`, err.message);
    }
  }
  if (changed) {
    emitSync();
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
