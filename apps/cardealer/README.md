# 🚗 cardealer.com | Global Unified Automotive Platform

A unified, multi-market automotive platform and autonomous AI agent repository built on Next.js 15, native `node:sqlite`, and Better Auth, with **3,301+ master vehicle trims** across **BMW, Tesla, Ford, Toyota, Chevrolet, and Tata**.

---

## 📑 Spec-Driven Documentation

```
Dealership/
├── specs/
│   ├── prd.md               # Product Requirements Document
│   ├── architecture.md      # Decoupled 3-Tier System Architecture
│   ├── api.md               # REST & Model Context Protocol (MCP) Schemas
│   ├── database.md          # SQLite Relational ERD & Normalization Rules
│   ├── ui.md                # Dark Luxury Automotive Design System
│   └── mcp.md               # Brand-Scoped Model Context Protocol Specification
│
├── tasks/
│   ├── 001-auth.md          # Role-Based Auth & 1-Click Fast Switching
│   ├── 002-dashboard.md     # Dealer Command Center & Customer Garage
│   ├── 003-chat.md          # AI Persona Matching & Brand MCP Servers
│   └── 004-payments.md      # Instant 1-Click Acquisition & Atomic Settlement
│
├── src/                     # Next.js 15 App Router & Components
└── mcp_brand_server.py      # Brand-Scoped MCP Server for AI Buying Agents
```

---

## ⚡ Quick Start

### 1. Install & Run Next.js Application
```bash
# Inside /Users/harsh/Code/amulate/Dealership
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser.

### 2. Test Brand-Scoped MCP Servers for AI Agents
```bash
# 1. Test BMW Agent MCP Tools
python3 mcp_brand_server.py --brand BMW --test

# 2. Test Tesla Fleet Procurement Agent
python3 mcp_brand_server.py --brand Tesla --test

# 3. Test Toyota Efficiency Agent
python3 mcp_brand_server.py --brand Toyota --test
```

---

## 🌟 Key Platform Features

1. **Dealer Mode (`Alex Vance`)**:
   - Live KPI dashboard at `/dealer` (Total Active Fleet Value, Gross Revenue, Showroom Stock vs. Sold Units).
   - Real-time inventory table with search, inline price/mileage editor, and status toggles (`AVAILABLE` $\longleftrightarrow$ `SOLD`).
   - "Add New Vehicle" wizard publishing new trims directly to the live showroom.

2. **Buyer Mode (`Sarah Chen`)**:
   - Faceted catalog filtering by Brand, Price slider, Fuel type, Body class, Min HP, and Sort order at `/inventory`.
   - Vehicle Detail Page (VDP) at `/inventory/[id]` with engine specs, dimensions, boot capacity, and AI persona score bars.
   - Side-by-Side spec comparison matrix for up to 4 cars at `/compare`.
   - **Instant 1-Click Buy** with confetti celebration, digital title issuance, and addition to **My Garage** at `/garage`.
