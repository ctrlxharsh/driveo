# Model Context Protocol (MCP) Specification: Brand-Scoped AI Buying Agents & Payment Gateway

## 1. Overview & Objectives

The Model Context Protocol (MCP) specification defines how autonomous AI agents (such as Claude, ChatGPT, Gemini, or custom LLM buying concierges) interface with `cardealer.com`.

Two MCP server types are provided:

1. **Brand-Scoped MCP Servers** (`mcp_brand_server.py --brand [BRAND]`): Search, inspect, and directly buy vehicles within a specific brand, bypassing the checkout UI. Designed for fully autonomous agent purchases.
2. **Payment MCP Server** (`mcp_payment_server.py`): Create hosted payment sessions and get `checkout_url`s — mirroring how Razorpay lets a merchant backend create an order and then hand off to the payment page. Designed for flows where an agent initiates a purchase but a human completes the payment.

---

## 2. System Architecture & Topology

### 2.1 Brand MCP Flow (Fully Autonomous)

```mermaid
sequenceDiagram
    autonumber
    actor Agent as 🤖 AI Buying Agent (Claude / Gemini)
    participant MCP as ⚡ Brand MCP Server (e.g. BMW MCP)
    participant DB as 🗄️ Unified SQLite Database
    participant Garage as 🛡️ Customer Personal Garage

    Agent->>MCP: search_brand_cars(max_price=70000, fuel_type="Electric")
    MCP->>DB: Query car_trims JOIN powertrains WHERE brand='BMW' AND status='AVAILABLE'
    DB-->>MCP: Return matching BMW EV trims
    MCP-->>Agent: JSON Vehicle List with Trim IDs & Stock Numbers

    Agent->>MCP: get_vehicle_specifications(trim_id=289)
    MCP->>DB: Query full mechanical, dimensional & AI persona scores
    DB-->>MCP: Return complete spec matrix
    MCP-->>Agent: JSON Specifications & Lifestyle Scores

    Agent->>MCP: buy_brand_vehicle(user_id="ai_agent_007", inventory_id=289)
    MCP->>DB: BEGIN TRANSACTION -> UPDATE status='SOLD' -> INSERT INTO user_purchases
    DB-->>MCP: Commit transaction & return lastrowid
    MCP-->>Garage: Issue Digital Certificate (CERT-MCP-X)
    MCP-->>Agent: Confirmation JSON with VIN & Certificate ID
```

### 2.2 Payment MCP Flow (Agent Creates Session, Human Pays)

```mermaid
sequenceDiagram
    autonumber
    actor Agent as 🤖 AI Agent / External App
    participant PayMCP as 💳 Payment MCP Server
    participant API as 🌐 Next.js Payment API
    participant Browser as 🧑 Human User's Browser
    participant DB as 🗄️ SQLite Database

    Agent->>PayMCP: create_payment_session(inventory_id=289, user_id="sarah_chen")
    PayMCP->>API: POST /api/payment/create-session
    API-->>PayMCP: { session_id, checkout_url, order_id, amount_usd }
    PayMCP-->>Agent: Return checkout_url + session_id

    Agent->>Browser: Open checkout_url (redirect / open tab)
    Browser->>API: GET /api/payment/session/[sessionId]
    API-->>Browser: Session metadata + vehicle snapshot

    Browser->>Browser: User completes checkout (Card/UPI/NB/EMI + OTP)
    Browser->>API: POST /api/payment/verify { session_id, payment_method }
    API->>DB: BEGIN TRANSACTION -> SOLD -> user_purchases INSERT
    DB-->>API: Commit
    API-->>Browser: { transaction_id, certificate_id, vin }
    Browser->>Browser: Show success + confetti

    Agent->>PayMCP: get_session_status(session_id)
    PayMCP->>API: GET /api/payment/session/[sessionId]
    API-->>PayMCP: { status: "COMPLETED", transaction_id }
    PayMCP-->>Agent: Purchase confirmed
```

---

## 3. Brand Scoping Constraints

Every query executed by a brand MCP tool is strictly scoped using parameterized SQL filters:

$$\text{WHERE } \text{LOWER}(\text{brands.name}) = \text{LOWER}(\text{TargetBrand})$$

This guarantees that:
- A `bmw_mcp` instance can never return or mutate inventory belonging to Tesla, Ford, or Toyota.
- Autonomous AI agents operate within explicit brand authority boundaries.

---

## 4. MCP Tools & Parameter Specifications

### 4.1 Brand MCP Tools (`mcp_brand_server.py`)

#### `search_brand_cars`
* **Description**: Search available lot units and catalog trims for the target brand filtered by budget, powertrain, horsepower, and body class.
* **Parameters**:
  - `max_price_usd` (number, optional): Maximum listing price benchmark in USD.
  - `min_price_usd` (number, optional): Minimum listing price benchmark in USD.
  - `fuel_type` (string, optional): Powertrain type (`Gasoline`, `Electric`, `Hybrid`, `Plug-in Hybrid`, `Diesel`).
  - `min_horsepower` (integer, optional): Minimum engine output in HP.
  - `body_style` (string, optional): Body class (`Sedan`, `SUV`, `Hatchback`, `Pickup Truck`, `Coupe`).
  - `only_available` (boolean, default: `true`): Exclude vehicles already marked as `SOLD` or `RESERVED`.
  - `limit` (integer, default: `5`): Maximum result count.
* **Returns**: Array of brand vehicle objects with `trim_id`, `inventory_id`, `vin`, `stock_number`, `price_usd`, `power_hp`, `primary_image_url`.

#### `get_vehicle_specifications`
* **Description**: Retrieve deep mechanical, dimensional, fuel efficiency, and AI persona evaluation scores for a specific trim.
* **Parameters**:
  - `trim_id` (integer, required): Master car trim ID.
* **Returns**: Object containing engine displacement, torque (Nm), 0-60 acceleration, length/width (mm), boot cargo capacity (Liters), curb weight (kg), standard features, and AI lifestyle persona scores.

#### `buy_brand_vehicle`
* **Description**: Autonomous 1-Click purchase action for AI agents. Atomically updates inventory status to `SOLD` and logs ownership title in `user_purchases`. **Bypasses the checkout UI** — intended for fully autonomous agent use only.
* **Parameters**:
  - `user_id` (string, required): Customer or agent identifier.
  - `inventory_id` (integer, required): Stock unit inventory ID.
  - `payment_method` (string, optional, default: `"MCP_AI_AGENT_AUTONOMOUS_BUY"`): Payment settlement tag.
* **Returns**: `{ success, certificate_id, vin, price_usd, owner, message }`

#### `initiate_checkout`
* **Description**: Creates a hosted payment session and returns a `checkout_url`. The agent hands this URL to a human user who completes the payment in the browser — mirrors Razorpay's order creation → checkout redirect pattern.
* **Parameters**:
  - `user_id` (string, required): Customer identifier.
  - `inventory_id` (integer, required): Stock unit inventory ID.
  - `customer_name` (string, optional): Pre-fill customer name on checkout page.
  - `customer_email` (string, optional): Pre-fill customer email on checkout page.
* **Returns**: `{ session_id, order_id, checkout_url, amount_usd, currency, expires_at, vehicle }`

### 4.2 Payment MCP Tools (`mcp_payment_server.py`)

A standalone payment-focused MCP server, brand-agnostic, callable by any external application:

#### `create_payment_session`
* **Description**: Create a payment session for any inventory unit and receive a hosted checkout URL.
* **Parameters**: `inventory_id` (integer, required), `user_id` (string, required), `customer_name` (string, optional), `customer_email` (string, optional).
* **Returns**: `{ session_id, order_id, checkout_url, amount_usd, currency, expires_at, vehicle }`

#### `get_session_status`
* **Description**: Poll the status of a payment session.
* **Parameters**: `session_id` (string, required).
* **Returns**: `{ status: "PENDING" | "COMPLETED" | "EXPIRED", session_id, order_id, amount_usd, vehicle, transaction_id? }`

#### `verify_payment`
* **Description**: Programmatically complete a payment session (mock — always succeeds). Executes the atomic vehicle purchase.
* **Parameters**: `session_id` (string, required), `payment_method` (enum: `CARD | UPI | NET_BANKING | EMI`, required).
* **Returns**: `{ success, transaction_id, certificate_id, vin, purchase }`

---

## 5. Security, Validation & Atomic Guarantees

1. **Atomic SQLite Transactions**: All purchase operations (`buy_brand_vehicle`, `verify_payment`) execute inside `BEGIN TRANSACTION` and `COMMIT` blocks. Concurrent conflicts result in rollback and error.
2. **VIN Integrity**: Every purchase logs the exact VIN and stock number on the digital title certificate.
3. **No Phantom Stocks**: Vehicles without fixed pricing are barred from acquisition.
4. **Session Expiry**: Payment sessions expire after 30 minutes. Expired sessions return a `410 Gone` status and cannot be completed.
5. **Dual Purchase Mode**: Agents can choose autonomous buy (`buy_brand_vehicle`) OR human-assisted checkout (`initiate_checkout`). The former skips the UI entirely; the latter hands off to the browser.

---

## 6. Running the MCP Servers

```bash
# Brand-scoped server (direct buy + initiate_checkout)
python3 mcp_brand_server.py --brand BMW
python3 mcp_brand_server.py --brand Tesla

# Standalone payment gateway server (any brand)
python3 mcp_payment_server.py

# Override API base URL (defaults to http://localhost:3000)
python3 mcp_payment_server.py --api-url http://staging.cardealer.com
```
