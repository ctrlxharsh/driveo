# MCP System Constitution for Autonomous Car Rental & Dealership Platform

## 1. Executive Summary & Purpose

This Constitution governs the architecture, security guarantees, data access controls, and operational protocols for all Model Context Protocol (MCP) servers operating within the `cardealer.com` platform.

The system provides production-grade MCP server capabilities across two environments designed for autonomous AI agents and conversational web interfaces:

1. **Brand-Scoped & Payment Python MCP Servers (`mcp_brand_server.py`, `mcp_payment_server.py`)**: Python servers providing brand isolation (BMW, Tesla, Ford, Toyota, Chevrolet, Tata) over stdio and REST payment gateway integration.
2. **Node/TypeScript FastMCP App Server (`apps/cardealer/mcp-app-server`)**: TypeScript MCP server operating on Port 4000 exposing interactive embedded HTML/JSON UI widgets (`dealership_filter_form`, `dealership_payment_gateway`) and SMTP notification services for conversational clients like Driveo.

---

## 2. Core Operational & Architectural Principles

### Principle I: Mandatory Better-Auth Token Verification
- **No Unauthenticated Execution**: Every MCP tool call MUST require a valid `session_token` issued by `Better-Auth` (stored in the SQLite `session` / `user` database).
- **Identity Integrity**: All actions (buying, renting, initiating checkout) resolve the buyer/renter identity (`user_id`, `email`, `role`) directly from the validated `session_token`. Parameter spoofing of `user_id` is strictly rejected.

### Principle II: Brand Scoping & Data Isolation
- **Strict Brand Boundaries**: A Brand MCP initialized for `--brand BMW` MUST enforce SQL-level parameter filtering (`WHERE LOWER(brands.name) = LOWER('BMW')`).
- **No Cross-Brand Leakage**: An agent attached to the BMW MCP server cannot query, inspect, modify, or lock inventory belonging to another brand.

### Principle III: Full Database Traversal Capability
- **Zero Blind Spots**: Agents must be capable of discovering brands, models, trims, inventory units, categories, mechanical powertrains, dimensions, fuel efficiency, AI persona scores, and rental availability calendars strictly through MCP tools.
- **Form Entry Support**: Search tools must accept flexible form-style inputs (price range, rental daily rate, powertrain, seating capacity, body style, horsepower, rental date range, category slug) to mimic human search forms.

### Principle IV: Dual Transaction Pathways (Autonomous & Gateway Hand-Off)
- **Autonomous Path**: AI agents with full delegated purchasing/renting authority can execute atomic transactions directly using `buy_brand_vehicle` or `rent_brand_vehicle`.
- **Gateway Hand-Off Path**: AI agents operating on behalf of a human user can call `initiate_checkout` or `create_payment_session` to generate a hosted `checkout_url` (Razorpay/Stripe pattern), allowing human verification & payment execution on the web UI.

### Principle V: Atomic Database Transactions & Concurrency Safety
- **No Double-Booking / Double-Selling**: Inventory state changes (`status = 'SOLD'` or `status = 'RENTED'`) and database logs (`user_purchases`, `car_rentals`) MUST execute within explicit SQLite `BEGIN TRANSACTION ... COMMIT` blocks.
- **Automatic Rollback**: Any failure during state transition triggers an immediate transaction rollback to preserve system consistency.

---

## 3. Better-Auth Integration Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Agent as 🤖 AI Agent (Claude / Gemini)
    participant MCP as ⚡ MCP Server (Brand / Gateway)
    participant Auth as 🛡️ Better-Auth Session Validator
    participant DB as 🗄️ car_database.sqlite

    Agent->>MCP: Call tool(session_token="sess_abc123", ...)
    MCP->>Auth: Validate session_token against session table
    Auth->>DB: SELECT s.*, u.id, u.email, u.role FROM session s JOIN user u ON s.userId = u.id WHERE token = ? AND expiresAt > NOW
    alt Invalid or Expired Token
        DB-->>Auth: null
        Auth-->>MCP: Authentication Failed
        MCP-->>Agent: Error: 401 Unauthorized - Invalid or expired Better-Auth token
    else Valid Token
        DB-->>Auth: User Session Object (id, email, name, role)
        Auth-->>MCP: Session Verified
        MCP->>DB: Execute Authorized MCP Action
        DB-->>MCP: Action Result
        MCP-->>Agent: Structured Tool Response
    end
```

---

## 4. Non-Negotiable Quality Standards

1. **Protocol Compliance**: Must strictly adhere to Model Context Protocol standard specifications (JSON-RPC over stdio and SSE transport via official `mcp` SDK).
2. **Error Clarity**: Return clear, descriptive JSON errors with standardized status codes (`401 Unauthorized`, `404 Not Found`, `409 Conflict`, `422 Invalid Input`).
3. **Production Readiness**: Code must feature robust input validation, type annotations, auto-generated tool documentation schemas, graceful error handling, and end-to-end integration test suites.
