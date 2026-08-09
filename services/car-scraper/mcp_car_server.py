"""
Model Context Protocol (MCP) Server for Car Recommendation & Dealership Inventory
Exposes standard MCP tools for LLMs/AI agents to query car_database.sqlite
"""

import os
import sys
import json
import sqlite3
from typing import Dict, Any, List, Optional
from fastmcp import FastMCP

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

def resolve_db_path() -> str:
    env_db = os.getenv('DB_PATH')
    if env_db and os.path.exists(env_db):
        return env_db
    local_db = os.path.join(BASE_DIR, 'car_database.sqlite')
    if os.path.exists(local_db):
        return local_db
    cardealer_db = os.path.abspath(os.path.join(BASE_DIR, '..', '..', 'apps', 'cardealer', 'car_database.sqlite'))
    if os.path.exists(cardealer_db):
        return cardealer_db
    return env_db or local_db

mcp = FastMCP("Car Catalog MCP Server")

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(resolve_db_path())
    conn.row_factory = sqlite3.Row
    return conn

# Tool 1: search_cars
@mcp.tool()
def search_cars(
    min_price_usd: Optional[float] = None,
    max_price_usd: Optional[float] = None,
    body_styles: Optional[List[str]] = None,
    fuel_types: Optional[List[str]] = None,
    min_horsepower: Optional[int] = None,
    min_seating: Optional[int] = None,
    must_have_sunroof: Optional[bool] = None,
    must_have_leather: Optional[bool] = None,
    only_available: bool = True,
    limit: int = 10
) -> List[Dict[str, Any]]:
    """
    Search vehicle catalog by budget, body style, powertrain, and features.
    only_available = True excludes cars without fixed pricing.
    """
    conn = get_db_connection()
    query = """
    SELECT 
        t.id AS trim_id, t.model_year, b.name AS brand, m.name AS model, t.trim_name,
        t.body_style, t.seating_capacity, t.market_region,
        pw.fuel_type, pw.power_hp, pw.torque_nm, pw.transmission_type, pw.drivetrain,
        p.price_usd, p.original_price, p.original_currency, p.is_price_fixed,
        inv.status AS availability_status, inv.stock_number,
        fe.mpg_combined, fe.liters_per_100km,
        kf.has_sunroof_moonroof, kf.has_leather_seats, kf.safety_rating_stars,
        t.primary_image_url
    FROM car_trims t
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    JOIN powertrains pw ON t.id = pw.trim_id
    JOIN pricing p ON t.id = p.trim_id
    JOIN dealer_inventory inv ON t.id = inv.trim_id
    LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
    LEFT JOIN key_features kf ON t.id = kf.trim_id
    WHERE 1=1
    """
    params = []
    if only_available:
        query += " AND inv.status = 'AVAILABLE' AND p.is_price_fixed = 1 AND p.price_usd > 0"
    if min_price_usd is not None:
        query += " AND p.price_usd >= ?"
        params.append(min_price_usd)
    if max_price_usd is not None:
        query += " AND p.price_usd <= ?"
        params.append(max_price_usd)
    if min_horsepower is not None:
        query += " AND pw.power_hp >= ?"
        params.append(min_horsepower)
    if min_seating is not None:
        query += " AND t.seating_capacity >= ?"
        params.append(min_seating)
    if must_have_sunroof:
        query += " AND kf.has_sunroof_moonroof = 1"
    if must_have_leather:
        query += " AND kf.has_leather_seats = 1"
        
    if body_styles:
        placeholders = ','.join(['?'] * len(body_styles))
        query += f" AND t.body_style IN ({placeholders})"
        params.extend(body_styles)
        
    if fuel_types:
        placeholders = ','.join(['?'] * len(fuel_types))
        query += f" AND pw.fuel_type IN ({placeholders})"
        params.extend(fuel_types)
        
    query += " ORDER BY t.model_year DESC, p.price_usd ASC LIMIT ?"
    params.append(limit)
    
    cursor = conn.cursor()
    cursor.execute(query, params)
    results = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return results

# Tool 2: recommend_by_persona
@mcp.tool()
def recommend_by_persona(
    persona: str,
    max_budget_usd: float,
    min_year: int = 2016,
    limit: int = 5
) -> List[Dict[str, Any]]:
    """
    Returns AI-curated car recommendations based on buyer lifestyle persona:
    Options: 'family_friendly', 'daily_commuter', 'performance_sport', 'luxury_executive', 'budget_value', 'eco_friendly'
    """
    conn = get_db_connection()
    persona_map = {
        'family_friendly': ('Family Friendly', 'ai.practicality_score DESC'),
        'daily_commuter': ('Daily Commuter', 'ai.fuel_economy_score DESC'),
        'performance_sport': ('Performance & Sport', 'ai.performance_score DESC'),
        'luxury_executive': ('Luxury Executive', 'ai.luxury_score DESC'),
        'budget_value': ('Budget Value', 'ai.budget_friendly_score DESC'),
        'eco_friendly': ('Eco Friendly', 'ai.fuel_economy_score DESC')
    }
    
    tag, order_clause = persona_map.get(persona, ('Daily Commuter', 'ai.practicality_score DESC'))
    
    query = f"""
    SELECT 
        t.id AS trim_id, t.model_year, b.name AS brand, m.name AS model, t.trim_name,
        t.body_style, pw.fuel_type, pw.power_hp, pw.drivetrain,
        p.price_usd, fe.mpg_combined,
        ai.lifestyle_tags, ai.practicality_score, ai.performance_score, ai.fuel_economy_score, ai.luxury_score,
        ai.summary_description, t.primary_image_url
    FROM car_trims t
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    JOIN powertrains pw ON t.id = pw.trim_id
    JOIN pricing p ON t.id = p.trim_id
    JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
    LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
    WHERE p.price_usd <= ? AND t.model_year >= ? AND ai.lifestyle_tags LIKE ?
    ORDER BY {order_clause}, p.price_usd ASC
    LIMIT ?
    """
    
    cursor = conn.cursor()
    cursor.execute(query, (max_budget_usd, min_year, f"%{tag}%", limit))
    results = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return results

# Tool 3: compare_vehicles
@mcp.tool()
def compare_vehicles(trim_ids: List[int]) -> List[Dict[str, Any]]:
    """
    Provides side-by-side comparison of 2 or more vehicle trims.
    """
    if not trim_ids:
        return []
    conn = get_db_connection()
    placeholders = ','.join(['?'] * len(trim_ids))
    query = f"""
    SELECT 
        t.id AS trim_id, t.model_year, b.name AS brand, m.name AS model, t.trim_name,
        t.body_style, t.seating_capacity, t.market_region,
        pw.fuel_type, pw.power_hp, pw.torque_nm, pw.displacement_liters, pw.transmission_type, pw.drivetrain,
        dw.length_mm, dw.width_mm, dw.height_mm, dw.curb_weight_kg, dw.cargo_capacity_liters,
        fe.mpg_combined, fe.liters_per_100km,
        p.price_usd, p.original_price, p.original_currency,
        t.primary_image_url
    FROM car_trims t
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    JOIN powertrains pw ON t.id = pw.trim_id
    JOIN pricing p ON t.id = p.trim_id
    LEFT JOIN dimensions_weights dw ON t.id = dw.trim_id
    LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
    WHERE t.id IN ({placeholders})
    """
    cursor = conn.cursor()
    cursor.execute(query, trim_ids)
    results = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return results

# Tool 4: get_dealership_inventory
@mcp.tool()
def get_dealership_inventory(
    condition: Optional[str] = None,
    max_price_usd: Optional[float] = None,
    max_mileage: Optional[int] = None,
    limit: int = 10
) -> List[Dict[str, Any]]:
    """
    Query available stock in dealership inventory.
    """
    conn = get_db_connection()
    query = """
    SELECT 
        i.id AS inventory_id, i.stock_number, i.vin, i.condition, i.mileage,
        i.listing_price_usd, i.exterior_color, i.interior_color, i.dealer_location,
        b.name AS brand, m.name AS model, t.trim_name, t.model_year, t.body_style,
        pw.fuel_type, pw.power_hp, t.primary_image_url
    FROM dealer_inventory i
    JOIN car_trims t ON i.trim_id = t.id
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    JOIN powertrains pw ON t.id = pw.trim_id
    WHERE i.status = 'AVAILABLE'
    """
    params = []
    if condition:
        query += " AND i.condition = ?"
        params.append(condition.upper())
    if max_price_usd:
        query += " AND i.listing_price_usd <= ?"
        params.append(max_price_usd)
    if max_mileage:
        query += " AND i.mileage <= ?"
        params.append(max_mileage)
        
    query += " ORDER BY i.listing_price_usd ASC LIMIT ?"
    params.append(limit)
    
    cursor = conn.cursor()
    cursor.execute(query, params)
    results = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return results

if __name__ == '__main__':
    if '--test' in sys.argv:
        print("Testing MCP Car Server Tools...")
        print("\n1. Search Hybrid Cars under $45,000 USD:")
        hybrids = search_cars(fuel_types=['Hybrid', 'Plug-in Hybrid'], max_price_usd=45000, limit=2)
        print(json.dumps(hybrids, indent=2))
        
        print("\n2. AI Recommendation for 'family_friendly' persona under $50,000 USD:")
        family = recommend_by_persona('family_friendly', max_budget_usd=50000, limit=2)
        print(json.dumps(family, indent=2))
        
        print("\n3. Dealership In-Stock Pre-Owned Inventory:")
        inventory = get_dealership_inventory(condition='CERTIFIED_PRE_OWNED', limit=2)
        print(json.dumps(inventory, indent=2))
    else:
        mcp.run()

