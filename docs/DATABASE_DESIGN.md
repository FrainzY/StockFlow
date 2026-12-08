# StockFlow — Database Design

**Document Version:** 1.0.0  
**Database:** PostgreSQL 16+  
**Project:** StockFlow Inventory & Warehouse Management System  
**Status:** Approved for Initial Development

---

## 1. Database Overview

StockFlow menggunakan PostgreSQL sebagai relational database untuk menyimpan master data, persediaan, transaksi gudang, dan histori perubahan stok.

Database dirancang untuk mendukung pengelolaan beberapa gudang dalam satu perusahaan.

### Design Objectives

- Menjaga konsistensi dan integritas data.
- Menghindari duplikasi informasi.
- Mendukung transaksi persediaan dalam jumlah besar.
- Menyimpan histori perubahan stok.
- Mendukung concurrent transactions.
- Memudahkan pengembangan fitur baru.

### Database Naming Convention

| Object      | Convention          | Example                        |
| ----------- | ------------------- | ------------------------------ |
| Tables      | snake_case, plural  | products                       |
| Columns     | snake_case          | created_at                     |
| Primary Key | id                  | id                             |
| Foreign Key | referenced_table_id | product_id                     |
| Index       | idx_table_column    | idx_products_sku               |
| Unique      | uq_table_columns    | uq_inventory_product_warehouse |
| Check       | chk_table_rule      | chk_inventory_quantity         |

Semua timestamp menggunakan `TIMESTAMPTZ` dan disimpan dalam UTC.

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ STOCK_TRANSACTIONS : creates
    USERS ||--o{ AUDIT_LOGS : generates

    CATEGORIES ||--o{ PRODUCTS : classifies
    UNITS ||--o{ PRODUCTS : measures

    PRODUCTS ||--o{ INVENTORY_STOCKS : has
    WAREHOUSES ||--o{ INVENTORY_STOCKS : contains

    STOCK_TRANSACTIONS ||--|{ STOCK_TRANSACTION_ITEMS : contains
    PRODUCTS ||--o{ STOCK_TRANSACTION_ITEMS : references

    STOCK_TRANSACTIONS ||--o{ STOCK_MOVEMENTS : generates
    PRODUCTS ||--o{ STOCK_MOVEMENTS : tracks
    WAREHOUSES ||--o{ STOCK_MOVEMENTS : records
```

---

## 3. Table Specifications

### 3.1 users

Stores application user accounts and access roles.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- name: VARCHAR(100) NOT NULL
- email: VARCHAR(150) UNIQUE NOT NULL
- password_hash: TEXT NOT NULL
- role: VARCHAR(30) NOT NULL
- status: VARCHAR(20) NOT NULL
- created_at: TIMESTAMPTZ NOT NULL
- updated_at: TIMESTAMPTZ NOT NULL

Allowed roles:

- admin
- manager
- staff

Allowed statuses:

- active
- inactive

### 3.2 categories

Stores product categories.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- name: VARCHAR(100) UNIQUE NOT NULL
- description: TEXT
- created_at: TIMESTAMPTZ NOT NULL
- updated_at: TIMESTAMPTZ NOT NULL

### 3.3 units

Stores product measurement units.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- name: VARCHAR(50) NOT NULL
- symbol: VARCHAR(20) UNIQUE NOT NULL
- created_at: TIMESTAMPTZ NOT NULL

Examples: Piece, Box, Kilogram, Liter.

### 3.4 products

Stores the product master data.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- sku: VARCHAR(50) UNIQUE NOT NULL
- name: VARCHAR(150) NOT NULL
- description: TEXT
- category_id: BIGINT NOT NULL REFERENCES categories(id)
- unit_id: BIGINT NOT NULL REFERENCES units(id)
- min_stock: NUMERIC(15,2) NOT NULL DEFAULT 0
- status: VARCHAR(20) NOT NULL DEFAULT 'active'
- created_at: TIMESTAMPTZ NOT NULL
- updated_at: TIMESTAMPTZ NOT NULL

Rules:

- SKU must be unique.
- Minimum stock cannot be negative.
- Inactive products cannot be used in new transactions.

### 3.5 warehouses

Stores warehouse information.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- code: VARCHAR(30) UNIQUE NOT NULL
- name: VARCHAR(100) NOT NULL
- location: TEXT
- status: VARCHAR(20) NOT NULL DEFAULT 'active'
- created_at: TIMESTAMPTZ NOT NULL
- updated_at: TIMESTAMPTZ NOT NULL

### 3.6 inventory_stocks

Stores current stock balances for each product and warehouse combination.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- product_id: BIGINT NOT NULL REFERENCES products(id)
- warehouse_id: BIGINT NOT NULL REFERENCES warehouses(id)
- quantity: NUMERIC(15,2) NOT NULL DEFAULT 0
- updated_at: TIMESTAMPTZ NOT NULL

Constraints:

- UNIQUE(product_id, warehouse_id)
- quantity >= 0

This table is the current stock balance source.

### 3.7 stock_transactions

Stores transaction header information.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- transaction_number: VARCHAR(50) UNIQUE NOT NULL
- type: VARCHAR(20) NOT NULL
- status: VARCHAR(20) NOT NULL DEFAULT 'POSTED'
- source_warehouse_id: BIGINT REFERENCES warehouses(id)
- destination_warehouse_id: BIGINT REFERENCES warehouses(id)
- created_by: BIGINT NOT NULL REFERENCES users(id)
- reason: TEXT
- notes: TEXT
- created_at: TIMESTAMPTZ NOT NULL

Transaction types:

- IN
- OUT
- ADJUSTMENT
- TRANSFER

Transaction statuses:

- POSTED
- CANCELLED

Warehouse rules:

- IN: destination warehouse is required.
- OUT: source warehouse is required.
- ADJUSTMENT: source warehouse identifies the affected warehouse.
- TRANSFER: both source and destination warehouses are required and must differ.

### 3.8 stock_transaction_items

Stores individual product lines within a transaction.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- transaction_id: BIGINT NOT NULL REFERENCES stock_transactions(id)
- product_id: BIGINT NOT NULL REFERENCES products(id)
- quantity: NUMERIC(15,2) NOT NULL
- UNIQUE(transaction_id, product_id)

Rules:

- Quantity must be greater than zero.
- One product can appear only once per transaction.
- Multiple different products can exist in one transaction.

### 3.9 stock_movements

Stores immutable inventory movement records.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- transaction_id: BIGINT NOT NULL REFERENCES stock_transactions(id)
- product_id: BIGINT NOT NULL REFERENCES products(id)
- warehouse_id: BIGINT NOT NULL REFERENCES warehouses(id)
- quantity_change: NUMERIC(15,2) NOT NULL
- balance_after: NUMERIC(15,2) NOT NULL
- created_at: TIMESTAMPTZ NOT NULL

Constraints:

- UNIQUE(transaction_id, product_id, warehouse_id)
- quantity_change <> 0
- balance_after >= 0

Movement rules:

- Stock In: positive quantity change.
- Stock Out: negative quantity change.
- Adjustment: positive or negative quantity change.
- Transfer: negative movement in the source warehouse and positive movement in the destination warehouse.

Movement records must never be directly modified or deleted through normal application operations.

### 3.10 audit_logs

Stores important user activities.

Columns:

- id: BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY
- user_id: BIGINT REFERENCES users(id)
- action: VARCHAR(50) NOT NULL
- entity_type: VARCHAR(50) NOT NULL
- entity_id: BIGINT
- metadata: JSONB
- created_at: TIMESTAMPTZ NOT NULL

The entity_id is intentionally not a foreign key because audit logs can reference different entity types.

---

## 4. Data Integrity Rules

1. Product SKU must be unique.
2. User email must be unique.
3. Inventory quantity cannot be negative.
4. Transaction item quantity must be positive.
5. Inventory stock must have a unique product and warehouse combination.
6. Every posted stock change must have corresponding movement records.
7. All inventory changes must execute within a single database transaction.
8. Posted transactions must not be directly edited or deleted.
9. Historical products and warehouses must be deactivated rather than deleted.
10. Stock Transfer must update both warehouses atomically.

---

## 5. Transaction Rules

| Type       | Source   | Destination | Movement             |
| ---------- | -------- | ----------- | -------------------- |
| IN         | NULL     | Required    | Positive             |
| OUT        | Required | NULL        | Negative             |
| ADJUSTMENT | Required | NULL        | Positive or negative |
| TRANSFER   | Required | Required    | Negative + Positive  |

For Stock Transfer, one transaction item generates two stock movement records.

For Stock Adjustment, the transaction item quantity represents the absolute adjustment amount. The direction is determined by the signed movement.

---

## 6. Index Strategy

Indexes are provided for:

- Unique business identifiers.
- Foreign key lookup.
- Warehouse inventory lookup.
- Product movement history.
- Transaction history by date.
- Audit log history.

Additional indexes should be introduced based on actual query patterns and query execution plans.

---

## 7. Deletion Policy

Master data referenced by historical transactions must not be physically deleted.

Use status changes to deactivate products, users, and warehouses.

Transaction and movement history is retained for auditability.

---

## 8. Migration Structure

```text
backend/
└── migrations/
    ├── 000001_init_schema.up.sql
    └── 000001_init_schema.down.sql
```

Database migrations are versioned and must be applied in order.

---

## 9. Important Implementation Notes

- All stock operations must use PostgreSQL transactions.
- Use SELECT FOR UPDATE when updating existing stock rows.
- Use INSERT ... ON CONFLICT to safely initialize missing inventory rows.
- Validate active product and warehouse status.
- Check affected rows after conditional stock updates.
- Use database constraints as a final layer of data integrity.
- Never update inventory balances independently from movement records.
- Posted transaction cancellation must use a compensating stock movement, not a simple status update.

---

**Document Owner:** StockFlow Development  
**Version:** 1.0.0
