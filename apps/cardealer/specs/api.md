# API Specification: cardealer.com

## 1. REST Endpoints Summary

All Next.js App Router API endpoints respond with JSON and handle standard HTTP status codes (`200 OK`, `400 Bad Request`, `404 Not Found`, `500 Server Error`).

---

### 1.1 Authentication & Session
* **`GET /api/auth/session`**
  - **Description**: Returns the active user session or default demo user.
  - **Response**: `{ user: { id, name, email, role: "dealer" | "user", image, title } }`

* **`POST /api/auth/session`**
  - **Description**: Executes login, registration, role switching, or logout.
  - **Payload Actions**:
    - `{ action: "switch_role", role: "dealer" | "user" }`
    - `{ action: "login", email: "..." }`
    - `{ action: "register", name: "...", email: "...", role: "dealer" | "user" }`
    - `{ action: "logout" }`

---

### 1.2 Vehicle Catalog
* **`GET /api/cars`**
  - **Description**: Query filtered vehicle catalog with paged results.
  - **Query Parameters**: `brand`, `model`, `bodyStyle`, `fuelType`, `minPrice`, `maxPrice`, `minHp`, `minYear`, `condition`, `status`, `search`, `persona`, `sortBy`, `page`, `limit`.
  - **Response**: `{ cars: CarTrim[], total: number, page: number, limit: number }`

* **`GET /api/cars/[id]`**
  - **Description**: Retrieve complete vehicle details, powertrain, dimensions, features, and pricing for a specific trim ID.
  - **Response**: `{ car: CarTrim }`

* **`GET /api/cars/brands`**
  - **Description**: Returns all 6 global manufacturers with total and available stock counts.
  - **Response**: `{ brands: Brand[] }`

* **`GET /api/cars/persona`**
  - **Description**: Fetch AI lifestyle persona recommendations (`family`, `performance`, `eco`, `luxury`, `budget`).
  - **Response**: `{ persona: string, cars: CarTrim[] }`

* **`GET /api/cars/compare`**
  - **Description**: Returns side-by-side spec projection for comma-separated trim IDs.
  - **Query Parameters**: `ids=1,2,3,4`
  - **Response**: `{ cars: CarTrim[] }`

---

### 1.3 Payment Gateway (Razorpay-style Session API)

The payment system uses a two-phase flow: **create session → verify payment**, mirroring how Razorpay's API works. Sessions are ephemeral (in-memory) for this mock implementation.

* **`POST /api/payment/create-session`**
  - **Description**: Creates a payment session with a unique order ID, price breakdown, and vehicle snapshot. Supports `type: "PURCHASE" | "RENTAL"`. For rentals, computes rental daily charges + security deposit + optional insurance. Returns a `checkout_url`.
  - **Payload**: `{ inventoryId: number, type?: "PURCHASE" | "RENTAL", startDate?: string, endDate?: string, includeInsurance?: boolean, userId?: string, customerName?: string, customerEmail?: string }`
  - **Response**:
    ```json
    {
      "session_id": "pay_sess_xxxxxxxx",
      "order_id": "ORDER-XXXXXXXX",
      "checkout_url": "/checkout?session=pay_sess_xxxxxxxx",
      "amount_usd": 785,
      "currency": "USD",
      "type": "RENTAL",
      "expires_at": "ISO8601 timestamp",
      "rental_details": {
        "start_date": "2026-08-10",
        "end_date": "2026-08-13",
        "total_days": 3,
        "daily_rate_usd": 85,
        "rental_fee_usd": 255,
        "security_deposit_usd": 500,
        "insurance_addon_usd": 45,
        "service_fee_usd": 15
      },
      "vehicle": { "brand", "model", "trim_name", "model_year", "vin", "image_url" }
    }
    ```

* **`POST /api/payment/verify`**
  - **Description**: Verifies the session and executes the atomic transaction. For purchases: marks inventory `SOLD` and logs purchase. For rentals: creates active `car_rentals` record with deposit `HELD`.
  - **Payload**: `{ session_id: string, payment_method: "CARD" | "UPI" | "NET_BANKING" | "EMI" }`
  - **Response**:
    ```json
    {
      "success": true,
      "transaction_id": "TXN-XXXXXXXX",
      "certificate_id": "RENT-XXXXXXXX",
      "vin": "...",
      "rental": CarRental
    }
    ```

* **`GET /api/payment/session/[sessionId]`**
  - **Description**: Fetches session metadata (used by hosted `/checkout` page to hydrate on load).

---

### 1.4 Rental Engine & Personal Garage Endpoints
* **`GET /api/rentals`**
  - **Description**: Fetch active and historical rental reservations.
  - **Query Parameters**: `userId?: string`, `dealerView?: boolean`
  - **Response**: `{ rentals: CarRental[] }`

* **`POST /api/rentals/[id]/return`**
  - **Description**: Return a rented vehicle early or on schedule, transition status to `COMPLETED`, release security deposit (`REFUNDED`), and update fleet availability.
  - **Response**: `{ success: true, message: string, deposit_refunded_usd: number }`

* **`GET /api/garage`**
  - **Description**: Retrieves all vehicles owned and active rentals for the authenticated user.
  - **Query Parameters**: `userId?: string`
  - **Response**: `{ purchases: UserPurchase[], rentals: CarRental[] }`

---

### 1.5 Dealer Lot Administration
* **`GET /api/dealer/inventory`**
  - **Description**: Paged inventory list for dealer lot with VIN and stock numbers.
  - **Query Parameters**: `search`, `status`, `page`, `limit`
  - **Response**: `{ items: CarTrim[], total: number, page: number, limit: number }`

* **`POST /api/dealer/inventory`**
  - **Description**: Add new vehicle trim and lot stock unit.
  - **Payload**: `{ brand_id, model_name, trim_name, model_year, body_style, fuel_type, power_hp, drivetrain, price_usd, condition, mileage, exterior_color, interior_color, primary_image_url, dealer_location }`
  - **Response**: `{ success: true, result: { inventory_id, trim_id, stock_number } }`

* **`PATCH /api/dealer/inventory`**
  - **Description**: Update listing price, mileage, or status (`AVAILABLE` / `RESERVED` / `SOLD`).
  - **Payload**: `{ id: number, listing_price_usd?: number, mileage?: number, status?: string }`
  - **Response**: `{ success: true }`

* **`DELETE /api/dealer/inventory`**
  - **Description**: Remove/archive inventory unit.
  - **Query Parameters**: `id=number`
  - **Response**: `{ success: true }`

* **`GET /api/dealer/metrics`**
  - **Description**: Calculates live dealership KPIs: total fleet valuation, revenue, available count, sold count, and brand breakdowns.
  - **Response**: `{ totalInventoryCount, availableCount, soldCount, totalFleetValueUsd, totalRevenueUsd, brandBreakdown, recentSales }`

---

## 2. Model Context Protocol (MCP) Tool Schemas

### 2.1 Brand MCP Server Tools

Brand MCP servers expose standard tools for LLMs (used for autonomous agent direct buy, bypassing checkout UI):

```json
{
  "tools": [
    {
      "name": "search_brand_cars",
      "description": "Search vehicles within the scoped manufacturer catalog",
      "parameters": {
        "type": "object",
        "properties": {
          "max_price_usd": { "type": "number" },
          "fuel_type": { "type": "string" },
          "min_horsepower": { "type": "integer" },
          "body_style": { "type": "string" },
          "only_available": { "type": "boolean" },
          "limit": { "type": "integer" }
        }
      }
    },
    {
      "name": "get_vehicle_specifications",
      "description": "Deep inspection of mechanical and dimensional specifications for a trim",
      "parameters": {
        "type": "object",
        "properties": {
          "trim_id": { "type": "integer" }
        },
        "required": ["trim_id"]
      }
    },
    {
      "name": "buy_brand_vehicle",
      "description": "Atomic 1-Click acquisition of a vehicle for an AI buyer agent (bypasses checkout UI)",
      "parameters": {
        "type": "object",
        "properties": {
          "user_id": { "type": "string" },
          "inventory_id": { "type": "integer" },
          "payment_method": { "type": "string" }
        },
        "required": ["user_id", "inventory_id"]
      }
    },
    {
      "name": "initiate_checkout",
      "description": "Creates a hosted payment session and returns a checkout_url to redirect a human user to the payment page — mirrors how Razorpay order creation works",
      "parameters": {
        "type": "object",
        "properties": {
          "user_id": { "type": "string" },
          "inventory_id": { "type": "integer" },
          "customer_name": { "type": "string" },
          "customer_email": { "type": "string" }
        },
        "required": ["user_id", "inventory_id"]
      },
      "returns": {
        "session_id": "string",
        "order_id": "string",
        "checkout_url": "string (e.g. http://localhost:3000/checkout?session=pay_sess_xxx)",
        "amount_usd": "number",
        "expires_at": "ISO8601 string"
      }
    }
  ]
}
```

### 2.2 Payment MCP Server Tools (`mcp_payment_server.py`)

A standalone payment-focused MCP server that any external app can integrate:

```json
{
  "tools": [
    {
      "name": "create_payment_session",
      "description": "Create a payment session for a vehicle and get a hosted checkout URL",
      "parameters": {
        "type": "object",
        "properties": {
          "inventory_id": { "type": "integer" },
          "user_id": { "type": "string" },
          "customer_name": { "type": "string" },
          "customer_email": { "type": "string" }
        },
        "required": ["inventory_id", "user_id"]
      }
    },
    {
      "name": "get_session_status",
      "description": "Check the status of a payment session (PENDING / COMPLETED / EXPIRED)",
      "parameters": {
        "type": "object",
        "properties": {
          "session_id": { "type": "string" }
        },
        "required": ["session_id"]
      }
    },
    {
      "name": "verify_payment",
      "description": "Verify and complete a payment session (mock: always succeeds). Triggers atomic vehicle purchase.",
      "parameters": {
        "type": "object",
        "properties": {
          "session_id": { "type": "string" },
          "payment_method": { "type": "string", "enum": ["CARD", "UPI", "NET_BANKING", "EMI"] }
        },
        "required": ["session_id", "payment_method"]
      }
    }
  ]
}
```
