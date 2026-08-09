# 📐 System Architecture Specification: Driveo Chat & CarDealer MCP Apps

<!-- version: 1.0.0 -->
<!-- status: APPROVED -->

## 1. High-Level Architecture Overview

```mermaid
flowchart TD
    subgraph Frontend Client ["apps/driveo (React 19 + Vite 6)"]
        UI["Chat Interface (CopilotKit + AG-UI)"]
        Auth["Better-Auth Client Session"]
        KeyStore["LocalStorage API Key Vault"]
        AgentTS["Deep Agents TS Orchestrator"]
        MCPClient["MCP Apps Client Bridge"]
    end

    subgraph CarDealer MCP Apps Server ["apps/cardealer/mcp-app-server (Port 4000)"]
        TS_SDK["@modelcontextprotocol/sdk + FastMCP Server"]
        FormApp["Filter Form MCP App (UI + Tool)"]
        PayApp["Payment Gateway MCP App (UI + Tool)"]
        Mailer["SMTP Notification Engine (Nodemailer)"]
    end

    subgraph Database Layer ["apps/cardealer/car_database.sqlite"]
        SQLite[("car_database.sqlite")]
    end

    subgraph External Email Providers
        SMTP_Dealer["Dealership Inbox (ctrlxharsh@gmail.com)"]
        SMTP_Customer["Customer Inbox"]
    end

    UI --> Auth
    UI --> KeyStore
    UI --> AgentTS
    AgentTS --> MCPClient
    MCPClient -->|HTTP / JSON-RPC Bridge| TS_SDK
    TS_SDK --> FormApp
    TS_SDK --> PayApp
    FormApp --> SQLite
    PayApp --> SQLite
    PayApp --> Mailer
    Mailer -->|SMTP| SMTP_Dealer
    Mailer -->|SMTP| SMTP_Customer
```

---

## 2. Component Architecture

### A. Chat Interface (`apps/driveo`)
- **React 19 + Vite 6**: Fast SPA container with Tailwind CSS design system.
- **CopilotKit + AG-UI**: Render conversational UI streams and handle interactive widgets (`FilterFormWidget`, `PaymentGatewayWidget`, `CarCardWidget`).
- **Deep Agents (TypeScript)**: State graph orchestration for model reasoning, tool call decisions, and context tracking.
- **Better-Auth**: Manages user sign-in state, JWT/session cookies, and protected route access.
- **LocalStorage API Key Vault**: Persists user provider selection (`openai`, `gemini`, `groq`, `openrouter`) and API key strings safely in browser.

### B. CarDealer MCP Apps Server (`apps/cardealer/mcp-app-server`)
- **Official `@modelcontextprotocol/sdk`**: TypeScript MCP server handling JSON-RPC tool declarations and application endpoints on Port 4000.
- **MCP Apps Extension**: Provides interactive HTML/JSON dynamic view payloads to the MCP client host so form inputs and payment UI execute seamlessly.
- **Filter Form App**: Reads car models and inventory from `apps/cardealer/car_database.sqlite` matching user inputs.
- **Payment Gateway App**: Executes transactions (Rent vs Buy), locks vehicle availability in SQLite, and triggers dual SMTP emails.

---

## 3. Data Schemas & Contracts

### A. Filter Form Submission Schema
```typescript
interface FilterFormPayload {
  max_price?: number;
  body_style?: 'SUV' | 'Sedan' | 'Truck' | 'EV' | 'Coupe' | 'Convertible';
  fuel_type?: 'Gasoline' | 'Electric' | 'Hybrid' | 'Diesel';
  min_horsepower?: number;
  brand?: string;
  limit?: number;
}
```

### B. Payment Gateway Submission Schema
```typescript
interface PaymentGatewayPayload {
  inventory_id: number;
  trim_id: string;
  transaction_type: 'RENT' | 'BUY';
  rental_duration_months?: number;
  down_payment_usd?: number;
  purchase_price_usd: number;
  payment_method: 'CREDIT_CARD' | 'ACH_TRANSFER' | 'FINANCING';
  customer_info: {
    name: string;
    email: string;
    phone: string;
    address: string;
  };
}
```

### C. SMTP Email Payload Schema
```typescript
interface TransactionEmailPayload {
  order_id: string;
  customer_name: string;
  customer_email: string;
  dealership_email: string;
  vehicle_name: string;
  transaction_type: 'RENT' | 'BUY';
  total_amount_usd: number;
  timestamp: string;
}
```

---

## 4. Operational Flow & Sequence

1. **Authentication**: User signs in via `Better-Auth` on `Car-Matchmaker-Chat`.
2. **Provider Setup**: User inputs OpenAI or Gemini API key in local settings drawer (saved to `localStorage`).
3. **Chat Initiation**: User asks for car suggestions (e.g. "I want a luxury EV SUV under $70k").
4. **Form MCP App Trigger**: Deep Agents TS agent calls Dealership's `show_filter_form` MCP App tool. CopilotKit/AG-UI renders the filter form widget in chat.
5. **Inventory Search**: User adjusts filters in the form and clicks "Apply Filters". The MCP App returns matching inventory from `car_database.sqlite`.
6. **Model Selection**: Agent presents recommendations using `CarCard` components. User selects desired model and clicks "Proceed to Order / Rent".
7. **Payment MCP App Trigger**: Agent calls Dealership's `open_payment_gateway` MCP App tool. Checkout form renders in chat stream with Rent vs Buy options.
8. **Payment & Email Dispatch**: User completes checkout. `Payment Gateway MCP App` updates SQLite inventory to `SOLD` and calls Nodemailer SMTP service to fire 2 confirmation emails.
