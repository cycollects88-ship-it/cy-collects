-- =============================================================================
-- CY Collects — Order Tracking Ops foundation (AGENT-01)
-- Contract: doc/SESSION_ORDER_TRACKING_PLAN.md
-- Tables: stores, monthly_batches, ops_customers, ops_orders, status_events,
--         seller_settings
-- Seed: Games & Latte, Brunei (store_code = TAY); overdue_threshold_days = 30
-- Apply: paste into Supabase SQL Editor, or `supabase db push` if CLI linked.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enums (Postgres) — mirrored in TypeScript as string unions
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ops_order_status') THEN
    CREATE TYPE public.ops_order_status AS ENUM (
      'confirmed',
      'packing',
      'packed',
      'ready',
      'collected'
    );
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ops_status_actor_type') THEN
    CREATE TYPE public.ops_status_actor_type AS ENUM (
      'seller',
      'batch',
      'system',
      'customer'
    );
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ops_collect_confirm_mode') THEN
    -- Dual-confirm architecture: store_only now; both_required possible later
    CREATE TYPE public.ops_collect_confirm_mode AS ENUM (
      'store_only',
      'both_required'
    );
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ops_order_source') THEN
    CREATE TYPE public.ops_order_source AS ENUM (
      'manual'
    );
  END IF;
END$$;

-- ---------------------------------------------------------------------------
-- stores
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  store_code text NOT NULL,
  location text,
  country text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT stores_store_code_unique UNIQUE (store_code),
  CONSTRAINT stores_store_code_format CHECK (store_code ~ '^[A-Z0-9]{2,8}$')
);

COMMENT ON TABLE public.stores IS 'Pickup / collect points. Seed: Games & Latte (TAY).';
COMMENT ON COLUMN public.stores.store_code IS 'Short code used in monthly_batch_code e.g. TAY → DEC26TAY.';

-- ---------------------------------------------------------------------------
-- monthly_batches (central ops entity — one per store + sale calendar month)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.monthly_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  monthly_batch_code text NOT NULL,
  store_id uuid NOT NULL REFERENCES public.stores (id) ON DELETE RESTRICT,
  -- Calendar sale month key YYYY-MM (not a week key). Skip months with no sales.
  year_month text NOT NULL,
  scanner_token text NOT NULL,
  -- Store link mode: Collected + confirm (provisional locked)
  scanner_mode text NOT NULL DEFAULT 'collected_confirm',
  -- Fulfillment-lived link: set when all member orders are collected (not 48h expiry)
  closed_at timestamptz,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT monthly_batches_code_unique UNIQUE (monthly_batch_code),
  CONSTRAINT monthly_batches_token_unique UNIQUE (scanner_token),
  CONSTRAINT monthly_batches_store_month_unique UNIQUE (store_id, year_month),
  CONSTRAINT monthly_batches_year_month_format CHECK (year_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  CONSTRAINT monthly_batches_scanner_mode_check CHECK (scanner_mode = 'collected_confirm')
);

COMMENT ON TABLE public.monthly_batches IS 'One batch per store + sale calendar month; weeks share the same batch.';
COMMENT ON COLUMN public.monthly_batches.monthly_batch_code IS 'Public id on sticker/UI: {MON}{YY}{STORECODE} e.g. DEC26TAY.';
COMMENT ON COLUMN public.monthly_batches.scanner_token IS 'Unguessable token for /batch/{token}; batch-scoped only.';
COMMENT ON COLUMN public.monthly_batches.closed_at IS 'Set when all orders collected; link becomes dead thereafter.';

CREATE INDEX IF NOT EXISTS monthly_batches_store_id_idx ON public.monthly_batches (store_id);
CREATE INDEX IF NOT EXISTS monthly_batches_year_month_idx ON public.monthly_batches (year_month);

-- ---------------------------------------------------------------------------
-- ops_customers (guest-capable; account optional; phone = guest→account key)
-- Named ops_customers to avoid colliding with any future auth/customers naming.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ops_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  -- Malaysian phone; DECIDED match key for guest→account attach
  phone text NOT NULL,
  email text,
  -- Nullable until customer creates an account; link-on-signup by phone
  auth_user_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ops_customers_phone_unique UNIQUE (phone)
);

COMMENT ON TABLE public.ops_customers IS 'Saved customer info for seller reuse; guest OK without auth_user_id.';
COMMENT ON COLUMN public.ops_customers.phone IS 'Guest→account match key (phone only).';
COMMENT ON COLUMN public.ops_customers.auth_user_id IS 'Set when guest later signs up and is linked by phone.';

CREATE INDEX IF NOT EXISTS ops_customers_auth_user_id_idx ON public.ops_customers (auth_user_id);

-- ---------------------------------------------------------------------------
-- seller_settings (singleton-friendly; overdue + dual-confirm architecture)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.seller_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  overdue_threshold_days integer NOT NULL DEFAULT 30,
  -- Architecture hook: store_only authoritative now; both_required later without rewrite
  collect_confirm_mode public.ops_collect_confirm_mode NOT NULL DEFAULT 'store_only',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  CONSTRAINT seller_settings_overdue_positive CHECK (overdue_threshold_days >= 1)
);

COMMENT ON TABLE public.seller_settings IS 'Seller ops settings. overdue_threshold_days default 30; clock from drop (Ready via Prepare drop).';
COMMENT ON COLUMN public.seller_settings.collect_confirm_mode IS 'store_only now; switch to both_required later without schema rewrite.';

-- ---------------------------------------------------------------------------
-- ops_orders (no line items / product FKs)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.ops_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Public opaque URL-safe code for /o/{code}
  code text NOT NULL,
  customer_id uuid REFERENCES public.ops_customers (id) ON DELETE SET NULL,
  -- Denormalized snapshots so guest orders stay complete without an account
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  store_id uuid NOT NULL REFERENCES public.stores (id) ON DELETE RESTRICT,
  monthly_batch_id uuid NOT NULL REFERENCES public.monthly_batches (id) ON DELETE RESTRICT,
  status public.ops_order_status NOT NULL DEFAULT 'confirmed',
  -- Same as public tracking key path segment; kept explicit for clarity
  tracking_key text NOT NULL,
  packing_photo_ref text,
  notes text,
  source public.ops_order_source NOT NULL DEFAULT 'manual',
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Overdue clock start: Ready during Prepare drop / Mark ready (AGENT-04 writes this)
  ready_at_drop timestamptz,
  -- Dual-confirm hooks (store-only authoritative for now)
  store_confirm_at timestamptz,
  customer_confirm_at timestamptz,
  CONSTRAINT ops_orders_code_unique UNIQUE (code),
  CONSTRAINT ops_orders_tracking_key_unique UNIQUE (tracking_key),
  CONSTRAINT ops_orders_code_format CHECK (code ~ '^[A-Za-z0-9_-]{4,32}$')
);

COMMENT ON TABLE public.ops_orders IS 'Ops orders — no line items. packing_photo_ref ≠ status packed.';
COMMENT ON COLUMN public.ops_orders.status IS 'confirmed→packing→packed→ready→collected. No awaiting_confirm.';
COMMENT ON COLUMN public.ops_orders.packing_photo_ref IS 'Sales/confirmation photo proof of contents; does NOT mean packed.';
COMMENT ON COLUMN public.ops_orders.ready_at_drop IS 'Set when status becomes ready via Prepare drop; overdue clock source.';
COMMENT ON COLUMN public.ops_orders.store_confirm_at IS 'Store Confirm handoff timestamp; authoritative for collected now.';
COMMENT ON COLUMN public.ops_orders.customer_confirm_at IS 'Soft packing-photo verify; required only if collect_confirm_mode=both_required later.';

CREATE INDEX IF NOT EXISTS ops_orders_monthly_batch_id_idx ON public.ops_orders (monthly_batch_id);
CREATE INDEX IF NOT EXISTS ops_orders_store_id_idx ON public.ops_orders (store_id);
CREATE INDEX IF NOT EXISTS ops_orders_status_idx ON public.ops_orders (status);
CREATE INDEX IF NOT EXISTS ops_orders_customer_id_idx ON public.ops_orders (customer_id);
CREATE INDEX IF NOT EXISTS ops_orders_customer_phone_idx ON public.ops_orders (customer_phone);
CREATE INDEX IF NOT EXISTS ops_orders_ready_at_drop_idx ON public.ops_orders (ready_at_drop);

-- ---------------------------------------------------------------------------
-- status_events (required on every transition; quick succession = separate rows)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.ops_orders (id) ON DELETE CASCADE,
  from_status public.ops_order_status,
  to_status public.ops_order_status NOT NULL,
  actor_type public.ops_status_actor_type NOT NULL,
  -- e.g. seller user id, monthly_batch id / token ref, "system"
  actor_ref text,
  note text,
  at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.status_events IS 'Audit log for every status transition including unpackeds double-step.';
COMMENT ON COLUMN public.status_events.from_status IS 'Null only for synthetic bootstrap if needed; prefer confirmed as first to_status.';
COMMENT ON COLUMN public.status_events.actor_type IS 'seller | batch | system | customer (soft verify).';

CREATE INDEX IF NOT EXISTS status_events_order_id_idx ON public.status_events (order_id);
CREATE INDEX IF NOT EXISTS status_events_at_idx ON public.status_events (at);
CREATE INDEX IF NOT EXISTS status_events_order_at_idx ON public.status_events (order_id, at);

-- ---------------------------------------------------------------------------
-- Seed: Games & Latte, Brunei (TAY) + default seller_settings
-- ---------------------------------------------------------------------------

INSERT INTO public.stores (name, store_code, location, country, active)
VALUES ('Games & Latte', 'TAY', 'Brunei', 'Brunei', true)
ON CONFLICT (store_code) DO NOTHING;

INSERT INTO public.seller_settings (overdue_threshold_days, collect_confirm_mode)
SELECT 30, 'store_only'::public.ops_collect_confirm_mode
WHERE NOT EXISTS (SELECT 1 FROM public.seller_settings LIMIT 1);

-- ---------------------------------------------------------------------------
-- RLS sketch
-- ---------------------------------------------------------------------------
-- Intent:
--   - Authenticated admin/seller (existing admin login): full read/write on ops tables
--   - Anon / public: limited read for tracking by order code; no list of all orders
--   - Batch scanner: token-scoped reads of that monthly batch's orders only
--   - Store helpers have NO accounts — access via scanner_token policies / RPC later
--
-- Helper: treat user_details.role = 'admin' as seller (mirrors existing admin pattern).

CREATE OR REPLACE FUNCTION public.is_ops_seller()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_details ud
    WHERE ud.user_id = auth.uid()
      AND ud.role = 'admin'
  );
$$;

COMMENT ON FUNCTION public.is_ops_seller() IS 'True when auth user is existing admin (seller = CY).';

ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_settings ENABLE ROW LEVEL SECURITY;

-- stores: seller full access; public can read active stores (pickup display on tracking)
DROP POLICY IF EXISTS stores_seller_all ON public.stores;
CREATE POLICY stores_seller_all ON public.stores
  FOR ALL
  TO authenticated
  USING (public.is_ops_seller())
  WITH CHECK (public.is_ops_seller());

DROP POLICY IF EXISTS stores_public_read_active ON public.stores;
CREATE POLICY stores_public_read_active ON public.stores
  FOR SELECT
  TO anon, authenticated
  USING (active = true);

-- monthly_batches: seller full; anon select by scanner_token only (batch-scoped scanner)
DROP POLICY IF EXISTS monthly_batches_seller_all ON public.monthly_batches;
CREATE POLICY monthly_batches_seller_all ON public.monthly_batches
  FOR ALL
  TO authenticated
  USING (public.is_ops_seller())
  WITH CHECK (public.is_ops_seller());

-- Public / scanner access intentionally NOT granted via open SELECT.
-- AGENT-06: add SECURITY DEFINER RPC e.g. get_batch_by_scanner_token(token)
-- that returns one batch when token matches and closed_at IS NULL, then
-- only that batch's orders. Never expose all scanner_token values to anon.

-- ops_customers: seller full; customer may read own linked row later (AGENT-08)
DROP POLICY IF EXISTS ops_customers_seller_all ON public.ops_customers;
CREATE POLICY ops_customers_seller_all ON public.ops_customers
  FOR ALL
  TO authenticated
  USING (public.is_ops_seller())
  WITH CHECK (public.is_ops_seller());

DROP POLICY IF EXISTS ops_customers_self_read ON public.ops_customers;
CREATE POLICY ops_customers_self_read ON public.ops_customers
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

-- ops_orders: seller full; public SELECT by exact code (tracking page — filter in query)
DROP POLICY IF EXISTS ops_orders_seller_all ON public.ops_orders;
CREATE POLICY ops_orders_seller_all ON public.ops_orders
  FOR ALL
  TO authenticated
  USING (public.is_ops_seller())
  WITH CHECK (public.is_ops_seller());

-- Public tracking access intentionally NOT granted via open SELECT.
-- AGENT-05: add SECURITY DEFINER RPC e.g. get_order_by_tracking_code(code)
-- returning one order (+ store name, batch code, packing photo) by exact code.
-- AGENT-06 scanner must NEVER list all orders — use batch-token RPC only.

-- status_events: seller full; public read events for orders they can see (tracking history)
DROP POLICY IF EXISTS status_events_seller_all ON public.status_events;
CREATE POLICY status_events_seller_all ON public.status_events
  FOR ALL
  TO authenticated
  USING (public.is_ops_seller())
  WITH CHECK (public.is_ops_seller());

-- Public status history: include in get_order_by_tracking_code RPC (AGENT-05),
-- not via open SELECT on status_events.

-- seller_settings: seller only
DROP POLICY IF EXISTS seller_settings_seller_all ON public.seller_settings;
CREATE POLICY seller_settings_seller_all ON public.seller_settings
  FOR ALL
  TO authenticated
  USING (public.is_ops_seller())
  WITH CHECK (public.is_ops_seller());

-- ---------------------------------------------------------------------------
-- Grants (anon/authenticated can SELECT where policies allow)
-- ---------------------------------------------------------------------------

-- Active stores readable for pickup label on tracking (after RPC or seller UI)
GRANT SELECT ON public.stores TO anon, authenticated;

-- Ops tables: authenticated role has table grants; RLS restricts to is_ops_seller()
GRANT ALL ON public.stores TO authenticated;
GRANT ALL ON public.monthly_batches TO authenticated;
GRANT ALL ON public.ops_customers TO authenticated;
GRANT ALL ON public.ops_orders TO authenticated;
GRANT ALL ON public.status_events TO authenticated;
GRANT ALL ON public.seller_settings TO authenticated;

-- Anon has no direct table access to orders/batches/events (RPC later).
-- Service role (supabaseAdmin) bypasses RLS for admin tooling when needed.
