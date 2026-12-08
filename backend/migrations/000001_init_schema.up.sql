-- ============================================
-- StockFlow
-- Migration: 000001_init_schema.up.sql
-- PostgreSQL 16+
-- ============================================

BEGIN;

-- ============================================
-- 1. USERS
-- ============================================

CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'staff',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_role CHECK (
        role IN ('admin', 'manager', 'staff')
    ),
    CONSTRAINT chk_users_status CHECK (
        status IN ('active', 'inactive')
    )
);

-- ============================================
-- 2. CATEGORIES
-- ============================================

CREATE TABLE categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- 3. UNITS
-- ============================================

CREATE TABLE units (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    symbol VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- 4. PRODUCTS
-- ============================================

CREATE TABLE products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    category_id BIGINT NOT NULL,
    unit_id BIGINT NOT NULL,
    min_stock NUMERIC(15, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_products_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT chk_products_min_stock CHECK (min_stock >= 0),
    CONSTRAINT chk_products_status CHECK (
        status IN ('active', 'inactive')
    )
);

-- ============================================
-- 5. WAREHOUSES
-- ============================================

CREATE TABLE warehouses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    location TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_warehouses_status CHECK (
        status IN ('active', 'inactive')
    )
);

-- ============================================
-- 6. INVENTORY STOCKS
-- ============================================

CREATE TABLE inventory_stocks (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id BIGINT NOT NULL,
    warehouse_id BIGINT NOT NULL,
    quantity NUMERIC(15, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_inventory_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_inventory_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT uq_inventory_product_warehouse UNIQUE (product_id, warehouse_id),
    CONSTRAINT chk_inventory_quantity CHECK (quantity >= 0)
);

-- ============================================
-- 7. STOCK TRANSACTIONS
-- ============================================

CREATE TABLE stock_transactions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transaction_number VARCHAR(50) NOT NULL UNIQUE,
    type VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'POSTED',
    source_warehouse_id BIGINT,
    destination_warehouse_id BIGINT,
    created_by BIGINT NOT NULL,
    reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_transaction_source_warehouse FOREIGN KEY (source_warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_destination_warehouse FOREIGN KEY (destination_warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT chk_transaction_type CHECK (
        type IN (
            'IN',
            'OUT',
            'ADJUSTMENT',
            'TRANSFER'
        )
    ),
    CONSTRAINT chk_transaction_status CHECK (
        status IN ('POSTED', 'CANCELLED')
    ),
    CONSTRAINT chk_transaction_warehouses CHECK (
        (
            type = 'IN'
            AND source_warehouse_id IS NULL
            AND destination_warehouse_id IS NOT NULL
        )
        OR (
            type = 'OUT'
            AND source_warehouse_id IS NOT NULL
            AND destination_warehouse_id IS NULL
        )
        OR (
            type = 'ADJUSTMENT'
            AND source_warehouse_id IS NOT NULL
            AND destination_warehouse_id IS NULL
        )
        OR (
            type = 'TRANSFER'
            AND source_warehouse_id IS NOT NULL
            AND destination_warehouse_id IS NOT NULL
            AND source_warehouse_id <> destination_warehouse_id
        )
    )
);

-- ============================================
-- 8. STOCK TRANSACTION ITEMS
-- ============================================

CREATE TABLE stock_transaction_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transaction_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity NUMERIC(15, 2) NOT NULL,
    CONSTRAINT fk_transaction_items_transaction FOREIGN KEY (transaction_id) REFERENCES stock_transactions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_transaction_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT uq_transaction_item_product UNIQUE (transaction_id, product_id),
    CONSTRAINT chk_transaction_item_quantity CHECK (quantity > 0)
);

-- ============================================
-- 9. STOCK MOVEMENTS
-- ============================================

CREATE TABLE stock_movements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    transaction_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    warehouse_id BIGINT NOT NULL,
    quantity_change NUMERIC(15, 2) NOT NULL,
    balance_after NUMERIC(15, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_movement_transaction FOREIGN KEY (transaction_id) REFERENCES stock_transactions (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movement_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movement_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
    CONSTRAINT uq_movement_transaction_product_warehouse UNIQUE (
        transaction_id,
        product_id,
        warehouse_id
    ),
    CONSTRAINT chk_movement_quantity CHECK (quantity_change <> 0),
    CONSTRAINT chk_movement_balance CHECK (balance_after >= 0)
);

-- ============================================
-- 10. AUDIT LOGS
-- ============================================

CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id BIGINT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_products_category ON products (category_id);

CREATE INDEX idx_products_unit ON products (unit_id);

CREATE INDEX idx_inventory_warehouse ON inventory_stocks (warehouse_id);

CREATE INDEX idx_transactions_created_at ON stock_transactions (created_at DESC);

CREATE INDEX idx_transactions_type_created
    ON stock_transactions(type, created_at DESC);

CREATE INDEX idx_transactions_source ON stock_transactions (source_warehouse_id)
WHERE
    source_warehouse_id IS NOT NULL;

CREATE INDEX idx_transactions_destination ON stock_transactions (destination_warehouse_id)
WHERE
    destination_warehouse_id IS NOT NULL;

CREATE INDEX idx_transaction_items_product ON stock_transaction_items (product_id);

CREATE INDEX idx_movements_product_date ON stock_movements (product_id, created_at DESC);

CREATE INDEX idx_movements_warehouse_date ON stock_movements (warehouse_id, created_at DESC);

CREATE INDEX idx_audit_logs_user_date ON audit_logs (user_id, created_at DESC);

CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id);

COMMIT;