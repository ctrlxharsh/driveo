# Product Requirements Document (PRD)
# AI Car Matchmaker & Autonomous Buying Engine

## 1. Executive Summary
The **AI Car Matchmaker** is an intelligent, conversational vehicle recommendation and 1-Click acquisition engine built to eliminate traditional car-buying friction. It delivers a conversational chat interface (ChatGPT/Gemini style) that interviews the customer, queries an authoritative relational database of 3,301 master trims across 6 premier global brands (BMW, Tesla, Ford, Toyota, Chevrolet, Tata), renders rich dynamic UI cards via Google A2UI (not raw static HTML), and allows in-chat form refinement and 1-Click purchase/rental checkout via embedded MCP Apps.

---

## 2. Target User Personas & Jobs-to-be-Done

### 2.1 The Value & Family Buyer (Sarah Chen)
* **Situation**: Needs a safe, high-efficiency 5-7 seater SUV or sedan with low maintenance, high boot capacity, and a strict budget ($25,000 - $45,000).
* **Job**: Tell the agent her family size, budget, and commute habits; receive 3 curated recommendations with side-by-side spec comparison and pros/cons analysis; book a rental test or buy in 1 click.

### 2.2 The Track & Performance Enthusiast (Marcus Vance)
* **Situation**: Looking for rear-wheel or all-wheel drive, high horsepower (>350 HP), sub-5s 0-60mph acceleration, and track-tuned suspension (e.g. BMW M-Series, Tesla Plaid, Ford Mustang).
* **Job**: Filter trims by horsepower, torque, and 0-60mph metrics; inspect mechanical spec cards; execute a digital title purchase in-chat.

### 2.3 The Eco & EV Commuter (Elena Rostova)
* **Situation**: Transitioning to zero-emissions electric or plug-in hybrid (PHEV) with >250 miles electric range or >45 MPG.
* **Job**: Compare battery capacity, charging speed, and range; view financial lease and loan breakdowns; schedule a weekend rental reservation.

---

## 3. End-to-End User Journey (The 5 Lifecycle Steps)

```mermaid
graph TD
    A[1. Conversational Preference Interview] --> B[2. Parametric Form Refinement MCP App]
    B --> C[3. Brand Catalog Query & Deep Research]
    C --> D[4. Dynamic A2UI Recommendation & Spec Matrix]
    D --> E[5. In-Chat Payment & Digital Title Issuance]
```

### Step 1: Conversational Preference Interview
* The agent asks targeted, friendly conversational questions to extract 5 core vectors:
  1. **Primary Use Case**: Daily commuting, family trips, performance driving, commercial fleet, eco savings.
  2. **Vehicle Category / Body Style**: SUV, Sedan, Hatchback, Pickup Truck, Coupe.
  3. **Budget Scope**: Total purchase budget ($15k - $150k+) OR daily rental ceiling ($30 - $400/day).
  4. **Acquisition Mode**: Instant 1-Click Purchase vs. Flexible Rental Reservation.
  5. **Timeline & Target Date**: Immediate delivery vs. specific rental calendar dates.

### Step 2: Interactive Parameter Refinement (In-Chat Form MCP App)
* If the user wants to adjust parameters (e.g. increase horsepower threshold, toggle electric fuel type, or adjust budget), an interactive `FormCard` is rendered directly in the chat stream.
* The user adjusts sliders and pill toggles without leaving the conversation.
* Submitting the form emits an A2UI update event to the Deep Agent.

### Step 3: FastMCP Catalog Traversal & Live Reasoning
* The Deep Agent queries the brand-scoped FastMCP servers (`brand_server.py`, `payment_server.py`) across `car_database.sqlite`.
* The agent streams live reasoning steps (`ReasoningStepper`) to the user:
  - *“Filtering 3,301 master trims for Electric/Hybrid SUVs under $65,000...”*
  - *“Traversing BMW, Tesla, and Toyota dealer inventory...”*
  - *“Scoring mechanical specs and cargo capacity...”*

### Step 4: Dynamic A2UI Recommendation & Comparison Matrix
* The agent returns a curated selection of vehicle matches using Google A2UI declarative JSON:
  - **`CarCard`**: High-resolution image, brand badge, price/rental rate, HP, 0-60mph, range, and AI persona score.
  - **`RecommendationCard`**: Detailed match rationale and tradeoff analysis.
  - **`CompareTable`**: Side-by-side technical matrix for up to 4 trims.
  - **`ProsConsTable`**: Key strengths and potential compromises.
  - **`FinanceCard`**: Monthly loan/lease estimation.

### Step 5: In-Chat Payment & Digital Title Issuance (Checkout MCP App)
* When the user clicks **"Instant Buy"** or **"Quick Rent"**, the `PaymentCard` MCP App renders inline.
* The user selects payment method (Credit/Debit Card, Instant UPI with QR code, Net Banking, Zero-Cost EMI).
* The user reviews the itemized breakdown (Vehicle Price / Rental Subtotal, Refundable Security Deposit, Optional Insurance).
* Upon confirmation, the backend executes an atomic transaction in `car_database.sqlite`, marks inventory as `SOLD` or `RENTED`, and renders an official **Digital Title Certificate (`CERT-MCP-XXX`)** or **Active Rental Pass (`RNT-MCP-XXX`)** with celebratory confetti.

---

## 4. Non-Functional Requirements
1. **Performance**: Initial chat response within <300ms; FastMCP SQLite catalog lookups <15ms; instant A2UI rendering.
2. **Reliability & Fallback**: 100% offline availability via deterministic heuristic matchmaker when cloud LLM API keys are absent.
3. **Observability**: Complete OpenTelemetry logging and trace recording through Langfuse.
4. **Security & Session Isolation**: Sandboxed in-chat MCP Apps, session-token verification, and parameterized SQL queries.
