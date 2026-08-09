# 🚗 Brand-Scoped MCP Server Architecture for AI Autonomous Buying

This document outlines the architecture for exposing **Model Context Protocol (MCP)** servers per automotive brand (e.g., `bmw_mcp`, `tesla_mcp`, `ford_mcp`, `toyota_mcp`, `chevrolet_mcp`, `tata_mcp`).

---

## 1. Architectural Strategy

The application layer in Next.js (`Dealership/src/lib/services/`) and the MCP server layer (`mcp_brand_server.py`) share the unified SQLite database (`car_database.sqlite`) with zero duplication:

```mermaid
flowchart TD
    subgraph AI Agents & Clients
        Agent1["🤖 Claude / Gemini BMW Agent"]
        Agent2["🤖 Tesla Fleet Procurement Agent"]
        Human["👤 Web Browser User"]
    end

    subgraph MCP Server Layer
        MCP_BMW["bmw_mcp_server.py (Scoped to BMW)"]
        MCP_TSLA["tesla_mcp_server.py (Scoped to Tesla)"]
    end

    subgraph Next.js Web Application
        WebUI["Next.js App Router (cardealer.com)"]
        Services["TypeScript Service Layer (/lib/services/)"]
    end

    subgraph Core Shared Layer
        DB[("🗄️ car_database.sqlite")]
    end

    Agent1 -->|StdIO / MCP Protocol| MCP_BMW
    Agent2 -->|StdIO / MCP Protocol| MCP_TSLA
    MCP_BMW --> DB
    MCP_TSLA --> DB

    Human --> WebUI
    WebUI --> Services
    Services --> DB
```

---

## 2. Tools Exposed by Each Brand MCP Server

When an AI Agent attaches to a brand-specific MCP server (e.g., `--brand bmw`), the agent receives 3 primary tools:

### Tool 1: `search_brand_cars`
* **Purpose**: Query parametric vehicle trims, budget filters, powertrain types, and horsepower minimums restricted to the brand.
* **Arguments**: `max_price_usd`, `fuel_type`, `min_horsepower`, `body_style`, `only_available`, `limit`.

### Tool 2: `get_vehicle_specifications`
* **Purpose**: Retrieve full engineering specs (0-60 acceleration, dimensions in mm, cargo boot volume in liters, torque in Nm, lifestyle persona scores).
* **Arguments**: `trim_id`.

### Tool 3: `buy_brand_vehicle`
* **Purpose**: Execute an atomic 1-Click Purchase on behalf of an AI agent or customer. Locks `dealer_inventory.status = 'SOLD'` and records the transaction in `user_purchases`.
* **Arguments**: `user_id`, `inventory_id`, `payment_method`.

---

## 3. How to Run & Test Brand MCP Servers

You can test any brand server directly from the command line:

```bash
# 1. Test BMW Agent MCP Tools
python3 mcp_brand_server.py --brand BMW --test

# 2. Test Tesla Agent MCP Tools
python3 mcp_brand_server.py --brand Tesla --test

# 3. Test Toyota Agent MCP Tools
python3 mcp_brand_server.py --brand Toyota --test
```
