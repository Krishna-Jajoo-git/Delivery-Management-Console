# Delivery Management Console

Operations and dispatch console for a food/grocery delivery service (BeRAM Round 2 Assignment). Admins manage incoming orders and monitor a live fleet map, while the backend enforces every business rule: single-step order status transitions, Haversine nearest-rider auto-assignment, a strict 2-order-per-rider limit, 2-minute auto-cancellation, and server-side rider movement simulation.

---

## Links

- **Live App:** https://delivery-management-console.vercel.app
- **Backend API:** https://delivery-management-console.onrender.com
- **Demo Video (3–5 min):** https://drive.google.com/file/d/14bYFb6aVFqFwEJEh1g-Hv54UHyPp-R9I/view?usp=drive_link

---

## Demo Logins

> Seeded via `npm run seed` (idempotent).

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@delivery.local` | `Admin@123` |
| **Rider (1–10)** | `rider1@delivery.local` … `rider10@delivery.local` | `Rider@123` |

---

## Tech Stack

- **Backend:** Node.js, Express, `zod` (validation)
- **Database:** PostgreSQL (`pg`) hosted on **Neon**
- **Frontend:** React, Vite, Tailwind CSS, React Router
- **Map:** Leaflet (`react-leaflet`) + OpenStreetMap (no API key required)
- **Live Updates:** **Socket.IO** real-time WebSocket push *(Bonus)* with fallback sync
- **Auth:** JWT (`jsonwebtoken`) + `bcrypt` password hashing

---

## Core Requirements Coverage (Server-Side Enforced)

1. **Login & Roles (`Admin` & `Rider`):**
   - Passwords are stored as `bcrypt` hashes; authentication uses JWT (`POST /api/auth/login`).
   - Every `/api/*` route except login requires a valid Bearer token (`401` if missing/invalid).
   - Role middleware (`requireRole`) enforces `admin` vs `rider` permissions (`403` otherwise); riders can only read their own profile and orders.
2. **Orders & Validation:**
   - Create (`POST /api/orders`), list/filter by status (`GET /api/orders?status=`), and view (`GET /api/orders/:id`).
   - `zod` rejects invalid coordinates (`lat` outside `-90..90`, `lng` outside `-180..180`), `amount <= 0` or non-numeric, and unknown `store_id`.
3. **Order Status Flow:**
   ```text
   placed -> accepted -> rider_assigned -> picked_up -> delivered
      \          \
       ------------> cancelled   (only from placed or accepted)
   ```
   - Enforced in one place (`backend/src/services/orderStatus.js`) inside a PostgreSQL transaction (`SELECT ... FOR UPDATE`). Steps cannot be skipped, and `delivered` / `cancelled` are terminal states.
4. **Auto-Assign & 2-Order Limit:**
   - Accepting an order (`POST /api/orders/:id/accept`) transitions `placed -> accepted`, then runs `assignNearestRider` (`backend/src/services/assignment.js`) in a transaction that locks all `riders` rows in deterministic `id ASC` order before counting active orders (`rider_assigned`, `picked_up`).
   - Picks the nearest rider with `< 2` active orders using Haversine distance (`backend/src/utils/haversine.js`). Concurrent accepts cannot exceed 2 active orders per rider.
   - If all riders are busy, the order stays `accepted` and `jobs/assignRetry.js` retries every 5 seconds.
5. **Auto-Cancel:**
   - `backend/src/jobs/autoCancel.js` sweeps every 5 seconds using `created_at` in PostgreSQL and cancels `placed` orders older than 2 minutes (persists across server restarts).
6. **Server-Side Rider Movement:**
   - `backend/src/jobs/riderSimulator.js` runs every 1 second on the backend (~30 km/h default, configurable via `SIM_STEP_KM`).
   - Moves each active rider first to the store (`rider_assigned -> picked_up` on arrival), then to the customer (`picked_up -> delivered` on arrival).
7. **Admin Dashboard & Rider Page:**
   - **Admin (`/admin`):** Orders grouped by status, Accept/Cancel buttons, live Leaflet map of all riders, click a rider to inspect their orders, and Create Order form.
   - **Rider (`/rider`):** Logged-in rider's own orders, live status, and current location.
8. **Seed Data:**
   - `npm run seed` (`backend/src/db/seed.js`) is idempotent and seeds **9 stores**, **10 riders** (with login accounts), and **210 orders** across all statuses obeying `<= 2` active orders per rider.

---

## Bonus & Extra Features

### Official Bonus Implemented
- **Socket.IO Real-Time Updates (no manual refresh):** Authenticated WebSocket rooms (`admins` and `rider:<id>`) in `backend/src/config/socket.js` push instant `sync:update` events whenever orders change or riders move.

### Extra Operations & UX Features
- **Interactive Landing (`/`) & Split-Card Auth (`/login`) Pages:** Live order-lifecycle preview on the landing page, demo quick-fill cards on login, and automatic redirect to `/` on logout.
- **Riders & Fleet Management (`/admin/riders`):** Dedicated fleet table + **`+ Add Rider`** modal (`POST /api/riders`) with a 5-second theme-aware toast notification.
- **Global Incoming Order Notifications:** Floating bottom-right toast alerts with **Accept / Reject** buttons across all admin pages so incoming orders aren't missed while managing riders.
- **Unified Order Details & Rider Info Modal:** Displays pickup/drop coordinates, Google Maps link, and full timestamp timeline (`Created`, `Accepted`, `Assigned`, `Picked up`, `Delivered`, `Cancelled`) with a side-by-side Rider Info partition.
- **Rider Portal GPS Map & Profile Drawer:** Live Leaflet route map (`Rider -> Store -> Drop`), split **Current Orders Received** vs **Ongoing Deliveries**, paginated **Delivery History**, and a left-side **Rider Info** slide-over drawer.
- **Per-Tab Sorting, Pagination & Map Controls:** Independent sort/filter (`Newest first`, `Oldest first`, `Today's orders`, `Highest amount`), pagination, empty-state watermarks, 1-unit map pan + Nagpur recenter (`⌖`), and a **Focus / Next Rider** loop button.
- **Demo Helpers & Dual Themes:** **Randomize area & location**, **Create 5 random orders**, and switchable **Mint Fresh** / **Midnight Dark** themes.

---

## Design Decisions

- **Active order definition:** Orders in `rider_assigned` or `picked_up` count toward a rider's 2-order limit (`delivered` frees the slot).
- **No free rider on accept:** Order stays `accepted` and is assigned by `assignRetry.js` as soon as a rider frees up.
- **Multi-order routing:** A rider with 2 active orders completes them sequentially in assignment order (`assigned_at ASC`).
- **Idle rider location:** Riders remain at the coordinates of their last completed delivery.

---

## API Endpoints

| Method | Path | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Login & receive JWT |
| `GET` | `/api/auth/me` | Any | Current authenticated user |
| `GET` | `/api/stores` | Admin | List all stores |
| `POST` | `/api/orders` | Admin | Create order (validated) |
| `GET` | `/api/orders?status=` | Admin | List/filter orders |
| `GET` | `/api/orders/:id` | Admin / Rider (own) | View single order |
| `POST` | `/api/orders/:id/accept` | Admin | Accept & auto-assign nearest free rider |
| `POST` | `/api/orders/:id/cancel` | Admin | Cancel (`placed` or `accepted` only) |
| `GET` | `/api/riders` | Admin | List all riders + active count |
| `POST` | `/api/riders` | Admin | Add a new rider account |
| `GET` | `/api/riders/:id/orders` | Admin | View orders for a rider |
| `GET` | `/api/rider/me` | Rider | Own rider profile & location |
| `GET` | `/api/rider/orders` | Rider | Own assigned & past orders |
| `GET` | `/health` | Public | Health check |

---

## Local Setup

### Prerequisites
- Node.js (v18+ recommended)
- Neon PostgreSQL database (`DATABASE_URL` with SSL)

### 1. Clone & install dependencies

```bash
git clone <repo-url>
cd "Delivery Management Console"

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` in `backend/` and `frontend/`.

#### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `DATABASE_URL` | Neon PostgreSQL connection string (SSL required) | `postgres://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | Secret key for signing JWTs | `your-secret-key` |
| `JWT_EXPIRES_IN` | Token expiration | `7d` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |
| `SIM_STEP_KM` | Optional simulator speed in km/s (default ~30 km/h) | `0.0083` |

#### Frontend (`frontend/.env`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

### 3. Initialize database & seed data

```bash
# From backend/
npm run db:init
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
- If the backend process restarts, background jobs (`riderSimulator`, `autoCancel`, `assignRetry`) resume automatically from the current database state.
