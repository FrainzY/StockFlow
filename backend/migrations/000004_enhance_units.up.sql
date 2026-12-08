ALTER TABLE units
ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE UNIQUE INDEX idx_units_name_lower ON units (LOWER(name));

CREATE UNIQUE INDEX idx_units_symbol_lower ON units (LOWER(symbol));