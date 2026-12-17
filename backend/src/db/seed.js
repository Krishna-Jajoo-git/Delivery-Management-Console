const { getPool, withTransaction } = require('../config/db');
const { hashPassword } = require('../services/userService');

const STORES = [
  { name: 'Sitabuldi Fresh Mart', lat: 21.1458, lng: 79.0882 },
  { name: 'Dharampeth Grocer', lat: 21.1419, lng: 79.0626 },
  { name: 'Sadar Kitchen Hub', lat: 21.1614, lng: 79.0802 },
  { name: 'Civil Lines Pantry', lat: 21.1536, lng: 79.0706 },
  { name: 'Manish Nagar Express', lat: 21.0954, lng: 79.0672 },
  { name: 'Wardha Road Bazaar', lat: 21.1145, lng: 79.0695 },
  { name: 'Trimurti Nagar Hub', lat: 21.1218, lng: 79.0412 },
  { name: 'Pratap Nagar Mart', lat: 21.1189, lng: 79.0518 },
  { name: 'Kamptee Road Kitchen', lat: 21.1862, lng: 79.1314 },
];

const RIDERS = [
  { name: 'Aarav Sharma', email: 'rider1@delivery.local', lat: 21.1465, lng: 79.0875 },
  { name: 'Vivaan Verma', email: 'rider2@delivery.local', lat: 21.1422, lng: 79.0635 },
  { name: 'Aditya Kulkarni', email: 'rider3@delivery.local', lat: 21.1605, lng: 79.0810 },
  { name: 'Rohan Deshmukh', email: 'rider4@delivery.local', lat: 21.1530, lng: 79.0715 },
  { name: 'Kabir Joshi', email: 'rider5@delivery.local', lat: 21.0960, lng: 79.0680 },
  { name: 'Arjun Patil', email: 'rider6@delivery.local', lat: 21.1150, lng: 79.0702 },
  { name: 'Sai Nair', email: 'rider7@delivery.local', lat: 21.1490, lng: 79.0920 },
  { name: 'Ishaan Gupta', email: 'rider8@delivery.local', lat: 21.1350, lng: 79.0780 },
  { name: 'Reyansh Tiwari', email: 'rider9@delivery.local', lat: 21.1580, lng: 79.0950 },
  { name: 'Karan Mehta', email: 'rider10@delivery.local', lat: 21.1240, lng: 79.0610 },
];

function jitterCoord(base, idx, scale = 0.015) {
  const offset = ((idx % 11) - 5) * (scale / 5);
  return Number((base + offset).toFixed(6));
}

async function ensureUser(tx, { name, email, passwordHash, role }) {
  const existing = await tx.query(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  );
  if (existing.rows[0]) {
    return existing.rows[0].id;
  }
  const inserted = await tx.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, LOWER($2), $3, $4)
     RETURNING id`,
    [name, email, passwordHash, role]
  );
  return inserted.rows[0].id;
}

async function seed() {
  const adminHash = await hashPassword('Admin@123');
  const riderHash = await hashPassword('Rider@123');

  const summary = await withTransaction(async (tx) => {
    await ensureUser(tx, {
      name: 'Ops Admin',
      email: 'admin@delivery.local',
      passwordHash: adminHash,
      role: 'admin',
    });

    const existingStores = await tx.query('SELECT id, lat, lng FROM stores ORDER BY id ASC');
    let stores = existingStores.rows;
    if (stores.length < STORES.length) {
      for (const s of STORES) {
        const found = await tx.query('SELECT id FROM stores WHERE name = $1', [s.name]);
        if (!found.rows[0]) {
          await tx.query('INSERT INTO stores (name, lat, lng) VALUES ($1, $2, $3)', [
            s.name,
            s.lat,
            s.lng,
          ]);
        }
      }
      stores = (await tx.query('SELECT id, lat, lng FROM stores ORDER BY id ASC')).rows;
    }

    const riderIds = [];
    for (const r of RIDERS) {
      const userId = await ensureUser(tx, {
        name: r.name,
        email: r.email,
        passwordHash: riderHash,
        role: 'rider',
      });
      const existingRider = await tx.query('SELECT id FROM riders WHERE user_id = $1', [userId]);
      if (existingRider.rows[0]) {
        riderIds.push(existingRider.rows[0].id);
      } else {
        const insertedRider = await tx.query(
          'INSERT INTO riders (user_id, name, lat, lng) VALUES ($1, $2, $3, $4) RETURNING id',
          [userId, r.name, r.lat, r.lng]
        );
        riderIds.push(insertedRider.rows[0].id);
      }
    }

    const orderCountRes = await tx.query('SELECT COUNT(*)::int AS total FROM orders');
    const existingOrders = orderCountRes.rows[0].total;

    if (existingOrders >= 200) {
      return {
        stores: stores.length,
        riders: riderIds.length,
        ordersInserted: 0,
        totalOrders: existingOrders,
      };
    }

    const rowsToInsert = [];
    let idx = 0;

    // 155 delivered orders (backdated 1..7 days)
    for (let i = 0; i < 155; i += 1) {
      const store = stores[idx % stores.length];
      const riderId = riderIds[idx % riderIds.length];
      const hoursAgo = 24 + (i % 144);
      rowsToInsert.push({
        storeId: store.id,
        customerLat: jitterCoord(store.lat, idx),
        customerLng: jitterCoord(store.lng, idx + 3),
        amount: 120 + (idx % 20) * 35,
        status: 'delivered',
        riderId,
        createdOffsetHours: hoursAgo,
      });
      idx += 1;
    }

    // 30 cancelled orders (backdated)
    for (let i = 0; i < 30; i += 1) {
      const store = stores[idx % stores.length];
      const hoursAgo = 2 + (i % 96);
      rowsToInsert.push({
        storeId: store.id,
        customerLat: jitterCoord(store.lat, idx),
        customerLng: jitterCoord(store.lng, idx + 5),
        amount: 95 + (idx % 15) * 25,
        status: 'cancelled',
        riderId: null,
        createdOffsetHours: hoursAgo,
      });
      idx += 1;
    }

    // 7 picked_up + 8 rider_assigned = 15 active orders across 10 riders (<= 2 per rider)
    for (let i = 0; i < 7; i += 1) {
      const store = stores[idx % stores.length];
      const riderId = riderIds[i];
      rowsToInsert.push({
        storeId: store.id,
        customerLat: jitterCoord(store.lat, idx, 0.01),
        customerLng: jitterCoord(store.lng, idx + 2, 0.01),
        amount: 210 + i * 30,
        status: 'picked_up',
        riderId,
        createdOffsetHours: 0.25,
      });
      idx += 1;
    }

    for (let i = 0; i < 8; i += 1) {
      const store = stores[idx % stores.length];
      const riderId = riderIds[i];
      rowsToInsert.push({
        storeId: store.id,
        customerLat: jitterCoord(store.lat, idx, 0.01),
        customerLng: jitterCoord(store.lng, idx + 4, 0.01),
        amount: 180 + i * 25,
        status: 'rider_assigned',
        riderId,
        createdOffsetHours: 0.15,
      });
      idx += 1;
    }

    // 5 accepted orders (awaiting free rider)
    for (let i = 0; i < 5; i += 1) {
      const store = stores[idx % stores.length];
      rowsToInsert.push({
        storeId: store.id,
        customerLat: jitterCoord(store.lat, idx),
        customerLng: jitterCoord(store.lng, idx + 1),
        amount: 240 + i * 20,
        status: 'accepted',
        riderId: null,
        createdOffsetHours: 0.05,
      });
      idx += 1;
    }

    // 5 fresh placed orders
    for (let i = 0; i < 5; i += 1) {
      const store = stores[idx % stores.length];
      rowsToInsert.push({
        storeId: store.id,
        customerLat: jitterCoord(store.lat, idx),
        customerLng: jitterCoord(store.lng, idx + 6),
        amount: 160 + i * 40,
        status: 'placed',
        riderId: null,
        createdOffsetHours: 0,
      });
      idx += 1;
    }

    for (const o of rowsToInsert) {
      const createdExpr =
        o.createdOffsetHours > 0
          ? `NOW() - ($7::double precision * INTERVAL '1 hour')`
          : 'NOW()';

      const acceptedExpr = ['accepted', 'rider_assigned', 'picked_up', 'delivered'].includes(
        o.status
      )
        ? `${createdExpr} + INTERVAL '1 minute'`
        : 'NULL';

      const assignedExpr = ['rider_assigned', 'picked_up', 'delivered'].includes(o.status)
        ? `${createdExpr} + INTERVAL '2 minutes'`
        : 'NULL';

      const pickedUpExpr = ['picked_up', 'delivered'].includes(o.status)
        ? `${createdExpr} + INTERVAL '6 minutes'`
        : 'NULL';

      const deliveredExpr =
        o.status === 'delivered' ? `${createdExpr} + INTERVAL '18 minutes'` : 'NULL';

      const cancelledExpr =
        o.status === 'cancelled' ? `${createdExpr} + INTERVAL '2 minutes'` : 'NULL';

      const params = [
        o.storeId,
        o.customerLat,
        o.customerLng,
        o.amount,
        o.status,
        o.riderId,
      ];
      if (o.createdOffsetHours > 0) {
        params.push(o.createdOffsetHours);
      }

      await tx.query(
        `INSERT INTO orders (
           store_id, customer_lat, customer_lng, amount, status, rider_id,
           created_at, accepted_at, assigned_at, picked_up_at, delivered_at, cancelled_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           ${createdExpr}, ${acceptedExpr}, ${assignedExpr}, ${pickedUpExpr}, ${deliveredExpr}, ${cancelledExpr}
         )`,
        params
      );
    }

    return {
      stores: stores.length,
      riders: riderIds.length,
      ordersInserted: rowsToInsert.length,
      totalOrders: existingOrders + rowsToInsert.length,
    };
  });

  console.log('Seed complete:', summary);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // Pool was never created
    }
  });
