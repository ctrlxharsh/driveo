# 🚗 Global Unified Car Database & Dealership Platform

A normalized, production-ready multi-market vehicle database (**US, Europe, UK, India, Japan**) built for:
1. **Full-Featured Dealership Web Applications** (Inventory browsing, VDPs, filtering, online reservation & booking deposits).
2. **AI Recommendation Agents & MCP Server** (Parametric car search, lifestyle persona matching, side-by-side comparison, test-drive booking & payment flows).
3. **Automated Scraping & Ingestion Pipelines** (Multi-market ETL normalization, unit conversion, and live currency benchmarking).

---

## 📑 Table of Contents
- [1. Database Architecture & Schema](#1-database-architecture--schema)
- [2. Normalization & Conversion Rules](#2-normalization--conversion-rules)
- [3. How an AI Agent Traverses the Database](#3-how-an-ai-agent-traverses-the-database)
- [4. MCP Server Architecture (With Auth & Booking Payments)](#4-mcp-server-architecture-with-auth--booking-payments)
- [5. Building a Dealership Website (Architecture Guide)](#5-building-a-dealership-website-architecture-guide)
- [6. Building & Extending the Data Scraper / ETL Pipeline](#6-building--extending-the-data-scraper--etl-pipeline)
- [7. Key SQL Queries for Developers & Agents](#7-key-sql-queries-for-developers--agents)

---

## 1. Database Architecture & Schema

The database is structured in **SQLite** (`car_database.sqlite`) with full relational integrity and indexed for sub-millisecond query latency.

```mermaid
erDiagram
    BRANDS ||--o{ MODELS : has
    MODELS ||--o{ MODEL_GENERATIONS : contains
    MODEL_GENERATIONS ||--o{ CAR_TRIMS : includes
    CAR_TRIMS ||--|| POWERTRAINS : has
    CAR_TRIMS ||--|| DIMENSIONS_WEIGHTS : has
    CAR_TRIMS ||--|| FUEL_EFFICIENCY : has
    CAR_TRIMS ||--|| PRICING : has
    CAR_TRIMS ||--|| KEY_FEATURES : has
    CAR_TRIMS ||--o{ DEALER_INVENTORY : stocked_as
    CAR_TRIMS ||--|| AI_RECOMMENDATION_META : indexed_for
    DEALER_INVENTORY ||--o{ BOOKING_RESERVATIONS : booked_in
    CUSTOMERS ||--o{ BOOKING_RESERVATIONS : places
```

### Table Breakdown

| Table Name | Primary Purpose | Key Fields |
| :--- | :--- | :--- |
| `brands` | Canonical car manufacturers | `id`, `name`, `slug`, `country_of_origin`, `logo_url` |
| `models` | Deduplicated vehicle lines | `id`, `brand_id`, `name`, `slug`, `vehicle_class` |
| `model_generations` | Generation / chassis codes | `id`, `model_id`, `generation_code` (e.g. G20, F30, XV70), `start_year` |
| `car_trims` | Master vehicle catalog specs | `id`, `trim_name`, `model_year`, `market_region` (US, EU, UK, IN, JP), `body_style`, `doors`, `seating_capacity`, `primary_image_url` |
| `powertrains` | Engine & transmission specs | `trim_id`, `fuel_type` (Gasoline, Diesel, Hybrid, PHEV, Electric), `power_hp`, `power_kw`, `torque_nm`, `torque_ft_lb`, `drivetrain` (FWD, RWD, AWD), `transmission_type`, `battery_capacity_kwh`, `electric_range_miles` |
| `dimensions_weights`| Size, weight & boot space | `trim_id`, `length_mm`, `width_mm`, `height_mm`, `wheelbase_mm`, `curb_weight_kg`, `curb_weight_lbs`, `cargo_capacity_liters`, `cargo_capacity_cu_ft` |
| `fuel_efficiency` | Fuel economy & emissions | `trim_id`, `mpg_combined`, `mpg_city`, `liters_per_100km`, `km_per_liter`, `co2_emissions_g_km` |
| `pricing` | Standardized pricing | `trim_id`, `price_usd` (Normalized benchmark), `original_price`, `original_currency` (USD, EUR, GBP, INR, JPY), `is_price_fixed` (1/0), `used_price_min_usd`, `used_price_max_usd` |
| `key_features` | High-impact equipment | `trim_id`, `has_sunroof_moonroof`, `has_leather_seats`, `has_360_camera`, `has_apple_carplay`, `safety_rating_stars` |
| `dealer_inventory` | Live showroom stock units | `id`, `trim_id`, `vin`, `stock_number`, `condition` (`NEW`, `CERTIFIED_PRE_OWNED`, `USED`), `mileage`, `listing_price_usd`, `exterior_color`, `interior_color`, `status` (`AVAILABLE`, `NOT_AVAILABLE`, `RESERVED`), `dealer_location` |
| `ai_recommendation_meta`| Persona scoring & AI bio | `trim_id`, `lifestyle_tags` (e.g. *Family Friendly, Eco Friendly, Performance & Sport, Luxury Executive, Budget Value*), `practicality_score` (1-10), `performance_score` (1-10), `fuel_economy_score` (1-10), `luxury_score` (1-10), `budget_friendly_score` (1-10), `summary_description` |

---

## 2. Normalization & Conversion Rules

### A. Currency Standardization to USD ($)
Prices across regions are converted into a standardized `price_usd` while preserving the native currency price:
* **EUR (€) $\rightarrow$ USD**: $\times 1.15$
* **GBP (£) $\rightarrow$ USD**: $\times 1.34$
* **INR (₹) $\rightarrow$ USD**: $\times 0.0105$ *(Handles Lakh/Crore notation)*
* **JPY (¥) $\rightarrow$ USD**: $\times 0.0063$
* **USD ($) $\rightarrow$ USD**: $\times 1.00$

### B. Unit Conversions (Dual Metric & Imperial)
* **Dimensions**: Millimeters ($\text{mm}$) $\longleftrightarrow$ Inches ($\text{in}$) ($\text{in} \times 25.4 = \text{mm}$)
* **Weight**: Kilograms ($\text{kg}$) $\longleftrightarrow$ Pounds ($\text{lbs}$) ($\text{lbs} \times 0.45359237 = \text{kg}$)
* **Power**: Kilowatts ($\text{kW}$) $\longleftrightarrow$ Horsepower ($\text{HP}$) ($\text{kW} \times 1.34102 = \text{HP}$)
* **Torque**: Newton-meters ($\text{Nm}$) $\longleftrightarrow$ Pound-feet ($\text{ft-lb}$) ($\text{ft-lb} \times 1.355818 = \text{Nm}$)
* **Fuel Economy**: $\text{US MPG} \longleftrightarrow \text{L}/100\text{km} \longleftrightarrow \text{km}/\text{l}$ ($235.215 / \text{MPG} = \text{L}/100\text{km}$)

### C. Availability Logic
* **`AVAILABLE`**: Any vehicle trim that had an established, fixed price in the dataset. `listing_price_usd` is active.
* **`NOT_AVAILABLE`**: Cars with missing, unannounced, or prototype pricing (`price_usd IS NULL`). `listing_price_usd = NULL` (triggers *Call for Price* or *Notify on Availability*).

---

## 3. How an AI Agent Traverses the Database

An AI agent traversing this database uses **three primary traversal strategies**:

```mermaid
flowchart TD
    User["👤 User NL Prompt"] --> Agent["🤖 AI Recommendation Agent"]
    Agent --> Parametric["1. Parametric Filter (Budget, Seats, Fuel, Region)"]
    Agent --> Persona["2. Persona Scoring (Family, Commuter, Luxury, Track)"]
    Agent --> Compare["3. Side-by-Side Spec Comparison"]
    Parametric --> DB[("🗄️ car_database.sqlite")]
    Persona --> DB
    Compare --> DB
    DB --> Output["✨ Tailored Recommendation & In-Stock Matching"]
```

### Traversal Strategy 1: Parametric Filter
When a user asks: *"I want a Hybrid or PHEV with at least 5 seats under $40,000"*:
```sql
SELECT t.id, t.model_year, b.name AS brand, m.name AS model, t.trim_name, 
       pw.fuel_type, pw.power_hp, p.price_usd, fe.mpg_combined, t.primary_image_url
FROM car_trims t
JOIN brands b ON t.brand_id = b.id
JOIN models m ON t.model_id = m.id
JOIN powertrains pw ON t.id = pw.trim_id
JOIN pricing p ON t.id = p.trim_id
JOIN dealer_inventory inv ON t.id = inv.trim_id
LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
WHERE inv.status = 'AVAILABLE'
  AND pw.fuel_type IN ('Hybrid', 'Plug-in Hybrid')
  AND t.seating_capacity >= 5
  AND p.price_usd <= 40000
ORDER BY p.price_usd ASC LIMIT 5;
```

### Traversal Strategy 2: Lifestyle Persona Search
When a user asks: *"Recommend the best family road trip car under $50,000"*:
```sql
SELECT t.id, b.name AS brand, m.name AS model, t.trim_name, 
       ai.lifestyle_tags, ai.practicality_score, ai.performance_score,
       p.price_usd, ai.summary_description, t.primary_image_url
FROM car_trims t
JOIN brands b ON t.brand_id = b.id
JOIN models m ON t.model_id = m.id
JOIN pricing p ON t.id = p.trim_id
JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
JOIN dealer_inventory inv ON t.id = inv.trim_id
WHERE inv.status = 'AVAILABLE'
  AND p.price_usd <= 50000
  AND ai.lifestyle_tags LIKE '%Family Friendly%'
ORDER BY ai.practicality_score DESC, p.price_usd ASC LIMIT 3;
```

---

## 4. MCP Server Architecture (With Auth & Booking Payments)

The MCP server exposes standard tools for LLMs (Claude, Gemini, ChatGPT) over the Model Context Protocol:

### Implemented MCP Tools in `mcp_car_server.py`:
1. **`search_cars`**: Filter by budget, body style, powertrain, seat count, and features.
2. **`recommend_by_persona`**: Find cars matching profiles (`family_friendly`, `daily_commuter`, `performance_sport`, `luxury_executive`, `budget_value`, `eco_friendly`).
3. **`compare_vehicles`**: Side-by-side matrix comparison for 2 to 4 vehicle trims.
4. **`get_dealership_inventory`**: In-stock lot units by condition (`NEW`, `CERTIFIED_PRE_OWNED`, `USED`), max mileage, and location.

### Extending MCP for Customer Auth & Booking Payments:
Add the following tables and tools to enable full dealership transactions via the AI agent:

```sql
CREATE TABLE customers (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30),
    auth_token VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE booking_reservations (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(id),
    inventory_id INTEGER REFERENCES dealer_inventory(id),
    deposit_amount_usd NUMERIC(10,2) DEFAULT 500.00,
    payment_status VARCHAR(50) DEFAULT 'PENDING', -- 'PAID', 'PENDING', 'REFUNDED'
    stripe_payment_intent_id VARCHAR(255),
    test_drive_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### MCP Booking Tools:
* **`register_or_login(email, password)`**: Authenticates customer and returns session token.
* **`reserve_vehicle(auth_token, stock_number, test_drive_date)`**: Holds a vehicle for 48 hours.
* **`create_booking_deposit_intent(auth_token, inventory_id, deposit_amount)`**: Generates a Stripe checkout / payment intent for reservation deposit ($500 USD).
* **`check_booking_status(auth_token, reservation_id)`**: Confirms deposit receipt, reservation number, and showroom pickup schedule.

---

## 5. Building a Dealership Website (Architecture Guide)

### Recommended Stack
* **Frontend**: Next.js (App Router) + Tailwind CSS + Lucide Icons + Shadcn UI.
* **Backend / API**: FastAPI / Node.js Express querying `car_database.sqlite` (or migrated to PostgreSQL / Supabase).
* **Payments**: Stripe Payment Intents ($500 refundable reservation fee).
* **AI Chat Concierge**: Embedded chat widget connected to `mcp_car_server.py`.

### Key Pages to Implement
1. **Homepage (`/`)**:
   - Hero banner with quick search (Body style, Price slider, Fuel type).
   - Featured New & Certified Pre-Owned arrivals.
   - Persona-based exploration cards ("Family SUVs", "Electric Commuters", "Executive Sedans").
2. **Catalog & Inventory Browser (`/inventory`)**:
   - Faceted filters (Brand, Model, Year, Drivetrain, Price Range, Mileage).
   - Real-time stock status badge (`AVAILABLE` vs `RESERVED`).
   - Grid & List view with high-resolution image previews and specs badges.
3. **Vehicle Detail Page (`/inventory/[stock_number]`)**:
   - Image gallery & 360 viewer.
   - Specs breakdown tabs (Performance, Dimensions, Fuel Economy, Standard Features).
   - Financing & Monthly Payment Calculator ($\text{MSRP}, \text{Down Payment}, \text{APR}, \text{Loan Term}$).
   - **"Book Test Drive"** and **"Reserve Online ($500 Deposit)"** modal.
4. **Side-by-Side Comparison (`/compare?cars=id1,id2`)**:
   - Sticky header with car images and pricing.
   - Highlight differences in horsepower, boot space, mpg, and safety ratings.

---

## 6. Building & Extending the Data Scraper / ETL Pipeline

The ETL pipeline (`pipeline.py`) uses a modular registry design to parse, clean, and insert multi-market datasets.

### How to Run the Pipeline:
```bash
# 1. Install dependencies
pip3 install openpyxl pandas

# 2. Run the ETL pipeline
python3 pipeline.py

# 3. Test MCP server queries
python3 mcp_car_server.py
```

### Adding New Scraping Sources (e.g., Edmunds, CarDekho, ADAC, Goo-Net):
To ingest a new region or web scraper output, add a parser function in `pipeline.py`:
```python
def process_new_source(filepath, registry, conn):
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    sheet = wb.active
    # 1. Extract header row
    # 2. Filter year >= CUTOFF_YEAR
    # 3. Clean and normalize Make, Model, Body Style
    # 4. Convert local currency to USD via FOREX_RATES_TO_USD
    # 5. Insert into car_trims, powertrains, dimensions, pricing, features
    # 6. Commit to sqlite
```

---

## 7. Key SQL Queries for Developers & Agents

### Check Inventory Counts by Brand & Availability
```sql
SELECT b.name AS brand, 
       COUNT(t.id) AS total_catalog_trims,
       SUM(CASE WHEN inv.status = 'AVAILABLE' THEN 1 ELSE 0 END) AS in_stock_available
FROM brands b
JOIN car_trims t ON b.id = t.brand_id
JOIN dealer_inventory inv ON t.id = inv.trim_id
GROUP BY b.id
ORDER BY in_stock_available DESC;
```

### Find Top 5 Most Fuel-Efficient Highway Cars
```sql
SELECT b.name, m.name, t.trim_name, pw.fuel_type, fe.mpg_combined, p.price_usd
FROM car_trims t
JOIN brands b ON t.brand_id = b.id
JOIN models m ON t.model_id = m.id
JOIN powertrains pw ON t.id = pw.trim_id
JOIN pricing p ON t.id = p.trim_id
JOIN fuel_efficiency fe ON t.id = fe.trim_id
JOIN dealer_inventory inv ON t.id = inv.trim_id
WHERE inv.status = 'AVAILABLE' AND fe.mpg_combined IS NOT NULL
ORDER BY fe.mpg_combined DESC LIMIT 5;
```

### Find Best Budget Vehicles Under $25,000 USD
```sql
SELECT b.name, m.name, t.trim_name, t.model_year, p.price_usd, inv.mileage, inv.dealer_location
FROM car_trims t
JOIN brands b ON t.brand_id = b.id
JOIN models m ON t.model_id = m.id
JOIN pricing p ON t.id = p.trim_id
JOIN dealer_inventory inv ON t.id = inv.trim_id
WHERE inv.status = 'AVAILABLE' AND p.price_usd <= 25000
ORDER BY p.price_usd ASC LIMIT 5;
```

---

## 📦 Project File Structure

```
car-scrapper/
├── data/                                 # Raw multi-market Excel datasets
│   ├── European-Car-Database-by-Teoalida-SAMPLE.xlsx
│   ├── India-Car-Database-by-Teoalida-full-specs-SAMPLE.xlsx
│   ├── Japan-Car-Database-by-Teoalida-SAMPLE.xlsx
│   ├── United-Kingdom-Car-Database-by-Teoalida-full-specs-SAMPLE.xlsx
│   └── Year-Make-Model-Trim-Full-Specs-by-Teoalida-SAMPLE.xlsx
├── specs/                                # Project Specifications & Principles
│   ├── constitution.md                   # Architectural principles & availability rules
│   └── architecture.md                   # Ingestion pipeline & database schema breakdown
├── car_database.sqlite                   # Clean, normalized unified SQLite database (3,300+ trims)
├── pipeline.py                           # Complete Python ETL pipeline & currency normalizer
├── mcp_car_server.py                     # MCP Tool Server for AI recommendation agents & dealership queries
└── README.md                             # Complete documentation & usage guide
```
