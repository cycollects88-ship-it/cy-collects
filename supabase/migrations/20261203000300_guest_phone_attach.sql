-- =============================================================================
-- CY Collects — Guest→account attach by phone (AGENT-08)
-- Contract: doc/SESSION_ORDER_TRACKING_PLAN.md §2.12 D1 / §7 Q21 = A (phone only)
-- Match key: normalized Malaysian phone. Never steals a phone already linked to
-- another auth user. Creates a linked ops_customers row when none exists yet so
-- later seller creates reuse the same identity.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- attach_guest_customer_by_phone — link historical guest Customer (+ orders)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.attach_guest_customer_by_phone(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid;
  phone_norm text;
  customer_row public.ops_customers%ROWTYPE;
  display_name text;
  orders_touched integer := 0;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'not_authenticated'
    );
  END IF;

  -- Client should pass digits already normalized (e.g. 60123456789).
  phone_norm := regexp_replace(trim(COALESCE(p_phone, '')), '[^0-9]', '', 'g');

  IF phone_norm ~ '^0[0-9]{9,10}$' THEN
    phone_norm := '60' || substr(phone_norm, 2);
  END IF;

  IF phone_norm !~ '^60[0-9]{9,11}$' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'invalid_phone'
    );
  END IF;

  SELECT *
  INTO customer_row
  FROM public.ops_customers c
  WHERE c.phone = phone_norm
  LIMIT 1;

  IF FOUND THEN
    IF customer_row.auth_user_id IS NOT NULL
       AND customer_row.auth_user_id <> uid THEN
      -- Phone-only match must not steal another account's history.
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'phone_owned',
        'customer_id', customer_row.id
      );
    END IF;

    IF customer_row.auth_user_id IS NULL THEN
      UPDATE public.ops_customers
      SET
        auth_user_id = uid,
        updated_at = now()
      WHERE id = customer_row.id
      RETURNING * INTO customer_row;
    END IF;
  ELSE
    display_name := NULLIF(
      trim(
        COALESCE(
          auth.jwt() -> 'user_metadata' ->> 'first_name',
          ''
        )
        || ' '
        || COALESCE(
          auth.jwt() -> 'user_metadata' ->> 'last_name',
          ''
        )
      ),
      ''
    );
    IF display_name IS NULL THEN
      display_name := NULLIF(
        trim(COALESCE(auth.jwt() -> 'user_metadata' ->> 'display_name', '')),
        ''
      );
    END IF;
    IF display_name IS NULL THEN
      display_name := 'Customer';
    END IF;

    INSERT INTO public.ops_customers (name, phone, auth_user_id, created_at, updated_at)
    VALUES (display_name, phone_norm, uid, now(), now())
    RETURNING * INTO customer_row;
  END IF;

  -- Ensure denormalized guest orders with this phone point at the linked customer.
  UPDATE public.ops_orders o
  SET
    customer_id = customer_row.id,
    updated_at = now()
  WHERE o.customer_phone = phone_norm
    AND (o.customer_id IS NULL OR o.customer_id <> customer_row.id);

  GET DIAGNOSTICS orders_touched = ROW_COUNT;

  RETURN jsonb_build_object(
    'ok', true,
    'customer_id', customer_row.id,
    'phone', phone_norm,
    'orders_relinked', orders_touched,
    'already_linked', customer_row.auth_user_id = uid
  );
END;
$$;

COMMENT ON FUNCTION public.attach_guest_customer_by_phone(text) IS
  'AGENT-08: attach guest ops_customers (+ matching orders) to auth.uid() by phone only.';

GRANT EXECUTE ON FUNCTION public.attach_guest_customer_by_phone(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- list_linked_customer_orders — account order history after phone attach
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.list_linked_customer_orders()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid;
  payload jsonb;
BEGIN
  uid := auth.uid();
  IF uid IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'order_id', o.id,
        'code', o.code,
        'status', o.status,
        'customer_name', o.customer_name,
        'customer_phone', o.customer_phone,
        'monthly_batch_code', mb.monthly_batch_code,
        'year_month', mb.year_month,
        'store_name', s.name,
        'created_at', o.created_at,
        'updated_at', o.updated_at,
        'tracking_url_path', '/o/' || o.code
      )
      ORDER BY o.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO payload
  FROM public.ops_orders o
  INNER JOIN public.ops_customers c ON c.id = o.customer_id
  INNER JOIN public.monthly_batches mb ON mb.id = o.monthly_batch_id
  INNER JOIN public.stores s ON s.id = o.store_id
  WHERE c.auth_user_id = uid;

  RETURN payload;
END;
$$;

COMMENT ON FUNCTION public.list_linked_customer_orders() IS
  'AGENT-08: orders linked to the signed-in customer via ops_customers.auth_user_id.';

GRANT EXECUTE ON FUNCTION public.list_linked_customer_orders() TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS: linked customer may read own customer row + own orders (profile list)
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS ops_customers_self_read ON public.ops_customers;
CREATE POLICY ops_customers_self_read ON public.ops_customers
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS ops_orders_self_read ON public.ops_orders;
CREATE POLICY ops_orders_self_read ON public.ops_orders
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.ops_customers c
      WHERE c.id = ops_orders.customer_id
        AND c.auth_user_id = auth.uid()
    )
  );
