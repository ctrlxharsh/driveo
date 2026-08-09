# Google A2UI Declarative Component Specification
# Protocol Standard for AI Car Matchmaker (https://a2ui.org/)

## 1. Protocol Architecture & Philosophy

The **Google Agent-to-UI Protocol (A2UI)** is a declarative, streaming UI standard designed for AI agents. Rather than returning raw HTML or static Markdown snippets (which are unsafe and aesthetically disjointed), the agent emits structured JSON messages that the client's native component catalog renders with pixel-perfect craft.

### Message Stream Types:
1. `createSurface`: Initializes a new UI surface inside the chat stream.
2. `updateComponents`: Inserts or modifies declarative component nodes within a surface.
3. `updateDataModel`: Dynamically updates bound state (e.g. slider values, selected payment method) without re-rendering the whole tree.
4. `deleteSurface`: Removes or archives a temporary surface (e.g. closing an inline form).

---

## 2. A2UI Declarative JSON Schema

```json
{
  "type": "a2ui_surface",
  "surfaceId": "surf_rec_98234",
  "layout": "vertical_stack",
  "components": [
    {
      "component": "ReasoningStepper",
      "id": "step_1",
      "props": {
        "title": "Autonomous Catalog Search",
        "status": "completed",
        "steps": [
          {"label": "Interview intent mapped to Electric SUV", "done": true},
          {"label": "Queried BMW, Tesla, Toyota catalog across 3,301 trims", "done": true},
          {"label": "Filtered 4 matching units with active inventory", "done": true}
        ]
      }
    },
    {
      "component": "CarCard",
      "id": "car_142",
      "props": {
        "inventoryId": 142,
        "trimId": 512,
        "brand": "Tesla",
        "model": "Model Y",
        "trimName": "Long Range AWD",
        "modelYear": 2024,
        "priceUsd": 52490,
        "rentalDailyRateUsd": 119,
        "isRentable": true,
        "primaryImageUrl": "/images/cars/tesla_model_y.webp",
        "powerHp": 384,
        "zeroToSixtyMph": 4.8,
        "fuelType": "Electric",
        "electricRangeMiles": 310,
        "seatingCapacity": 5,
        "drivetrain": "AWD",
        "personaScore": 96,
        "personaCategory": "Eco & EV Pioneer",
        "tags": ["Dual Motor", "Autopilot", "310mi Range"]
      }
    }
  ]
}
```

---

## 3. The 12 Native A2UI Automotive Component Catalog

### 1. `CarCard`
* **Purpose**: Primary showcase vehicle card.
* **Key Props**: `inventoryId`, `trimId`, `brand`, `model`, `trimName`, `modelYear`, `priceUsd`, `rentalDailyRateUsd`, `isRentable`, `primaryImageUrl`, `powerHp`, `zeroToSixtyMph`, `fuelType`, `electricRangeMiles`, `personaScore`, `tags`.
* **Actions**: `onInstantBuy(inventoryId)`, `onQuickRent(inventoryId)`, `onToggleCompare(trimId)`.

### 2. `RecommendationCard`
* **Purpose**: "Why this car fits you" personalized explanation with compatibility breakdown.
* **Key Props**: `vehicleName`, `fitScore`, `matchingReasons`, `tradeoffNotes`, `lifestyleCategory`.

### 3. `CompareTable` / `SpecMatrix`
* **Purpose**: Side-by-side technical matrix comparing up to 4 trims.
* **Key Props**: `trims` (array of trimmed specs: HP, Torque, 0-60, Range, Dimensions, Cargo liters, Price, Daily Rate).
* **Features**: Dynamic winner highlight badges on superior specs.

### 4. `ProsConsTable`
* **Purpose**: Honest evaluation of strengths and compromises.
* **Key Props**: `pros` (array of string highlights), `cons` (array of trade-off warnings).

### 5. `FinanceCard`
* **Purpose**: Loan, lease, and payment estimation calculator.
* **Key Props**: `vehiclePriceUsd`, `downPaymentUsd`, `loanTermMonths`, `interestRatePercent`, `estimatedMonthlyUsd`.
* **Interactivity**: Slider to adjust down payment and recalculate monthly amount live.

### 6. `DealerCard`
* **Purpose**: Physical showroom details and dealer principal verification.
* **Key Props**: `dealershipName`, `dealerPrincipal`, `location`, `verifiedBadge`, `availableStockCount`, `supportPhone`.

### 7. `TestDriveCard`
* **Purpose**: Interactive test drive scheduling in-chat.
* **Key Props**: `inventoryId`, `vehicleName`, `deliveryMode` (`Showroom` or `Home Delivery`), `availableDates`, `timeSlots`.

### 8. `PaymentCard` (In-Chat Checkout MCP App)
* **Purpose**: Embedded mock payment gateway for 1-Click purchase or rental.
* **Key Props**: `inventoryId`, `type` (`PURCHASE` or `RENTAL`), `itemizedBreakdown` (Subtotal, Security Deposit, Insurance, Total), `supportedMethods` (`CARD`, `UPI`, `NET_BANKING`, `EMI`).
* **Actions**: `onAuthorizePayment(method, payload)`.

### 9. `FormCard` (In-Chat Form MCP App)
* **Purpose**: Inline conversational parameter refinement.
* **Key Props**: `currentBudget`, `currentRentalRate`, `currentFuelType`, `currentBodyStyle`, `minSeating`.
* **Actions**: `onSubmitFilters(newFilters)`.

### 10. `ReasoningStepper`
* **Purpose**: Transparent live agent thinking stream with status badges.
* **Key Props**: `title`, `status` (`running`, `completed`, `failed`), `steps` (array of sub-tasks with checkmarks).

### 11. `TitleCertificate`
* **Purpose**: Digital Certificate of Title (`CERT-MCP-XXX`) or Active Digital Rental Pass (`RNT-MCP-XXX`).
* **Key Props**: `certificateId`, `vin`, `ownerName`, `purchasePriceUsd`, `timestamp`, `qrCodeUrl`.

### 12. `LifestylePersonaCard`
* **Purpose**: Radar/score visualization for 4 automotive personas: Family Friendly, Track Performance, Eco & EV, Executive Luxury.
* **Key Props**: `scores` (`family: 88, track: 65, eco: 98, luxury: 78`).
