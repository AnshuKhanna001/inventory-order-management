export const swaggerAdminDocument = {
  openapi: "3.0.0",
  info: {
    title: "Inventory Management - Admin API",
    version: "1.0.0",
    description: "Administrative API documentation.",
  },
  servers: [
    {
      url: "http://localhost:5000",
      description: "Local development server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/api/products": {
      post: {
        tags: ["Product Management"],
        summary: "Create a product",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "sku", "category", "price"],
                properties: {
                  name: { type: "string", example: "Laptop" },
                  sku: { type: "string", example: "LAP-001" },
                  description: { type: "string", example: "Business laptop" },
                  price: { type: "number", example: 55000 },
                  costPrice: { type: "number", example: 45000 },
                  stock: { type: "integer", example: 20 },
                  category: { type: "string", example: "Electronics" },
                  lowStockThreshold: { type: "integer", example: 5 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Product created successfully" },
          "400": { description: "Validation error" },
          "401": { description: "Authentication required" },
          "403": { description: "Admin access required" },
          "409": { description: "Duplicate SKU" },
        },
      },
    },
    "/api/products/{id}": {
      patch: {
        tags: ["Product Management"],
        summary: "Update product details",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  description: { type: "string" },
                  price: { type: "number" },
                  costPrice: { type: "number" },
                  category: { type: "string" },
                  lowStockThreshold: { type: "integer" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Product updated successfully" },
          "400": { description: "Invalid ID or update data" },
          "401": { description: "Authentication required" },
          "403": { description: "Admin access required" },
          "404": { description: "Product not found" },
        },
      },
      delete: {
        tags: ["Product Management"],
        summary: "Deactivate a product",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Product deactivated successfully" },
          "400": { description: "Invalid product ID" },
          "401": { description: "Authentication required" },
          "403": { description: "Admin access required" },
          "404": { description: "Product not found" },
        },
      },
    },
    "/api/products/{id}/stock": {
      patch: {
        tags: ["Inventory Management"],
        summary: "Adjust product stock",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["quantity", "reason"],
                properties: {
                  quantity: {
                    type: "integer",
                    example: 10,
                    description:
                      "Positive to increase stock, negative to decrease stock.",
                  },
                  reason: {
                    type: "string",
                    example: "Received new inventory",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Inventory adjusted successfully" },
          "400": { description: "Invalid adjustment data" },
          "401": { description: "Authentication required" },
          "403": { description: "Admin access required" },
          "404": { description: "Product not found" },
          "409": { description: "Insufficient stock" },
        },
      },
    },

    "/api/admin/orders": {
      get: {
        summary: "Get all orders",
        description:
          "Returns all customer orders with pagination, filtering, and sorting.",
        tags: ["Admin Orders"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 10 },
          },
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "pending",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
              ],
            },
          },
          {
            name: "customerId",
            in: "query",
            schema: {
              type: "string",
              pattern: "^[a-fA-F0-9]{24}$",
            },
          },
          {
            name: "sort",
            in: "query",
            schema: {
              type: "string",
              enum: ["newest", "oldest"],
              default: "newest",
            },
          },
        ],
        responses: {
          "200": { description: "Orders retrieved successfully." },
          "400": { description: "Invalid query parameters or filters." },
          "401": { description: "Authentication required." },
          "403": { description: "Admin access required." },
        },
      },
    },

    "/api/admin/orders/{id}/status": {
      patch: {
        summary: "Update order status",
        description:
          "Moves an order through the permitted status transitions: pending → processing → shipped → delivered.",
        tags: ["Admin Orders"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string",
              pattern: "^[a-fA-F0-9]{24}$",
            },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                additionalProperties: false,
                properties: {
                  status: {
                    type: "string",
                    enum: ["processing", "shipped", "delivered"],
                  },
                },
              },
              example: {
                status: "processing",
              },
            },
          },
        },
        responses: {
          "200": { description: "Order status updated successfully." },
          "400": { description: "Invalid order ID or status." },
          "401": { description: "Authentication required." },
          "403": { description: "Admin access required." },
          "404": { description: "Order not found." },
          "409": {
            description: "Invalid status transition or concurrent update.",
          },
        },
      },
    },

    "/api/products/{id}/inventory-movements": {
      get: {
        summary: "Get product inventory movement history",
        description:
          "Returns paginated inventory movements for a product, newest first.",
        tags: ["Inventory Management"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: {
              type: "string",
              pattern: "^[a-fA-F0-9]{24}$",
            },
          },
          {
            name: "page",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1,
              default: 1,
            },
          },
          {
            name: "limit",
            in: "query",
            schema: {
              type: "integer",
              minimum: 1,
              default: 10,
            },
          },
        ],
        responses: {
          "200": {
            description: "Inventory movement history retrieved successfully.",
          },
          "400": {
            description: "Invalid product ID or pagination parameters.",
          },
          "401": {
            description: "Authentication required.",
          },
          "403": {
            description: "Admin access required.",
          },
          "404": {
            description: "Product not found.",
          },
          "500": {
            description: "Unexpected server error.",
          },
        },
      },
    },
  },
};
