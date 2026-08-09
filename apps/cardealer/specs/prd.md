# Product Requirements Document (PRD): cardealer.com

## 1. Executive Overview
`cardealer.com` is a high-performance, unified global automotive marketplace built on a normalized SQLite database of **3,301+ vehicle trims** across 6 premier global manufacturers (**BMW, Tesla, Ford, Toyota, Chevrolet, and Tata**).

The platform serves two primary human user roles and one autonomous agent role:
1. **Verified Dealership Principals & Staff**: Fleet management, lot inventory CRUD, dynamic pricing adjustments, status controls (`AVAILABLE` $\longleftrightarrow$ `SOLD`), and real-time revenue analytics.
2. **Vehicle Buyers / Customers**: Parametric vehicle search, multi-faceted filtering, side-by-side spec comparison matrices, AI lifestyle persona discovery, and a full multi-step payment checkout.
3. **Autonomous AI Agents (via MCP)**: Programmatic vehicle traversal, specs inspection, payment session creation, and checkout via brand-scoped and payment-scoped Model Context Protocol tools (see [`specs/mcp.md`](file:///Users/harsh/Code/amulate/apps/cardealer/specs/mcp.md)).

---

## 2. User Personas & Roles

### Persona A: The Dealership Principal (Alex Vance)
- **Role**: `dealer`
- **Objective**: Maximize showroom turnover, manage inventory listings, track gross sales revenue, and adjust lot prices in real time.
- **Key Workflows**:
  - Access Dealer Command Center (`/dealer`).
  - View live KPIs: Total Active Fleet Value ($), Gross Revenue ($), Showroom Stock vs. Sold Units.
  - Publish new vehicle trims with allocated stock numbers and VINs.
  - Inline update vehicle listing prices, mileage, and availability status.
  - Delete / archive obsolete or decommissioned lot units.

### Persona B: The Vehicle Buyer (Sarah Chen)
- **Role**: `user`
- **Objective**: Discover the ideal vehicle matching budget, family practicality, performance, or eco efficiency, and acquire it through a realistic checkout experience.
- **Key Workflows**:
  - Browse complete vehicle catalog with multi-dimensional filters (`/inventory`).
  - Compare up to 4 vehicles simultaneously across horsepower, 0-60, MPG, and boot capacity (`/compare`).
  - Explore AI-curated personas (Family Friendly, Track Performance, Daily Commuter, Luxury Executive).
  - Execute a **full multi-step Checkout** (Order Summary → Payment Method → OTP Verification → Digital Certificate).
  - Manage and review acquired vehicles in **My Garage** (`/garage`).

### Persona C: The Autonomous AI Agent (Claude / ChatGPT / Gemini)
- **Role**: `mcp_agent`
- **Objective**: Autonomously search catalog specs, initiate payment sessions, and obtain hosted checkout URLs on behalf of enterprise buyers or fleet managers using standard MCP tools.
- **Key Workflows**:
  - Connect to brand-scoped MCP servers (`python3 mcp_brand_server.py --brand BMW`).
  - Execute `search_brand_cars`, `get_vehicle_specifications`, and `buy_brand_vehicle` (direct agent buy).
  - Or: Connect to payment MCP server (`python3 mcp_payment_server.py`).
  - Execute `create_payment_session` → receive `checkout_url` → redirect human user to hosted checkout page.

---

## 3. Core Functional Requirements

### 3.1 Authentication & Fast Role Switching
- SQLite-persisted user sessions and accounts.
- Pre-seeded zero-friction **1-Click Demo Logins** for testing both roles immediately:
  - *Alex Vance* (`ctrlxharsh@gmail.com`) $\rightarrow$ Dealer Mode
  - *Sarah Chen* (`harsh.awasthik@gmail.com`) $\rightarrow$ Buyer Mode
- Standard custom registration & sign-in modal for new drivers and dealership staff.

### 3.2 Vehicle Catalog & Search
- Faceted multi-parameter filtering: Brand, Model, Body Style, Fuel Type (Gasoline, Electric, Hybrid, PHEV, Diesel), Min Horsepower, Max Budget slider, Drivetrain, Condition, and Keyword search.
- Dual view modes: High-density Grid View and Detailed List View.
- Persistent compare tray allowing side-by-side spec analysis.

### 3.3 Multi-Step Checkout, Rentals & Personal Garage
- **Purchase Mode**: Order Summary → Payment Method → OTP Verification → Digital Certificate (`CERT-XXXX`). Showroom inventory transitions to `SOLD`, logged in `user_purchases`.
- **Rental Provision Mode**:
  - Flexible Date Selector (Start Date $\rightarrow$ End Date).
  - Itemized Pricing Breakdown: Daily Rate ($/day) $\times$ Duration (days) + Refundable Security Deposit ($500) + Optional Protection ($15/day) + Processing Fee (1.5%).
  - Payment Verification creates an active rental record in `car_rentals` (`RENT-XXXXXX`) with deposit status `HELD`.
- Acquired and rented vehicles immediately appear in the customer's **Personal Garage** (`/garage`):
  - **Purchased Vehicles**: Digital Ownership Title (`CERT-XXXX`), vehicle specs, market valuation.
  - **Active Rentals**: Digital Rental Pass (`RENT-XXXXXX`), return date countdown, digital barcode, and "Return Vehicle & Release Security Deposit" action.

### 3.4 Payment Session API (Razorpay-style Gateway)
- `POST /api/payment/create-session`: Creates a payment session supporting both `PURCHASE` and `RENTAL` types. Returns `session_id` and `checkout_url`.
- `POST /api/payment/verify`: Validates session token and completes the transaction (purchase or rental reservation).
- `GET /api/payment/session/[sessionId]`: Returns session metadata for the hosted checkout page.

### 3.5 Hosted Checkout Page (`/checkout`)
- Full-page checkout route: `/checkout?session={sessionId}`.
- Reads session from API and renders itemized checkout UI for purchase or rental (with refundable security deposit breakdown).

### 3.6 Dealer Command Center
- Live analytics cards for sales revenue, rental income, and active fleet valuation.
- Inventory search table with `is_rentable` toggle and rental daily rate ($/day) inline editing.
- Active Rentals Fleet manager: view active rental bookings, pending returns, and released deposits.

---

## 4. Success Metrics
- **0 Type Errors**: Strict TypeScript compliance across App Router routes.
- **Sub-10ms Query Latency**: Indexed SQLite queries with WAL mode.
- **Zero-Friction Role Switching**: Instant 1-click toggling between Dealer and Buyer modes.
- **Full MCP Parity**: Independent Python/Node MCP servers interacting with the exact same database.
- **Checkout Realism**: The payment flow must feel indistinguishable from a real Razorpay/Stripe integration at the UI level.
