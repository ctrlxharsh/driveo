# In-Chat Embedded MCP Apps Specification
# AI Car Matchmaker & Autonomous Buying Engine

## 1. Architectural Definition

An **In-Chat MCP App** is an isolated, interactive user interface component rendered *directly within a message turn* of the conversational interface. Rather than directing the user to an external checkout page or a complex modal, the MCP App allows users to tune parameters or complete financial transactions inside the chat stream.

```mermaid
flowchart LR
    subgraph Chat Stream Message
        A2UI_Header["🤖 Agent Message & Reasoning"]
        
        subgraph Embedded MCP App Sandboxed Surface
            FormApp["📝 Preference Form MCP App (Sliders & Pills)"]
            PayApp["💳 Mock Payment Gateway MCP App (1-Click Checkout)"]
        end
        
        A2UI_Header --> FormApp
        A2UI_Header --> PayApp
    end
    
    FormApp -->|A2UI Event| Agent["LangGraph Deep Agent"]
    PayApp -->|MCP Action| FastMCP["Dealership FastMCP Tools"]
    FastMCP -->|Atomic SQL Update| DB[("car_database.sqlite")]
    FastMCP -->|Title Certificate| PayApp
```

---

## 2. In-Chat Preference Form MCP App (`FormCard`)

### 2.1 User Experience & Interactions
* **Budget Slider**: Range from `$15,000` to `$150,000+` with formatted live currency label.
* **Daily Rental Rate Slider**: Range from `$30/day` to `$400/day`.
* **Fuel Type Selector**: Multi-select pills for `Electric`, `Hybrid`, `Plug-in Hybrid`, `Gasoline`, `Diesel`.
* **Body Style Selector**: Pills for `SUV`, `Sedan`, `Hatchback`, `Pickup Truck`, `Coupe`.
* **Seating Capacity Counter**: Stepper from `2` to `8` seats.
* **Mode Toggle**: `Buy (Ownership)` vs. `Rent (Flexible Dates)`.
* **Action**: "Refine Matches" button instantly emits `a2ui_filter_update` payload to the backend without refreshing or closing the chat.

### 2.2 Declarative Event Payload
```json
{
  "event": "a2ui_filter_update",
  "sessionId": "sess_89412",
  "filters": {
    "budgetMaxUsd": 55000,
    "dailyRateMaxUsd": 120,
    "fuelType": "Electric",
    "bodyStyle": "SUV",
    "minSeating": 5,
    "mode": "BUY"
  }
}
```

---

## 3. In-Chat Mock Payment Gateway MCP App (`PaymentCard`)

### 3.1 Financial Calculation & Fee Breakdown
When triggered by the user clicking **"Instant Buy"** or **"Quick Rent"**:
1. **Purchase Mode**:
   - Vehicle Listing Price (e.g. `$52,490`)
   - Documentation & Title Processing Fee: `$0` (Autonomous Agent Promo)
   - Total Payable: `$52,490.00`
2. **Rental Mode**:
   - Daily Rental Rate $\times$ Number of Days (e.g. `$119 \times 4 = \$476.00$`)
   - Refundable Security Deposit: `$500.00` (held in escrow, refunded on return)
   - Optional Collision Damage Waiver: `$15.00/day` (e.g. `$60.00`)
   - Total Payable: `$\$1,036.00$`

### 3.2 Payment Method Selector
* **Credit / Debit Card**: Simulated Visa, Mastercard, American Express with 1-Click test card auto-fill.
* **Instant UPI**: Simulated UPI QR Code and instant approval button (`@okhdfcbank`, `@paytm`).
* **Net Banking**: HDFC, ICICI, Chase, Bank of America instant sandbox verification.
* **Zero-Cost EMI**: Monthly installment calculator ($874/mo @ 36 months).

### 3.3 Atomic Execution & Title Certificate Issuance
1. User clicks **"Authorize Payment & Confirm Order"**.
2. Frontend dispatches `POST /api/mcp-apps/execute-action` with `{tool: "buy_brand_vehicle" | "rent_brand_vehicle", inventory_id: 142}`.
3. FastMCP tool executes atomic SQL transaction on `car_database.sqlite`:
   - `UPDATE dealer_inventory SET status = 'SOLD' WHERE id = 142;`
   - `INSERT INTO user_purchases (user_id, inventory_id, purchase_price_usd, status, payment_method) VALUES ...;`
4. The MCP App smoothly morphs into the **`TitleCertificate`** component, displaying the official Digital Title Certificate (`CERT-MCP-1049`), VIN number, buyer name, and confetti celebration!
