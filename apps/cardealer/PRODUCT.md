# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Dealer Principals & Sales Staff (Alex Vance)**: Managing showroom lot inventory, updating listing prices, rental daily rates, and mileage, toggling inventory availability (`AVAILABLE` $\longleftrightarrow$ `SOLD` / `RENTED`), and tracking gross sales revenue, rental income, and fleet valuation.
- **Vehicle Buyers & Fleet Procurement (Sarah Chen)**: Browsing normalized multi-market vehicle trims, filtering parametric engineering specs, running side-by-side spec comparisons, exploring lifestyle persona matches, reserving rental vehicles with flexible date ranges, and executing instant 1-Click vehicle purchases or rentals.
- **Autonomous AI Agents (MCP / Claude / ChatGPT / Gemini)**: Programmatic vehicle discovery, autonomous fleet acquisitions, and rental payment session creation via brand-scoped Model Context Protocol (MCP) server tools.

## Product Purpose
`cardealer.com` is a unified, high-performance automotive marketplace and AI agent execution protocol built on a normalized SQLite catalog of 3,301+ master vehicle trims across 6 premier global manufacturers (BMW, Tesla, Ford, Toyota, Chevrolet, Tata). It eliminates traditional dealer friction with instant 1-Click acquisition, flexible rental reservations with security deposit management, live digital title issuance, and personal customer garage management.

## Positioning
A high-velocity, multi-market automotive platform with verified dealer inventory, normalized technical specifications (horsepower, torque, 0-60mph, boot capacity, MPG/EV range), side-by-side matrices, rental fleet provisions, and native Model Context Protocol (MCP) integration for autonomous buying and renting agents.

## Operating Context
- Web application running on Next.js 15 App Router, Tailwind CSS, Lucide icons, and `node:sqlite`.
- Fast 1-Click demo authentication for immediate testing: Alex Vance (Dealer Principal) and Sarah Chen (Vehicle Buyer).
- Real-time inventory & rental state tracking: vehicles transition atomically from `AVAILABLE` to `SOLD` upon purchase or `RENTED` during active rental dates, appearing in the buyer's personal garage.

## Capabilities and Constraints
- **Relational Catalog**: 3,301 master trims across BMW, Tesla, Ford, Toyota, Chevrolet, and Tata with zero mock latency.
- **Parametric Filtering & Mode Switch**: Filter by Buy Fleet vs Rent Fleet, Brand, Body Style, Fuel Type (Gasoline, Electric, Hybrid, PHEV, Diesel), Daily Rental Rate, Min Horsepower, Max Budget slider, Drivetrain, Condition, and Keyword search.
- **Vehicle Comparison Matrix**: Side-by-side multi-vehicle technical spec analysis for up to 4 trims.
- **AI Persona Matching**: Curated lifestyle recommendations (Family Friendly, Track Performance, Eco & EV, Executive Luxury).
- **1-Click Instant Buy & Flexible Rental Checkout**: Simulated zero-friction purchase or rental checkout with refundable security deposit calculation, itemized fees, digital certificate of title (`CERT-00X`) or active digital rental pass (`RENT-00X`), and celebratory confetti.
- **Dealer Command Center**: Real-time KPI analytics (Sales & Rental Revenue), inventory CRUD, inline price/rental rate editing, active rental fleet management, and new vehicle publishing.

## Brand Commitments
- **Name**: `cardealer.com`
- **Identity Assets**: [`logo.png`](file:///Users/harsh/Code/amulate/apps/cardealer/public/logo.png)
- **Aesthetic Direction**: High-end luxury automotive pavilion inspired by obsidian dark canvases, frosted titanium/glass, luminous electric cobalt/azure highlights, emerald dealer verification badges, and warm gold persona indicators.

## Evidence on Hand
- Relational SQLite database (`car_database.sqlite`) with 3,301 master vehicle trims and comprehensive engineering specifications.
- Brand-scoped MCP server (`mcp_brand_server.py`) and Node/TS MCP App Server (`apps/cardealer/mcp-app-server`).
- Verified specifications in [`specs/prd.md`](file:///Users/harsh/Code/amulate/apps/cardealer/specs/prd.md) and [`specs/ui.md`](file:///Users/harsh/Code/amulate/apps/cardealer/specs/ui.md).

## Product Principles
1. **Speed and Precision**: Instant search filtering, sub-millisecond data query, and zero-friction 1-Click vehicle purchases.
2. **Engineering Integrity**: Tabular, accurate specifications (HP, torque, 0-60mph, boot capacity, combined MPG) displayed with technical clarity.
3. **Dual Human-Agent Parity**: Equal capability for human buyers/dealers through the web UI and autonomous agents via MCP protocol tools.
4. **Uncompromising Craft**: Deep luxury visual polish with tactile micro-interactions, dark obsidian aesthetics, and distinct typography hierarchy.

## Accessibility & Inclusion
- High contrast text on dark obsidian backgrounds.
- Semantic HTML markup with accessible buttons, form labels, and focus rings.
