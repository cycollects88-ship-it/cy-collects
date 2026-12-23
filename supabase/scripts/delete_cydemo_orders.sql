-- =============================================================================
-- SUPERSEDED: use supabase/scripts/delete_demo_ops_data.sql
-- That script removes CYDEMO orders, SMOKE01, demo customers, packing photos,
-- and empty demo batches MAR26TAY / DEC26GAL when they are still demo-only.
--
-- This file still deletes CYDEMO01–CYDEMO10 and their demo customers only.
-- Idempotent: safe to re-run; DELETE of missing rows is a no-op.
-- Mirrors the cleanup block in
--   supabase/migrations/20261210000000_dec26gal_demo_seed.sql
--
-- Apply: paste this file into Supabase SQL Editor and Run.
-- Do not run from the app. Do not use the service role key in the client.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) Status events for CYDEMO orders
--    status_events.order_id is ON DELETE CASCADE; delete first to match seed.
-- ---------------------------------------------------------------------------

DELETE FROM public.status_events
WHERE order_id IN (
  SELECT id FROM public.ops_orders WHERE code LIKE 'CYDEMO%'
);

-- ---------------------------------------------------------------------------
-- 2) CYDEMO orders only (LIKE 'CYDEMO%' does not match SMOKE01)
-- ---------------------------------------------------------------------------

DELETE FROM public.ops_orders
WHERE code LIKE 'CYDEMO%';

-- ---------------------------------------------------------------------------
-- 3) Demo customers seeded with the CYDEMO phones
--    Skip any of these phones that still have a remaining ops_orders row.
-- ---------------------------------------------------------------------------

DELETE FROM public.ops_customers AS c
WHERE c.phone IN (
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
AND NOT EXISTS (
  SELECT 1
  FROM public.ops_orders AS o
  WHERE o.customer_id = c.id
     OR o.customer_phone = c.phone
);

COMMIT;

-- ---------------------------------------------------------------------------
-- Verification (read-only). Expect:
--   cydemo_orders = 0
--   cydemo_customers = 0
--   smoke01 still present
--   MAR26TAY still present
--   DEC26GAL still present (empty leftover unless you run the optional block)
-- ---------------------------------------------------------------------------

SELECT count(*) AS cydemo_orders
FROM public.ops_orders
WHERE code LIKE 'CYDEMO%';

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

SELECT code, status::text
FROM public.ops_orders
WHERE code = 'SMOKE01';

SELECT monthly_batch_code, closed_at
FROM public.monthly_batches
WHERE monthly_batch_code IN ('MAR26TAY', 'DEC26GAL')
ORDER BY monthly_batch_code;

-- ---------------------------------------------------------------------------
-- OPTIONAL leftover (do not run unless you also want to drop the empty batch)
-- After CYDEMO orders are gone, DEC26GAL has no orders. Leave it unless you
-- want the scanner link /batch/demo_dec26gal_scanner_cy2026 removed too.
--
-- DELETE FROM public.monthly_batches
-- WHERE monthly_batch_code = 'DEC26GAL'
--   AND NOT EXISTS (
--     SELECT 1
--     FROM public.ops_orders o
--     WHERE o.monthly_batch_id = monthly_batches.id
--   );
-- ---------------------------------------------------------------------------
