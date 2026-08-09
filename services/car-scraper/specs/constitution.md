# Car Scrapper & Database Pipeline Constitution

This document defines the architectural laws, data integrity guidelines, and availability rules governing the **car-scrapper** Excel-to-SQLite ETL project.

---

## 🏛️ Core Principles

### 1. Zero Assumptions Data Extraction
- Data ingested from raw Excel workbooks (`data/*.xlsx`) must be validated and sanitized before database insertion.
- Missing, non-numeric, or placeholder values (`-`, `N/A`, `None`, `#REF!`) must be converted to `NULL`.

### 2. Multi-Market Price & Currency Normalization
- All prices in regional currencies (`EUR`, `GBP`, `INR`, `JPY`) are converted to `USD` using standard forex rates.
- Original currency and original numeric price are preserved alongside converted USD values in the `pricing` table.

### 3. Strict Availability Rule
- **AVAILABLE**: Cars with fixed, verifiable original prices in the source data are marked as `AVAILABLE` with `is_price_fixed = 1`.
- **NOT_AVAILABLE**: Cars with missing, variable, or unannounced pricing are marked as `NOT_AVAILABLE` with `is_price_fixed = 0` and `price_usd = NULL`.

### 4. Deterministic Identity & Slugs
- All brands, models, and trims are assigned URL-friendly, standardized slugs (lowercase, hyphenated, special characters stripped).
- Brands are normalized to canonical master names (e.g., `B.M.W.` -> `BMW`, `MERCEDES` -> `Mercedes-Benz`).

### 5. Low Complexity & Standalone Reusability
- The ETL pipeline and MCP server must rely only on standard libraries (`sqlite3`, `json`, `os`, `re`) and `openpyxl`.
- All paths must be dynamically resolved relative to script execution context (`BASE_DIR`).
