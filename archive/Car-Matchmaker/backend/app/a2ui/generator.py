import time
from typing import Dict, Any, List, Optional
from ..schemas.chat import A2UISurface, A2UIComponent

def generate_reasoning_step(title: str, steps: List[Dict[str, Any]], status: str = "completed") -> A2UIComponent:
    return A2UIComponent(
        component="ReasoningStepper",
        id=f"step_{int(time.time()*1000)}",
        props={
            "title": title,
            "status": status,
            "steps": steps,
        }
    )

def generate_car_card(vehicle: Dict[str, Any]) -> A2UIComponent:
    return A2UIComponent(
        component="CarCard",
        id=f"car_{vehicle.get('inventory_id', vehicle.get('trim_id'))}",
        props={
            "inventoryId": vehicle.get("inventory_id"),
            "trimId": vehicle.get("trim_id"),
            "brand": vehicle.get("brand"),
            "model": vehicle.get("model"),
            "trimName": vehicle.get("trim_name"),
            "modelYear": vehicle.get("model_year", 2024),
            "priceUsd": vehicle.get("price_usd", vehicle.get("listing_price_usd", 45000)),
            "rentalDailyRateUsd": vehicle.get("rental_daily_rate_usd", 119),
            "isRentable": bool(vehicle.get("is_rentable", True)),
            "primaryImageUrl": vehicle.get("primary_image_url") or "/images/cars/placeholder.webp",
            "powerHp": vehicle.get("power_hp", 300),
            "zeroToSixtyMph": vehicle.get("zero_to_sixty_mph", 5.2),
            "fuelType": vehicle.get("fuel_type", "Gasoline"),
            "electricRangeMiles": vehicle.get("electric_range_miles"),
            "mpgCombined": vehicle.get("mpg_combined"),
            "seatingCapacity": vehicle.get("seating_capacity", 5),
            "bodyStyle": vehicle.get("body_style", "SUV"),
            "drivetrain": vehicle.get("drivetrain", "AWD"),
            "personaScore": vehicle.get("practicality_score") or vehicle.get("performance_score") or 92,
            "lifestyleTags": vehicle.get("lifestyle_tags", "Family, Efficiency, Modern"),
            "availability": vehicle.get("availability", "AVAILABLE")
        }
    )

def generate_recommendation_card(vehicle_name: str, fit_score: int, reasons: List[str], tradeoffs: List[str], persona_category: str) -> A2UIComponent:
    return A2UIComponent(
        component="RecommendationCard",
        id=f"rec_{int(time.time()*1000)}",
        props={
            "vehicleName": vehicle_name,
            "fitScore": fit_score,
            "personaCategory": persona_category,
            "matchingReasons": reasons,
            "tradeoffs": tradeoffs
        }
    )

def generate_compare_table(trims: List[Dict[str, Any]]) -> A2UIComponent:
    return A2UIComponent(
        component="CompareTable",
        id=f"compare_{int(time.time()*1000)}",
        props={
            "title": "Side-by-Side Technical Comparison",
            "trims": trims
        }
    )

def generate_pros_cons_table(vehicle_name: str, pros: List[str], cons: List[str]) -> A2UIComponent:
    return A2UIComponent(
        component="ProsConsTable",
        id=f"proscons_{int(time.time()*1000)}",
        props={
            "vehicleName": vehicle_name,
            "pros": pros,
            "cons": cons
        }
    )

def generate_finance_card(price_usd: float, estimated_monthly: float = 649, down_payment: float = 5000, term_months: int = 48) -> A2UIComponent:
    return A2UIComponent(
        component="FinanceCard",
        id=f"fin_{int(time.time()*1000)}",
        props={
            "priceUsd": price_usd,
            "downPaymentUsd": down_payment,
            "termMonths": term_months,
            "interestRatePercent": 4.9,
            "estimatedMonthlyUsd": estimated_monthly
        }
    )

def generate_dealer_card(brand: str = "BMW", stock_count: int = 14) -> A2UIComponent:
    return A2UIComponent(
        component="DealerCard",
        id=f"dealer_{int(time.time()*1000)}",
        props={
            "dealershipName": f"Cardealer {brand} Luxury Pavilion",
            "dealerPrincipal": "Alex Vance (Verified Dealer Principal)",
            "location": "North America / European Express Fleet",
            "verifiedBadge": True,
            "availableStockCount": stock_count,
            "supportPhone": "+1 (800) 555-AUTO"
        }
    )

def generate_test_drive_card(inventory_id: int, vehicle_name: str) -> A2UIComponent:
    return A2UIComponent(
        component="TestDriveCard",
        id=f"testdrive_{inventory_id}",
        props={
            "inventoryId": inventory_id,
            "vehicleName": vehicle_name,
            "deliveryOptions": ["Home Concierge Delivery", "Showroom Pavilion Experience"],
            "availableSlots": ["10:00 AM - 12:00 PM", "02:00 PM - 04:00 PM", "05:00 PM - 07:00 PM"]
        }
    )

def generate_form_card(current_filters: Dict[str, Any]) -> A2UIComponent:
    return A2UIComponent(
        component="FormCard",
        id=f"form_{int(time.time()*1000)}",
        props={
            "title": "Interactive Preference Tuning",
            "budgetMaxUsd": current_filters.get("budget_max_usd") or 65000,
            "dailyRateMaxUsd": current_filters.get("daily_rate_max_usd") or 140,
            "fuelType": current_filters.get("fuel_type") or "Electric",
            "bodyStyle": current_filters.get("body_style") or "SUV",
            "minSeating": current_filters.get("min_seating") or 5,
            "mode": current_filters.get("mode") or "BUY"
        }
    )

def generate_payment_card(inventory_id: int, vehicle: Dict[str, Any], mode: str = "PURCHASE") -> A2UIComponent:
    price = vehicle.get("price_usd") or vehicle.get("listing_price_usd") or 52490
    daily_rate = vehicle.get("rental_daily_rate_usd") or 119
    deposit = vehicle.get("security_deposit_usd") or 500
    
    return A2UIComponent(
        component="PaymentCard",
        id=f"pay_{inventory_id}",
        props={
            "inventoryId": inventory_id,
            "vehicle": f"{vehicle.get('brand')} {vehicle.get('model')} {vehicle.get('trim_name')}",
            "vin": vehicle.get("vin", "1HGCR2F83HA00142"),
            "primaryImageUrl": vehicle.get("primary_image_url") or "/images/cars/placeholder.webp",
            "mode": mode.upper(),
            "priceUsd": price,
            "rentalDailyRateUsd": daily_rate,
            "totalDays": 4 if mode.upper() == "RENTAL" else 1,
            "securityDepositUsd": deposit if mode.upper() == "RENTAL" else 0,
            "insuranceAddonUsd": 60 if mode.upper() == "RENTAL" else 0,
            "totalPayableUsd": (daily_rate * 4 + deposit + 60) if mode.upper() == "RENTAL" else price,
            "supportedMethods": ["CARD", "UPI", "NET_BANKING", "EMI"]
        }
    )

def generate_title_certificate(cert_data: Dict[str, Any]) -> A2UIComponent:
    cert_type = cert_data.get("type", "PURCHASE")
    owner_or_tenant = cert_data.get("owner_name") or cert_data.get("tenant_name", "Sarah Chen")
    price_or_total = cert_data.get("purchase_price_usd") or cert_data.get("total_paid_usd", 52490)
    
    return A2UIComponent(
        component="TitleCertificate",
        id=f"cert_{int(time.time()*1000)}",
        props={
            "certificateId": cert_data.get("certificate_id") or cert_data.get("rental_code", "CERT-MCP-1001"),
            "vin": cert_data.get("vin", "1HGCR2F83HA00142"),
            "vehicle": cert_data.get("vehicle", "Tesla Model Y Long Range AWD"),
            "primaryImageUrl": cert_data.get("primary_image_url"),
            "ownerName": owner_or_tenant,
            "purchasePriceUsd": price_or_total,
            "timestamp": cert_data.get("timestamp", datetime.utcnow().strftime("%B %d, %Y - %H:%M UTC")),
            "type": cert_type,
            "startDate": cert_data.get("start_date"),
            "endDate": cert_data.get("end_date"),
            "totalDays": cert_data.get("total_days"),
            "securityDepositUsd": cert_data.get("security_deposit_usd"),
            "depositStatus": cert_data.get("deposit_status"),
            "qrCodeUrl": "/images/cert-qr.svg"
        }
    )
