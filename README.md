# Delivery Management Console

Admin and rider operations console for a food/grocery delivery service. Admins manage orders and monitor live deliveries on a map, while the backend enforces order status transitions, automatic nearest-rider assignment, a 2-order-per-rider limit, 2-minute auto-cancellation, and server-side rider movement simulation.

---

## Links

- **Live App:** `[TBD — add deployed frontend URL]`
- **Backend API:** `[TBD — add deployed backend URL]`
- **Demo Video:** `[TBD — add 3-5 min demo video link]`

---

## Demo Logins

> Run `npm run seed` before logging in locally. Credentials below are created by the seed script.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@delivery.local` | `Admin@123` |
| Rider | `rider1@delivery.local` | `Rider@123` |

---

## Tech Stack

- **Backend:** Node.js, Express, PostgreSQL (`pg`), JWT, `bcrypt`, `zod`
- **Frontend:** React, Vite, Leaflet (`react-leaflet` + OpenStreetMap)
- **Live Updates:** Socket.IO (real-time WebSocket push, bonus B1) with fallback sync
- **Database:** Neon (PostgreSQL)

---

## How Business Rules Work (Server-Side)

1. **Authentication & RBAC:** JWT-based auth with `bcrypt`-hashed passwords. Every `/api/*` endpoint except `POST /api/auth/login` requires a valid token. Role middleware enforces `admin` vs. `rider` permissions (`401`/`403`).
2. **Order Status Flow:**
   ```
   placed -> accepted -> rider_assigned -> picked_up -> delivered
      \          \
       ------------> cancelled   (only from placed or accepted)
   ```
   All transitions are validated in a single server-side status service inside a PostgreSQL transaction (`SELECT ... FOR UPDATE`). Steps cannot be skipped, and `delivered` / `cancelled` are terminal states.
3. **Auto-Assign & 2-Order Limit:** When an order is accepted, the server locks candidate rider rows in a transaction, filters riders with `< 2` active orders (`rider_assigned` or `picked_up`), computes Haversine distance to the store, and assigns the nearest free rider. If no rider is free, the order remains `accepted` and a background job retries assignment.
4. **Auto-Cancel:** A periodic server sweep checks `placed` orders older than 2 minutes (using `created_at` in PostgreSQL) and cancels them automatically.
5. **Rider Simulation:** A server-side background loop moves riders with active orders step-by-step every second—first to the store (`rider_assigned -> picked_up` on arrival), then to the customer (`picked_up -> delivered` on arrival). The frontend only displays positions.

---

## Bonus Features Implemented

- **Real-Time Socket.IO Sync (B1):** Authenticated WebSocket rooms (`admins` and `rider:<id>`) push instant `sync:update` events whenever orders are created, accepted, cancelled, auto-assigned, auto-cancelled, or when riders move every second.

---

## Design Decisions

- **Active order definition:** Orders in `rider_assigned` or `picked_up` count toward a rider's 2-order limit (`delivered` frees the slot).
- **No free rider on accept:** Order stays `accepted` and is picked up by a background retry job once a rider finishes an order.
- **Persistent auto-cancel:** Driven by database `created_at` timestamps rather than in-memory `setTimeout`, so restarts do not lose pending cancellations.
- **Multi-order routing:** A rider with 2 active orders completes them sequentially in assignment order (store -> customer for order 1, then order 2).
- **Idle rider location:** Riders remain at the coordinates of their last completed delivery.

---

## Local Setup

### Prerequisites

- Node.js (v18+ recommended)
- Neon PostgreSQL database (`DATABASE_URL` with SSL)

### 1. Clone & install dependencies

```bash
git clone <repo-url>
cd beram-delivery-console

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` in `backend/` and `frontend/` and fill in your values.

#### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `DATABASE_URL` | Neon PostgreSQL connection string (SSL required) | `postgres://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | Secret key for signing JWTs | `your-secret-key` |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |

#### Frontend (`frontend/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

### 3. Initialize database & seed data

```bash
# Run schema (from backend/)
psql "$DATABASE_URL" -f src/db/schema.sql

# Seed >= 5 stores, >= 10 riders, >= 200 orders, and demo logins
npm run seed
```

### 4. Run locally

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

---

## Known Limitations

- Neon's free tier auto-suspends compute after inactivity and wakes automatically on the next query, which may add a brief cold-start delay on the first request.
- If the backend process restarts or sleeps, background jobs (`riderSimulator`, `autoCancel`, `assignRetry`) resume from the current database state on startup.
