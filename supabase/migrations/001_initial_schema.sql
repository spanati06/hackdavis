-- ============================================================
-- WellspringOS — Complete Database Schema
-- Run this in Supabase SQL Editor or via supabase db push
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE item_category AS ENUM (
  'Clothing', 'Hygiene', 'Food', 'Baby & Kids',
  'Household', 'Bedding', 'Shoes', 'Other'
);

CREATE TYPE item_condition AS ENUM (
  'New', 'Like New', 'Good', 'Fair'
);

CREATE TYPE item_status AS ENUM (
  'available', 'low_stock', 'out_of_stock', 'reserved'
);

CREATE TYPE recipient_type AS ENUM (
  'Resident', 'Walk-in', 'Partner Org', 'Staff', 'Other'
);

CREATE TYPE user_role AS ENUM ('volunteer', 'staff', 'admin');

-- ============================================================
-- USER PROFILES
-- Extended from Supabase auth.users
-- ============================================================

CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT,
  role          user_role NOT NULL DEFAULT 'volunteer',
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'volunteer')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- INVENTORY ITEMS
-- Source of truth for all current stock
-- ============================================================

CREATE TABLE inventory_items (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  category        item_category NOT NULL,
  quantity        INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  condition       item_condition NOT NULL DEFAULT 'Good',
  status          item_status NOT NULL DEFAULT 'available',
  storage_location TEXT NOT NULL,
  low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  notes           TEXT,
  photo_url       TEXT,            -- Supabase Storage URL
  added_by        UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update status based on quantity
CREATE OR REPLACE FUNCTION update_item_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quantity = 0 THEN
    NEW.status := 'out_of_stock';
  ELSIF NEW.quantity <= NEW.low_stock_threshold THEN
    NEW.status := 'low_stock';
  ELSE
    NEW.status := 'available';
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER inventory_status_update
  BEFORE INSERT OR UPDATE OF quantity ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION update_item_status();

-- ============================================================
-- DONATIONS
-- Every incoming donation is logged here
-- ============================================================

CREATE TABLE donations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  donor_name      TEXT,            -- NULL = anonymous
  donor_contact   TEXT,            -- optional email/phone
  condition       item_condition NOT NULL DEFAULT 'Good',
  received_by     UUID REFERENCES profiles(id) ON DELETE SET NULL,
  received_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  notes           TEXT,
  photo_url       TEXT,
  batch_qr_code   TEXT,            -- generated QR identifier
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-increment inventory when donation is added
CREATE OR REPLACE FUNCTION handle_donation_insert()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE inventory_items
  SET quantity = quantity + NEW.quantity
  WHERE id = NEW.inventory_item_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_donation_insert
  AFTER INSERT ON donations
  FOR EACH ROW EXECUTE FUNCTION handle_donation_insert();

-- ============================================================
-- DISTRIBUTIONS
-- Every outgoing distribution is logged here
-- Privacy-first: recipient is anonymized by design
-- ============================================================

CREATE TABLE distributions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  inventory_item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  recipient_type  recipient_type NOT NULL DEFAULT 'Resident',
  -- NO recipient_name field — privacy by design
  -- Staff add contextual notes only (not identifiers)
  notes           TEXT,
  distributed_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  distribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-decrement inventory when distribution is recorded
CREATE OR REPLACE FUNCTION handle_distribution_insert()
RETURNS TRIGGER AS $$
DECLARE
  current_qty INTEGER;
BEGIN
  SELECT quantity INTO current_qty
  FROM inventory_items WHERE id = NEW.inventory_item_id;

  IF current_qty < NEW.quantity THEN
    RAISE EXCEPTION 'Insufficient stock: only % units available', current_qty;
  END IF;

  UPDATE inventory_items
  SET quantity = quantity - NEW.quantity
  WHERE id = NEW.inventory_item_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_distribution_insert
  AFTER INSERT ON distributions
  FOR EACH ROW EXECUTE FUNCTION handle_distribution_insert();

-- ============================================================
-- NEEDS BOARD SETTINGS
-- Staff can override urgency flags per category
-- ============================================================

CREATE TABLE needs_board_settings (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category        item_category NOT NULL UNIQUE,
  urgent_threshold   INTEGER NOT NULL DEFAULT 5,
  overstocked_threshold INTEGER NOT NULL DEFAULT 50,
  display_message TEXT,
  is_pinned       BOOLEAN NOT NULL DEFAULT false,
  updated_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default thresholds for all categories
INSERT INTO needs_board_settings (category, urgent_threshold, overstocked_threshold) VALUES
  ('Clothing',    10, 60),
  ('Hygiene',     8,  40),
  ('Food',        20, 100),
  ('Baby & Kids', 8,  30),
  ('Household',   5,  30),
  ('Bedding',     5,  25),
  ('Shoes',       8,  40),
  ('Other',       5,  30);

-- ============================================================
-- ACTIVITY LOG
-- Lightweight audit trail (no personal data)
-- ============================================================

CREATE TABLE activity_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action      TEXT NOT NULL,  -- 'donation_added', 'distribution_recorded', etc.
  entity_type TEXT NOT NULL,  -- 'donation', 'distribution', 'inventory'
  entity_id   UUID,
  actor_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  metadata    JSONB,          -- e.g. {item_name, qty, category}
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_inventory_category   ON inventory_items(category);
CREATE INDEX idx_inventory_status     ON inventory_items(status);
CREATE INDEX idx_inventory_location   ON inventory_items(storage_location);
CREATE INDEX idx_donations_date       ON donations(received_date);
CREATE INDEX idx_donations_item       ON donations(inventory_item_id);
CREATE INDEX idx_distributions_date   ON distributions(distribution_date);
CREATE INDEX idx_distributions_item   ON distributions(inventory_item_id);
CREATE INDEX idx_activity_created     ON activity_log(created_at DESC);

-- ============================================================
-- VIEWS
-- ============================================================

-- Live inventory summary with donation/distribution counts
CREATE VIEW inventory_summary AS
SELECT
  i.id,
  i.name,
  i.category,
  i.quantity,
  i.condition,
  i.status,
  i.storage_location,
  i.low_stock_threshold,
  i.notes,
  i.photo_url,
  i.created_at,
  i.updated_at,
  COALESCE(d.total_donated, 0)     AS total_donated,
  COALESCE(dist.total_distributed, 0) AS total_distributed,
  COALESCE(d.donation_count, 0)    AS donation_count,
  COALESCE(dist.distribution_count, 0) AS distribution_count,
  p.full_name AS added_by_name
FROM inventory_items i
LEFT JOIN profiles p ON i.added_by = p.id
LEFT JOIN (
  SELECT inventory_item_id,
    SUM(quantity) AS total_donated,
    COUNT(*)      AS donation_count
  FROM donations GROUP BY inventory_item_id
) d ON i.id = d.inventory_item_id
LEFT JOIN (
  SELECT inventory_item_id,
    SUM(quantity) AS total_distributed,
    COUNT(*)      AS distribution_count
  FROM distributions GROUP BY inventory_item_id
) dist ON i.id = dist.inventory_item_id;

-- Category-level rollup for reports
CREATE VIEW category_summary AS
SELECT
  category,
  COUNT(*)                          AS item_types,
  SUM(quantity)                     AS total_quantity,
  SUM(CASE WHEN status='low_stock'    THEN 1 ELSE 0 END) AS low_stock_count,
  SUM(CASE WHEN status='out_of_stock' THEN 1 ELSE 0 END) AS out_of_stock_count,
  MIN(quantity)                     AS min_quantity,
  MAX(quantity)                     AS max_quantity
FROM inventory_items
GROUP BY category;

-- Needs board view with urgency levels
CREATE VIEW needs_board AS
SELECT
  i.category,
  SUM(i.quantity)                   AS total_quantity,
  n.urgent_threshold,
  n.overstocked_threshold,
  n.display_message,
  n.is_pinned,
  CASE
    WHEN SUM(i.quantity) = 0         THEN 'out_of_stock'
    WHEN SUM(i.quantity) <= n.urgent_threshold THEN 'urgent'
    WHEN SUM(i.quantity) >= n.overstocked_threshold THEN 'overstocked'
    ELSE 'good'
  END AS urgency_level
FROM inventory_items i
JOIN needs_board_settings n ON i.category = n.category
GROUP BY i.category, n.urgent_threshold, n.overstocked_threshold,
         n.display_message, n.is_pinned;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE profiles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE donations            ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE needs_board_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log         ENABLE ROW LEVEL SECURITY;

-- Helper function: get caller role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Profiles: users see own, staff see all
CREATE POLICY "profiles_select" ON profiles FOR SELECT
  USING (id = auth.uid() OR get_user_role() IN ('staff','admin'));
CREATE POLICY "profiles_update" ON profiles FOR UPDATE
  USING (id = auth.uid());

-- Inventory: all authenticated users can read; only staff/admin write
CREATE POLICY "inventory_select" ON inventory_items FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "inventory_insert" ON inventory_items FOR INSERT
  TO authenticated WITH CHECK (get_user_role() IN ('staff','admin','volunteer'));
CREATE POLICY "inventory_update" ON inventory_items FOR UPDATE
  TO authenticated USING (get_user_role() IN ('staff','admin'));
CREATE POLICY "inventory_delete" ON inventory_items FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

-- Donations: all authenticated users can log and read
CREATE POLICY "donations_select" ON donations FOR SELECT
  TO authenticated USING (true);
CREATE POLICY "donations_insert" ON donations FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "donations_update" ON donations FOR UPDATE
  TO authenticated USING (get_user_role() IN ('staff','admin'));

-- Distributions: volunteers can insert; staff/admin read all
CREATE POLICY "distributions_insert" ON distributions FOR INSERT
  TO authenticated WITH CHECK (true);
CREATE POLICY "distributions_select" ON distributions FOR SELECT
  TO authenticated USING (get_user_role() IN ('staff','admin'));
CREATE POLICY "distributions_update" ON distributions FOR UPDATE
  TO authenticated USING (get_user_role() IN ('staff','admin'));

-- Needs board settings: read public, write staff+
CREATE POLICY "needs_select" ON needs_board_settings FOR SELECT
  USING (true);
CREATE POLICY "needs_write" ON needs_board_settings FOR ALL
  TO authenticated USING (get_user_role() IN ('staff','admin'));

-- Activity log: staff+ can read
CREATE POLICY "activity_select" ON activity_log FOR SELECT
  TO authenticated USING (get_user_role() IN ('staff','admin'));
CREATE POLICY "activity_insert" ON activity_log FOR INSERT
  TO authenticated WITH CHECK (true);

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
-- Run these in Supabase Storage settings or via CLI:
-- supabase storage create donation-photos --public
-- supabase storage create item-photos --public

-- ============================================================
-- SEED DATA (development only — remove for production)
-- ============================================================

-- Insert test inventory items (requires an authenticated user UUID)
-- Replace '00000000-0000-0000-0000-000000000001' with a real user ID
/*
INSERT INTO inventory_items (name, category, quantity, condition, storage_location, low_stock_threshold) VALUES
  ('Winter Coats (Mixed Sizes)', 'Clothing',    12, 'Good',     'Room A - Rack 1',          8),
  ('Shampoo (Travel Size)',       'Hygiene',      3, 'New',      'Hygiene Cabinet',           5),
  ('Canned Soup (Assorted)',      'Food',        48, 'New',      'Food Pantry - Shelf 2',    15),
  ('Baby Diapers Size 2',         'Baby & Kids',  2, 'New',      'Baby Supply Room',          8),
  ('Twin Bed Sheet Sets',         'Bedding',     18, 'Like New', 'Storage Room B',            5),
  ('Toothbrushes',               'Hygiene',     25, 'New',      'Hygiene Cabinet',           8),
  ('Kids T-Shirts (4-6)',         'Clothing',     8, 'Good',     'Room A - Rack 2',           5),
  ('Deodorant',                  'Hygiene',      6, 'New',      'Hygiene Cabinet',           5);
*/
