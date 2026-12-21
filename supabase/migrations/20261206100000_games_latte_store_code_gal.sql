-- Games & Latte pickup store code: TAY → GAL (batch codes already created keep their suffix).

UPDATE public.stores
SET store_code = 'GAL'
WHERE store_code = 'TAY'
  AND name = 'Games & Latte';