# StockFlow — Database Design Documentation

> Technical reference for the StockFlow Inventory & Warehouse Management System.

| Document Information  | Details                |
| :-------------------- | :--------------------- |
| **Version**           | 2.0.0                  |
| **Last Updated**      | December 26, 2026      |
| **Database**          | PostgreSQL 16          |
| **Migration Version** | 9                      |
| **Migration Status**  | Clean (`Dirty: false`) |

---

## Table of Contents

| Section                                                                                   | Description                                  |
| :---------------------------------------------------------------------------------------- | :------------------------------------------- |
| [01. Overview](#1-overview)                                                               | Database information and design principles   |
| [02. Database Tables](#2-database-tables)                                                 | Application tables and entity relationships  |
| [03. Table Structures](#3-table-structures)                                               | Detailed table definitions                   |
| [04. Relationships and Referential Integrity](#4-relationships-and-referential-integrity) | Foreign keys and delete behaviors            |
| [05. Database Constraints](#5-database-constraints)                                       | Primary keys, unique constraints, and checks |
| [06. Database Indexes](#6-database-indexes)                                               | Index definitions and strategy               |
| [07. Inventory and Stock Transaction Design](#7-inventory-and-stock-transaction-design)   | Inventory architecture and transaction flow  |
| [08. Data Types and Precision](#8-data-types-and-precision)                               | PostgreSQL data types                        |
| [09. Security Considerations](#9-security-considerations)                                 | Passwords, tokens, and access control        |
| [10. Migration History](#10-migration-history)                                            | Schema migration records                     |
| [11. Database Backup and Restore](#11-database-backup-and-restore)                        | Backup and recovery commands                 |
| [12. Database Design Notes](#12-database-design-notes)                                    | Application-level responsibilities           |
| [13. References](#13-references)                                                          | Technical documentation                      |

---

## 01 — Overview

StockFlow uses PostgreSQL as its primary relational database to manage inventory, warehouse operations, stock transactions, user authentication, notifications, and audit records.

The database is designed to maintain data integrity, support multi-warehouse inventory management, and provide a reliable transaction history.

### 1.1 Database Information

| Property                   | Value                          |
| :------------------------- | :----------------------------- |
| Database Management System | PostgreSQL                     |
| Database Version           | 16                             |
| Database Name              | `stockflow`                    |
| Migration Tool             | golang-migrate                 |
| Current Migration Version  | 9                              |
| Migration Status           | Clean (`Dirty: false`)         |
| Character Encoding         | UTF-8                          |
| Primary Key Strategy       | Identity columns and BIGSERIAL |

### 1.2 Design Principles

The database follows these principles:

| Principle                    | Description                                                       |
| :--------------------------- | :---------------------------------------------------------------- |
| **Referential Integrity**    | Foreign keys maintain relationships between related records.      |
| **Data Consistency**         | Constraints prevent invalid data from being stored.               |
| **Inventory Accuracy**       | Inventory quantities cannot be negative.                          |
| **Transaction Traceability** | Stock operations are recorded in transaction and movement tables. |
| **Security**                 | Passwords and authentication tokens are stored as hashes.         |
| **Auditability**             | Important application activities can be recorded in audit logs.   |
| **Scalability**              | Indexes support common lookup and filtering operations.           |

---

## 02 — Database Tables

The current application schema contains **13 application tables**, excluding the `schema_migrations` table used internally by the migration tool.

### Application Table Overview

| No. | Table                     | Description                                                     |
| --: | :------------------------ | :-------------------------------------------------------------- |
|  01 | `users`                   | Stores user accounts, roles, and account statuses.              |
|  02 | `refresh_tokens`          | Stores hashed refresh tokens for authentication sessions.       |
|  03 | `password_reset_tokens`   | Stores hashed password reset tokens.                            |
|  04 | `categories`              | Stores product categories.                                      |
|  05 | `units`                   | Stores product measurement units.                               |
|  06 | `products`                | Stores product information and minimum stock levels.            |
|  07 | `warehouses`              | Stores warehouse information.                                   |
|  08 | `inventory_stocks`        | Stores current stock quantities for each product and warehouse. |
|  09 | `stock_transactions`      | Stores stock transaction headers.                               |
|  10 | `stock_transaction_items` | Stores product items belonging to stock transactions.           |
|  11 | `stock_movements`         | Records stock quantity changes.                                 |
|  12 | `notifications`           | Stores user notifications.                                      |
|  13 | `audit_logs`              | Stores application activity records.                            |

### 2.1 Entity Relationship Diagram

The following diagram illustrates the main relationships between application tables.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o{ PASSWORD_RESET_TOKENS : has
    USERS ||--o{ STOCK_TRANSACTIONS : creates
    USERS o|--o{ NOTIFICATIONS : receives
    USERS o|--o{ AUDIT_LOGS : performs

    CATEGORIES ||--o{ PRODUCTS : contains
    UNITS ||--o{ PRODUCTS : measures

    PRODUCTS ||--o{ INVENTORY_STOCKS : has
    WAREHOUSES ||--o{ INVENTORY_STOCKS : stores

    STOCK_TRANSACTIONS ||--|{ STOCK_TRANSACTION_ITEMS : contains
    PRODUCTS ||--o{ STOCK_TRANSACTION_ITEMS : referenced_by

    STOCK_TRANSACTIONS ||--o{ STOCK_MOVEMENTS : generates
    PRODUCTS ||--o{ STOCK_MOVEMENTS : affects
    WAREHOUSES ||--o{ STOCK_MOVEMENTS : records

    WAREHOUSES o|--o{ STOCK_TRANSACTIONS : source
    WAREHOUSES o|--o{ STOCK_TRANSACTIONS : destination
```

**Relationship Notes**

- A product belongs to one category and one unit.
- A product can have inventory records in multiple warehouses.
- A stock transaction can contain multiple transaction items.
- A stock movement records the quantity change associated with a transaction, product, and warehouse.
- A transaction can reference a source warehouse, destination warehouse, or both, depending on its type.
- `audit_logs.user_id` is nullable because audit records can remain after a user account is deleted.
- `notifications.user_id` references the user receiving the notification.
- `schema_migrations` is excluded because it is migration metadata rather than an application entity.

---

## 03 — Table Structures

This section documents the columns, data types, constraints, and business rules for each application table.

### 3.1 `users`

Stores user accounts and authorization information.

| Column          | Data Type    | Constraints                       | Description                |
| :-------------- | :----------- | :-------------------------------- | :------------------------- |
| `id`            | BIGINT       | PRIMARY KEY, IDENTITY             | Unique user identifier.    |
| `name`          | VARCHAR(100) | NOT NULL                          | User's full name.          |
| `email`         | VARCHAR(150) | NOT NULL, UNIQUE                  | User's email address.      |
| `password_hash` | TEXT         | NOT NULL                          | Hashed password.           |
| `role`          | VARCHAR(30)  | NOT NULL, DEFAULT `staff`, CHECK  | User role.                 |
| `status`        | VARCHAR(20)  | NOT NULL, DEFAULT `active`, CHECK | Account status.            |
| `created_at`    | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()           | Record creation timestamp. |
| `updated_at`    | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()           | Last update timestamp.     |

**Allowed Roles**

- `admin`
- `manager`
- `staff`

**Allowed Statuses**

- `active`
- `inactive`

**Business Rules**

- Email addresses must be unique.
- Passwords are stored as hashes, never as plain text.
- Only authorized roles can perform administrative operations.
- Inactive accounts cannot be used for normal authenticated access.

### 3.2 `refresh_tokens`

Stores hashed refresh tokens used to renew authentication sessions.

| Column       | Data Type   | Constraints             | Description                     |
| :----------- | :---------- | :---------------------- | :------------------------------ |
| `id`         | BIGSERIAL   | PRIMARY KEY             | Unique token record identifier. |
| `user_id`    | BIGINT      | NOT NULL, FOREIGN KEY   | Associated user.                |
| `token_hash` | VARCHAR(64) | NOT NULL, UNIQUE        | Hashed refresh token.           |
| `expires_at` | TIMESTAMPTZ | NOT NULL                | Token expiration timestamp.     |
| `revoked_at` | TIMESTAMPTZ | NULL                    | Token revocation timestamp.     |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record creation timestamp.      |

**Business Rules**

- Refresh tokens are stored as hashes.
- Expired or revoked tokens must not be accepted.
- A user can have multiple refresh token records.
- Deleting a user cascades to their refresh token records.

### 3.3 `password_reset_tokens`

Stores hashed tokens used for password reset operations.

| Column       | Data Type   | Constraints             | Description                     |
| :----------- | :---------- | :---------------------- | :------------------------------ |
| `id`         | BIGINT      | PRIMARY KEY, IDENTITY   | Unique token record identifier. |
| `user_id`    | BIGINT      | NOT NULL, FOREIGN KEY   | Associated user.                |
| `token_hash` | TEXT        | NOT NULL, UNIQUE        | Hashed password reset token.    |
| `expires_at` | TIMESTAMPTZ | NOT NULL                | Token expiration timestamp.     |
| `used_at`    | TIMESTAMPTZ | NULL                    | Token usage timestamp.          |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record creation timestamp.      |

**Business Rules**

- Password reset tokens are stored as hashes.
- Expired tokens must not be accepted.
- Tokens that have already been used must not be reused.
- Deleting a user cascades to their password reset token records.

### 3.4 `categories`

Stores product category information.

| Column        | Data Type    | Constraints             | Description                 |
| :------------ | :----------- | :---------------------- | :-------------------------- |
| `id`          | BIGINT       | PRIMARY KEY, IDENTITY   | Unique category identifier. |
| `name`        | VARCHAR(100) | NOT NULL                | Category name.              |
| `description` | TEXT         | NULL                    | Category description.       |
| `created_at`  | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW() | Record creation timestamp.  |
| `updated_at`  | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW() | Last update timestamp.      |
| `is_active`   | BOOLEAN      | NOT NULL, DEFAULT TRUE  | Category status.            |

**Business Rules**

- Category names must be unique regardless of letter casing.
- Categories can be deactivated without deleting historical references.
- Categories referenced by products cannot be deleted because of the foreign key restriction.

### 3.5 `units`

Stores product measurement units.

| Column       | Data Type   | Constraints             | Description                |
| :----------- | :---------- | :---------------------- | :------------------------- |
| `id`         | BIGINT      | PRIMARY KEY, IDENTITY   | Unique unit identifier.    |
| `name`       | VARCHAR(50) | NOT NULL                | Unit name.                 |
| `symbol`     | VARCHAR(20) | NOT NULL                | Unit symbol.               |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Record creation timestamp. |
| `is_active`  | BOOLEAN     | NOT NULL, DEFAULT TRUE  | Unit status.               |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update timestamp.     |

**Business Rules**

- Unit names must be unique regardless of letter casing.
- Unit symbols must be unique regardless of letter casing.
- Units referenced by products cannot be deleted because of the foreign key restriction.

### 3.6 `products`

Stores product information and inventory-related settings.

| Column        | Data Type     | Constraints                       | Description                  |
| :------------ | :------------ | :-------------------------------- | :--------------------------- |
| `id`          | BIGINT        | PRIMARY KEY, IDENTITY             | Unique product identifier.   |
| `sku`         | VARCHAR(50)   | NOT NULL                          | Stock Keeping Unit.          |
| `name`        | VARCHAR(150)  | NOT NULL                          | Product name.                |
| `description` | TEXT          | NULL                              | Product description.         |
| `category_id` | BIGINT        | NOT NULL, FOREIGN KEY             | Associated category.         |
| `unit_id`     | BIGINT        | NOT NULL, FOREIGN KEY             | Associated measurement unit. |
| `min_stock`   | NUMERIC(15,2) | NOT NULL, DEFAULT 0, CHECK        | Minimum stock threshold.     |
| `status`      | VARCHAR(20)   | NOT NULL, DEFAULT `active`, CHECK | Product status.              |
| `created_at`  | TIMESTAMPTZ   | NOT NULL, DEFAULT NOW()           | Record creation timestamp.   |
| `updated_at`  | TIMESTAMPTZ   | NOT NULL, DEFAULT NOW()           | Last update timestamp.       |

**Allowed Statuses**

- `active`
- `inactive`

**Business Rules**

- SKU values must be unique regardless of letter casing.
- Minimum stock cannot be negative.
- Products must reference existing categories and units.
- Inactive products cannot be used in new stock transactions.
- Products referenced by inventory or transaction records cannot be deleted because of foreign key restrictions.

### 3.7 `warehouses`

Stores warehouse information.

| Column       | Data Type    | Constraints                       | Description                  |
| :----------- | :----------- | :-------------------------------- | :--------------------------- |
| `id`         | BIGINT       | PRIMARY KEY, IDENTITY             | Unique warehouse identifier. |
| `code`       | VARCHAR(30)  | NOT NULL                          | Warehouse code.              |
| `name`       | VARCHAR(100) | NOT NULL                          | Warehouse name.              |
| `location`   | TEXT         | NULL                              | Warehouse location details.  |
| `status`     | VARCHAR(20)  | NOT NULL, DEFAULT `active`, CHECK | Warehouse status.            |
| `created_at` | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()           | Record creation timestamp.   |
| `updated_at` | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW()           | Last update timestamp.       |

**Allowed Statuses**

- `active`
- `inactive`

**Business Rules**

- Warehouse codes must be unique regardless of letter casing.
- Warehouse names are indexed for lookup but are not unique at the database level.
- Warehouses referenced by inventory or transaction records cannot be deleted because of foreign key restrictions.
- Inactive warehouses cannot be used for new stock operations.

### 3.8 `inventory_stocks`

Stores current inventory quantities for each product and warehouse combination.

| Column         | Data Type     | Constraints                | Description                         |
| :------------- | :------------ | :------------------------- | :---------------------------------- |
| `id`           | BIGINT        | PRIMARY KEY, IDENTITY      | Unique inventory record identifier. |
| `product_id`   | BIGINT        | NOT NULL, FOREIGN KEY      | Associated product.                 |
| `warehouse_id` | BIGINT        | NOT NULL, FOREIGN KEY      | Associated warehouse.               |
| `quantity`     | NUMERIC(15,2) | NOT NULL, DEFAULT 0, CHECK | Current stock quantity.             |
| `updated_at`   | TIMESTAMPTZ   | NOT NULL, DEFAULT NOW()    | Last inventory update timestamp.    |

**Constraints**

- `quantity` must be greater than or equal to zero.
- The combination of `product_id` and `warehouse_id` must be unique.

**Business Rules**

- Each product can have one inventory record per warehouse.
- Stock quantities use two decimal places.
- Inventory quantities are updated through stock operations.
- Stock operations must preserve inventory consistency.

### 3.9 `stock_transactions`

Stores stock transaction headers.

| Column                     | Data Type   | Constraints                       | Description                       |
| :------------------------- | :---------- | :-------------------------------- | :-------------------------------- |
| `id`                       | BIGINT      | PRIMARY KEY, IDENTITY             | Unique transaction identifier.    |
| `transaction_number`       | VARCHAR(50) | NOT NULL, UNIQUE                  | Transaction reference number.     |
| `type`                     | VARCHAR(20) | NOT NULL, CHECK                   | Transaction type.                 |
| `status`                   | VARCHAR(20) | NOT NULL, DEFAULT `POSTED`, CHECK | Transaction status.               |
| `source_warehouse_id`      | BIGINT      | NULL, FOREIGN KEY                 | Source warehouse.                 |
| `destination_warehouse_id` | BIGINT      | NULL, FOREIGN KEY                 | Destination warehouse.            |
| `created_by`               | BIGINT      | NOT NULL, FOREIGN KEY             | User who created the transaction. |
| `reason`                   | TEXT        | NULL                              | Transaction reason.               |
| `notes`                    | TEXT        | NULL                              | Additional notes.                 |
| `created_at`               | TIMESTAMPTZ | NOT NULL, DEFAULT NOW()           | Transaction creation timestamp.   |

**Allowed Transaction Types**

- `IN`
- `OUT`
- `ADJUSTMENT`
- `TRANSFER`

**Allowed Transaction Statuses**

- `POSTED`
- `CANCELLED`

**Warehouse Constraints**

| Transaction Type | Source Warehouse | Destination Warehouse                        |
| :--------------- | :--------------- | :------------------------------------------- |
| `IN`             | Must be NULL     | Must NOT be NULL                             |
| `OUT`            | Must NOT be NULL | Must be NULL                                 |
| `ADJUSTMENT`     | Must NOT be NULL | Must be NULL                                 |
| `TRANSFER`       | Must NOT be NULL | Must NOT be NULL and must differ from source |

**Business Rules**

- Each transaction has a unique transaction number.
- Every transaction must be associated with a creator.
- Transfer transactions must use two different warehouses.
- Transaction records reference existing warehouses and users.
- Transaction types and warehouse requirements are validated at the database level.

### 3.10 `stock_transaction_items`

Stores product details belonging to a stock transaction.

| Column           | Data Type     | Constraints           | Description                         |
| :--------------- | :------------ | :-------------------- | :---------------------------------- |
| `id`             | BIGINT        | PRIMARY KEY, IDENTITY | Unique transaction item identifier. |
| `transaction_id` | BIGINT        | NOT NULL, FOREIGN KEY | Associated transaction.             |
| `product_id`     | BIGINT        | NOT NULL, FOREIGN KEY | Associated product.                 |
| `quantity`       | NUMERIC(15,2) | NOT NULL, CHECK       | Transaction quantity.               |

**Constraints**

- `quantity` must be greater than zero.
- Each product can appear only once within the same transaction.
- The combination of `transaction_id` and `product_id` must be unique.

**Business Rules**

- A transaction can contain multiple products.
- Transaction items reference existing transactions and products.
- The meaning of the quantity depends on the transaction type and is handled by application business logic.

### 3.11 `stock_movements`

Stores individual stock quantity changes.

| Column            | Data Type     | Constraints             | Description                       |
| :---------------- | :------------ | :---------------------- | :-------------------------------- |
| `id`              | BIGINT        | PRIMARY KEY, IDENTITY   | Unique stock movement identifier. |
| `transaction_id`  | BIGINT        | NOT NULL, FOREIGN KEY   | Associated transaction.           |
| `product_id`      | BIGINT        | NOT NULL, FOREIGN KEY   | Associated product.               |
| `warehouse_id`    | BIGINT        | NOT NULL, FOREIGN KEY   | Associated warehouse.             |
| `quantity_change` | NUMERIC(15,2) | NOT NULL, CHECK         | Stock quantity change.            |
| `balance_after`   | NUMERIC(15,2) | NOT NULL, CHECK         | Stock balance after movement.     |
| `created_at`      | TIMESTAMPTZ   | NOT NULL, DEFAULT NOW() | Movement creation timestamp.      |

**Constraints**

- `quantity_change` cannot be zero.
- `balance_after` cannot be negative.
- The combination of `transaction_id`, `product_id`, and `warehouse_id` must be unique.

**Business Rules**

- Positive quantity changes represent stock increases.
- Negative quantity changes represent stock decreases.
- `balance_after` records the resulting stock balance.
- Stock movements provide historical traceability for inventory changes.
- The application should treat posted stock movement records as historical records and avoid modifying them directly.

> **Important:** The database schema does not currently enforce movement immutability through triggers or database permissions. This is an application-level design rule.

### 3.12 `notifications`

Stores notifications associated with users.

| Column        | Data Type    | Constraints             | Description                      |
| :------------ | :----------- | :---------------------- | :------------------------------- |
| `id`          | BIGINT       | PRIMARY KEY, IDENTITY   | Unique notification identifier.  |
| `user_id`     | BIGINT       | NOT NULL, FOREIGN KEY   | Notification recipient.          |
| `title`       | VARCHAR(150) | NOT NULL                | Notification title.              |
| `message`     | TEXT         | NOT NULL                | Notification message.            |
| `type`        | VARCHAR(30)  | NOT NULL, CHECK         | Notification type.               |
| `entity_type` | VARCHAR(50)  | NULL                    | Related entity type.             |
| `entity_id`   | BIGINT       | NULL                    | Related entity identifier.       |
| `is_read`     | BOOLEAN      | NOT NULL, DEFAULT FALSE | Read status.                     |
| `created_at`  | TIMESTAMPTZ  | NOT NULL, DEFAULT NOW() | Notification creation timestamp. |
| `read_at`     | TIMESTAMPTZ  | NULL                    | Notification read timestamp.     |

**Allowed Notification Types**

- `LOW_STOCK`
- `STOCK_IN`
- `STOCK_OUT`
- `STOCK_ADJUSTMENT`
- `STOCK_TRANSFER`

**Constraints**

- An unread notification must have `read_at` set to NULL.
- A read notification must have `read_at` set to a non-NULL value.

**Business Rules**

- Each notification belongs to one user.
- Notifications can reference related application entities.
- Deleting a user cascades to their notifications.
- Unread notifications are indexed for efficient retrieval.

### 3.13 `audit_logs`

Stores records of important application activities.

| Column        | Data Type   | Constraints             | Description                        |
| :------------ | :---------- | :---------------------- | :--------------------------------- |
| `id`          | BIGINT      | PRIMARY KEY, IDENTITY   | Unique audit log identifier.       |
| `user_id`     | BIGINT      | NULL, FOREIGN KEY       | User who performed the action.     |
| `action`      | VARCHAR(50) | NOT NULL                | Action name.                       |
| `entity_type` | VARCHAR(50) | NOT NULL                | Affected entity type.              |
| `entity_id`   | BIGINT      | NULL                    | Affected entity identifier.        |
| `metadata`    | JSONB       | NULL                    | Additional structured information. |
| `created_at`  | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Activity timestamp.                |

**Business Rules**

- Audit records can optionally reference a user.
- `metadata` uses JSONB to store structured activity information.
- `entity_id` does not have a foreign key because audit logs can refer to different entity types.
- When a user is deleted, the associated `user_id` is set to NULL rather than deleting the audit record.

---

## 04 — Relationships and Referential Integrity

Foreign keys ensure that related records reference valid parent records.

### 4.1 Foreign Key Relationships

| Child Table               | Foreign Key                | Parent Table            | Delete Behavior |
| :------------------------ | :------------------------- | :---------------------- | :-------------- |
| `products`                | `category_id`              | `categories.id`         | RESTRICT        |
| `products`                | `unit_id`                  | `units.id`              | RESTRICT        |
| `inventory_stocks`        | `product_id`               | `products.id`           | RESTRICT        |
| `inventory_stocks`        | `warehouse_id`             | `warehouses.id`         | RESTRICT        |
| `stock_transactions`      | `source_warehouse_id`      | `warehouses.id`         | RESTRICT        |
| `stock_transactions`      | `destination_warehouse_id` | `warehouses.id`         | RESTRICT        |
| `stock_transactions`      | `created_by`               | `users.id`              | RESTRICT        |
| `stock_transaction_items` | `transaction_id`           | `stock_transactions.id` | RESTRICT        |
| `stock_transaction_items` | `product_id`               | `products.id`           | RESTRICT        |
| `stock_movements`         | `transaction_id`           | `stock_transactions.id` | RESTRICT        |
| `stock_movements`         | `product_id`               | `products.id`           | RESTRICT        |
| `stock_movements`         | `warehouse_id`             | `warehouses.id`         | RESTRICT        |
| `notifications`           | `user_id`                  | `users.id`              | CASCADE         |
| `password_reset_tokens`   | `user_id`                  | `users.id`              | CASCADE         |
| `refresh_tokens`          | `user_id`                  | `users.id`              | CASCADE         |
| `audit_logs`              | `user_id`                  | `users.id`              | SET NULL        |

### 4.2 Delete Behavior

The database uses three foreign key deletion behaviors:

| Behavior   | Purpose                                                                            |
| :--------- | :--------------------------------------------------------------------------------- |
| `RESTRICT` | Prevents deleting records that are referenced by other records.                    |
| `CASCADE`  | Automatically deletes dependent records when the parent is deleted.                |
| `SET NULL` | Preserves the dependent record while clearing its reference to the deleted parent. |

**Design Considerations**

- Master data referenced by inventory or transaction history is protected from deletion.
- Authentication-related records are deleted when their associated user is deleted.
- Audit history is preserved even when the associated user account is removed.

---

## 05 — Database Constraints

Database constraints help prevent invalid data from being stored.

### 5.1 Primary Keys

All application tables have primary keys.

Most tables use `GENERATED ALWAYS AS IDENTITY`. The `refresh_tokens` table uses `BIGSERIAL`.

### 5.2 Unique Constraints and Indexes

The following unique constraints and indexes enforce uniqueness:

| Name                                        | Table                     | Column(s)                                      |
| :------------------------------------------ | :------------------------ | :--------------------------------------------- |
| `users_email_key`                           | `users`                   | `email`                                        |
| `refresh_tokens_token_hash_key`             | `refresh_tokens`          | `token_hash`                                   |
| `password_reset_tokens_token_hash_key`      | `password_reset_tokens`   | `token_hash`                                   |
| `stock_transactions_transaction_number_key` | `stock_transactions`      | `transaction_number`                           |
| `uq_inventory_product_warehouse`            | `inventory_stocks`        | `product_id`, `warehouse_id`                   |
| `uq_transaction_item_product`               | `stock_transaction_items` | `transaction_id`, `product_id`                 |
| `uq_movement_transaction_product_warehouse` | `stock_movements`         | `transaction_id`, `product_id`, `warehouse_id` |
| `idx_products_sku_lower`                    | `products`                | `LOWER(sku)`                                   |
| `idx_categories_name_lower`                 | `categories`              | `LOWER(name)`                                  |
| `idx_units_name_lower`                      | `units`                   | `LOWER(name)`                                  |
| `idx_units_symbol_lower`                    | `units`                   | `LOWER(symbol)`                                |
| `idx_warehouses_code_lower`                 | `warehouses`              | `LOWER(code)`                                  |

Case-insensitive unique indexes prevent duplicate values that differ only by letter casing.

For example, `ELEC-001` and `elec-001` cannot both be stored as product SKUs.

### 5.3 Check Constraints

The schema includes the following important validation rules:

| Table                     | Constraint            | Rule                                                            |
| :------------------------ | :-------------------- | :-------------------------------------------------------------- |
| `users`                   | Role check            | Role must be `admin`, `manager`, or `staff`.                    |
| `users`                   | Status check          | Status must be `active` or `inactive`.                          |
| `products`                | Minimum stock check   | `min_stock >= 0`.                                               |
| `products`                | Status check          | Status must be `active` or `inactive`.                          |
| `warehouses`              | Status check          | Status must be `active` or `inactive`.                          |
| `inventory_stocks`        | Quantity check        | `quantity >= 0`.                                                |
| `stock_transactions`      | Type check            | Type must be `IN`, `OUT`, `ADJUSTMENT`, or `TRANSFER`.          |
| `stock_transactions`      | Status check          | Status must be `POSTED` or `CANCELLED`.                         |
| `stock_transactions`      | Warehouse check       | Source and destination requirements depend on transaction type. |
| `stock_transaction_items` | Quantity check        | `quantity > 0`.                                                 |
| `stock_movements`         | Quantity change check | `quantity_change != 0`.                                         |
| `stock_movements`         | Balance check         | `balance_after >= 0`.                                           |
| `notifications`           | Type check            | Type must be one of the supported notification types.           |
| `notifications`           | Read status check     | `is_read` and `read_at` must be consistent.                     |

---

## 06 — Database Indexes

Indexes improve query performance for commonly accessed data.

### 6.1 Index List

| Index                               | Table                     | Indexed Column(s)                 | Type / Purpose                          |
| :---------------------------------- | :------------------------ | :-------------------------------- | :-------------------------------------- |
| `idx_products_category`             | `products`                | `category_id`                     | Foreign key lookup                      |
| `idx_products_unit`                 | `products`                | `unit_id`                         | Foreign key lookup                      |
| `idx_inventory_warehouse`           | `inventory_stocks`        | `warehouse_id`                    | Warehouse inventory lookup              |
| `idx_transactions_created_at`       | `stock_transactions`      | `created_at DESC`                 | Transaction date sorting                |
| `idx_transactions_type_created`     | `stock_transactions`      | `type`, `created_at DESC`         | Transaction filtering                   |
| `idx_transactions_source`           | `stock_transactions`      | `source_warehouse_id`             | Partial index for source warehouse      |
| `idx_transactions_destination`      | `stock_transactions`      | `destination_warehouse_id`        | Partial index for destination warehouse |
| `idx_transaction_items_product`     | `stock_transaction_items` | `product_id`                      | Product transaction lookup              |
| `idx_movements_product_date`        | `stock_movements`         | `product_id`, `created_at DESC`   | Product movement history                |
| `idx_movements_warehouse_date`      | `stock_movements`         | `warehouse_id`, `created_at DESC` | Warehouse movement history              |
| `idx_audit_logs_user_date`          | `audit_logs`              | `user_id`, `created_at DESC`      | User audit history                      |
| `idx_audit_logs_entity`             | `audit_logs`              | `entity_type`, `entity_id`        | Entity audit lookup                     |
| `idx_refresh_tokens_user_id`        | `refresh_tokens`          | `user_id`                         | User token lookup                       |
| `idx_refresh_tokens_expires_at`     | `refresh_tokens`          | `expires_at`                      | Token expiration lookup                 |
| `idx_password_reset_tokens_user_id` | `password_reset_tokens`   | `user_id`                         | User reset token lookup                 |
| `idx_notifications_user_created`    | `notifications`           | `user_id`, `created_at DESC`      | User notification history               |
| `idx_products_name_lower`           | `products`                | `LOWER(name)`                     | Case-insensitive product search         |
| `idx_warehouses_name_lower`         | `warehouses`              | `LOWER(name)`                     | Case-insensitive warehouse search       |
| `idx_notifications_user_unread`     | `notifications`           | `user_id`                         | Partial index for unread notifications  |

### 6.2 Partial Indexes

Some indexes only include rows that satisfy a specific condition.

| Index                           | Condition                              | Purpose                                            |
| :------------------------------ | :------------------------------------- | :------------------------------------------------- |
| `idx_transactions_source`       | `source_warehouse_id IS NOT NULL`      | Indexes transactions with a source warehouse.      |
| `idx_transactions_destination`  | `destination_warehouse_id IS NOT NULL` | Indexes transactions with a destination warehouse. |
| `idx_notifications_user_unread` | `is_read = FALSE`                      | Optimizes unread notification queries.             |

### 6.3 Indexing Strategy

The database uses indexes primarily for:

- Foreign key lookups.
- Filtering transactions by type and date.
- Retrieving stock movement history.
- Retrieving notifications by user and read status.
- Searching product and warehouse names without case sensitivity.
- Checking authentication token records.

Indexes should be reviewed as query patterns and data volume grow. Unnecessary indexes can increase storage usage and slow down write operations.

---

## 07 — Inventory and Stock Transaction Design

StockFlow uses separate tables for transaction headers, transaction items, current inventory, and stock movement history.

### 7.1 Inventory Structure

The `inventory_stocks` table stores the current quantity of each product in each warehouse.

A unique constraint on `(product_id, warehouse_id)` ensures that each product has only one current inventory record per warehouse.

### 7.2 Transaction Structure

The stock transaction process uses three related tables:

1. `stock_transactions` stores the transaction header.
2. `stock_transaction_items` stores the products and quantities included in the transaction.
3. `stock_movements` stores the resulting stock changes.

This separation allows one transaction to contain multiple products while preserving movement history for each affected warehouse.

### 7.3 Stock Transaction Types

| Type         | Description                                     | Inventory Effect                                      |
| :----------- | :---------------------------------------------- | :---------------------------------------------------- |
| `IN`         | Adds stock to a warehouse.                      | Increases inventory.                                  |
| `OUT`        | Removes stock from a warehouse.                 | Decreases inventory.                                  |
| `ADJUSTMENT` | Corrects stock based on a physical stock count. | Increases or decreases inventory.                     |
| `TRANSFER`   | Moves stock between warehouses.                 | Decreases source and increases destination inventory. |

### 7.4 Inventory Consistency

The application is responsible for coordinating changes to:

- `inventory_stocks`
- `stock_transactions`
- `stock_transaction_items`
- `stock_movements`

These changes should be executed within a database transaction so that either all related operations succeed or none are committed.

The application must also prevent stock quantities from becoming negative and ensure that stock-out and transfer operations do not exceed available inventory.

> **Important:** The database enforces individual constraints such as non-negative inventory quantities, but it does not automatically guarantee that `inventory_stocks.quantity` always equals the sum of historical stock movements. That consistency is maintained by application transaction logic.

---

## 08 — Data Types and Precision

StockFlow uses PostgreSQL data types according to the purpose of each field.

| Data Type       | Usage                                           |
| :-------------- | :---------------------------------------------- |
| `BIGINT`        | Primary keys and foreign keys.                  |
| `BIGSERIAL`     | Refresh token primary key.                      |
| `VARCHAR(n)`    | Short text fields with defined maximum lengths. |
| `TEXT`          | Descriptions, notes, messages, and hashes.      |
| `NUMERIC(15,2)` | Inventory quantities and stock movements.       |
| `BOOLEAN`       | Status and read indicators.                     |
| `TIMESTAMPTZ`   | Timestamps with time zone awareness.            |
| `JSONB`         | Structured audit metadata.                      |

### 8.1 Numeric Precision

Inventory quantities use `NUMERIC(15,2)`.

This allows up to 13 digits before the decimal point and 2 digits after the decimal point.

Using `NUMERIC` rather than floating-point types helps maintain exact decimal arithmetic for inventory quantities.

### 8.2 Timestamp Handling

Timestamp fields use `TIMESTAMPTZ` to support time zone-aware date and time storage.

Applications should handle timestamp conversion consistently when displaying dates and times to users.

---

## 09 — Security Considerations

The database includes several structures that support application security.

### 9.1 Password Storage

- User passwords are stored in `users.password_hash`.
- Passwords must be hashed before being stored.
- Plain-text passwords must never be stored in the database.

### 9.2 Token Storage

- Refresh tokens are stored as hashes in `refresh_tokens.token_hash`.
- Password reset tokens are stored as hashes in `password_reset_tokens.token_hash`.
- Token expiration and revocation are represented by dedicated timestamp fields.

### 9.3 User Access

The `users.role` and `users.status` columns support role-based access control and account status validation.

Authorization rules are enforced by the application backend.

### 9.4 Audit Records

The `audit_logs` table provides a place to store important application activities.

Audit records should avoid storing passwords, raw authentication tokens, or other sensitive credentials.

---

## 10 — Migration History

StockFlow uses [golang-migrate](https://github.com/golang-migrate/migrate) to manage database schema changes.

Each migration consists of an `up` file and a corresponding `down` file.

### Migration Records

| Version | Migration                                 | Description                                                                                              |
| ------: | :---------------------------------------- | :------------------------------------------------------------------------------------------------------- |
|  000001 | `init_schema`                             | Creates the initial database schema.                                                                     |
|  000002 | `refresh_tokens`                          | Adds refresh token storage.                                                                              |
|  000003 | `categories`                              | Adds product categories.                                                                                 |
|  000004 | `units`                                   | Adds measurement units.                                                                                  |
|  000005 | `products`                                | Adds product management tables and related structures.                                                   |
|  000006 | `warehouses`                              | Adds warehouse and inventory-related structures.                                                         |
|  000007 | `notifications`                           | Adds notification storage.                                                                               |
|  000008 | `password_reset_tokens`                   | Adds password reset token storage.                                                                       |
|  000009 | `audit_logs_and_case_insensitive_indexes` | Adds audit logs and case-insensitive indexes while removing redundant case-sensitive unique constraints. |

**Current Migration Status**

```text
Version: 9
Dirty: false
```

The `schema_migrations` table is maintained by golang-migrate and is not considered an application table.

### 10.1 Running Migrations

Run migration commands from the `backend` directory.

**Apply all pending migrations**

```powershell
go run ./cmd/migrate up
```

**Roll back the most recent migration**

```powershell
go run ./cmd/migrate down
```

**Check the current migration version**

```powershell
go run ./cmd/migrate version
```

> **Warning:** Rolling back migrations can remove database structures or data. Always ensure that important data is backed up before running rollback commands.

---

## 11 — Database Backup and Restore

A database backup is recommended before performing schema changes or major maintenance operations.

### 11.1 Create a Backup

Example using `pg_dump` from the PostgreSQL container:

**Step 1 — Create the backup inside the container**

```powershell
docker exec stockflow-db pg_dump -U stockflow -d stockflow -Fc -f /tmp/stockflow_backup.dump
```

**Step 2 — Copy the backup file to the local machine**

```powershell
docker cp stockflow-db:/tmp/stockflow_backup.dump ./stockflow_backup.dump
```

### 11.2 Restore a Backup

**Step 1 — Copy the backup file into the PostgreSQL container**

```powershell
docker cp ./stockflow_backup.dump stockflow-db:/tmp/stockflow_backup.dump
```

**Step 2 — Restore the database**

```powershell
docker exec stockflow-db pg_restore -U stockflow -d stockflow --clean --if-exists /tmp/stockflow_backup.dump
```

> **Warning:** The restore command above can replace existing database objects. Use it only when intentionally restoring a backup and after confirming that the target database can be overwritten.

---

## 12 — Database Design Notes

The following responsibilities are intentionally handled by the application rather than relying entirely on database constraints:

- Password hashing and password validation.
- JWT authentication and token validation.
- Role-based authorization.
- Validation of active products and warehouses before stock operations.
- Stock availability checks.
- Inventory locking and concurrent stock operation handling.
- Synchronization between current inventory and stock movement records.
- Notification generation.
- Audit log generation.
- Business-specific transaction validation.

The database provides the foundational integrity constraints, while the Go backend enforces the application's business rules.

---

## 13 — References

- [PostgreSQL 16 Documentation](https://www.postgresql.org/docs/16/)
- [golang-migrate Documentation](https://github.com/golang-migrate/migrate)
- [PostgreSQL Numeric Types](https://www.postgresql.org/docs/16/datatype-numeric.html)
- [PostgreSQL Constraints](https://www.postgresql.org/docs/16/ddl-constraints.html)
- [PostgreSQL Indexes](https://www.postgresql.org/docs/16/indexes.html)

---

**Document Version:** 2.0.0  
**Last Updated:** December 26, 2026  
**Project:** StockFlow Inventory & Warehouse Management System
