DROP INDEX IF EXISTS idx_units_symbol_lower;

DROP INDEX IF EXISTS idx_units_name_lower;

ALTER TABLE units
DROP COLUMN IF EXISTS updated_at,
DROP COLUMN IF EXISTS is_active;