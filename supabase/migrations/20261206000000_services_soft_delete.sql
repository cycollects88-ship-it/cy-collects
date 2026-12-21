-- Soft delete for services and categories: hide from lists without breaking FKs.
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

COMMENT ON COLUMN public.services.deleted_at IS
  'When set, the service is hidden from catalog lists; cart rows may still reference this id.';

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

COMMENT ON COLUMN public.categories.deleted_at IS
  'When set, the category is hidden from browse and pickers; products may still reference this id.';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

COMMENT ON COLUMN public.products.deleted_at IS
  'When set, the product is hidden from shop and inventory lists; cart rows may still reference this id.';