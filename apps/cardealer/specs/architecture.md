# System Architecture Specification: cardealer.com

## 1. Architectural Topology

The system uses a decoupled, three-tier architecture connecting Next.js 15, native `node:sqlite`, and brand-scoped + payment-scoped Model Context Protocol (MCP) servers:

```mermaid
flowchart TD
    subgraph Client Tier
        UserBrowser["🌐 Web Browser (Desktop / Mobile)"]
        AIAgent["🤖 Autonomous AI Agent (Claude / Gemini)"]
        ExternalApp["📱 External App / Integration"]
    end

    subgraph Presentation & Application Tier [Next.js 15 App Router]
        Pages["App Router Pages (/, /inventory, /inventory/:id, /compare, /garage, /dealer, /checkout)"]
        API["REST API Route Handlers (/api/cars, /api/payment/*, /api/purchase, /api/garage, /api/dealer)"]
        Contexts["Client State (AuthContext, CompareContext)"]
        PaymentSessions["In-Memory Payment Sessions (Map<sessionId, Session>)"]
    end

    subgraph Service Abstraction Tier [TypeScript Services]
        CatalogService["CatalogService (Faceted Query & AI Persona)"]
        InventoryService["InventoryService (Dealer Lot CRUD & Metrics)"]
        PurchaseService["PurchaseService (Atomic Buy & Garage)"]
        AuthService["Auth & Session Manager"]
    end

    subgraph Autonomous MCP Tier
        BrandMCP["BrandMcpServer (mcp_brand_server.py)"]
        PaymentMCP["PaymentMcpServer (mcp_payment_server.py)"]
    end

    subgraph Data Tier [SQLite Engine]
        DB[("🗄️ car_database.sqlite (WAL Mode)")]
    end

    UserBrowser --> Pages
    Pages --> API
    API --> PaymentSessions
    API --> ServiceAbstractionTier
    BrandMCP --> DB
    BrandMCP --> API
    PaymentMCP --> API
    ExternalApp --> PaymentMCP
    AIAgent --> BrandMCP
    AIAgent --> PaymentMCP
    CatalogService --> DB
    InventoryService --> DB
    PurchaseService --> DB
    AuthService --> DB
```

---

## 2. Decoupled Service Architecture

To ensure brand-scoped MCP servers can be mounted with zero application code duplication, business logic is centralized in `/src/lib/services/`:

1. **`CatalogService` (`src/lib/services/catalog.service.ts`)**:
   - `getBrands()`: Returns all 6 automotive makes with available car counts.
   - `getCars(filters)`: Executes dynamic multi-condition parametric queries.
   - `getCarById(id)`: Returns full specs (Powertrain, Dimensions, Pricing, Features, AI Persona).
   - `getPersonaRecommendations(persona, maxPrice)`: Evaluates lifestyle tags and rankings.
   - `compareCars(trimIds)`: Side-by-side spec projection for up to 4 trims.

2. **`InventoryService` (`src/lib/services/inventory.service.ts`)**:
   - `getDealerInventory(search, status, page)`: Paged lot inventory.
   - `getDealerMetrics()`: Real-time aggregated fleet valuation and sales revenue calculations.
   - `updateInventoryItem(id, updates)`: Updates prices, mileage, and stock availability.
   - `addNewVehicle(data)`: Relational insertion across `models`, `car_trims`, `powertrains`, `pricing`, and `dealer_inventory`.
   - `deleteInventoryItem(id)`: Removes inventory unit from the showroom.

3. **`PurchaseService` (`src/lib/services/purchase.service.ts`)**:
   - `buyVehicle(userId, inventoryId, paymentMethod)`: Atomic transaction locking vehicle to `SOLD` and recording ownership title in `user_purchases`.
   - `getUserGarage(userId)`: Returns all acquired vehicles and digital title certificates.

---

## 3. Payment Session Architecture

Payment sessions are managed as an in-memory singleton (`Map<string, PaymentSession>`) within the Next.js process. Sessions expire after 30 minutes.

```
PaymentSession {
  session_id:    string       // "pay_sess_xxxxxxxx"
  order_id:      string       // "ORDER-XXXXXXXX"
  inventory_id:  number
  user_id:       string
  amount_usd:    number
  currency:      "USD"
  status:        "PENDING" | "COMPLETED" | "EXPIRED"
  created_at:    ISO8601
  expires_at:    ISO8601      // +30 minutes from created_at
  customer_name: string?
  customer_email: string?
  vehicle:       CarTrim snapshot
  transaction_id: string?     // set on COMPLETED
  certificate_id: string?     // set on COMPLETED
}
```

**Why in-memory?** This is a mock payment gateway. No real money moves. Persisting sessions to SQLite adds complexity with no value for the demo.

---

## 4. Checkout UI Architecture

The checkout flow is a client-side state machine with 4 steps:

```
STEP 1: ORDER_SUMMARY
  → Shows: vehicle card, price breakdown (base + taxes + delivery + doc fee)
  → CTA: "Proceed to Payment"

STEP 2: PAYMENT_METHOD
  → Tabs: Card | UPI | Net Banking | EMI
  → Card: card number (masked), expiry MM/YY, CVV
  → UPI: UPI ID input + mock QR code
  → Net Banking: bank selector dropdown
  → EMI: tenure picker (6/12/18/24 mo) + monthly amount calculator
  → CTA: "Pay $XX,XXX"

STEP 3: OTP_VERIFICATION
  → Animated "Connecting to bank..." (1s delay)
  → 6-digit OTP input (demo auto-fills "123456")
  → CTA: "Verify & Complete Payment"

STEP 4: SUCCESS
  → Confetti blast
  → Transaction ID (TXN-XXXXXXXX), Certificate ID (CERT-XXXX), VIN
  → CTA: "View in My Garage"
```

The same state machine is rendered in two contexts:
- **`CheckoutModal`** (`src/components/inventory/BuyModal.tsx`): Modal overlay on the inventory/car page.
- **`/checkout?session={id}`** (`src/app/checkout/page.tsx`): Hosted full-page checkout for MCP/external app flows.

---

## 5. Dual MCP Server Architecture

The platform features two complementary MCP server layers:

### A. Python Autonomous MCP Servers (`apps/cardealer/mcp_servers/` & `mcp_brand_server.py`)
- **Brand MCP Server (`mcp_brand_server.py --brand [BRAND]`)**: Instantiates brand-isolated tools over StdIO/HTTP for autonomous agents (BMW, Tesla, Ford, Toyota, Chevrolet, Tata).
- **Payment MCP Server (`mcp_payment_server.py`)**: Brand-agnostic gateway server calling Next.js APIs to create checkout sessions and verify payments.

### B. Node/TypeScript FastMCP App Server (`apps/cardealer/mcp-app-server`)
- **Port 4000 Service**: Standalone TypeScript MCP server built with `@modelcontextprotocol/sdk` and FastMCP patterns.
- **Embedded In-Chat Apps**: Serves dynamic UI widgets (`dealership_filter_form`, `dealership_payment_gateway`) consumed by `apps/driveo`.
- **Integrated Email Engine**: Fires Nodemailer SMTP confirmation emails upon transaction settlement.

---

## 6. Performance & Reliability Standards
- **WAL (Write-Ahead Logging)** enabled on SQLite (`apps/cardealer/car_database.sqlite`) for concurrent read/write throughput.
- **Foreign Key Enforcement**: Relational integrity maintained across `brands`, `models`, `trims`, `inventory`, and `user_purchases`.
- **Zero-GYP Dependencies**: Built using native `node:sqlite` in Node.js for lightning-fast synchronous queries.
- **Session Isolation**: Payment sessions are keyed by cryptographically random IDs (`pay_sess_` + 8 hex chars).
