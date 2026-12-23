-- =============================================================================
-- Cleanup: remove leftover test orders R86Y5J, L44S5W, and SMOKE01.
-- Idempotent: safe to re-run; DELETE of missing rows is a no-op.
--
-- Deletes:
--   R86Y5J   (Stanley ng test order)
--   L44S5W   (Stanley ng test order)
--   SMOKE01  (Smoke Test Customer)
--   matching status_events for those three codes
--   Smoke Test Customer row only when that customer has no remaining orders
--
-- Keeps:
--   Stanley ng / 013-9968817 ops_customers row (may be a real admin test phone)
--   any other ops_orders not in the three codes above
--   batch MAR26TAY (optional leftover; see commented block at the bottom)
--
-- Apply: paste this file into Supabase SQL Editor and Run.
-- Do not run from the app. Do not use the service role key in the client.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1) Status events for the three leftover test orders
--    status_events.order_id is ON DELETE CASCADE; delete first to match prior
--    cleanup scripts.
-- ---------------------------------------------------------------------------

DELETE FROM public.status_events
WHERE order_id IN (
  SELECT id
  FROM public.ops_orders
  WHERE code IN ('R86Y5J', 'L44S5W', 'SMOKE01')
);

-- ---------------------------------------------------------------------------
-- 2) The three leftover test orders only (exact codes; no phone-wide delete)
-- ---------------------------------------------------------------------------

DELETE FROM public.ops_orders
WHERE code IN ('R86Y5J', 'L44S5W', 'SMOKE01');

-- ---------------------------------------------------------------------------
-- 3) Smoke Test Customer only
--    Match name + smoke phone so a real customer on 012-3456789 is kept.
--    Skip the row if any remaining ops_orders still point at this customer.
--    Stanley ng / 013-9968817 is intentionally left in place.
-- ---------------------------------------------------------------------------

DELETE FROM public.ops_customers AS c
WHERE lower(trim(c.name)) = 'smoke test customer'
  AND regexp_replace(c.phone, '[^0-9]', '', 'g') IN (
    '0123456789',
    '60123456789'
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
--   leftover_test_orders = 0
--   leftover_test_status_events = 0
--   smoke_test_customers = 0 (or 1 if that phone still has another order)
--   stanley_ng_customer may still be 1 (row is kept on purpose)
--   MAR26TAY still present unless you run the optional block
-- ---------------------------------------------------------------------------

SELECT count(*) AS leftover_test_orders
FROM public.ops_orders
WHERE code IN ('R86Y5J', 'L44S5W', 'SMOKE01');

SELECT count(*) AS leftover_test_status_events
FROM public.status_events AS e
WHERE e.order_id IN (
  SELECT id
  FROM public.ops_orders
  WHERE code IN ('R86Y5J', 'L44S5W', 'SMOKE01')
);

SELECT count(*) AS smoke_test_customers
FROM public.ops_customers
WHERE lower(trim(name)) = 'smoke test customer'
  AND regexp_replace(phone, '[^0-9]', '', 'g') IN (
    '0123456789',
    '60123456789'
  );

SELECT id, name, phone
FROM public.ops_customers
WHERE lower(trim(name)) = 'stanley ng'
   OR regexp_replace(phone, '[^0-9]', '', 'g') IN (
     '0139968817',
     '60139968817'
   );

SELECT monthly_batch_code, scanner_token, closed_at
FROM public.monthly_batches
WHERE monthly_batch_code = 'MAR26TAY';

-- ---------------------------------------------------------------------------
-- OPTIONAL: Stanley ng customer
-- The two Stanley test orders are already gone. The ops_customers row for
-- Stanley ng / 013-9968817 is kept because that phone may belong to a real
-- admin test account. Remove it separately only if you are sure it is unused:
--
-- DELETE FROM public.ops_customers AS c
-- WHERE lower(trim(c.name)) = 'stanley ng'
--   AND regexp_replace(c.phone, '[^0-9]', '', 'g') IN (
--     '0139968817',
--     '60139968817'
--   )
--   AND NOT EXISTS (
--     SELECT 1
--     FROM public.ops_orders AS o
--     WHERE o.customer_id = c.id
--        OR o.customer_phone = c.phone
--   );
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- OPTIONAL leftover (do not run unless MAR26TAY is still smoke-only)
-- MAR26TAY was created for SMOKE01 (scanner token
-- smoke_batch_token_mar26tay_e2e01). Leave the batch unless it has no
-- remaining orders AND still uses that smoke scanner token. monthly_batches
-- is unique per store + sale month, so a later real March batch would reuse
-- this row; the token check keeps that case safe.
--
-- DELETE FROM public.monthly_batches
-- WHERE monthly_batch_code = 'MAR26TAY'
--   AND scanner_token = 'smoke_batch_token_mar26tay_e2e01'
--   AND NOT EXISTS (
--     SELECT 1
--     FROM public.ops_orders AS o
--     WHERE o.monthly_batch_id = monthly_batches.id
--   );
-- ---------------------------------------------------------------------------
