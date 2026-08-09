# 📋 Product Requirements Document (PRD): Standalone Chat Interface & Dealership MCP Apps

<!-- version: 1.0.0 -->
<!-- status: APPROVED -->

## 1. Executive Summary
The goal of this project is to separate the chat interface from legacy prototypes into a brand-new standalone TypeScript project (`Driveo` / `apps/driveo`) powered by **React, Vite, CopilotKit, AG-UI, Deep Agents (TypeScript)**, and **Better-Auth**.

This chat application directly interfaces with hosted **MCP Applications** on the `apps/cardealer` system (built using the **Official TypeScript MCP SDK** + **MCP Apps extension** inside `apps/cardealer/mcp-app-server`). The system automates vehicle preference filter collection, car recommendation, financing/payment execution (Rent or Buy), and instant dual-email transactional confirmations via SMTP.

---

## 2. Target User & Core Personas
1. **Car Buyer / Renter**: Wants a conversational guide to find the best car matching their budget, body style, and lifestyle preferences, fill preferences via interactive forms in chat, and pay securely (Rent or Buy).
2. **Dealership Manager**: Receives immediate structured notification emails whenever a customer places an order or locks a rental inventory unit.

---

## 3. Core Functional Requirements

### FR-1: Authentication & User Session
- **Integration**: Better-Auth sign-in and sign-up workflow.
- **Requirement**: Protected chat workspace requiring active session token before initiating discovery or payment tools.

### FR-2: Dynamic Provider & Model Management
- **Providers**: OpenAI, Google Gemini, Groq, OpenRouter.
- **Model Discovery**: Fetch available model names from system configurations.
- **Key Vault**: Save API keys locally in browser `localStorage`. Allow instant provider switching directly in the chat UI toolbar.

### FR-3: Dealership Filter Form MCP App
- **Protocol**: TypeScript MCP SDK + MCP Apps extension exposed by `apps/cardealer/mcp-app-server` (`npm run dev`).
- **In-Chat Rendering**: Renders an interactive form widget (`FilterFormCard`) within the chat stream.
- **Fields**: Budget Range ($), Body Style (SUV, Sedan, Truck, EV, Coupe), Fuel Type, Horsepower min, Transmission.
- **Output**: Returns filtered car inventory array from `car_database.sqlite`.

### FR-4: Model Recommendation & Selection
- **Agent Analysis**: Deep Agents TS graph analyzes the filtered list, compares trim specs, and highlights top 1-3 recommendations with visual cards (`CarCard`, `CompareTable`).
- **User Selection**: User selects one specific car model and transaction type (**Rent** vs **Buy**).

### FR-5: Dealership Payment Gateway MCP App
- **In-Chat Rendering**: Renders an interactive payment checkout widget (`PaymentGatewayCard`) in the chat stream.
- **Inputs**:
  - Mode: `Rent` (monthly duration, security deposit, down payment) or `Buy` (full purchase / loan financing).
  - Payment Method: Credit/Debit Card, ACH Wire, Financing.
  - Customer Info: Full name, email address, phone, shipping/pickup address.
- **Execution**: Updates SQLite database (`dealer_inventory.status = 'SOLD'`), generates transaction receipt ID, and invokes the SMTP Email Service.

### FR-6: Dual SMTP Email Dispatch
- **Service**: Node.js SMTP transport (Nodemailer / Ethereal fallback).
- **Email 1 (Dealership Notification)**: Order summary, customer details, vehicle VIN/trim, payment breakdown, inventory ID.
- **Email 2 (Customer Confirmation)**: Friendly confirmation receipt, vehicle specifications, next steps for pickup/delivery.

---

## 4. Success Criteria
1. **Zero-Friction In-Chat Forms**: Forms and payment UI load inline via MCP Apps extension without navigating away from the chat conversation.
2. **End-to-End Execution**: Complete path from user sign-in -> filter form -> vehicle selection -> payment execution -> 2 emails delivered under 3 seconds.
3. **Multi-Provider Reliability**: Seamless failover and API key storage across OpenAI and Gemini models.
