const { query } = require('../config/db');
const { transitionOrder } = require('../services/orderStatus');
const { haversineDistanceKm } = require('../utils/haversine');
const { emitSync } = require('../config/socket');
const { AppError } = require('../utils/errors');

const SIM_TICK_INTERVAL_MS = 1000;
const STEP_KM_PER_TICK = Number(process.env.SIM_STEP_KM) || 0.0111; // ~11.1 m/s (~40 km/h)

// Cache road waypoints per `${order_id}:${status}` so OSRM is queried once per leg.
const routeCache = new Map();
const routeRetryAfter = new Map();

/**
 * Advances `(lat, lng)` by one fixed step toward `(targetLat, targetLng)`.
 * Snaps directly to the target and marks `arrived: true` when within one step.
 */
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

async function getRoadWaypoints(key, fromLat, fromLng, toLat, toLng) {
  if (routeCache.has(key)) return routeCache.get(key);

  const retryAt = routeRetryAfter.get(key) || 0;
  if (Date.now() < retryAt) {
    return [[toLat, toLng]];
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'DeliveryManagementConsole/1.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      const coords = data.routes?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length > 0) {
        // OSRM returns [lng, lat]; flip to [lat, lng] and ensure final destination is last.
        const waypoints = coords.map(([lng, lat]) => [lat, lng]);
        waypoints.push([toLat, toLng]);
        routeCache.set(key, waypoints);
        routeRetryAfter.delete(key);
        return waypoints;
      }
    } else {
      console.warn(`OSRM HTTP ${res.status} for ${key}`);
    }
  } catch (err) {
    console.warn(`OSRM fetch failed for ${key}:`, err.message);
  }

  // Back off 10s before retrying OSRM instead of permanently caching straight-line fallback.
  routeRetryAfter.set(key, Date.now() + 10000);
  return [[toLat, toLng]];
}

/**
 * Server-side 1s simulation loop: moves each active rider along OSRM road
 * waypoints toward their oldest assigned order (store first, then customer).
 */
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

  if (res.rows.length === 0) return;

  const movedIds = [];
  const movedLats = [];
  const movedLngs = [];
  const arrivals = [];

  for (const row of res.rows) {
    const goingToStore = row.status === 'rider_assigned';
    const destLat = goingToStore ? row.store_lat : row.customer_lat;
    const destLng = goingToStore ? row.store_lng : row.customer_lng;
    const nextStatus = goingToStore ? 'picked_up' : 'delivered';
    const key = `${row.order_id}:${row.status}`;

    const waypoints = await getRoadWaypoints(
      key,
      row.rider_lat,
      row.rider_lng,
      destLat,
      destLng
    );

    const [wpLat, wpLng] = waypoints[0];
    const nextPos = stepToward(row.rider_lat, row.rider_lng, wpLat, wpLng);
    let arrivedAtFinal = false;

    if (nextPos.arrived) {
      if (waypoints.length > 1) {
        waypoints.shift();
      } else {
        arrivedAtFinal = true;
        routeCache.delete(key);
      }
    }

    movedIds.push(row.rider_id);
    movedLats.push(nextPos.lat);
    movedLngs.push(nextPos.lng);

    if (arrivedAtFinal) {
      arrivals.push({ orderId: row.order_id, nextStatus });
    }
  }

  // Batch all active rider coordinates in one round-trip
  await query(
    `UPDATE riders AS r
     SET lat = v.lat, lng = v.lng, updated_at = NOW()
     FROM unnest($1::int[], $2::float8[], $3::float8[]) AS v(id, lat, lng)
     WHERE r.id = v.id`,
    [movedIds, movedLats, movedLngs]
  );

  for (const { orderId, nextStatus } of arrivals) {
    try {
      await transitionOrder(orderId, nextStatus);
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 409) {
        continue;
      }
      console.error(`riderSimulator transition failed for order ${orderId}:`, err.message);
    }
  }

  emitSync({ riderIds: movedIds });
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

module.exports = {
  stepToward,
  getRoadWaypoints,
  runRiderSimulatorTick,
  startRiderSimulatorJob,
};
