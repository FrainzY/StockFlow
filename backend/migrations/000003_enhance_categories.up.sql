ALTER TABLE categories
ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX idx_categories_name_lower ON categories (LOWER(name));