-- =============================================================================
-- SUPERSEDED: use supabase/scripts/delete_demo_ops_data.sql
-- That script removes CYDEMO orders, SMOKE01, demo customers, packing photos,
-- and empty demo batches MAR26TAY / DEC26GAL when they are still demo-only.
--
-- Remove DEC26GAL demo orders (CYDEMO01–CYDEMO10) and demo customers only.
-- Idempotent: safe to run multiple times.
-- Does NOT delete SMOKE01, MAR26TAY, or the DEC26GAL monthly_batches row.
-- =============================================================================
-- Run in Supabase Dashboard → SQL Editor (project qftqfsyhawydbfhjlqce).
-- Verify after:
--   SELECT code FROM public.ops_orders WHERE code LIKE 'CYDEMO%';
--   (should return zero rows)
-- =============================================================================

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