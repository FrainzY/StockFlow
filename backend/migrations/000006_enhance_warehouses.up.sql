CREATE UNIQUE INDEX idx_warehouses_code_lower ON warehouses (LOWER(code));

CREATE INDEX idx_warehouses_name_lower ON warehouses (LOWER(name));