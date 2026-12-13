# StockFlow – Inventory & Order Management System

A full-stack inventory and order management application built with **Node.js, Express, TypeScript, MongoDB, Next.js and React**.

StockFlow provides a customer-facing shopping experience and a separate admin dashboard for managing products, orders and inventory. It uses MongoDB transactions to maintain inventory consistency during order operations.

---

## Overview

StockFlow is designed to manage the complete product-to-order workflow.

Customers can browse products, add items to their cart, preview orders, place orders and track their order status.

Administrators can manage products, monitor orders, update order statuses, adjust stock and review inventory movement history.

## Features

### Customer Features
- Customer registration and login.
- JWT-based authentication.
- Browse available products.
- Search products.
- View product details.
- Add and remove products from the shopping cart.
- Update cart quantities.
- Preview orders before confirmation.
- Place orders.
- View order history and order details.
- Track order status.
- Cancel eligible orders.

### Admin Features
- Separate admin dashboard.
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
- API documentation using Swagger.
- Centralized error handling.
- Request validation.
- Protected customer and admin routes.
- Responsive frontend.
- Light and dark themes.
- Persistent shopping cart using browser local storage.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Language | TypeScript |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| API Documentation | Swagger |
| Database Environment | MongoDB 8, Docker |
| Version Control | Git, GitHub |

---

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
              Authentication & Roles
                         |
                  Controllers
                         |
                    Mongoose
                         |
                         v
                    MongoDB
```

The frontend communicates with the backend through REST APIs. The backend handles authentication, authorization, validation, business logic and database operations.

---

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
│   │   ├── utils/
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── frontend/
│   ├── app/
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── cart/
│   │   ├── checkout/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── orders/
│   │   └── products/
│   ├── package.json
│   └── ...
│
├── docker-compose.yml
└── README.md
```

*The structure above is a high-level overview. Some folders and files may differ depending on the current implementation.*

---

## Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js 22 or later.
- npm.
- Docker Desktop.
- Git.

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Navigate to the project directory:

```bash
cd inventory-order-management
```

### 2. Start MongoDB

StockFlow uses MongoDB with a replica set to support transaction-based operations.

Start the MongoDB container from the project root:

```bash
docker compose up -d
```

The configured MongoDB replica set uses the name:

```text
rs0
```

Ensure MongoDB is running and the replica set is initialized before starting the backend.

### 3. Configure the Backend

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using the project's environment configuration.

Example configuration (adjust variable names to match `backend/src/config/env.ts`):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/inventory_management?replicaSet=rs0
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:3000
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

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file:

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

---

## API Documentation

StockFlow exposes REST APIs for authentication, products, customer orders, admin order management and inventory operations.

The API documentation is available through Swagger.

Configure the Swagger URL according to the backend Swagger setup.

Main API route groups:

| Route | Purpose |
|---|---|
| `/api/auth` | Registration, login and authentication |
| `/api/products` | Product management and inventory operations |
| `/api/orders` | Customer order operations |
| `/api/admin/orders` | Admin order management |

---

## Order Processing Workflow

The order workflow is designed to prevent incorrect inventory updates.

1. Customer selects products and quantities.
2. Frontend requests an order preview.
3. Backend validates product availability and pricing.
4. Customer confirms the order.
5. Backend processes the order and stock changes within a MongoDB transaction.
6. Order is created with an initial pending status.
7. Inventory movements are recorded.
8. Admin updates the order status as it progresses.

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

Eligible pending or processing orders can be cancelled. The backend handles the corresponding stock restoration.

---

## Inventory Movement Types

StockFlow records inventory changes using movement records.

| Movement Type | Description |
|---|---|
| `initial_stock` | Stock recorded when a product is created |
| `sale` | Stock deducted after an order |
| `cancellation` | Stock restored after an eligible cancellation |
| `adjustment` | Manual stock addition or removal by an administrator |

Each movement records relevant stock information, including previous stock, new stock, quantity and the user responsible for the operation.

---

## Security

Security-related functionality includes:

- JWT-based authentication.
- Role-based authorization for customer and admin accounts.
- Backend authorization middleware.
- Password hashing.
- Input validation.
- Centralized error handling.
- Rate limiting for authentication routes.
- Protected admin APIs.
- Server-side validation of order data and product availability.

The backend remains responsible for enforcing permissions and validating business operations. Frontend route protection is not treated as a substitute for backend authorization.

---

## Testing

The application has undergone manual functional testing.

The following workflows have been tested:

- Customer registration and login.
- Admin login and access control.
- Product creation, editing and deactivation.
- Product search and pagination.
- Cart operations.
- Order preview and confirmation.
- Order cancellation.
- Admin order status updates.
- Inventory stock adjustments.
- Inventory movement history.
- Invalid input handling.
- Unauthorized API access.

---

## Future Improvements

Potential future enhancements include:

- Product image upload and management.
- Automated backend and frontend test suites.
- Deployment with production infrastructure.
- Advanced sales and revenue analytics.
- Automated notifications for order updates.
- More detailed inventory reporting.

---

## License

This project is available for educational and portfolio purposes.