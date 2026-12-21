-- =============================================================================
-- Demo seed: Games & Latte (GAL) full CY ops journey — batch DEC26GAL
-- Idempotent: removes prior CYDEMO* orders + events, then re-inserts.
-- Re-run: paste in SQL Editor, supabase db push, or remote apply_migration.
-- Does not touch SMOKE01 / MAR26TAY smoke data.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Cleanup prior demo rows
-- ---------------------------------------------------------------------------

DELETE FROM public.status_events
WHERE order_id IN (
  SELECT id FROM public.ops_orders WHERE code LIKE 'CYDEMO%'
);

DELETE FROM public.ops_orders WHERE code LIKE 'CYDEMO%';

DELETE FROM public.ops_customers
WHERE phone IN (
  '6737123456',
  '6737234567',
  '6737345678',
  '6737456789',
  '6737567890',
  '6737678901',
  '6737789012',
  '6737890123',
  '6737901234',
  '6738012345'
);

-- ---------------------------------------------------------------------------
-- Monthly batch DEC26GAL (open - not all orders collected)
-- ---------------------------------------------------------------------------

INSERT INTO public.monthly_batches (
  monthly_batch_code,
  store_id,
  year_month,
  scanner_token,
  scanner_mode,
  closed_at
)
SELECT
  'DEC26GAL',
  s.id,
  '2026-12',
  'demo_dec26gal_scanner_cy2026',
  'collected_confirm',
  NULL
FROM public.stores s
WHERE s.store_code = 'GAL'
ON CONFLICT (store_id, year_month) DO UPDATE SET
  monthly_batch_code = EXCLUDED.monthly_batch_code,
  scanner_token = EXCLUDED.scanner_token,
  scanner_mode = EXCLUDED.scanner_mode,
  closed_at = NULL;

-- Keep monthly_batch_code in sync if batch row existed under another code
UPDATE public.monthly_batches mb
SET
  monthly_batch_code = 'DEC26GAL',
  scanner_token = 'demo_dec26gal_scanner_cy2026',
  closed_at = NULL
FROM public.stores s
WHERE mb.store_id = s.id
  AND s.store_code = 'GAL'
  AND mb.year_month = '2026-12';

-- ---------------------------------------------------------------------------
-- Customers (Brunei-style names + 673 mobiles)
-- ---------------------------------------------------------------------------

INSERT INTO public.ops_customers (name, phone)
VALUES
  ('Haji Ahmad bin Haji Omar', '6737123456'),
  ('Siti Aminah binti Hassan', '6737234567'),
  ('Mohammad Firdaus bin Ali', '6737345678'),
  ('Dayang Nurul Izzah', '6737456789'),
  ('Pengiran Wafi bin Pengiran Haji', '6737567890'),
  ('Norazizah binti Haji Yahya', '6737678901'),
  ('Abdul Aziz bin Haji Musa', '6737789012'),
  ('Khairunnisa binti Abdullah', '6737890123'),
  ('Daniel Chong Wei Ming', '6737901234'),
  ('Grace Lim Sui Fen', '6738012345');

-- ---------------------------------------------------------------------------
-- Orders (2 per status) + status_events chains
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  v_store_id uuid;
  v_batch_id uuid;
  rec RECORD;
  v_customer_id uuid;
  v_order_id uuid;
  v_base timestamptz := timestamptz '2026-12-08 10:00:00+08';
BEGIN
  SELECT id INTO v_store_id FROM public.stores WHERE store_code = 'GAL' LIMIT 1;
  IF v_store_id IS NULL THEN
    RAISE EXCEPTION 'Store GAL not found; run order_tracking_ops seed first';
  END IF;

  SELECT id INTO v_batch_id
  FROM public.monthly_batches
  WHERE store_id = v_store_id AND year_month = '2026-12'
  LIMIT 1;

  IF v_batch_id IS NULL THEN
    RAISE EXCEPTION 'Monthly batch 2026-12 for GAL not found';
  END IF;

  FOR rec IN
    SELECT *
    FROM (VALUES
      ('CYDEMO01', 'confirmed', 'Haji Ahmad bin Haji Omar', '6737123456', 'Demo order - awaiting packing start', NULL::timestamptz, NULL::timestamptz, NULL::text),
      ('CYDEMO02', 'confirmed', 'Siti Aminah binti Hassan', '6737234567', 'Demo order - second confirmed', NULL::timestamptz, NULL::timestamptz, NULL::text),
      ('CYDEMO03', 'packing', 'Mohammad Firdaus bin Ali', '6737345678', 'Demo packing - attach photo in admin UI', NULL::timestamptz, NULL::timestamptz, NULL::text),
      ('CYDEMO04', 'packing', 'Dayang Nurul Izzah', '6737456789', 'Demo packing - sticker queue', NULL::timestamptz, NULL::timestamptz, NULL::text),
      ('CYDEMO05', 'packed', 'Pengiran Wafi bin Pengiran Haji', '6737567890', 'Demo packed - ready for drop prep', NULL::timestamptz, NULL::timestamptz, NULL::text),
      ('CYDEMO06', 'packed', 'Norazizah binti Haji Yahya', '6737678901', 'Demo packed - bulk mark test', NULL::timestamptz, NULL::timestamptz, NULL::text),
      ('CYDEMO07', 'ready', 'Abdul Aziz bin Haji Musa', '6737789012', 'Demo ready - customer can track QR', v_base + interval '4 days', NULL::timestamptz, NULL::text),
      ('CYDEMO08', 'ready', 'Khairunnisa binti Abdullah', '6737890123', 'Demo ready - soft photo confirm', v_base + interval '4 days 2 hours', NULL::timestamptz, NULL::text),
      ('CYDEMO09', 'collected', 'Daniel Chong Wei Ming', '6737901234', 'Demo collected - thank-you page', v_base + interval '5 days', v_base + interval '6 days', NULL::text),
      ('CYDEMO10', 'collected', 'Grace Lim Sui Fen', '6738012345', 'Demo collected - batch still open (others pending)', v_base + interval '5 days 1 hour', v_base + interval '6 days 1 hour', NULL::text)
    ) AS t(code, status, cust_name, cust_phone, notes, ready_at, store_confirm, photo_ref)
  LOOP
    SELECT c.id INTO v_customer_id
    FROM public.ops_customers c
    WHERE c.phone = rec.cust_phone
    LIMIT 1;

    INSERT INTO public.ops_orders (
      code,
      customer_id,
      customer_name,
      customer_phone,
      store_id,
      monthly_batch_id,
      status,
      tracking_key,
      packing_photo_ref,
      notes,
      ready_at_drop,
      store_confirm_at,
      source
    ) VALUES (
      rec.code,
      v_customer_id,
      rec.cust_name,
      rec.cust_phone,
      v_store_id,
      v_batch_id,
      rec.status::public.ops_order_status,
      rec.code,
      rec.photo_ref,
      rec.notes,
      rec.ready_at,
      rec.store_confirm,
      'manual'
    )
    RETURNING id INTO v_order_id;

    INSERT INTO public.status_events (order_id, from_status, to_status, actor_type, actor_ref, note, at)
    VALUES (v_order_id, NULL, 'confirmed', 'seller', 'demo_seed', 'Demo: order created', v_base);

    IF rec.status IN ('packing', 'packed', 'ready', 'collected') THEN
      INSERT INTO public.status_events (order_id, from_status, to_status, actor_type, actor_ref, note, at)
      VALUES (v_order_id, 'confirmed', 'packing', 'seller', 'demo_seed', 'Demo: start packing', v_base + interval '30 minutes');
    END IF;

    IF rec.status IN ('packed', 'ready', 'collected') THEN
      INSERT INTO public.status_events (order_id, from_status, to_status, actor_type, actor_ref, note, at)
      VALUES (v_order_id, 'packing', 'packed', 'seller', 'demo_seed', 'Demo: mark packed', v_base + interval '1 day');
    END IF;

    IF rec.status IN ('ready', 'collected') THEN
      INSERT INTO public.status_events (order_id, from_status, to_status, actor_type, actor_ref, note, at)
      VALUES (v_order_id, 'packed', 'ready', 'seller', 'demo_seed', 'Demo: prepare drop', v_base + interval '4 days');
    END IF;

    IF rec.status = 'collected' THEN
      INSERT INTO public.status_events (order_id, from_status, to_status, actor_type, actor_ref, note, at)
      VALUES (v_order_id, 'ready', 'collected', 'batch', 'demo_dec26gal_scanner_cy2026', 'Store Confirm handoff', v_base + interval '6 days');
    END IF;
  END LOOP;
END $$;