# StockFlow

**Inventory and Warehouse Management System**

StockFlow is a full-stack inventory and warehouse management application built to help businesses manage products, warehouses, inventory levels, and stock movements through a centralized platform.

It provides role-based access control, inventory tracking, transaction history, low-stock monitoring, and an interactive dashboard.

## Features

### Authentication and User Management

- JWT-based authentication with access and refresh tokens.
- Password reset through email.
- Role-based access control (RBAC).
- User management with role and account status controls.
- Protected API endpoints.

### Master Data Management

- Product management.
- Category management.
- Unit management.
- Warehouse management.
- Active and inactive status management.

### Inventory Management

- Inventory monitoring by product and warehouse.
- Stock-in transactions.
- Stock-out transactions.
- Stock adjustments.
- Stock transfers between warehouses.
- Stock validation and movement tracking.
- Low-stock detection.

### Dashboard and Notifications

- Inventory summary.
- Low-stock product monitoring.
- Recent transaction overview.
- In-app notifications.
- Unread notification counter.
- Individual and bulk notification management.

### Transaction History

- Centralized inventory transaction history.
- Search and filtering by transaction type.
- Paginated transaction records.

### API Documentation

- RESTful API built with Gin.
- Interactive API documentation using Swagger UI.
- JWT Bearer authentication support.

## Tech Stack

### Backend

- Go 1.27.4
- Gin
- PostgreSQL 16
- pgx
- golang-migrate
- JWT
- Swaggo / Swagger
- shopspring/decimal

### Frontend

- React 19
- TypeScript 6
- Vite 8
- Tailwind CSS 4
- TanStack Query
- Axios
- React Router
- Recharts
- Lucide React

### Infrastructure and Tools

- Docker
- Docker Compose
- PostgreSQL
- Git

## Project Structure

```text
StockFlow/
├── backend/
│   ├── cmd/
│   │   ├── api/
│   │   ├── migrate/
│   │   ├── seed-admin/
│   │   └── seed-users/
│   ├── docs/
│   ├── DATABASE_DESIGN.md
│   └── STOCKFLOW_OVERVIEW.md
│   ├── internal/
│   │   ├── config/
│   │   ├── database/
│   │   ├── handler/
│   │   ├── middleware/
│   │   ├── repository/
│   │   ├── router/
│   │   └── service/
│   ├── migrations/
│   ├── go.mod
│   └── go.sum
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── routes/
│   │   ├── lib/
│   │   └── shared/
│   ├── package.json
│   └── package-lock.json
│
├── docs/
│   ├── DATABASE_DESIGN.md
│   └── STOCKFLOW_OVERVIEW.md
│
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Go 1.27.4 or later.
- Node.js 22.12 or later.
- npm.
- Docker Desktop with Docker Compose.
- Git.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd StockFlow
```

### 2. Configure Environment Variables

Copy the example environment file:

**PowerShell:**

```powershell
Copy-Item .env.example .env
```

Update the `.env` file with your local configuration.

Make sure to configure:

- PostgreSQL database credentials.
- A JWT secret with at least 32 bytes.
- SMTP credentials for password reset emails.

The `.env` file must be located in the project root directory.

### 3. Start PostgreSQL

Start the PostgreSQL container:

```bash
docker compose up -d db
```

Check the container status:

```bash
docker compose ps
```

Wait until the database health check reports that PostgreSQL is healthy.

### 4. Run Database Migrations

Open a terminal in the backend directory:

```powershell
cd backend
```

Apply all pending migrations:

```bash
go run ./cmd/migrate up
```

Check the current migration version:

```bash
go run ./cmd/migrate version
```

### 5. Start the Backend

From the `backend` directory:

```bash
go run ./cmd/api
```

The backend API will be available at:

```text
http://localhost:8080
```

API base URL:

```text
http://localhost:8080/api/v1
```

Health check endpoints:

```text
GET http://localhost:8080/api/v1/health
GET http://localhost:8080/api/v1/health/db
```

### 6. Start the Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

The frontend development server will be available at:

```text
http://localhost:5173
```

## API Documentation

StockFlow provides interactive API documentation through Swagger UI.

Once the backend is running, open:

**http://localhost:8080/swagger/index.html**

The documentation covers authentication, master data, inventory, stock transactions, dashboard, notifications, and user management endpoints.

For protected endpoints:

1. Log in using the authentication endpoint.
2. Copy the returned access token.
3. Click the **Authorize** button in Swagger UI.
4. Enter the token using the `Bearer` prefix.

Example:

```text
Bearer your_access_token
```

## Authentication and Authorization

StockFlow uses JWT-based authentication with access and refresh tokens.

The application supports three roles:

| Role    | Permissions                                          |
| ------- | ---------------------------------------------------- |
| Admin   | Full access, including user management               |
| Manager | Master data management and inventory operations      |
| Staff   | Inventory viewing and permitted read-only operations |

Authorization is enforced by backend middleware, not only by frontend menu visibility.

## Database

StockFlow uses PostgreSQL as its primary relational database.

Database schema changes are managed using `golang-migrate`.

For more information about the database schema and relationships, see:

- `docs/DATABASE_DESIGN.md`

## Screenshots

### Login

![StockFlow Login](screenshots/login.png)

### Dashboard

![StockFlow Dashboard](screenshots/dashboard.png)

### Product Management

![Product Management](screenshots/products.png)

### Inventory

![Inventory Overview](screenshots/inventory.png)

### Transaction History

![Transaction History](screenshots/transactions.png)

### User Management

![User Management](screenshots/users.png)

## Future Improvements

Potential areas for future development:

- Automated backend and frontend testing.
- CI/CD pipeline.
- Production deployment.
- Centralized logging and monitoring.
- Redis-based rate limiting for multi-instance deployments.

## Project Status

StockFlow is a portfolio project developed for learning
and demonstrating full-stack application development.
