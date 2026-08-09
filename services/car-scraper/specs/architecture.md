# Architecture & System Specifications

Overview of the **car-scrapper** Excel-to-DB ingestion pipeline, database schema, and Model Context Protocol (MCP) server.

---

## 🏗️ System Architecture

```
┌────────────────────────────────────────────────────────┐
│                   Raw Datasets                         │
│  data/US.xlsx  data/EU.xlsx  data/IN.xlsx  data/JP.xlsx │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│                   pipeline.py                          │
│   • Openpyxl Ingestion    • Price Conversion (FOREX)   │
│   • Brand Normalization   • Availability Calculation   │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│               car_database.sqlite                      │
│   • Relational vehicle catalog & specs (3,300+ trims)  │
│   • Dealer inventory status & pricing                  │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│                mcp_car_server.py                       │
│   • AI Agent Tools: search_cars, recommend_by_persona │
│   • Inventory Query & Vehicle Side-by-Side Comparison │
└────────────────────────────────────────────────────────┘
```

---

## 🗄️ Database Tables Schema

1. **`brands`**: Master brand registry (name, slug, country_of_origin, logo_url).
2. **`models`**: Vehicle model registry (brand_id, name, slug).
3. **`generations`**: Vehicle generations (model_id, name, start_year, end_year).
4. **`car_trims`**: Master vehicle trim records (model_year, body_style, market_region, seating_capacity, primary_image_url).
5. **`powertrains`**: Engine & drivetrain specs (fuel_type, power_hp, torque_nm, transmission_type, drivetrain).
6. **`pricing`**: Multi-market pricing details (price_usd, original_price, original_currency, is_price_fixed).
7. **`dimensions_weights`**: Dimensions & capacities (length, width, height, curb weight, cargo capacity).
8. **`fuel_efficiency`**: Fuel consumption metrics (mpg_combined, liters_per_100km).
9. **`key_features`**: Convenience & safety features (sunroof, leather seats, 360 camera, safety stars).
10. **`ai_recommendation_meta`**: AI persona ratings & descriptions (practicality, fuel economy, performance, luxury scores).
11. **`dealer_inventory`**: In-stock dealership vehicles (vin, stock_number, condition, listing_price_usd, status).

---

## 🛠️ MCP Tools

- `search_cars(...)`: Filter vehicle catalog by budget, body style, powertrain, horsepower, seating, and features.
- `recommend_by_persona(...)`: Recommend cars based on lifestyle persona (`family_friendly`, `daily_commuter`, `performance_sport`, `luxury_executive`, etc.).
- `compare_vehicles(...)`: Side-by-side spec comparison of selected vehicle trims.
- `get_dealership_inventory(...)`: Query live dealership inventory by condition, price, and mileage.
