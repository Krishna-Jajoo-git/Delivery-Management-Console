const { query } = require('../config/db');
const { assignNearestRider } = require('../services/assignment');
const { emitSync } = require('../config/socket');

const ASSIGN_RETRY_INTERVAL_MS = 5000;

/**
 * Retries auto-assignment for `accepted` orders that had no free rider at accept time.
 * Stops early on the first unassignable order since all riders are at capacity.
 */
async function runAssignRetrySweep() {
  const res = await query(
    `SELECT id
     FROM orders
     WHERE status = 'accepted'
       AND rider_id IS NULL
     ORDER BY accepted_at ASC NULLS LAST, id ASC`
  );

  for (const row of res.rows) {
    try {
      const updated = await assignNearestRider(row.id);
      if (updated && updated.status === 'accepted') {
        // No free rider is available right now; remaining queued orders can wait for next tick.
        break;
      }
      if (updated && updated.status === 'rider_assigned') {
        emitSync({ riderId: updated.rider_id });
      }
    } catch (err) {
      console.error(`assignRetry failed for order ${row.id}:`, err.message);
    }
  }
}

function startAssignRetryJob() {
  let timer = null;
  let stopped = false;

  const scheduleNext = () => {
    if (stopped) return;
    timer = setTimeout(async () => {
      try {
        await runAssignRetrySweep();
      } catch (err) {
        console.error('assignRetry sweep error:', err.message);
      } finally {
        scheduleNext();
      }
    }, ASSIGN_RETRY_INTERVAL_MS);
    if (timer.unref) timer.unref();
  };

  scheduleNext();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}

module.exports = { runAssignRetrySweep, startAssignRetryJob };
