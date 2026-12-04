-- =============================================================================
-- CY Collects — Public tracking RPCs (AGENT-05)
-- Contract: doc/SESSION_ORDER_TRACKING_PLAN.md §2.4 / §2.5.1
-- Adds SECURITY DEFINER accessors so anon can read one order by exact code
-- without open SELECT on ops_orders / monthly_batches / status_events.
-- Soft packing-photo confirm writes customer_confirm_at only (no status change).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- get_order_by_tracking_code — public /o/{code} payload (minimal PII)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_order_by_tracking_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized text;
  payload jsonb;
BEGIN
  normalized := upper(trim(COALESCE(p_code, '')));

  IF normalized = '' OR char_length(normalized) < 4 OR char_length(normalized) > 32 THEN
    RETURN NULL;
  END IF;

  -- Exact code match (case-insensitive). No listing / no phone / no notes.
  SELECT jsonb_build_object(
    'order_id', o.id,
    'code', o.code,
    'status', o.status,
    'packing_photo_ref', o.packing_photo_ref,
    'monthly_batch_code', mb.monthly_batch_code,
    'year_month', mb.year_month,
    'store_name', s.name,
    'store_location', s.location,
    'store_country', s.country,
    'customer_confirm_at', o.customer_confirm_at,
    'store_confirm_at', o.store_confirm_at,
    'updated_at', o.updated_at,
    'collect_confirm_mode', COALESCE(
      (
        SELECT ss.collect_confirm_mode
        FROM public.seller_settings ss
        ORDER BY ss.updated_at DESC
        LIMIT 1
      ),
      'store_only'::public.ops_collect_confirm_mode
    )
  )
  INTO payload
  FROM public.ops_orders o
  INNER JOIN public.monthly_batches mb ON mb.id = o.monthly_batch_id
  INNER JOIN public.stores s ON s.id = o.store_id
  WHERE upper(o.code) = normalized
  LIMIT 1;

  RETURN payload;
END;
$$;

COMMENT ON FUNCTION public.get_order_by_tracking_code(text) IS
  'AGENT-05: anon-safe public tracking payload by exact order code. No phone/notes/line items.';

GRANT EXECUTE ON FUNCTION public.get_order_by_tracking_code(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- record_customer_packing_photo_confirm — soft verify only (status stays ready)
-- Architecture: store_only collected for now; both_required can require this later.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.record_customer_packing_photo_confirm(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized text;
  order_row public.ops_orders%ROWTYPE;
  now_ts timestamptz := now();
BEGIN
  normalized := upper(trim(COALESCE(p_code, '')));

  IF normalized = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_code');
  END IF;

  SELECT *
  INTO order_row
  FROM public.ops_orders o
  WHERE upper(o.code) = normalized
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  -- Soft confirm is a pickup UX for Ready orders only. Never advances status.
  IF order_row.status IS DISTINCT FROM 'ready'::public.ops_order_status THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'not_ready',
      'status', order_row.status
    );
  END IF;

  UPDATE public.ops_orders
  SET
    customer_confirm_at = now_ts,
    updated_at = now_ts
  WHERE id = order_row.id
    AND status = 'ready'::public.ops_order_status;

  RETURN jsonb_build_object(
    'ok', true,
    'code', order_row.code,
    'status', 'ready',
    'customer_confirm_at', now_ts
  );
END;
$$;

COMMENT ON FUNCTION public.record_customer_packing_photo_confirm(text) IS
  'AGENT-05: soft packing-photo confirm. Sets customer_confirm_at; does NOT set collected. No awaiting_confirm.';

GRANT EXECUTE ON FUNCTION public.record_customer_packing_photo_confirm(text) TO anon, authenticated;
