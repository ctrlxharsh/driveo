# 🔌 MCP Applications Specification: Dealership Filter Form & Payment Gateway

<!-- version: 1.0.0 -->
<!-- status: APPROVED -->

## 1. Overview
This specification details the design and contracts for the two **Model Context Protocol (MCP) Applications** hosted by `apps/cardealer/mcp-app-server` using the official TypeScript MCP SDK (`@modelcontextprotocol/sdk`) and the MCP Apps extension.

---

## 2. MCP Application 1: `dealership_filter_form`

### A. Purpose
Exposes an interactive vehicle inventory search form that can be dynamically rendered within the CopilotKit / AG-UI chat interface.

### B. Tool Specification
- **Tool Name**: `show_filter_form`
- **Description**: Displays the Dealership Filter Form widget to gather vehicle constraints (budget, body style, fuel type, min horsepower).
- **Parameters**:
```json
{
  "type": "object",
  "properties": {
    "preset_brand": { "type": "string", "description": "Optional brand filter preset" },
    "preset_min_price": { "type": "number", "description": "Optional minimum budget preset" },
    "preset_max_price": { "type": "number", "description": "Optional maximum budget preset" }
  }
}
```

### C. Application UI Payload (MCP Apps Extension)
- **Component ID**: `FilterFormCard`
- **Interactivity**: User modifies sliders/selects in chat and submits.
- **Action Endpoint**: Executing `submit_filter_form` queries `car_database.sqlite` and returns matched vehicle list to agent context.

---

## 3. MCP Application 2: `dealership_payment_gateway`

### A. Purpose
Exposes a secure checkout and financing widget for completing car purchases or rental agreements directly within the conversation stream.

### B. Tool Specification
- **Tool Name**: `open_payment_gateway`
- **Description**: Opens the Dealership Payment Gateway widget for a chosen car trim/inventory item.
- **Parameters**:
```json
{
  "type": "object",
  "properties": {
    "inventory_id": { "type": "number", "description": "Specific inventory item ID in dealer catalog" },
    "trim_id": { "type": "string", "description": "Vehicle trim ID" },
    "suggested_type": { "type": "string", "enum": ["RENT", "BUY"], "description": "Default transaction type suggested by agent" }
  },
  "required": ["inventory_id", "trim_id"]
}
```

### C. Execution & SMTP Mailer Side-Effects
When the user submits payment details in `PaymentGatewayCard`:
1. **Database Lock**: `UPDATE dealer_inventory SET status = 'SOLD' WHERE id = inventory_id;`
2. **Transaction Record**: `INSERT INTO user_purchases (inventory_id, trim_id, transaction_type, total_amount, customer_email, status) VALUES (...)`
3. **SMTP Email 1 (Dealership Notification)**:
   - Subject: `[DEALERSHIP ACTION REQUIRED] New Car Order Placed - #{order_id}`
   - Body: Contains customer contact info, chosen vehicle model, purchase vs rent choice, payment ref.
4. **SMTP Email 2 (Customer Confirmation)**:
   - Subject: `🎉 Congratulations! Your Order for {vehicle_name} is Confirmed!`
   - Body: Order receipt, payment breakdown, pickup schedule, contact links.
