# Database Schema & Relational Model: cardealer.com

## 1. Relational Entity Relationship Diagram

```mermaid
erDiagram
    BRANDS ||--o{ MODELS : has
    MODELS ||--o{ MODEL_GENERATIONS : contains
    MODEL_GENERATIONS ||--o{ CAR_TRIMS : includes
    CAR_TRIMS ||--|| POWERTRAINS : specifies
    CAR_TRIMS ||--|| DIMENSIONS_WEIGHTS : measures
    CAR_TRIMS ||--|| FUEL_EFFICIENCY : computes
    CAR_TRIMS ||--|| PRICING : benchmarks
    CAR_TRIMS ||--|| KEY_FEATURES : equips
    CAR_TRIMS ||--|| AI_RECOMMENDATION_META : indexes
    CAR_TRIMS ||--o{ DEALER_INVENTORY : stocks
    DEALER_INVENTORY ||--o{ USER_PURCHASES : bought_in
    USER ||--o{ USER_PURCHASES : owns
    USER ||--o{ SESSION : authenticates
```

---

## 2. Table Definitions

### 2.1 `brands`
* `id` INTEGER PRIMARY KEY AUTOINCREMENT
* `name` TEXT NOT NULL
* `slug` TEXT NOT NULL
* `country_of_origin` TEXT NOT NULL
* `logo_url` TEXT NOT NULL

### 2.2 `models`
* `id` INTEGER PRIMARY KEY AUTOINCREMENT
* `brand_id` INTEGER REFERENCES brands(id)
* `name` TEXT NOT NULL
* `slug` TEXT NOT NULL
* `vehicle_class` TEXT

### 2.3 `car_trims`
* `id` INTEGER PRIMARY KEY AUTOINCREMENT
* `generation_id` INTEGER REFERENCES model_generations(id)
* `model_id` INTEGER REFERENCES models(id)
* `brand_id` INTEGER REFERENCES brands(id)
* `trim_name` TEXT NOT NULL
* `model_year` INTEGER NOT NULL
* `market_region` TEXT NOT NULL (US, EU, UK, IN, JP)
* `body_style` TEXT NOT NULL (Sedan, SUV, Hatchback, Pickup Truck)
* `doors` INTEGER DEFAULT 4
* `seating_capacity` INTEGER DEFAULT 5
* `primary_image_url` TEXT
* `image_urls` TEXT (Semicolon-delimited gallery URLs)
* `is_active_production` INTEGER DEFAULT 1
* `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 2.4 `powertrains`
* `trim_id` INTEGER PRIMARY KEY REFERENCES car_trims(id)
* `fuel_type` TEXT NOT NULL (Gasoline, Electric, Hybrid, Plug-in Hybrid, Diesel)
* `engine_description` TEXT
* `displacement_cc` INTEGER
* `displacement_liters` REAL
* `cylinders` INTEGER
* `power_hp` INTEGER
* `power_kw` INTEGER
* `torque_nm` INTEGER
* `torque_ft_lb` INTEGER
* `transmission_type` TEXT
* `gears` INTEGER
* `drivetrain` TEXT (FWD, RWD, AWD)
* `zero_to_sixty_mph` REAL
* `top_speed_mph` INTEGER
* `battery_capacity_kwh` REAL
* `electric_range_miles` INTEGER

### 2.5 `dimensions_weights`
* `trim_id` INTEGER PRIMARY KEY REFERENCES car_trims(id)
* `length_mm` INTEGER
* `width_mm` INTEGER
* `height_mm` INTEGER
* `wheelbase_mm` INTEGER
* `ground_clearance_mm` INTEGER
* `curb_weight_kg` INTEGER
* `curb_weight_lbs` INTEGER
* `cargo_capacity_liters` INTEGER
* `cargo_capacity_cu_ft` REAL
* `towing_capacity_lbs` INTEGER

### 2.6 `fuel_efficiency`
* `trim_id` INTEGER PRIMARY KEY REFERENCES car_trims(id)
* `mpg_combined` REAL
* `mpg_city` REAL
* `mpg_highway` REAL
* `liters_per_100km` REAL
* `km_per_liter` REAL
* `co2_emissions_g_km` INTEGER

### 2.7 `pricing`
* `trim_id` INTEGER PRIMARY KEY REFERENCES car_trims(id)
* `price_usd` REAL NOT NULL (Normalized multi-market benchmark)
* `original_price` REAL
* `original_currency` TEXT NOT NULL (USD, EUR, GBP, INR, JPY)
* `is_price_fixed` INTEGER DEFAULT 1
* `price_type` TEXT DEFAULT 'MSRP'

### 2.8 `key_features`
* `trim_id` INTEGER PRIMARY KEY REFERENCES car_trims(id)
* `has_apple_carplay` INTEGER DEFAULT 0
* `has_android_auto` INTEGER DEFAULT 0
* `has_adaptive_cruise` INTEGER DEFAULT 0
* `has_lane_keep_assist` INTEGER DEFAULT 0
* `has_blind_spot_monitor` INTEGER DEFAULT 0
* `has_sunroof_moonroof` INTEGER DEFAULT 0
* `has_leather_seats` INTEGER DEFAULT 0
* `has_heated_seats` INTEGER DEFAULT 0
* `has_ventilated_seats` INTEGER DEFAULT 0
* `has_360_camera` INTEGER DEFAULT 0
* `has_wireless_charging` INTEGER DEFAULT 0
* `has_third_row_seating` INTEGER DEFAULT 0
* `airbag_count` INTEGER
* `safety_rating_stars` INTEGER

### 2.9 `dealer_inventory`
* `id` INTEGER PRIMARY KEY AUTOINCREMENT
* `trim_id` INTEGER REFERENCES car_trims(id)
* `vin` TEXT UNIQUE NOT NULL
* `stock_number` TEXT UNIQUE NOT NULL
* `condition` TEXT NOT NULL (NEW, CERTIFIED_PRE_OWNED, USED)
* `mileage` INTEGER DEFAULT 10
* `listing_price_usd` REAL
* `is_rentable` INTEGER DEFAULT 0 (1 = Available for rent)
* `rental_daily_rate_usd` REAL (Daily rate e.g. $85.00/day)
* `security_deposit_usd` REAL DEFAULT 500.00 (Refundable deposit)
* `exterior_color` TEXT
* `interior_color` TEXT
* `status` TEXT NOT NULL (AVAILABLE, RESERVED, SOLD)
* `dealer_location` TEXT
* `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 2.10 `car_rentals`
* `id` INTEGER PRIMARY KEY AUTOINCREMENT
* `rental_code` TEXT UNIQUE NOT NULL (e.g. RENT-9A82F1)
* `user_id` TEXT NOT NULL (FK to user.id)
* `inventory_id` INTEGER NOT NULL (FK to dealer_inventory.id)
* `start_date` TEXT NOT NULL (ISO Date string YYYY-MM-DD)
* `end_date` TEXT NOT NULL (ISO Date string YYYY-MM-DD)
* `total_days` INTEGER NOT NULL
* `daily_rate_usd` REAL NOT NULL
* `rental_total_usd` REAL NOT NULL
* `security_deposit_usd` REAL NOT NULL
* `insurance_addon_usd` REAL DEFAULT 0.00
* `total_paid_usd` REAL NOT NULL
* `status` TEXT NOT NULL DEFAULT 'ACTIVE' (ACTIVE, COMPLETED, CANCELLED)
* `deposit_status` TEXT NOT NULL DEFAULT 'HELD' (HELD, REFUNDED, FORFEITED)
* `payment_method` TEXT DEFAULT 'CARD'
* `transaction_id` TEXT
* `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP

### 2.11 `ai_recommendation_meta`
* `trim_id` INTEGER PRIMARY KEY REFERENCES car_trims(id)
* `lifestyle_tags` TEXT
* `practicality_score` INTEGER (1-10)
* `performance_score` INTEGER (1-10)
* `fuel_economy_score` INTEGER (1-10)
* `luxury_score` INTEGER (1-10)
* `budget_friendly_score` INTEGER (1-10)
* `summary_description` TEXT

### 2.12 `user` & `session`
* `user`: `id` (TEXT PK), `name`, `email` (UNIQUE), `emailVerified`, `image`, `role` ('dealer' | 'user'), `createdAt`, `updatedAt`
* `session`: `id` (TEXT PK), `userId` (FK), `token` (UNIQUE), `expiresAt`, `ipAddress`, `userAgent`, `createdAt`, `updatedAt`

### 2.13 `user_purchases`
* `id` INTEGER PRIMARY KEY AUTOINCREMENT
* `user_id` TEXT NOT NULL (FK to user.id)
* `inventory_id` INTEGER NOT NULL (FK to dealer_inventory.id)
* `trim_id` INTEGER NOT NULL (FK to car_trims.id)
* `purchase_price_usd` REAL NOT NULL
* `purchase_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
* `status` TEXT NOT NULL DEFAULT 'COMPLETED'
* `payment_method` TEXT DEFAULT 'INSTANT_ONE_CLICK'
* `notes` TEXT
