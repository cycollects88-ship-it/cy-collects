-- Optional third image for inventory cards (front and back already exist).
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS media_url_extra text;

COMMENT ON COLUMN public.products.media_url_extra IS
  'Optional extra product photo. Shown on the product detail view when set.';
