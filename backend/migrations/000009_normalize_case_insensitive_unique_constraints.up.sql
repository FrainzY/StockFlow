BEGIN;

-- Products: SKU case-insensitive.
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_sku_key;

-- Categories: name case-insensitive.
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_name_key;

-- Units: symbol case-insensitive.
ALTER TABLE units DROP CONSTRAINT IF EXISTS units_symbol_key;

-- Warehouses: code case-insensitive.
ALTER TABLE warehouses DROP CONSTRAINT IF EXISTS warehouses_code_key;

COMMIT;