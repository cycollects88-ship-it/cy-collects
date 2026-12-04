-- =============================================================================
-- CY Collects — Batch scanner RPCs (AGENT-06)
-- Contract: doc/SESSION_ORDER_TRACKING_PLAN.md §2.5 / §2.5.1 / Q24 / Q27
-- SECURITY DEFINER accessors so anon can use /batch/{token} without open SELECT
-- on monthly_batches / ops_orders / status_events.
-- Scan alone does NOT change status. Confirm → ready→collected (actor_type=batch).
-- Link closes when all batch orders are collected (fulfillment-lived, not 48h).
-- Dual-confirm: store_only authoritative now; both_required can require
-- customer_confirm_at later without rewriting soft-confirm (AGENT-05).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- get_batch_by_scanner_token — batch header for /batch/{token} (no order dump)
-- Returns closed batches too so UI can show a clear dead-link message.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_batch_by_scanner_token(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized text;
  batch_row public.monthly_batches%ROWTYPE;
  store_row public.stores%ROWTYPE;
  total_count integer := 0;
  ready_count integer := 0;
  collected_count integer := 0;
  all_collected boolean := false;
  derived_closed boolean := false;
  is_closed boolean := false;
  mode public.ops_collect_confirm_mode;
BEGIN
  normalized := trim(COALESCE(p_token, ''));

  IF normalized = '' OR char_length(normalized) < 16 OR char_length(normalized) > 128 THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO batch_row
  FROM public.monthly_batches mb
  WHERE mb.scanner_token = normalized
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT *
  INTO store_row
  FROM public.stores s
  WHERE s.id = batch_row.store_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT
    count(*)::integer,
    count(*) FILTER (WHERE o.status = 'ready'::public.ops_order_status)::integer,
    count(*) FILTER (WHERE o.status = 'collected'::public.ops_order_status)::integer
  INTO total_count, ready_count, collected_count
  FROM public.ops_orders o
  WHERE o.monthly_batch_id = batch_row.id;

  all_collected := total_count > 0 AND collected_count = total_count;
  derived_closed := all_collected;
  is_closed := (batch_row.closed_at IS NOT NULL) OR derived_closed;

  SELECT COALESCE(
    (
      SELECT ss.collect_confirm_mode
      FROM public.seller_settings ss
      ORDER BY ss.updated_at DESC
      LIMIT 1
    ),
    'store_only'::public.ops_collect_confirm_mode
  )
  INTO mode;

  RETURN jsonb_build_object(
    'batch_id', batch_row.id,
    'monthly_batch_code', batch_row.monthly_batch_code,
    'year_month', batch_row.year_month,
    'closed_at', batch_row.closed_at,
    'is_closed', is_closed,
    'all_collected', all_collected,
    'store_name', store_row.name,
    'store_code', store_row.store_code,
    'store_location', store_row.location,
    'store_country', store_row.country,
    'total_count', total_count,
    'ready_count', ready_count,
    'collected_count', collected_count,
    'collect_confirm_mode', mode
  );
END;
$$;

COMMENT ON FUNCTION public.get_batch_by_scanner_token(text) IS
  'AGENT-06: anon-safe batch header by scanner_token. Batch-scoped only; never lists other tokens.';

GRANT EXECUTE ON FUNCTION public.get_batch_by_scanner_token(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- get_batch_order_for_scan — resolve sticker QR / code within THIS batch only
-- Does NOT change status (scan stays ready until Confirm).
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_batch_order_for_scan(p_token text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  token_norm text;
  code_norm text;
  batch_row public.monthly_batches%ROWTYPE;
  order_row public.ops_orders%ROWTYPE;
  store_row public.stores%ROWTYPE;
  is_closed boolean := false;
  total_count integer := 0;
  collected_count integer := 0;
  mode public.ops_collect_confirm_mode;
BEGIN
  token_norm := trim(COALESCE(p_token, ''));
  code_norm := upper(trim(COALESCE(p_code, '')));

  IF token_norm = '' OR char_length(token_norm) < 16 OR char_length(token_norm) > 128 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_token');
  END IF;

  IF code_norm = '' OR char_length(code_norm) < 4 OR char_length(code_norm) > 32 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_code');
  END IF;

  SELECT *
  INTO batch_row
  FROM public.monthly_batches mb
  WHERE mb.scanner_token = token_norm
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_token');
  END IF;

  SELECT count(*)::integer,
         count(*) FILTER (WHERE o.status = 'collected'::public.ops_order_status)::integer
  INTO total_count, collected_count
  FROM public.ops_orders o
  WHERE o.monthly_batch_id = batch_row.id;

  is_closed := (batch_row.closed_at IS NOT NULL)
    OR (total_count > 0 AND collected_count = total_count);

  -- Exact code match, but ONLY if order belongs to this monthly batch.
  SELECT *
  INTO order_row
  FROM public.ops_orders o
  WHERE upper(o.code) = code_norm
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF order_row.monthly_batch_id IS DISTINCT FROM batch_row.id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'wrong_batch');
  END IF;

  SELECT *
  INTO store_row
  FROM public.stores s
  WHERE s.id = order_row.store_id
  LIMIT 1;

  SELECT COALESCE(
    (
      SELECT ss.collect_confirm_mode
      FROM public.seller_settings ss
      ORDER BY ss.updated_at DESC
      LIMIT 1
    ),
    'store_only'::public.ops_collect_confirm_mode
  )
  INTO mode;

  RETURN jsonb_build_object(
    'ok', true,
    'batch_closed', is_closed,
    'order', jsonb_build_object(
      'order_id', order_row.id,
      'code', order_row.code,
      'status', order_row.status,
      'customer_name', order_row.customer_name,
      'customer_phone', order_row.customer_phone,
      'packing_photo_ref', order_row.packing_photo_ref,
      'monthly_batch_code', batch_row.monthly_batch_code,
      'year_month', batch_row.year_month,
      'store_name', COALESCE(store_row.name, ''),
      'store_location', store_row.location,
      'store_country', store_row.country,
      'customer_confirm_at', order_row.customer_confirm_at,
      'store_confirm_at', order_row.store_confirm_at,
      'updated_at', order_row.updated_at,
      'collect_confirm_mode', mode
    )
  );
END;
$$;

COMMENT ON FUNCTION public.get_batch_order_for_scan(text, text) IS
  'AGENT-06: resolve scanned order within token batch only. No status change on scan.';

GRANT EXECUTE ON FUNCTION public.get_batch_order_for_scan(text, text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- confirm_batch_order_collected — store Confirm below detail
-- ready → collected + StatusEvent (actor_type=batch) + store_confirm_at
-- Closes monthly_batches.closed_at when all orders collected.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.confirm_batch_order_collected(p_token text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  token_norm text;
  code_norm text;
  batch_row public.monthly_batches%ROWTYPE;
  order_row public.ops_orders%ROWTYPE;
  now_ts timestamptz := now();
  event_id uuid;
  total_count integer := 0;
  collected_count integer := 0;
  all_collected boolean := false;
  batch_closed_at timestamptz;
  mode public.ops_collect_confirm_mode;
BEGIN
  token_norm := trim(COALESCE(p_token, ''));
  code_norm := upper(trim(COALESCE(p_code, '')));

  IF token_norm = '' OR char_length(token_norm) < 16 OR char_length(token_norm) > 128 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_token');
  END IF;

  IF code_norm = '' OR char_length(code_norm) < 4 OR char_length(code_norm) > 32 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_code');
  END IF;

  SELECT *
  INTO batch_row
  FROM public.monthly_batches mb
  WHERE mb.scanner_token = token_norm
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_token');
  END IF;

  SELECT count(*)::integer,
         count(*) FILTER (WHERE o.status = 'collected'::public.ops_order_status)::integer
  INTO total_count, collected_count
  FROM public.ops_orders o
  WHERE o.monthly_batch_id = batch_row.id;

  IF (batch_row.closed_at IS NOT NULL)
     OR (total_count > 0 AND collected_count = total_count) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'batch_closed');
  END IF;

  SELECT *
  INTO order_row
  FROM public.ops_orders o
  WHERE upper(o.code) = code_norm
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF order_row.monthly_batch_id IS DISTINCT FROM batch_row.id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'wrong_batch');
  END IF;

  IF order_row.status = 'collected'::public.ops_order_status THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'already_collected',
      'status', order_row.status
    );
  END IF;

  IF order_row.status IS DISTINCT FROM 'ready'::public.ops_order_status THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'not_ready',
      'status', order_row.status
    );
  END IF;

  SELECT COALESCE(
    (
      SELECT ss.collect_confirm_mode
      FROM public.seller_settings ss
      ORDER BY ss.updated_at DESC
      LIMIT 1
    ),
    'store_only'::public.ops_collect_confirm_mode
  )
  INTO mode;

  -- Architecture hook for future both_required (Q27). store_only skips this gate.
  IF mode = 'both_required'::public.ops_collect_confirm_mode
     AND order_row.customer_confirm_at IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'customer_confirm_required',
      'status', order_row.status,
      'collect_confirm_mode', mode
    );
  END IF;

  UPDATE public.ops_orders
  SET
    status = 'collected'::public.ops_order_status,
    store_confirm_at = now_ts,
    updated_at = now_ts
  WHERE id = order_row.id
    AND status = 'ready'::public.ops_order_status;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'write_failed');
  END IF;

  INSERT INTO public.status_events (
    order_id,
    from_status,
    to_status,
    actor_type,
    actor_ref,
    note,
    at
  )
  VALUES (
    order_row.id,
    'ready'::public.ops_order_status,
    'collected'::public.ops_order_status,
    'batch'::public.ops_status_actor_type,
    batch_row.id::text,
    'Store Confirm handoff',
    now_ts
  )
  RETURNING id INTO event_id;

  -- Re-count after collect; close batch when all collected (AGENT-04 helpers contract).
  SELECT count(*)::integer,
         count(*) FILTER (WHERE o.status = 'collected'::public.ops_order_status)::integer
  INTO total_count, collected_count
  FROM public.ops_orders o
  WHERE o.monthly_batch_id = batch_row.id;

  all_collected := total_count > 0 AND collected_count = total_count;
  batch_closed_at := batch_row.closed_at;

  IF all_collected AND batch_row.closed_at IS NULL THEN
    UPDATE public.monthly_batches
    SET closed_at = now_ts
    WHERE id = batch_row.id
      AND closed_at IS NULL;
    batch_closed_at := now_ts;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'code', order_row.code,
    'order_id', order_row.id,
    'from_status', 'ready',
    'to_status', 'collected',
    'status_event_id', event_id,
    'store_confirm_at', now_ts,
    'batch_closed', all_collected,
    'closed_at', batch_closed_at,
    'collected_count', collected_count,
    'total_count', total_count,
    'collect_confirm_mode', mode
  );
END;
$$;

COMMENT ON FUNCTION public.confirm_batch_order_collected(text, text) IS
  'AGENT-06: store Confirm → ready→collected (actor_type=batch). Closes batch when all collected. No awaiting_confirm.';

GRANT EXECUTE ON FUNCTION public.confirm_batch_order_collected(text, text) TO anon, authenticated;
