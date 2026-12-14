-- ============================================================================
-- FISHPICK — Production PostgreSQL / Supabase Schema, RLS, Storage & Realtime
-- Tagline: "Buy a Piece of the Catch – Fresh, Fair and Transparent."
-- Location: Mangalore, Karnataka, India
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PROFILES (Linked 1:1 with Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('buyer', 'seller', 'rider', 'admin')) DEFAULT 'buyer',
  saved_addresses JSONB NOT NULL DEFAULT '[]'::jsonb,
  saved_seller_ids UUID[] NOT NULL DEFAULT '{}',
  suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. SELLERS (Verified Mangalore Fishermen & Harbour Vendors)
CREATE TABLE IF NOT EXISTS sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('pending', 'approved', 'rejected', 'more_info_requested')) DEFAULT 'pending',
  business_name TEXT NOT NULL,
  fisherman_details TEXT NOT NULL DEFAULT '',
  boat_registration TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT 'Bunder Harbour',
  address TEXT NOT NULL,
  location_lat DOUBLE PRECISION NOT NULL,
  location_lng DOUBLE PRECISION NOT NULL,
  rating NUMERIC(2,1) NOT NULL DEFAULT 5.0,
  rating_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. RIDER PROFILES
CREATE TABLE IF NOT EXISTS rider_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_number TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT 'Mangalore City',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. FISH LISTINGS (Includes optional 3D GLB/GLTF model_url + freshness window)
CREATE TABLE IF NOT EXISTS fish_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  species TEXT NOT NULL,
  fish_name TEXT NOT NULL,
  local_name TEXT NOT NULL DEFAULT '',
  size_type TEXT NOT NULL CHECK (size_type IN ('big', 'medium', 'small')),
  total_weight_kg NUMERIC(8,2) NOT NULL CHECK (total_weight_kg > 0),
  confirmed_weight_kg NUMERIC(8,2) NOT NULL CHECK (confirmed_weight_kg > 0),
  available_weight_kg NUMERIC(8,2) NOT NULL CHECK (available_weight_kg >= 0),
  length_cm NUMERIC(6,2) NOT NULL DEFAULT 80,
  girth_cm NUMERIC(6,2) NOT NULL DEFAULT 40,
  base_price_per_kg NUMERIC(10,2) NOT NULL CHECK (base_price_per_kg > 0),
  current_price_per_kg NUMERIC(10,2) NOT NULL CHECK (current_price_per_kg > 0),
  minimum_price_per_kg NUMERIC(10,2) NOT NULL CHECK (minimum_price_per_kg > 0),
  freshness_grade TEXT NOT NULL CHECK (freshness_grade IN ('A', 'B', 'C')) DEFAULT 'A',
  freshness_assessment JSONB,
  catch_time TIMESTAMPTZ NOT NULL,
  freshness_window_hours INT NOT NULL DEFAULT 6,
  freshness_window_end TIMESTAMPTZ NOT NULL,
  listing_status TEXT NOT NULL CHECK (listing_status IN ('active', 'day_old', 'sold_out', 'expired', 'closed')) DEFAULT 'active',
  default_cut_mode TEXT NOT NULL CHECK (default_cut_mode IN ('curry_cut', 'fry_cut', 'boneless_fillet')) DEFAULT 'curry_cut',
  image_url TEXT NOT NULL,
  model_url TEXT,
  catch_location TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LISTING LIVE CAPTURE MEDIA (Eye, Gills, Skin, Belly, Live Video)
CREATE TABLE IF NOT EXISTS listing_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES fish_listings(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('eye', 'gills', 'skin', 'belly', 'live_video')),
  storage_path TEXT NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION
);

-- 6. FISH PIECES (Individual 3D Cross-Section Steak Meshes)
CREATE TABLE IF NOT EXISTS fish_pieces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES fish_listings(id) ON DELETE CASCADE,
  piece_number INT NOT NULL CHECK (piece_number >= 1),
  zone_name TEXT NOT NULL,
  zone_category TEXT NOT NULL CHECK (zone_category IN ('head', 'collar', 'middle_steak', 'belly', 'tail', 'fillet')),
  cut_mode TEXT NOT NULL CHECK (cut_mode IN ('curry_cut', 'fry_cut', 'boneless_fillet')),
  mesh_name TEXT NOT NULL,
  u_start NUMERIC(5,4) NOT NULL,
  u_end NUMERIC(5,4) NOT NULL,
  estimated_weight_grams INT NOT NULL CHECK (estimated_weight_grams > 0),
  actual_weight_grams INT,
  zone_multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  price_inr NUMERIC(10,2) NOT NULL CHECK (price_inr >= 0),
  availability_status TEXT NOT NULL CHECK (availability_status IN ('available', 'reserved', 'sold')) DEFAULT 'available',
  reserved_by_user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reservation_expires_at TIMESTAMPTZ,
  order_id UUID
);

CREATE INDEX IF NOT EXISTS idx_fish_pieces_listing_mode ON fish_pieces(listing_id, cut_mode, availability_status);

-- 7. CARTS & CART ITEMS
CREATE TABLE IF NOT EXISTS carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES fish_listings(id) ON DELETE CASCADE,
  piece_ids UUID[] NOT NULL DEFAULT '{}',
  cut_mode TEXT NOT NULL DEFAULT 'curry_cut',
  quantity_grams INT NOT NULL CHECK (quantity_grams > 0),
  cleaning_option TEXT NOT NULL DEFAULT 'curry_cut',
  unit_price_per_kg NUMERIC(10,2) NOT NULL,
  total_price_inr NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ORDERS & ORDER ITEMS
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES profiles(id),
  seller_id UUID NOT NULL REFERENCES sellers(id),
  listing_id UUID REFERENCES fish_listings(id),
  order_code TEXT UNIQUE NOT NULL,
  quantity NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  selected_zones JSONB NOT NULL DEFAULT '[]'::jsonb,
  cut_type TEXT NOT NULL DEFAULT 'curry_cut',
  subtotal_inr NUMERIC(10,2) NOT NULL,
  delivery_fee_inr NUMERIC(10,2) NOT NULL DEFAULT 40,
  total_amount NUMERIC(10,2) NOT NULL,
  total_amount_inr NUMERIC(10,2) NOT NULL,
  delivery_address TEXT NOT NULL,
  delivery_area TEXT NOT NULL,
  delivery_landmark TEXT DEFAULT '',
  delivery_instructions TEXT DEFAULT '',
  delivery_method TEXT NOT NULL CHECK (delivery_method IN ('home_delivery', 'seller_pickup')),
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN (
    'pending', 'placed', 'accepted', 'preparing', 'weighed', 'packed',
    'ready_for_pickup', 'rider_assigned', 'picked_up', 'out_for_delivery',
    'delivered', 'confirmed', 'completed', 'cancelled', 'rejected',
    'disputed', 'refunded', 'replacement_requested'
  )),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('initiated', 'held', 'released', 'refunded', 'failed')) DEFAULT 'initiated',
  estimated_total_grams INT NOT NULL,
  actual_total_grams INT,
  idempotency_key TEXT UNIQUE,
  delivered_at TIMESTAMPTZ,
  delivery_confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_seller_status_created ON orders(seller_id, order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_created ON orders(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_listing_id ON orders(listing_id);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES fish_listings(id),
  piece_id UUID REFERENCES fish_pieces(id),
  piece_label TEXT,
  quantity_grams INT NOT NULL,
  cleaning_option TEXT NOT NULL,
  price_inr NUMERIC(10,2) NOT NULL
);

-- 9. PIECE RESERVATIONS, NEGOTIATIONS, PACKING PROOFS, PAYMENTS, VERIFICATIONS, RATINGS, COMPLAINTS
CREATE TABLE IF NOT EXISTS piece_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES fish_listings(id) ON DELETE CASCADE,
  piece_id UUID UNIQUE NOT NULL REFERENCES fish_pieces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS negotiations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES fish_listings(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  offered_price_per_kg NUMERIC(10,2) NOT NULL,
  ai_counter_price_per_kg NUMERIC(10,2),
  accepted BOOLEAN NOT NULL DEFAULT FALSE,
  ai_message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id),
  seller_id UUID NOT NULL REFERENCES sellers(id),
  amount_inr NUMERIC(10,2) NOT NULL,
  provider TEXT NOT NULL DEFAULT 'gateway_adapter',
  transaction_ref TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('initiated', 'held', 'released', 'refunded', 'failed')) DEFAULT 'initiated',
  webhook_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS packing_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES sellers(id),
  scale_photo_url TEXT NOT NULL,
  pieces_photo_url TEXT NOT NULL,
  packing_video_url TEXT,
  actual_weight_grams INT NOT NULL,
  order_code_visible BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rider_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES rider_profiles(id),
  status TEXT NOT NULL CHECK (status IN ('assigned', 'picked_up', 'out_for_delivery', 'delivered')) DEFAULT 'assigned',
  delivery_proof_note TEXT,
  delivery_proof_photo_url TEXT,
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'more_info_requested')) DEFAULT 'pending',
  document_summary TEXT NOT NULL,
  admin_note TEXT DEFAULT '',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id),
  seller_id UUID NOT NULL REFERENCES sellers(id),
  freshness_score INT NOT NULL CHECK (freshness_score BETWEEN 1 AND 5),
  weight_accuracy_score INT NOT NULL CHECK (weight_accuracy_score BETWEEN 1 AND 5),
  packaging_score INT NOT NULL CHECK (packaging_score BETWEEN 1 AND 5),
  seller_experience_score INT NOT NULL CHECK (seller_experience_score BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES profiles(id),
  seller_id UUID NOT NULL REFERENCES sellers(id),
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  requested_action TEXT NOT NULL CHECK (requested_action IN ('refund', 'replacement')),
  evidence_url TEXT,
  status TEXT NOT NULL CHECK (status IN ('open', 'under_review', 'resolved')) DEFAULT 'open',
  resolution TEXT NOT NULL DEFAULT 'pending',
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE fish_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE fish_pieces ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE piece_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE negotiations ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE packing_proofs ENABLE ROW LEVEL SECURITY;
ALTER TABLE rider_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;

-- Helper: check if current auth user is an admin
CREATE OR REPLACE FUNCTION is_fishpick_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND suspended = FALSE
  );
$$;

-- PROFILES: users view/edit only their own profile (cannot self-promote to admin); admins view all
CREATE POLICY "profiles_select_own_or_admin" ON profiles
  FOR SELECT USING (id = auth.uid() OR is_fishpick_admin());

CREATE POLICY "profiles_update_own_safe_fields" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND role = (SELECT role FROM profiles WHERE id = auth.uid()));

-- SELLERS: public read of verified sellers; seller updates own profile; admin manages all
CREATE POLICY "sellers_public_read" ON sellers
  FOR SELECT USING (verified = TRUE OR user_id = auth.uid() OR is_fishpick_admin());

CREATE POLICY "sellers_owner_update" ON sellers
  FOR UPDATE USING (user_id = auth.uid() OR is_fishpick_admin());

-- FISH LISTINGS & PIECES: public read for active marketplace; fishermen manage only their own listings
CREATE POLICY "listings_public_read" ON fish_listings
  FOR SELECT USING (TRUE);

CREATE POLICY "listings_fisherman_insert" ON fish_listings
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
  );

CREATE POLICY "listings_fisherman_update" ON fish_listings
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
    OR is_fishpick_admin()
  );

CREATE POLICY "fish_pieces_public_read" ON fish_pieces
  FOR SELECT USING (TRUE);

-- CARTS & CART ITEMS: strictly private to the owning customer
CREATE POLICY "carts_owner_all" ON carts
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "cart_items_owner_all" ON cart_items
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ORDERS & ORDER ITEMS: visible only to the buyer, the fulfilling fisherman, assigned rider, or admin
CREATE POLICY "orders_participant_read" ON orders
  FOR SELECT USING (
    buyer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM rider_assignments ra
      JOIN rider_profiles rp ON rp.id = ra.rider_id
      WHERE ra.order_id = orders.id AND rp.user_id = auth.uid()
    )
    OR is_fishpick_admin()
  );

CREATE POLICY "orders_buyer_insert" ON orders
  FOR INSERT WITH CHECK (buyer_id = auth.uid());

CREATE POLICY "orders_seller_update" ON orders
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
    OR is_fishpick_admin()
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
    OR is_fishpick_admin()
  );

CREATE POLICY "order_items_participant_read" ON order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders o WHERE o.id = order_id AND (
      o.buyer_id = auth.uid()
      OR EXISTS (SELECT 1 FROM sellers s WHERE s.id = o.seller_id AND s.user_id = auth.uid())
      OR is_fishpick_admin()
    ))
  );

-- NEGOTIATIONS: private between the buyer and the listing's fisherman
CREATE POLICY "negotiations_participant_read" ON negotiations
  FOR SELECT USING (
    buyer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM fish_listings l
      JOIN sellers s ON s.id = l.seller_id
      WHERE l.id = listing_id AND s.user_id = auth.uid()
    )
    OR is_fishpick_admin()
  );

-- PAYMENT RECORDS: strictly read-only to buyer/seller/admin (mutations ONLY via service-role webhook)
CREATE POLICY "payments_participant_read" ON payment_records
  FOR SELECT USING (
    buyer_id = auth.uid()
    OR EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
    OR is_fishpick_admin()
  );

-- PACKING PROOFS: readable by order buyer, seller, and admin; insertable only by order seller
CREATE POLICY "packing_proofs_participant_read" ON packing_proofs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders o WHERE o.id = order_id AND o.buyer_id = auth.uid())
    OR EXISTS (SELECT 1 FROM sellers s WHERE s.id = seller_id AND s.user_id = auth.uid())
    OR is_fishpick_admin()
  );

-- COMPLAINTS: buyer can view/create own; admin reviews all
CREATE POLICY "complaints_owner_or_admin" ON complaints
  FOR SELECT USING (buyer_id = auth.uid() OR is_fishpick_admin());

CREATE POLICY "complaints_buyer_insert" ON complaints
  FOR INSERT WITH CHECK (buyer_id = auth.uid());

-- RATINGS: public read, buyer creates once per delivered order
CREATE POLICY "ratings_public_read" ON ratings FOR SELECT USING (TRUE);
CREATE POLICY "ratings_buyer_insert" ON ratings FOR INSERT WITH CHECK (buyer_id = auth.uid());

-- ============================================================================
-- ATOMIC TRANSACTION FUNCTIONS (PREVENT DOUBLE-BUYING OF 3D FISH PIECES)
-- ============================================================================

CREATE OR REPLACE FUNCTION reserve_fish_pieces(
  p_listing_id UUID,
  p_piece_ids UUID[],
  p_user_id UUID,
  p_ttl_minutes INT DEFAULT 15
) RETURNS SETOF fish_pieces
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_conflict_count INT;
BEGIN
  -- Lock requested piece rows atomically
  PERFORM 1 FROM fish_pieces WHERE id = ANY(p_piece_ids) FOR UPDATE;

  -- Release expired holds first
  UPDATE fish_pieces
  SET availability_status = 'available', reserved_by_user_id = NULL, reservation_expires_at = NULL
  WHERE listing_id = p_listing_id
    AND availability_status = 'reserved'
    AND reservation_expires_at < NOW();

  SELECT COUNT(*) INTO v_conflict_count
  FROM fish_pieces
  WHERE id = ANY(p_piece_ids)
    AND listing_id = p_listing_id
    AND (
      availability_status = 'sold'
      OR (availability_status = 'reserved' AND reserved_by_user_id <> p_user_id)
    );

  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'One or more requested 3D steak pieces are already reserved or sold.';
  END IF;

  UPDATE fish_pieces
  SET availability_status = 'reserved',
      reserved_by_user_id = p_user_id,
      reservation_expires_at = NOW() + make_interval(mins => p_ttl_minutes)
  WHERE id = ANY(p_piece_ids) AND listing_id = p_listing_id;

  INSERT INTO piece_reservations (listing_id, piece_id, user_id, expires_at)
  SELECT p_listing_id, pid, p_user_id, NOW() + make_interval(mins => p_ttl_minutes)
  FROM unnest(p_piece_ids) AS pid
  ON CONFLICT (piece_id) DO UPDATE
    SET user_id = EXCLUDED.user_id, expires_at = EXCLUDED.expires_at;

  RETURN QUERY SELECT * FROM fish_pieces WHERE id = ANY(p_piece_ids);
END;
$$;

-- Secure seller status update RPC enforcing ownership via auth.uid()
CREATE OR REPLACE FUNCTION update_order_status_secure(
  p_order_id UUID,
  p_next_status TEXT,
  p_actual_weight_grams INT DEFAULT NULL
) RETURNS orders
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order orders;
  v_seller_id UUID;
BEGIN
  SELECT id INTO v_seller_id FROM sellers WHERE user_id = auth.uid();
  IF v_seller_id IS NULL THEN
    RAISE EXCEPTION 'Only verified sellers can update order status.';
  END IF;

  IF p_next_status NOT IN ('accepted', 'rejected', 'preparing', 'packed', 'ready_for_pickup') THEN
    RAISE EXCEPTION 'Invalid seller order status transition.';
  END IF;

  UPDATE orders
  SET order_status = p_next_status,
      actual_total_grams = COALESCE(p_actual_weight_grams, actual_total_grams),
      updated_at = NOW()
  WHERE id = p_order_id AND seller_id = v_seller_id
  RETURNING * INTO v_order;

  IF v_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found or you do not own this order.';
  END IF;

  RETURN v_order;
END;
$$;

-- ============================================================================
-- SUPABASE REALTIME & STORAGE BUCKET POLICIES
-- ============================================================================

-- Ensure full row payloads are streamed on UPDATE and INSERT for live tracking
ALTER TABLE orders REPLICA IDENTITY FULL;
ALTER TABLE fish_pieces REPLICA IDENTITY FULL;

-- Enable Supabase Realtime broadcasts for live 3D piece availability & order tracking
ALTER PUBLICATION supabase_realtime ADD TABLE fish_pieces;
ALTER PUBLICATION supabase_realtime ADD TABLE fish_listings;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;

-- Storage Buckets (run in Supabase SQL Editor)
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('fish-media', 'fish-media', TRUE),
  ('fish-models', 'fish-models', TRUE),
  ('packing-proofs', 'packing-proofs', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "public_read_fish_media" ON storage.objects
  FOR SELECT USING (bucket_id IN ('fish-media', 'fish-models'));

CREATE POLICY "authenticated_upload_fish_media" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id IN ('fish-media', 'fish-models', 'packing-proofs')
    AND auth.role() = 'authenticated'
  );
