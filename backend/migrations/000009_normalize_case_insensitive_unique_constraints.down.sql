BEGIN;

ALTER TABLE products ADD CONSTRAINT products_sku_key UNIQUE (sku);

ALTER TABLE categories
ADD CONSTRAINT categories_name_key UNIQUE (name);

ALTER TABLE units ADD CONSTRAINT units_symbol_key UNIQUE (symbol);

ALTER TABLE warehouses
ADD CONSTRAINT warehouses_code_key UNIQUE (code);

COMMIT;