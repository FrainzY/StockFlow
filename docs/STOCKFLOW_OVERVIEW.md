# StockFlow

## Inventory & Warehouse Management System

| Project Information | Details                    |
| ------------------- | -------------------------- |
| Project Name        | StockFlow                  |
| Project Type        | Full-Stack Web Application |
| Project Level       | Intermediate               |
| Backend             | Go, Gin                    |
| Frontend            | React, TypeScript          |
| Database            | PostgreSQL                 |
| Architecture        | Modular Monolith           |
| API Style           | RESTful API                |
| Development Status  | Core MVP Implemented       |

---

## 1. Project Overview

StockFlow is a web-based Inventory and Warehouse Management System designed to manage products, inventory levels, and stock movements across multiple warehouses.

The application provides a centralized platform for managing inventory operations, including stock receiving, stock issuing, stock adjustments, and warehouse transfers.

StockFlow helps businesses maintain accurate inventory records, monitor stock availability, track transaction history, and identify products that require replenishment.

The system is designed with a modular backend architecture and a feature-based frontend structure to support maintainability, scalability, and future enhancements.

### 1.1 Business Objectives

The primary objectives of StockFlow are:

- Centralize inventory management across multiple warehouses.
- Reduce manual inventory recording errors.
- Provide accurate and up-to-date stock information.
- Track stock movements and transaction history.
- Prevent stock-out operations when inventory is insufficient.
- Identify products with low stock levels.
- Provide role-based access control for different users.
- Improve visibility into inventory operations through a dashboard.

### 1.2 Target Use Cases

StockFlow can serve as a foundation for inventory operations in:

- Retail businesses.
- Distribution companies.
- Small and medium-sized businesses.
- Warehouse operations.
- Businesses managing inventory across multiple locations.

---

## 2. Implemented Features

The following features are implemented in the current version.

### 2.1 Authentication and User Management

- User login and logout.
- JWT-based authentication.
- Access token and refresh token management.
- Access token refresh.
- Retrieve the currently authenticated user.
- Forgot password workflow.
- Password reset workflow.
- User management for authorized administrators.
- User activation and deactivation.

### 2.2 Master Data Management

StockFlow provides master data management for:

**Products**

- Create and update products.
- Manage product SKU and name.
- Assign product categories and units.
- Configure minimum stock levels.
- Activate and deactivate products.

**Categories**

- Create and update product categories.
- Manage category status.

**Units**

- Create and update measurement units.
- Manage unit names and symbols.
- Manage unit status.

**Warehouses**

- Create and update warehouses.
- Manage warehouse codes and information.
- Manage warehouse status.

### 2.3 Inventory Management

- View overall inventory.
- View inventory by product.
- View inventory by warehouse.
- View inventory details.
- Monitor stock quantities across warehouses.
- Identify products with low stock levels.

### 2.4 Stock In

Stock In records incoming inventory from external sources or other business activities.

Implemented capabilities:

- Create stock-in transactions.
- Select products and destination warehouses.
- Record transaction quantities and details.
- Increase inventory quantities.
- Record stock movements.
- Maintain transaction history.

### 2.5 Stock Out

Stock Out records inventory leaving a warehouse.

Implemented capabilities:

- Create stock-out transactions.
- Select products and source warehouses.
- Validate available inventory.
- Reject transactions when stock is insufficient.
- Decrease inventory quantities.
- Record stock movements.
- Maintain transaction history.

### 2.6 Stock Adjustment

Stock Adjustment is used to reconcile recorded inventory with actual physical stock.

Implemented capabilities:

- Create stock adjustment transactions.
- Record actual stock quantities.
- Require an adjustment reason.
- Calculate inventory differences.
- Reject adjustments that do not change the stock quantity.
- Record the resulting stock movement.

### 2.7 Stock Transfer

Stock Transfer moves inventory between warehouses.

Implemented capabilities:

- Create stock transfer transactions.
- Select source and destination warehouses.
- Validate that source and destination warehouses are different.
- Validate available stock at the source warehouse.
- Decrease stock at the source warehouse.
- Increase stock at the destination warehouse.
- Record both sides of the stock movement.

### 2.8 Dashboard

The dashboard provides an overview of inventory operations.

Implemented components:

- Inventory and transaction summary.
- Low-stock product information.
- Recent stock transactions.

### 2.9 Transaction History

- View consolidated stock transaction history.
- Retrieve transaction details by transaction type.
- Review stock movement activities.

The transaction history combines the different stock transaction types into a unified view.

### 2.10 Notifications

- View user notifications.
- Retrieve unread notification count.
- Mark individual notifications as read.
- Mark all notifications as read.
- Display notification information through the frontend notification interface.

### 2.11 Role-Based Access Control

StockFlow implements three user roles:

| Role      | Description                                                                    |
| --------- | ------------------------------------------------------------------------------ |
| `admin`   | Full administrative access, including user management.                         |
| `manager` | Manages master data and creates stock transactions.                            |
| `staff`   | Accesses permitted operational information, primarily through read operations. |

The backend enforces authorization through middleware, while the frontend adjusts navigation and available actions according to user permissions.

The backend remains the primary authority for access control.

---

## 3. Business Processes

### 3.1 Product Management

1. An authorized user creates a product.
2. The user provides product information, SKU, category, unit, and minimum stock level.
3. The system validates the submitted information.
4. The product is saved to the database.
5. The product becomes available for inventory operations when active.

### 3.2 Stock In Process

1. An authorized user creates a stock-in transaction.
2. The user selects a destination warehouse.
3. The user adds products and quantities.
4. The system validates the transaction data.
5. The system increases the corresponding inventory quantities.
6. The system records stock movements and transaction details.
7. The transaction is committed to the database.

### 3.3 Stock Out Process

1. An authorized user creates a stock-out transaction.
2. The user selects a source warehouse.
3. The user adds products and requested quantities.
4. The system checks available inventory.
5. The system rejects the transaction if available stock is insufficient.
6. The system decreases inventory quantities.
7. The system records stock movements and transaction details.
8. The transaction is committed to the database.

### 3.4 Stock Adjustment Process

1. An authorized user initiates a stock adjustment.
2. The user selects a warehouse and product.
3. The user enters the actual physical stock quantity.
4. The user provides an adjustment reason.
5. The system calculates the difference between recorded and actual quantities.
6. The system updates inventory and records the stock movement.
7. The transaction is saved.

### 3.5 Stock Transfer Process

1. An authorized user creates a stock transfer.
2. The user selects the source and destination warehouses.
3. The user selects products and transfer quantities.
4. The system validates warehouse selection and available stock.
5. The system decreases inventory at the source warehouse.
6. The system increases inventory at the destination warehouse.
7. The system records the corresponding stock movements.
8. The transaction is committed.

### 3.6 Inventory Transaction Integrity

Stock-changing operations are handled through database transactions to maintain consistency between transaction records, inventory balances, and stock movements.

The application validates stock availability and prevents inventory quantities from becoming negative.

---

## 4. System Architecture

StockFlow uses a **Modular Monolith Architecture**.

The backend is organized into handler, service, and repository layers. The frontend is organized by business features, with shared components and application-level utilities.

### 4.1 High-Level Architecture

```text
+--------------------------------------------------+
|                  React Frontend                  |
|                                                  |
|  Pages | Components | Hooks | Services | Context |
+------------------------+-------------------------+
                         |
                         | HTTP / JSON
                         v
+--------------------------------------------------+
|                  REST API                        |
|                    Gin                           |
+------------------------+-------------------------+
                         |
                         v
+--------------------------------------------------+
|                Backend Layers                    |
|                                                  |
|  +--------------------------------------------+  |
|  | Handler Layer                              |  |
|  | HTTP requests, validation, responses       |  |
|  +--------------------------------------------+  |
|                       |                          |
|  +--------------------------------------------+  |
|  | Service Layer                              |  |
|  | Business logic and transaction workflows  |  |
|  +--------------------------------------------+  |
|                       |                          |
|  +--------------------------------------------+  |
|  | Repository Layer                           |  |
|  | Database queries and persistence           |  |
|  +--------------------------------------------+  |
+------------------------+-------------------------+
                         |
                         v
+--------------------------------------------------+
|                  PostgreSQL                      |
|                                                  |
| Users | Products | Warehouses | Inventory        |
| Transactions | Movements | Notifications         |
+--------------------------------------------------+
```

### 4.2 Backend Architecture

The backend separates application responsibilities into the following layers:

**Handler Layer**

- Handles incoming HTTP requests.
- Parses and validates request data.
- Calls the appropriate service.
- Returns standardized API responses.

**Service Layer**

- Contains business rules and application logic.
- Coordinates repository operations.
- Handles stock transaction workflows.
- Enforces inventory-related business validations.

**Repository Layer**

- Handles database operations.
- Executes SQL queries through pgx.
- Separates persistence logic from business logic.

**Middleware Layer**

- Handles JWT authentication.
- Enforces role-based authorization.
- Applies request rate limiting.

**Supporting Packages**

- Configuration management.
- PostgreSQL connection management.
- API routing.
- Shared request and response helpers.

### 4.3 Frontend Architecture

The frontend uses a feature-based structure.

Each feature generally contains:

- `components/` — feature-specific UI components.
- `hooks/` — reusable React Query hooks and mutations.
- `pages/` — page-level components.
- `services/` — API communication.
- `types/` — TypeScript definitions.

Shared application functionality is organized separately, including:

- Authentication context.
- Protected routes.
- Layout components.
- Permission utilities.
- Axios API client.
- Token refresh handling.
- Query client configuration.
- Shared UI components.
- Toast notifications and dialogs.

---

## 5. Technology Stack

### 5.1 Backend

| Technology          | Version | Purpose                                      |
| ------------------- | ------- | -------------------------------------------- |
| Go                  | 1.27.4  | Backend programming language                 |
| Gin                 | 1.12.0  | HTTP web framework                           |
| PostgreSQL          | 16      | Relational database                          |
| pgx                 | 5.13.0  | PostgreSQL driver and toolkit                |
| golang-migrate      | 4.20.1  | Database migrations                          |
| golang-jwt/jwt      | 5.4.0   | JWT authentication                           |
| golang.org/x/crypto | 0.60.0  | Password hashing and cryptographic utilities |
| shopspring/decimal  | 1.6.0   | Precise decimal arithmetic                   |
| godotenv            | 1.5.1   | Environment variable loading                 |
| Swaggo              | 1.16.4  | Swagger/OpenAPI documentation                |
| gin-swagger         | 1.6.1   | Swagger UI integration                       |

### 5.2 Frontend

| Technology     | Version | Purpose                     |
| -------------- | ------- | --------------------------- |
| React          | 19.3.1  | UI library                  |
| TypeScript     | 6.0.3   | Static typing               |
| Vite           | 8.4.0   | Frontend build tool         |
| Tailwind CSS   | 4.3.5   | Utility-first CSS framework |
| TanStack Query | 5.108.5 | Server state management     |
| Axios          | 1.22.0  | HTTP client                 |
| React Router   | 7.18.7  | Client-side routing         |
| Recharts       | 3.11.3  | Dashboard charts            |
| Lucide React   | 1.88.0  | UI icons                    |

### 5.3 Development and Infrastructure

| Technology     | Purpose                           |
| -------------- | --------------------------------- |
| Docker         | Containerization                  |
| Docker Compose | Local service orchestration       |
| PostgreSQL 16  | Database service                  |
| Swagger UI     | API exploration and documentation |
| Git            | Version control                   |

---

## 6. Database Overview

StockFlow uses PostgreSQL as its primary relational database.

Database schema changes are managed through versioned SQL migrations.

The current migration version is **9**, with the database migration state reported as clean (`Dirty: false`).

### 6.1 Main Database Tables

The current application schema contains 13 application tables:

| Table                     | Description                                        |
| ------------------------- | -------------------------------------------------- |
| `users`                   | User accounts, roles, and account status           |
| `refresh_tokens`          | Refresh token records                              |
| `password_reset_tokens`   | Password reset token records                       |
| `categories`              | Product categories                                 |
| `units`                   | Product measurement units                          |
| `products`                | Product master data                                |
| `warehouses`              | Warehouse master data                              |
| `inventory_stocks`        | Current inventory balances                         |
| `stock_transactions`      | Stock transaction headers                          |
| `stock_transaction_items` | Individual products and quantities in transactions |
| `stock_movements`         | Inventory movement records                         |
| `notifications`           | User notification records                          |
| `audit_logs`              | Application audit records                          |

The migration system also maintains its own `schema_migrations` table.

### 6.2 Database Design Principles

- Use primary keys and foreign keys to maintain relational integrity.
- Apply unique constraints to prevent duplicate business identifiers.
- Use case-insensitive unique indexes for selected master data fields.
- Use database constraints to validate important data conditions.
- Use `NUMERIC(15,2)` for inventory-related quantities.
- Prevent negative inventory balances.
- Preserve stock transaction and movement records.
- Use foreign key deletion rules appropriate to each relationship.
- Apply database migrations to maintain consistent schema versions.

### 6.3 Inventory Data Flow

The inventory model separates:

- Transaction headers.
- Transaction line items.
- Current inventory balances.
- Individual stock movements.

This structure makes it possible to maintain current stock balances while preserving transaction details and movement history.

---

## 7. API Documentation

StockFlow exposes a RESTful API under the following base path:

```text
http://localhost:8080/api/v1
```

The API uses JSON for request and response payloads.

Swagger UI is available at:

```text
http://localhost:8080/swagger/index.html
```

### 7.1 API Endpoint Overview

The generated Swagger documentation contains **56 HTTP operations across 43 paths**.

| Module           | Method    | Endpoint                             |
| ---------------- | --------- | ------------------------------------ |
| Authentication   | POST      | `/auth/forgot-password`              |
| Authentication   | POST      | `/auth/login`                        |
| Authentication   | POST      | `/auth/logout`                       |
| Authentication   | GET       | `/auth/me`                           |
| Authentication   | POST      | `/auth/refresh`                      |
| Authentication   | POST      | `/auth/reset-password`               |
| Categories       | GET, POST | `/categories`                        |
| Categories       | GET, PUT  | `/categories/{id}`                   |
| Categories       | PATCH     | `/categories/{id}/status`            |
| Dashboard        | GET       | `/dashboard/low-stock`               |
| Dashboard        | GET       | `/dashboard/recent-transactions`     |
| Dashboard        | GET       | `/dashboard/summary`                 |
| Health           | GET       | `/health`                            |
| Health           | GET       | `/health/db`                         |
| Inventory        | GET       | `/inventory`                         |
| Inventory        | GET       | `/inventory/{id}`                    |
| Inventory        | GET       | `/inventory/product/{productId}`     |
| Inventory        | GET       | `/inventory/warehouse/{warehouseId}` |
| Notifications    | GET       | `/notifications`                     |
| Notifications    | GET       | `/notifications/unread-count`        |
| Notifications    | PATCH     | `/notifications/read-all`            |
| Notifications    | PATCH     | `/notifications/{id}/read`           |
| Products         | GET, POST | `/products`                          |
| Products         | GET, PUT  | `/products/{id}`                     |
| Products         | PATCH     | `/products/{id}/status`              |
| Stock Adjustment | GET, POST | `/stock-adjustments`                 |
| Stock Adjustment | GET       | `/stock-adjustments/{id}`            |
| Stock In         | GET, POST | `/stock-in`                          |
| Stock In         | GET       | `/stock-in/{id}`                     |
| Stock Out        | GET, POST | `/stock-out`                         |
| Stock Out        | GET       | `/stock-out/{id}`                    |
| Stock Transfer   | GET, POST | `/stock-transfers`                   |
| Stock Transfer   | GET       | `/stock-transfers/{id}`              |
| Transactions     | GET       | `/transactions`                      |
| Units            | GET, POST | `/units`                             |
| Units            | GET, PUT  | `/units/{id}`                        |
| Units            | PATCH     | `/units/{id}/status`                 |
| Users            | GET, POST | `/users`                             |
| Users            | PUT       | `/users/{id}`                        |
| Users            | PATCH     | `/users/{id}/status`                 |
| Warehouses       | GET, POST | `/warehouses`                        |
| Warehouses       | GET, PUT  | `/warehouses/{id}`                   |
| Warehouses       | PATCH     | `/warehouses/{id}/status`            |

For exact request parameters, response schemas, and authentication requirements, refer to the generated Swagger documentation.

---

## 8. Security

Security is implemented across the backend API and frontend application.

### 8.1 Authentication

- JWT-based authentication.
- Access token and refresh token workflow.
- Refresh token persistence.
- Token expiration handling.
- Password hashing using bcrypt.
- Password reset token management.

### 8.2 Authorization

- Role-based access control.
- Authentication middleware for protected routes.
- Role middleware for restricted operations.
- Backend authorization as the primary permission enforcement mechanism.
- Frontend permission checks for navigation and UI actions.

### 8.3 Input Validation and Data Integrity

- Request payload validation.
- Business rule validation.
- Database constraints.
- Unique constraints and indexes.
- Transactional stock updates.
- Validation of available stock before stock-out and transfer operations.

### 8.4 Additional Security Measures

- Configurable environment variables.
- CORS configuration.
- Request rate limiting.
- Password reset token expiration and usage tracking.

---

## 9. Project Structure

The project is divided into backend, frontend, and documentation directories.

```text
StockFlow/
│
├── backend/
│   ├── cmd/
│   │   ├── api/
│   │   ├── migrate/
│   │   ├── seed-admin/
│   │   └── seed-users/
│   │
│   ├── internal/
│   │   ├── config/
│   │   ├── database/
│   │   ├── handler/
│   │   ├── middleware/
│   │   ├── repository/
│   │   ├── router/
│   │   └── service/
│   │
│   ├── migrations/
│   ├── docs/
│   ├── go.mod
│   └── go.sum
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   └── layout/
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── categories/
│   │   │   ├── dashboard/
│   │   │   ├── inventory/
│   │   │   ├── notifications/
│   │   │   ├── products/
│   │   │   ├── stock-adjustments/
│   │   │   ├── stock-in/
│   │   │   ├── stock-out/
│   │   │   ├── stock-transactions/
│   │   │   ├── stock-transfers/
│   │   │   ├── units/
│   │   │   ├── users/
│   │   │   └── warehouses/
│   │   ├── lib/
│   │   ├── routes/
│   │   └── shared/
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── docs/
│   ├── DATABASE_DESIGN.md
│   ├── STOCKFLOW_OVERVIEW.md
│
├── .env.example
└── docker-compose.yml
```

---

## 10. Running the Project Locally

### 10.1 Prerequisites

Make sure the following tools are installed:

- Go 1.27.4 or compatible version.
- Node.js and npm.
- Docker Desktop.
- Git.

### 10.2 Environment Configuration

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the required environment variables, including:

- Application environment and port.
- PostgreSQL database connection.
- JWT secret and expiration.
- Frontend URL.
- SMTP settings for email-related functionality.

Do not commit the actual `.env` file or production secrets to version control.

### 10.3 Start PostgreSQL

From the project root:

```powershell
docker compose up -d
```

### 10.4 Run Database Migrations

Open a terminal in the backend directory:

```powershell
cd backend

go run ./cmd/migrate up
```

### 10.5 Start the Backend

From `D:\StockFlow\backend`:

```powershell
go run ./cmd/api
```

The backend API is available at:

```text
http://localhost:8080/api/v1
```

Swagger UI:

```text
http://localhost:8080/swagger/index.html
```

### 10.6 Start the Frontend

Open another terminal:

```powershell
cd frontend

npm install
npm run dev
```

The frontend development server is available at:

```text
http://localhost:5173
```

---

## 11. Testing and Build Verification

The project includes backend and frontend verification workflows.

### Backend

Run backend tests:

```powershell
cd backend

go test ./...
```

Run tests with the Go race detector:

```powershell
go test -race ./...
```

Build all backend packages:

```powershell
go build ./...
```

### Frontend

Run the production build:

```powershell
cd frontend

npm run build
```

Run ESLint:

```powershell
npm run lint
```

The backend includes middleware tests, including rate-limiting tests. Build and test commands should be executed again after future changes.

---

## 12. Current Implementation Status

| Area                         | Status      |
| ---------------------------- | ----------- |
| Backend project structure    | Implemented |
| Frontend project structure   | Implemented |
| PostgreSQL integration       | Implemented |
| Database migrations          | Implemented |
| JWT authentication           | Implemented |
| Refresh token workflow       | Implemented |
| Forgot/reset password        | Implemented |
| Role-based access control    | Implemented |
| Product management           | Implemented |
| Category management          | Implemented |
| Unit management              | Implemented |
| Warehouse management         | Implemented |
| Inventory management         | Implemented |
| Stock In                     | Implemented |
| Stock Out                    | Implemented |
| Stock Adjustment             | Implemented |
| Stock Transfer               | Implemented |
| Dashboard                    | Implemented |
| Transaction history          | Implemented |
| Notifications                | Implemented |
| User management              | Implemented |
| Swagger documentation        | Implemented |
| Docker Compose configuration | Available   |

The core inventory management MVP has been implemented and its main workflows have been tested during development.

This project is intended as a full-stack portfolio project. Production deployment, operational monitoring, and further hardening can be considered separate development stages.

---

## 13. Future Improvements

The following features are potential enhancements and are not part of the currently confirmed implementation.

### 13.1 Procurement Management

- Supplier management.
- Purchase order management.
- Purchase receiving workflows.

### 13.2 Inventory Enhancements

- Barcode and QR code scanning.
- Stock forecasting.
- Automatic reorder suggestions.
- More advanced inventory analytics.

### 13.3 Reporting and Export

- Detailed inventory reports.
- Stock movement reports.
- Excel and PDF export.
- Custom date-range reporting.

### 13.4 Notifications

- Email notifications for inventory events.
- Configurable low-stock notification rules.
- More advanced notification preferences.

### 13.5 Platform Enhancements

- Multi-tenant architecture.
- Advanced audit log interface.
- More comprehensive automated tests.
- CI/CD pipeline.
- Production deployment and monitoring.

---

## 14. Project Documentation

Additional project documentation is available in the `docs/` directory.

| File                    | Description                                                         |
| ----------------------- | ------------------------------------------------------------------- |
| `STOCKFLOW_OVERVIEW.md` | Project overview, architecture, features, and implementation status |
| `DATABASE_DESIGN.md`    | Database design, relationships, constraints, and schema details     |

---

## 15. Conclusion

StockFlow demonstrates the development of a full-stack inventory management application using Go, React, TypeScript, and PostgreSQL.

The project focuses on practical inventory business processes, modular application architecture, database consistency, authentication, role-based authorization, and maintainable frontend development.

By implementing the core inventory workflows and supporting administrative features, StockFlow provides a solid foundation for further development into a more comprehensive Inventory and Warehouse Management System.
