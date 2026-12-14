# FISHPICK — Fresh Mangalore Seafood Marketplace with Interactive 3D Fish Cutting

> **"Buy a Piece of the Catch – Fresh, Fair and Transparent."**  
> Built for Mangalore, Karnataka, India — directly connecting verified local fishermen and harbour vendors with households.

---

## Core Features

1. **Dark Ocean Navy Glass Experience + GSAP Animations**: Responsive desktop, tablet, and mobile web application with dark ocean navy styling (`#04111F`), turquoise/aqua accents, glass interface panels, and smooth GSAP scroll/entrance motion.
2. **Interactive 3D Horizontal Cross-Section Fish Cutting**:
   - Real-time Three.js WebGL viewer (lazy-loaded with graceful 2D fallback) featuring 360° orbit, zoom, and camera presets.
   - True independent 3D steak geometry (10 thick curry steaks or 14 thin fry slices) cut perpendicular to the head-to-tail axis with skin, pink-white flesh, and central spine/bone rings.
   - **Animate Cut** sweeping blade separation, **independent 360° rotation of selected steaks around their anatomical center**, and **optional GLB/GLTF model loading** with honest mesh inspection.
3. **Real-Time Atomic Piece Locking**: Prevents two households from ever reserving or purchasing the same 3D steak piece simultaneously (15-minute atomic lock + live Server-Sent Events broadcast).
4. **Secure Checkout & Webhook-Verified Payments**: Never collects or stores card numbers, never exposes secret keys to the client, and transitions payment status (`initiated` → `held`) strictly via HMAC-SHA256 webhook verification (`POST /api/payments/webhook` + built-in test-mode adapter).
5. **Role-Based Dashboards**:
   - **Customer Dashboard (`/orders` & `/dashboard`)**: Profile management, current live orders vs. order history, saved Mangalore addresses, selected 3D steak pieces, weighing/packing proof viewer, 11-step order tracker, fisherman ratings, and 30-minute complaint window.
   - **Fisherman Dashboard (`/seller` & `/fisherman`)**: Live camera freshness capture, optional 3D GLB/GLTF model URL, real-time **Available vs. Sold Pieces** inventory breakdown, incoming order fulfilment, scale/packing proof upload, and earnings tracking.
   - **Rider (`/rider`) & Admin (`/admin`) Consoles**: Cold-chain pickup/delivery proof tracking, fisherman verification approval, and complaint resolution.

---

## 1. Local Installation & Development

### Prerequisites
- Node.js 20+ and npm 10+

### Setup Steps
```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env

# 3. Start the full-stack server (Express API + Vite frontend on port 3000)
npm run dev
```

Open `http://localhost:3000` in your browser. Out of the box, FISHPICK seeds verified Mangalore catches (Wild Indian Kingfish/Surmai, Mangalore Seer Fish/Vanjaram, Yellowfin Tuna, Oil Sardines, Indian Mackerel, and Silver Pomfret) and provides one-click demo accounts on `/auth` (password: `fishpick123`).

---

## 2. Supabase PostgreSQL, Auth, RLS & Storage Setup

A complete, production-ready Supabase SQL migration is included at **`/supabase/schema.sql`**.

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** → paste the contents of `/supabase/schema.sql` → click **Run**.
   - Creates all relational tables: `profiles`, `sellers`, `rider_profiles`, `fish_listings`, `listing_media`, `fish_pieces`, `carts`, `cart_items`, `orders`, `order_items`, `piece_reservations`, `negotiations`, `payment_records`, `packing_proofs`, `rider_assignments`, `seller_verifications`, `ratings`, and `complaints`.
   - Enables **Row Level Security (RLS)** on every sensitive table with explicit `CREATE POLICY` rules ensuring customers only access their own cart/orders/profile, fishermen only modify their own catches, payment records can only be updated by verified server webhooks, and admins have audited governance access.
   - Creates the atomic `reserve_fish_pieces(...)` PL/pgSQL transaction using `SELECT ... FOR UPDATE` to prevent race conditions.
   - Configures **Supabase Realtime** on `fish_pieces`, `fish_listings`, and `orders`, plus **Supabase Storage** buckets (`fish-media`, `fish-models`, `packing-proofs`).
3. Add your project credentials to `.env`:
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (client-safe)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only — never prefix with `VITE_`)
   - `PAYMENT_GATEWAY_KEY` and `PAYMENT_WEBHOOK_SECRET` (server-only)

---

## 3. Running Tests & Type-Checking

```bash
# Run automated unit tests (3D steak geometry, pivot transforms, pricing, Haversine geo, HMAC payment webhooks)
npx tsx --test src/fish/anatomy.test.ts src/shared/marketplace.test.ts

# Type-check & lint
npm run lint

# Build production bundle
npm run build
```

---

## 4. Production Deployment

```bash
npm run build
NODE_ENV=production npm start
```

The production Express server (`server.ts`) serves the compiled Vite bundle from `dist/`, exposes all `/api/*` endpoints and `/api/events` SSE stream on `PORT` (default `3000`), and verifies payment webhooks via `x-fishpick-signature` HMAC-SHA256 headers.
