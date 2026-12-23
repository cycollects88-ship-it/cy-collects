-- =============================================================================
-- Cleanup: remove ALL mock / demo ops data (CYDEMO seed + SMOKE01 leftovers).
-- Idempotent: safe to re-run; DELETE of missing rows is a no-op.
--
-- Deletes:
--   CYDEMO01–CYDEMO10 orders (code LIKE 'CYDEMO%')
--   SMOKE01, only when the row is clearly smoke data
--     (customer name contains "smoke" OR phone is 012-3456789 / 60123456789)
--   status_events for those demo / smoke orders
--   demo ops_customers for the ten CYDEMO seed phones, if unused
--   Smoke Test Customer, if unused
--   packing_photo_ref storage objects under media/ops/packing-photos/
--     whose names start with cydemo or smoke01, and which no remaining
--     order still references
--   batch MAR26TAY, only when it has no remaining orders AND still uses
--     scanner token smoke_batch_token_mar26tay_e2e01
--   batch DEC26GAL, only when it has no remaining orders AND still uses
--     scanner token demo_dec26gal_scanner_cy2026
--     (scanner tokens live on the batch row, so they go away with the batch)
--
-- Keeps:
--   any ops_orders that are not CYDEMO* or clearly-smoke SMOKE01
--     (including leftover test orders R86Y5J and L44S5W if still present)
--   batch DEC26GAL while any remaining order still belongs to it
--   stores (Games & Latte / GAL)
--   seller_settings
--   Stanley ng / 013-9968817 customer row
--
-- Apply: paste this file into Supabase SQL Editor and Run.
-- Do not run from the app. Do not use the service role key in the client.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 0) Capture packing-photo refs and demo customer ids before order deletes.
-- ---------------------------------------------------------------------------

CREATE TEMP TABLE demo_packing_photo_refs (
  photo_ref text PRIMARY KEY
) ON COMMIT DROP;

INSERT INTO demo_packing_photo_refs (photo_ref)
SELECT DISTINCT o.packing_photo_ref
FROM public.ops_orders AS o
WHERE o.packing_photo_ref IS NOT NULL
  AND length(trim(o.packing_photo_ref)) > 0
  AND (
    o.code LIKE 'CYDEMO%'
    OR (
      o.code = 'SMOKE01'
      AND (
        o.customer_name ILIKE '%smoke%'
        OR regexp_replace(o.customer_phone, '[^0-9]', '', 'g') IN (
          '0123456789',
          '60123456789'
        )
      )
    )
  );

CREATE TEMP TABLE demo_customer_ids (
  id uuid PRIMARY KEY
) ON COMMIT DROP;

INSERT INTO demo_customer_ids (id)
SELECT DISTINCT o.customer_id
FROM public.ops_orders AS o
WHERE o.customer_id IS NOT NULL
  AND (
    o.code LIKE 'CYDEMO%'
    OR (
      o.code = 'SMOKE01'
      AND (
        o.customer_name ILIKE '%smoke%'
        OR regexp_replace(o.customer_phone, '[^0-9]', '', 'g') IN (
          '0123456789',
          '60123456789'
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 1) Status events for CYDEMO* and clearly-smoke SMOKE01
--    status_events.order_id is ON DELETE CASCADE; delete first to match seed.
-- ---------------------------------------------------------------------------

DELETE FROM public.status_events
WHERE order_id IN (
  SELECT o.id
  FROM public.ops_orders AS o
  WHERE o.code LIKE 'CYDEMO%'
     OR (
       o.code = 'SMOKE01'
       AND (
         o.customer_name ILIKE '%smoke%'
         OR regexp_replace(o.customer_phone, '[^0-9]', '', 'g') IN (
           '0123456789',
           '60123456789'
         )
       )
     )
);

-- ---------------------------------------------------------------------------
-- 2) CYDEMO orders, then SMOKE01 only when it is clearly smoke data
-- ---------------------------------------------------------------------------

DELETE FROM public.ops_orders
WHERE code LIKE 'CYDEMO%';

DELETE FROM public.ops_orders
WHERE code = 'SMOKE01'
  AND (
    customer_name ILIKE '%smoke%'
    OR regexp_replace(customer_phone, '[^0-9]', '', 'g') IN (
      '0123456789',
      '60123456789'
    )
  );

-- ---------------------------------------------------------------------------
-- 3) Demo / smoke customers
--    Skip any row that still has a remaining ops_orders match.
-- ---------------------------------------------------------------------------

DELETE FROM public.ops_customers AS c
WHERE (
    c.id IN (SELECT id FROM demo_customer_ids)
    OR c.phone IN (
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
    )
    OR (
      lower(trim(c.name)) = 'smoke test customer'
      AND regexp_replace(c.phone, '[^0-9]', '', 'g') IN (
        '0123456789',
        '60123456789'
      )
    )
  )
  AND NOT EXISTS (
    SELECT 1
    FROM public.ops_orders AS o
    WHERE o.customer_id = c.id
       OR o.customer_phone = c.phone
  );

-- ---------------------------------------------------------------------------
-- 4) Demo packing-photo files in Storage (safe: demo path prefixes only,
--    and only when no remaining order still points at the object)
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE 'storage.objects is not available; skipped packing-photo file cleanup';
    RETURN;
  END IF;

  DELETE FROM storage.objects AS obj
  WHERE obj.bucket_id = 'media'
    AND (
      obj.name LIKE 'ops/packing-photos/cydemo%'
      OR obj.name LIKE 'ops/packing-photos/smoke01%'
      OR EXISTS (
        SELECT 1
        FROM demo_packing_photo_refs AS r
        WHERE r.photo_ref LIKE ('%' || obj.name)
      )
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.ops_orders AS o
      WHERE o.packing_photo_ref IS NOT NULL
        AND o.packing_photo_ref LIKE ('%' || obj.name)
    );
END $$;

-- ---------------------------------------------------------------------------
-- 5) Demo / smoke batches, only when empty and still using the demo tokens
--    monthly_batches is unique per store + sale month. Token checks keep a
--    later real batch on the same month from being deleted.
-- ---------------------------------------------------------------------------

DELETE FROM public.monthly_batches AS mb
WHERE mb.monthly_batch_code = 'MAR26TAY'
  AND mb.scanner_token = 'smoke_batch_token_mar26tay_e2e01'
  AND NOT EXISTS (
    SELECT 1
    FROM public.ops_orders AS o
    WHERE o.monthly_batch_id = mb.id
  );

DELETE FROM public.monthly_batches AS mb
WHERE mb.monthly_batch_code = 'DEC26GAL'
  AND mb.scanner_token = 'demo_dec26gal_scanner_cy2026'
  AND NOT EXISTS (
    SELECT 1
    FROM public.ops_orders AS o
    WHERE o.monthly_batch_id = mb.id
  );

COMMIT;

-- ---------------------------------------------------------------------------
-- Verification (read-only). Expect after a successful run:
--   cydemo_orders = 0
--   smoke01_orders = 0
--   cydemo_customers = 0
--   smoke_test_customers = 0 (or 1 if that phone still has another order)
--   demo_status_events = 0
--   mar26tay_batches = 0
--   dec26gal_batches = 0 only when DEC26GAL has no remaining orders;
--     1 if real / leftover orders still sit on that batch
--   gal_stores = 1
--   seller_settings_rows >= 1
-- ---------------------------------------------------------------------------

SELECT count(*) AS cydemo_orders
FROM public.ops_orders
WHERE code LIKE 'CYDEMO%';

SELECT count(*) AS smoke01_orders
FROM public.ops_orders
WHERE code = 'SMOKE01';

SELECT count(*) AS cydemo_customers
FROM public.ops_customers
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

SELECT count(*) AS smoke_test_customers
FROM public.ops_customers
WHERE lower(trim(name)) = 'smoke test customer'
  AND regexp_replace(phone, '[^0-9]', '', 'g') IN (
    '0123456789',
    '60123456789'
  );

SELECT count(*) AS demo_status_events
FROM public.status_events AS e
WHERE e.order_id IN (
  SELECT o.id
  FROM public.ops_orders AS o
  WHERE o.code LIKE 'CYDEMO%'
     OR o.code = 'SMOKE01'
);

SELECT monthly_batch_code, scanner_token, closed_at,
       (
         SELECT count(*)
         FROM public.ops_orders AS o
         WHERE o.monthly_batch_id = mb.id
       ) AS remaining_orders
FROM public.monthly_batches AS mb
WHERE mb.monthly_batch_code IN ('MAR26TAY', 'DEC26GAL')
ORDER BY mb.monthly_batch_code;

SELECT count(*) AS mar26tay_batches
FROM public.monthly_batches
WHERE monthly_batch_code = 'MAR26TAY';

SELECT count(*) AS dec26gal_batches
FROM public.monthly_batches
WHERE monthly_batch_code = 'DEC26GAL';

SELECT count(*) AS gal_stores
FROM public.stores
WHERE store_code = 'GAL';

SELECT count(*) AS seller_settings_rows
FROM public.seller_settings;

SELECT code, status::text, customer_name
FROM public.ops_orders
ORDER BY code;

SELECT count(*) AS leftover_demo_packing_photos
FROM storage.objects
WHERE bucket_id = 'media'
  AND (
    name LIKE 'ops/packing-photos/cydemo%'
    OR name LIKE 'ops/packing-photos/smoke01%'
  );
