# StockFlow – Inventory & Order Management System

A full-stack inventory and order management application built with **Node.js, Express.js, TypeScript, MongoDB, Next.js and React**.

StockFlow provides a customer-facing shopping experience and a dedicated admin dashboard for managing products, orders and inventory. It uses MongoDB transactions to maintain inventory consistency during order operations.

## Overview

StockFlow is designed to manage the complete product-to-order workflow.

Customers can browse products, search the catalogue, manage their shopping cart, preview orders, place orders and track their order status.

Administrators can manage products, monitor customer orders, update order statuses, adjust stock levels and review inventory movement history.

The application follows a client-server architecture, with a Next.js frontend communicating with a REST API built using Express.js and MongoDB.

## Features

### Customer Features

- Customer registration and login.
- JWT-based authentication.
- Browse available products.
- Search and view product details.
- Add and remove products from the shopping cart.
- Update cart quantities.
- Persistent cart using browser local storage.
- Preview orders before confirmation.
- Place orders.
- View order history and individual order details.
- Track order status.
- Cancel eligible orders.

### Admin Features

- Dedicated admin dashboard.
- Role-based access control.
- View product and order statistics.
- Create new products.
- Update product information.
- Deactivate products.
- Search and paginate products.
- View and filter customer orders.
- View individual order details.
- Update order statuses.
- Adjust product stock.
- View inventory movement history.
- Monitor low-stock products.

### Inventory Management

- Track available product stock.
- Record initial stock.
- Automatically deduct stock when an order is placed.
- Restore stock when an eligible order is cancelled.
- Perform manual stock adjustments.
- Record previous and updated stock quantities.
- Maintain inventory movement history.

### Additional Features

- RESTful API architecture.
- Swagger API documentation.
- Centralized error handling.
- Request validation.
- Protected customer and admin routes.
- Responsive user interface.
- Light and dark themes.
- Pagination for product and order listings.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React |
| Frontend Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Backend Language | TypeScript |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| API Documentation | Swagger |
| Database Environment | MongoDB 8, Docker |
| Version Control | Git, GitHub |

## Architecture

StockFlow follows a client-server architecture.

```text
                 Customer / Admin
                        |
                        v
                Next.js Frontend
                 (React + TS)
                        |
                   REST API
                        |
                        v
               Express.js Backend
                   (Node.js)
                        |
              Authentication & RBAC
                        |
                   Controllers
                        |
                    Mongoose
                        |
                        v
                    MongoDB
```

The frontend communicates with the backend through REST APIs.

The backend is responsible for authentication, authorization, request validation, business logic, inventory operations and database interactions.

MongoDB transactions are used for critical order operations that involve both order creation and stock changes.

## Project Structure

```text
inventory-order-management/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── types/
│   │   ├── utils/
│   │   └── validators/
│   │
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── about/
│   │   ├── admin/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── orders/
│   │   └── products/
│   │
│   ├── .env.example
│   └── package.json
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following:

- Node.js 22 or later.
- npm.
- Docker Desktop.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/AnshuKhanna001/inventory-order-management.git
```

Navigate to the project directory:

```bash
cd inventory-order-management
```

### 2. Start MongoDB

StockFlow uses MongoDB with a replica set to support transaction-based operations.

From the project root, run:

```bash
docker compose up -d
```

The configured replica set name is:

```text
rs0
```

Make sure the MongoDB container is running and the replica set has been initialized before starting the backend.

MongoDB transactions require a replica-set deployment; a standalone MongoDB instance is not sufficient.

### 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create your local environment file.

For Git Bash:

```bash
cp .env.example .env
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Update the `.env` file:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/inventory_management?replicaSet=rs0
JWT_SECRET=replace_with_a_random_secret
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:3000
```

**Important:**

- Replace the JWT secret with a randomly generated value of at least 32 bytes.
- Never commit your actual `.env` file.
- Keep credentials and secrets out of source code and Git history.

You can generate a random secret using Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the backend:

```bash
npm run dev
```

The backend should be available at:

```text
http://localhost:5000
```

### 4. Configure the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create the frontend environment file.

For Git Bash:

```bash
cp .env.example .env.local
```

For Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Configure the API URL in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the application:

```text
http://localhost:3000
```

## Admin Account Setup

StockFlow uses role-based access control to separate customer and administrator permissions.

The initial administrator account is created using the backend admin creation script:

```text
backend/src/scripts/createAdmin.ts
```

Configure the required environment variables in the backend environment before running the script:

```env
MONGO_URI=mongodb://127.0.0.1:27017/inventory_management?replicaSet=rs0
ADMIN_NAME=Your Admin Name
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_secure_password
```

Use a strong, unique administrator password. Do not commit these credentials.

Run the admin creation script using the TypeScript execution command configured in the backend project. Check `backend/package.json` for the corresponding script or command.

After successful creation, use the administrator credentials to sign in through the application.

## API Documentation

StockFlow exposes REST APIs for authentication, product management, customer orders, administrator order management and inventory operations.

The backend includes Swagger documentation for public and administrator APIs.

The main API route groups are:

| Route | Purpose |
|---|---|
| `/api/auth` | Customer registration, login and authentication |
| `/api/products` | Product operations and inventory endpoints |
| `/api/orders` | Customer order operations |
| `/api/admin/orders` | Administrator order management |

Swagger documentation is served by the backend. Refer to the Swagger configuration and route mounting in `backend/src/config/` and `backend/src/server.ts` for the exact local documentation URLs.

## Order Processing Workflow

The order workflow is designed to validate product availability and maintain inventory consistency.

1. Customer selects products and quantities.
2. Frontend requests an order preview.
3. Backend validates product availability and pricing.
4. Customer confirms the order.
5. Backend processes the order and stock changes within a MongoDB transaction.
6. Order is created with an initial `pending` status.
7. Inventory movements are recorded.
8. Administrator updates the order status as it progresses.

### Order Statuses

```text
Pending
   |
   v
Processing
   |
   v
Shipped
   |
   v
Delivered
```

Eligible pending or processing orders can be cancelled.

When an eligible order is cancelled, the backend restores the corresponding stock and records the inventory movement.

## Inventory Movement Types

StockFlow records inventory changes through inventory movement records.

| Movement Type | Description |
|---|---|
| `initial_stock` | Stock recorded when a product is created |
| `sale` | Stock deducted after an order |
| `cancellation` | Stock restored after an eligible cancellation |
| `adjustment` | Manual stock addition or removal by an administrator |

Each movement records relevant stock information, including previous stock, updated stock, quantity and the user responsible for the operation.

## Security

Security-related functionality includes:

- JWT-based authentication.
- Role-based authorization for customer and administrator accounts.
- Backend authentication and authorization middleware.
- Password hashing.
- Request validation.
- Centralized error handling.
- Rate limiting for authentication routes.
- Protected administrator APIs.
- Server-side validation of order data and product availability.

The backend remains responsible for enforcing permissions and validating business operations.

Frontend route protection improves the user experience but is not treated as a replacement for backend authorization.

## Testing

The application has undergone manual functional testing.

The following workflows have been tested:

- Customer registration and login.
- Administrator login and access control.
- Product creation, editing and deactivation.
- Product search and pagination.
- Shopping cart operations.
- Order preview and confirmation.
- Order cancellation.
- Administrator order status updates.
- Inventory stock adjustments.
- Inventory movement history.
- Invalid input handling.
- Unauthorized API access.

The project has been manually tested locally. Automated test coverage and production deployment are potential future improvements.

## Future Improvements

Potential future enhancements include:

- Product image upload and management.
- Automated backend and frontend test suites.
- Production deployment.
- Advanced sales and revenue analytics.
- Automated order status notifications.
- More detailed inventory reporting.

## Project Purpose

StockFlow is an independent full-stack portfolio project built to demonstrate practical application development skills, including:

- REST API development.
- Authentication and role-based authorization.
- Database modelling and relationships.
- MongoDB transaction handling.
- Inventory and order business logic.
- Frontend and backend integration.
- Full-stack application architecture.

---

**StockFlow – Inventory & Order Management System**

Built with Node.js, Express.js, TypeScript, MongoDB, Next.js and React.