DROP INDEX IF EXISTS idx_categories_name_lower;

ALTER TABLE categories DROP COLUMN IF EXISTS is_active;