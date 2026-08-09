import pytest
import os
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.db import get_db_connection, execute_query
from app.agent.tools import (
    search_brand_cars,
    get_vehicle_specifications,
    buy_brand_vehicle,
    rent_brand_vehicle
)
from app.a2ui.generator import (
    generate_reasoning_step,
    generate_car_card,
    generate_compare_table,
    generate_finance_card,
    generate_payment_card,
    generate_title_certificate
)

def test_sqlite_database_connection():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM car_trims")
    count = cursor.fetchone()[0]
    conn.close()
    assert count == 3258


def test_search_brand_cars():
    vehicles = search_brand_cars(brand="BMW", limit=5)
    assert len(vehicles) > 0
    assert vehicles[0]["brand"].lower() == "bmw"

def test_get_vehicle_specifications():
    vehicles = search_brand_cars(limit=1)
    assert len(vehicles) > 0
    trim_id = vehicles[0]["trim_id"]
    specs = get_vehicle_specifications(trim_id)
    assert specs is not None
    assert "power_hp" in specs
    assert "zero_to_sixty_mph" in specs

def test_a2ui_generation():
    vehicles = search_brand_cars(limit=2)
    assert len(vehicles) >= 2
    
    car_card = generate_car_card(vehicles[0])
    assert car_card.component == "CarCard"
    assert car_card.props["brand"] == vehicles[0]["brand"]

    compare_table = generate_compare_table(vehicles)
    assert compare_table.component == "CompareTable"
    assert len(compare_table.props["trims"]) == 2

    pay_card = generate_payment_card(vehicles[0]["inventory_id"], vehicles[0])
    assert pay_card.component == "PaymentCard"
    assert pay_card.props["inventoryId"] == vehicles[0]["inventory_id"]

def test_buy_vehicle_transaction():
    vehicles = search_brand_cars(limit=1)
    assert len(vehicles) > 0
    inv_id = vehicles[0]["inventory_id"]
    res = buy_brand_vehicle(inv_id, payment_method="CARD", user_name="Test Buyer")
    assert res["success"] is True
    assert "certificate_id" in res
    assert res["certificate_id"].startswith("CERT-GATEWAY-") or res["certificate_id"].startswith("CERT-MCP-")

def test_create_payment_session_synthetic_id():
    from app.agent.tools import create_dealership_payment_session
    res = create_dealership_payment_session(
        inventory_id=12345,
        user_id="usr_test",
        user_name="Sarah Chen",
        user_email="harsh.awasthik@gmail.com",
        action_type="RENTAL"
    )
    assert "error" not in res
    assert "session_id" in res
    assert res["session_id"].startswith("pay_sess_")
    assert res["type"] == "RENTAL"

