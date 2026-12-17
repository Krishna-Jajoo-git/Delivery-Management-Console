const { query } = require('../config/db');
const { transitionOrder } = require('../services/orderStatus');
const { haversineDistanceKm } = require('../utils/haversine');
const { emitSync } = require('../config/socket');
const { AppError } = require('../utils/errors');

const SIM_TICK_INTERVAL_MS = 1000;
const STEP_KM_PER_TICK = Number(process.env.SIM_STEP_KM) || 0.0083; // ~8.3 m/s (~30 km/h)

function stepToward(lat, lng, targetLat, targetLng) {
  const distKm = haversineDistanceKm(lat, lng, targetLat, targetLng);
  if (distKm <= STEP_KM_PER_TICK) {
    return { lat: targetLat, lng: targetLng, arrived: true };
  }
  const ratio = STEP_KM_PER_TICK / distKm;
  return {
    lat: Number((lat + (targetLat - lat) * ratio).toFixed(6)),
    lng: Number((lng + (targetLng - lng) * ratio).toFixed(6)),
    arrived: false,
  };
}

async function runRiderSimulatorTick() {
  const res = await query(
    `SELECT DISTINCT ON (o.rider_id)
       o.id AS order_id,
       o.status,
       o.rider_id,
       r.lat AS rider_lat,
       r.lng AS rider_lng,
       s.lat AS store_lat,
       s.lng AS store_lng,
       o.customer_lat,
       o.customer_lng
     FROM orders o
     JOIN riders r ON r.id = o.rider_id
     JOIN stores s ON s.id = o.store_id
     WHERE o.status IN ('rider_assigned', 'picked_up')
       AND o.rider_id IS NOT NULL
     ORDER BY o.rider_id, o.assigned_at ASC NULLS LAST, o.id ASC`
  );

  for (const row of res.rows) {
    const goingToStore = row.status === 'rider_assigned';
    const targetLat = goingToStore ? row.store_lat : row.customer_lat;
    const targetLng = goingToStore ? row.store_lng : row.customer_lng;
    const nextStatus = goingToStore ? 'picked_up' : 'delivered';

    const nextPos = stepToward(row.rider_lat, row.rider_lng, targetLat, targetLng);

    await query(
      'UPDATE riders SET lat = $1, lng = $2, updated_at = NOW() WHERE id = $3',
      [nextPos.lat, nextPos.lng, row.rider_id]
    );

    if (nextPos.arrived) {
      try {
        await transitionOrder(row.order_id, nextStatus);
      } catch (err) {
        if (err instanceof AppError && err.statusCode === 409) {
          continue;
        }
        console.error(
          `riderSimulator transition failed for order ${row.order_id}:`,
          err.message
        );
      }
    }
    emitSync({ riderId: row.rider_id });
  }
}

function startRiderSimulatorJob() {
  let timer = null;
  let stopped = false;

  const scheduleNext = () => {
    if (stopped) return;
    timer = setTimeout(async () => {
      try {
        await runRiderSimulatorTick();
      } catch (err) {
        console.error('riderSimulator tick error:', err.message);
      } finally {
        scheduleNext();
      }
    }, SIM_TICK_INTERVAL_MS);
    if (timer.unref) timer.unref();
  };

  scheduleNext();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}

module.exports = { stepToward, runRiderSimulatorTick, startRiderSimulatorJob };
