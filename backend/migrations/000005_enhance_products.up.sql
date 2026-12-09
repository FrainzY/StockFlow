-- SKU harus unik tanpa memperhatikan huruf besar/kecil.
CREATE UNIQUE INDEX idx_products_sku_lower ON products (LOWER(sku));

-- Membantu pencarian produk berdasarkan nama.
CREATE INDEX idx_products_name_lower ON products (LOWER(name));