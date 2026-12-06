export const swaggerPublicDocument = {
  openapi: "3.0.0",
  info: {
    title: "Inventory Management - Public API",
    version: "1.0.0",
    description: "Public and customer-facing API documentation.",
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
    "/api/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a new customer",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "John Doe" },
                  email: {
                    type: "string",
                    format: "email",
                    example: "john@example.com",
                  },
                  password: {
                    type: "string",
                    format: "password",
                    example: "Password123",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Customer registered successfully" },
          "400": { description: "Validation error" },
          "409": { description: "Email already registered" },
          "500": { description: "Internal server error" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Login customer",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: {
                    type: "string",
                    format: "email",
                    example: "john@example.com",
                  },
                  password: {
                    type: "string",
                    format: "password",
                    example: "Password123",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Login successful. Returns JWT and customer details.",
          },
          "400": { description: "Validation error" },
          "401": { description: "Invalid email or password" },
          "500": { description: "Internal server error" },
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Authentication"],
        summary: "Get authenticated customer details",
        responses: {
          "200": { description: "Customer details retrieved successfully" },
          "401": { description: "Missing or invalid authentication token" },
        },
      },
    },
    "/api/products": {
      get: {
        tags: ["Products"],
        summary: "Get all active products",
        security: [],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", example: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", example: 10 },
          },
          {
            name: "search",
            in: "query",
            schema: { type: "string", example: "Laptop" },
          },
        ],
        responses: {
          "200": { description: "Products retrieved successfully" },
          "400": { description: "Invalid pagination parameters" },
        },
      },
    },
    "/api/products/{id}": {
      get: {
        tags: ["Products"],
        summary: "Get product by ID",
        security: [],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": { description: "Product retrieved successfully" },
          "400": { description: "Invalid product ID" },
          "404": { description: "Product not found" },
        },
      },
    },
    "/api/orders": {
      get: {
        summary: "Get customer order history",
        description:
          "Returns the authenticated customer's orders with pagination.",
        tags: ["Customer Orders"],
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
        ],
        responses: {
          "200": { description: "Order history retrieved successfully." },
          "400": { description: "Invalid pagination parameters." },
          "401": { description: "Authentication required." },
        },
      },
    },
    "/api/orders/{id}": {
      get: {
        summary: "Get order by ID",
        tags: ["Customer Orders"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
          },
        ],
        responses: {
          "200": { description: "Order retrieved successfully." },
          "400": { description: "Invalid order ID." },
          "401": { description: "Authentication required." },
          "404": { description: "Order not found." },
        },
      },
    },
    "/api/orders/preview": {
      post: {
        summary: "Preview an order",
        description:
          "Checks product availability and calculates accepted quantities and total amount.",
        tags: ["Customer Orders"],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["items"],
                additionalProperties: false,
                properties: {
                  items: {
                    type: "array",
                    minItems: 1,
                    items: {
                      type: "object",
                      required: ["productId", "quantity"],
                      additionalProperties: false,
                      properties: {
                        productId: {
                          type: "string",
                          pattern: "^[a-fA-F0-9]{24}$",
                        },
                        quantity: {
                          type: "integer",
                          minimum: 1,
                        },
                      },
                    },
                  },
                },
              },
              example: {
                items: [
                  {
                    productId: "65f123456789abcdef123456",
                    quantity: 5,
                  },
                ],
              },
            },
          },
        },
        responses: {
          "200": { description: "Order preview generated successfully." },
          "400": { description: "Invalid request body." },
          "401": { description: "Authentication required." },
          "409": { description: "Products unavailable or no stock available." },
        },
      },
    },
    "/api/orders/confirm": {
      post: {
        summary: "Confirm and place an order",
        description:
          "Revalidates product prices and stock before creating the order and deducting inventory.",
        tags: ["Customer Orders"],
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["items"],
                additionalProperties: false,
                properties: {
                  items: {
                    type: "array",
                    minItems: 1,
                    items: {
                      type: "object",
                      required: [
                        "productId",
                        "requestedQuantity",
                        "acceptedQuantity",
                        "expectedPrice",
                      ],
                      additionalProperties: false,
                      properties: {
                        productId: {
                          type: "string",
                          pattern: "^[a-fA-F0-9]{24}$",
                        },
                        requestedQuantity: {
                          type: "integer",
                          minimum: 1,
                        },
                        acceptedQuantity: {
                          type: "integer",
                          minimum: 1,
                        },
                        expectedPrice: {
                          type: "number",
                          minimum: 0,
                        },
                      },
                    },
                  },
                },
              },
              example: {
                items: [
                  {
                    productId: "65f123456789abcdef123456",
                    requestedQuantity: 5,
                    acceptedQuantity: 3,
                    expectedPrice: 100,
                  },
                ],
              },
            },
          },
        },
        responses: {
          "201": { description: "Order placed successfully." },
          "400": { description: "Invalid request body." },
          "401": { description: "Authentication required." },
          "409": {
            description: "Price or stock changed, or products unavailable.",
          },
        },
      },
    },
    "/api/orders/{id}/cancel": {
      post: {
        summary: "Cancel an order",
        description:
          "Cancels an eligible order and restores its product stock.",
        tags: ["Customer Orders"],
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$" },
          },
        ],
        responses: {
          "200": { description: "Order cancelled successfully." },
          "400": { description: "Invalid order ID." },
          "401": { description: "Authentication required." },
          "404": { description: "Order not found." },
          "409": {
            description: "Order cannot be cancelled in its current status.",
          },
        },
      },
    },
  },
};
