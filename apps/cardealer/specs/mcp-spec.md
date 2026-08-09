# Complete Specification: Brand-Scoped & Payment Gateway MCP Servers

## 1. Overview

This specification details the tools, inputs, output schemas, and workflow contracts for the `cardealer.com` MCP platform.

The system consists of three complementary MCP server implementations:
- **Brand MCP Server (`mcp_brand_server.py` / `apps/cardealer/mcp_servers/brand_server.py`)**: Handles brand catalog search via form entries, deep database traversal, vehicle buying, and vehicle renting with Better-Auth verification.
- **Payment Gateway MCP Server (`mcp_payment_server.py` / `apps/cardealer/mcp_servers/payment_server.py`)**: Handles checkout session creation for buying and renting, payment link generation, session status polling, and payment verification.
- **Node/TS FastMCP App Server (`apps/cardealer/mcp-app-server/`)**: Runs on Port 4000 serving interactive dynamic form and payment UI widgets (`dealership_filter_form`, `dealership_payment_gateway`) and Nodemailer SMTP transactional notifications.

---

## 2. Authentication Protocol (Better-Auth)

Every MCP tool requires a `session_token` parameter.

### Verification Logic
```python
def verify_better_auth_session(conn: sqlite3.Connection, session_token: str) -> Optional[Dict[str, Any]]:
    query = """
        SELECT s.id AS session_id, s.userId AS user_id, s.expiresAt, u.name, u.email, u.role
        FROM session s
        JOIN user u ON s.userId = u.id
        WHERE s.token = ? AND s.expiresAt > ?
    """
    cursor = conn.cursor()
    cursor.execute(query, (session_token, int(time.time() * 1000)))
    row = cursor.fetchone()
    return dict(row) if row else None
```

---

## 3. Brand MCP Server Specification (`BrandMcpServer`)

### Parameter Scoping
Initialization flag `--brand [BRAND_NAME]` locks the server context. All SQL queries append `LOWER(b.name) = LOWER(?)`.

---

### Tool 1: `search_brand_cars`
Search brand inventory with form-style inputs.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `min_price_usd` (number, optional): Minimum purchase listing price.
  - `max_price_usd` (number, optional): Maximum purchase listing price.
  - `max_rental_daily_rate_usd` (number, optional): Maximum daily rental rate.
  - `is_rentable_only` (boolean, optional): Restrict to rentable vehicles.
  - `fuel_type` (string, optional): `Gasoline` | `Electric` | `Hybrid` | `Plug-in Hybrid` | `Diesel`.
  - `body_style` (string, optional): `Sedan` | `SUV` | `Coupe` | `Pickup Truck` | `Hatchback`.
  - `category_slug` (string, optional): Filter by marketplace category (e.g. `electric`, `suvs`, `luxury`, `performance`).
  - `min_horsepower` (integer, optional): Minimum engine output in HP.
  - `min_seating` (integer, optional): Minimum seating capacity.
  - `limit` (integer, default `10`): Max records to return.

- **Output**: Array of matching vehicle objects including `inventory_id`, `trim_id`, `vin`, `model`, `trim_name`, `model_year`, `listing_price_usd`, `rental_daily_rate_usd`, `security_deposit_usd`, `is_rentable`, `fuel_type`, `power_hp`, `primary_image_url`.

---

### Tool 2: `traverse_database_catalog`
Broad structural discovery tool allowing agents to traverse brands, categories, model lineups, and stock availability.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `target` (enum, **required**): `brands` | `models` | `categories` | `inventory_summary`.

- **Output**: Detailed catalog index or breakdown metadata.

---

### Tool 3: `get_vehicle_specifications`
Deep mechanical, dimensional, feature, and AI persona evaluation score retrieval.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `trim_id` (integer, **required**): Master car trim ID.

- **Output**: Engine size, torque (Nm), 0-60 mph acceleration, dimensions (mm), cargo space (L), curb weight (kg), AI lifestyle scores (practicality, performance, luxury), standard equipment list.

---

### Tool 4: `check_rental_availability`
Inspect availability calendar and total rental price calculation for target inventory over date ranges.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `inventory_id` (integer, **required**): Vehicle inventory ID.
  - `start_date` (string, **required**): `YYYY-MM-DD`.
  - `end_date` (string, **required**): `YYYY-MM-DD`.
  - `include_insurance` (boolean, default `true`): Include $15/day full coverage insurance.

- **Output**: `{ available: bool, total_days: int, daily_rate_usd: float, rental_subtotal: float, security_deposit: float, insurance_cost: float, total_payable_usd: float }`.

---

### Tool 5: `buy_brand_vehicle`
Direct autonomous purchase execution for authorized agents.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `inventory_id` (integer, **required**): Target vehicle inventory ID.
  - `payment_method` (string, default `"MCP_AUTONOMOUS_PAYMENT"`).

- **Output**: `{ success: true, certificate_id: "CERT-MCP-...", vin: "...", purchase_price_usd: 54000, owner_email: "...", owner_name: "..." }`.

---

### Tool 6: `rent_brand_vehicle`
Direct autonomous rental booking execution for authorized agents.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `inventory_id` (integer, **required**): Target vehicle inventory ID.
  - `start_date` (string, **required**): `YYYY-MM-DD`.
  - `end_date` (string, **required**): `YYYY-MM-DD`.
  - `include_insurance` (boolean, default `true`).
  - `payment_method` (string, default `"MCP_AUTONOMOUS_RENTAL"`).

- **Output**: `{ success: true, rental_code: "RNT-MCP-...", inventory_id: 1, start_date: "...", end_date: "...", total_paid_usd: 850, deposit_status: "HELD" }`.

---

### Tool 7: `initiate_brand_checkout`
Generates a hosted payment gateway checkout session for human-in-the-loop completion.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `inventory_id` (integer, **required**): Vehicle inventory ID.
  - `type` (enum, default `"PURCHASE"`): `"PURCHASE"` | `"RENTAL"`.
  - `start_date` (string, optional): Required if `type == "RENTAL"`.
  - `end_date` (string, optional): Required if `type == "RENTAL"`.
  - `include_insurance` (boolean, optional).

- **Output**: `{ session_id: "pay_sess_...", checkout_url: "http://localhost:3000/checkout?session=...", amount_usd: 54000, expires_at: "..." }`.

---

## 4. Payment Gateway MCP Server Specification (`PaymentMcpServer`)

Brand-agnostic payment gateway server callable by any authorized agent.

---

### Tool 1: `create_payment_session`
Create a hosted checkout session for either purchasing or renting any vehicle across brands.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `inventory_id` (integer, **required**): Vehicle inventory ID.
  - `type` (enum, default `"PURCHASE"`): `"PURCHASE"` | `"RENTAL"`.
  - `start_date` (string, optional): Required for rentals (`YYYY-MM-DD`).
  - `end_date` (string, optional): Required for rentals (`YYYY-MM-DD`).
  - `include_insurance` (boolean, default `true`).

- **Output**: `{ session_id, order_id, checkout_url, amount_usd, currency, expires_at, vehicle }`.

---

### Tool 2: `get_session_status`
Poll status of a created payment session.

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `session_id` (string, **required**): Payment session ID.

- **Output**: `{ status: "PENDING" | "COMPLETED" | "EXPIRED", session_id, order_id, amount_usd, vehicle, transaction_id?, certificate_id?, rental_code? }`.

---

### Tool 3: `verify_payment`
Programmatically verify and complete a payment session (mock settlement).

- **Inputs**:
  - `session_token` (string, **required**): Better-Auth session token.
  - `session_id` (string, **required**): Payment session ID.
  - `payment_method` (enum, default `"CARD"`): `"CARD"` | `"UPI"` | `"NET_BANKING"` | `"EMI"`.

- **Output**: `{ success: true, transaction_id: "TXN-...", certificate_id?: "...", rental_code?: "...", vin: "..." }`.

---

## 5. End-to-End Workflow Diagram

```mermaid
flowchart TD
    subgraph AI Agent
        Agent["🤖 Autonomous AI Agent"]
    end

    subgraph Better-Auth Security
        AuthToken["🔑 Better-Auth Token Validation"]
    end

    subgraph Brand MCP Server
        Search["search_brand_cars (Form Filters)"]
        Traverse["traverse_database_catalog"]
        Specs["get_vehicle_specifications"]
        CheckRental["check_rental_availability"]
        AutoBuy["buy_brand_vehicle"]
        AutoRent["rent_brand_vehicle"]
        HandOff["initiate_brand_checkout"]
    end

    subgraph Payment Gateway MCP
        PaySess["create_payment_session"]
        PollStatus["get_session_status"]
        VerifyPay["verify_payment"]
    end

    Agent -->|Provide Token| AuthToken
    AuthToken -->|Authorized| Search
    AuthToken -->|Authorized| Traverse
    AuthToken -->|Authorized| Specs
    AuthToken -->|Authorized| CheckRental
    
    Search --> Choice{Buy or Rent?}
    Choice -->|Direct Autonomous Buy| AutoBuy
    Choice -->|Direct Autonomous Rent| AutoRent
    Choice -->|Human Checkout Hand-Off| HandOff
    
    HandOff --> PaySess
    PaySess --> PollStatus
    PaySess --> VerifyPay
```
