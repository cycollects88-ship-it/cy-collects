# Supabase migrations — CY Collects ops

## Apply (Stanley)

Remote apply was **not** run by AGENT-01. Apply the SQL manually:

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → project `qftqfsyhawydbfhjlqce` (same as `package.json` `supabase-sync`).
2. **SQL Editor** → New query.
3. Paste contents of `20261203000000_order_tracking_ops.sql`.
4. Run. Confirm seed:
   ```sql
   SELECT name, store_code, country FROM stores WHERE store_code = 'GAL';
   SELECT overdue_threshold_days, collect_confirm_mode FROM seller_settings;
   ```
5. Optional CLI (if linked): `supabase db push` from repo root.

## Regenerate types after apply

```bash
npm run supabase-sync
# Then copy into the file the app imports:
cp database.types.ts src/database.types.ts
```

AGENT-01 already extended `src/database.types.ts` (and synced root) to match this migration so local TypeScript works before remote apply.

## Demo data (DEC26GAL)

Idempotent demo seed for Chong Yao walkthroughs: `20261210000000_dec26gal_demo_seed.sql`. See `doc/handoffs/DEMO_MOCK_DATA.md`.

To remove leftover mock ops data, paste `supabase/scripts/delete_demo_ops_data.sql` into the Supabase SQL Editor and Run.
