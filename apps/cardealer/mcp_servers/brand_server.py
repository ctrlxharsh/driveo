"""
Brand-Scoped Production-Grade Model Context Protocol (MCP) Server for cardealer.com
Built with official FastMCP SDK (fastmcp).
"""

import sys
import os
import json
import time
import argparse
from typing import Dict, Any, List, Optional
from datetime import datetime
from fastmcp import FastMCP

from .db import get_db_connection
from .auth import verify_better_auth_session

def create_brand_mcp_server(brand_name: str, api_url: str = "http://localhost:3000") -> FastMCP:
    mcp = FastMCP(f"{brand_name.title()} Brand MCP Server")

    @mcp.tool()
    def search_brand_cars(
        session_token: str,
        model_name: Optional[str] = None,
        keyword: Optional[str] = None,
        model_year: Optional[int] = None,
        min_price_usd: Optional[float] = None,
        max_price_usd: Optional[float] = None,
        max_rental_daily_rate_usd: Optional[float] = None,
        is_rentable_only: bool = False,
        fuel_type: Optional[str] = None,
        body_style: Optional[str] = None,
        category_slug: Optional[str] = None,
        min_horsepower: Optional[int] = None,
        min_seating: Optional[int] = None,
        limit: int = 10,
    ) -> str:
        """
        Search vehicles exclusively within this brand's catalog using exact model name, keyword, or form-entry filters.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        conn = get_db_connection()
        try:
            query = """
            SELECT DISTINCT
                t.id AS trim_id, t.model_year, b.name AS brand, m.name AS model, t.trim_name,
                t.body_style, t.seating_capacity, pw.fuel_type, pw.power_hp, pw.drivetrain, pw.zero_to_sixty_mph,
                p.price_usd, inv.id AS inventory_id, inv.status AS availability, inv.vin, inv.stock_number,
                inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
                fe.mpg_combined, t.primary_image_url
            FROM car_trims t
            JOIN brands b ON t.brand_id = b.id
            JOIN models m ON t.model_id = m.id
            JOIN powertrains pw ON t.id = pw.trim_id
            JOIN pricing p ON t.id = p.trim_id
            JOIN dealer_inventory inv ON t.id = inv.trim_id
            LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
            """
            
            joins = []
            if category_slug:
                joins.append("JOIN trim_categories tc ON t.id = tc.trim_id JOIN categories cat ON tc.category_id = cat.id")

            where_clauses = ["LOWER(b.name) = LOWER(?)", "inv.status = 'AVAILABLE'"]
            params: List[Any] = [brand_name]

            if model_name:
                where_clauses.append("(LOWER(m.name) LIKE ? OR LOWER(t.trim_name) LIKE ?)")
                params.append(f"%{model_name.lower()}%")
                params.append(f"%{model_name.lower()}%")
            if keyword:
                where_clauses.append("(LOWER(m.name) LIKE ? OR LOWER(t.trim_name) LIKE ? OR LOWER(t.body_style) LIKE ? OR LOWER(pw.fuel_type) LIKE ?)")
                params.append(f"%{keyword.lower()}%")
                params.append(f"%{keyword.lower()}%")
                params.append(f"%{keyword.lower()}%")
                params.append(f"%{keyword.lower()}%")
            if model_year:
                where_clauses.append("t.model_year = ?")
                params.append(model_year)
            if category_slug:
                where_clauses.append("LOWER(cat.slug) = LOWER(?)")
                params.append(category_slug)
            if min_price_usd is not None:
                where_clauses.append("p.price_usd >= ?")
                params.append(min_price_usd)
            if max_price_usd is not None:
                where_clauses.append("p.price_usd <= ?")
                params.append(max_price_usd)
            if max_rental_daily_rate_usd is not None:
                where_clauses.append("inv.rental_daily_rate_usd <= ?")
                params.append(max_rental_daily_rate_usd)
            if is_rentable_only:
                where_clauses.append("inv.is_rentable = 1")
            if fuel_type:
                where_clauses.append("LOWER(pw.fuel_type) LIKE ?")
                params.append(f"%{fuel_type.lower()}%")
            if body_style:
                where_clauses.append("LOWER(t.body_style) LIKE ?")
                params.append(f"%{body_style.lower()}%")
            if min_horsepower is not None:
                where_clauses.append("pw.power_hp >= ?")
                params.append(min_horsepower)
            if min_seating is not None:
                where_clauses.append("t.seating_capacity >= ?")
                params.append(min_seating)

            full_query = query + " " + " ".join(joins) + " WHERE " + " AND ".join(where_clauses) + " ORDER BY t.model_year DESC, p.price_usd ASC LIMIT ?"
            params.append(limit)

            cursor = conn.cursor()
            cursor.execute(full_query, params)
            rows = [dict(r) for r in cursor.fetchall()]
            return json.dumps({"brand": brand_name, "count": len(rows), "results": rows}, indent=2)
        finally:
            conn.close()

    @mcp.tool()
    def search_brand_models(session_token: str, query: Optional[str] = None) -> str:
        """
        List all distinct vehicle model lines under this brand (e.g., M3, 3 Series, 5 Series, Model S, etc.).
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            sql = """
            SELECT m.id AS model_id, m.name AS model_name, b.name AS brand_name, m.vehicle_class AS segment,
                   COUNT(DISTINCT t.id) AS available_trims_count,
                   MIN(p.price_usd) AS starting_price_usd,
                   MAX(pw.power_hp) AS max_horsepower
            FROM models m
            JOIN brands b ON m.brand_id = b.id
            JOIN car_trims t ON m.id = t.model_id
            JOIN pricing p ON t.id = p.trim_id
            JOIN powertrains pw ON t.id = pw.trim_id
            WHERE LOWER(b.name) = LOWER(?)
            """
            params: List[Any] = [brand_name]
            if query:
                sql += " AND LOWER(m.name) LIKE ?"
                params.append(f"%{query.lower()}%")
            sql += " GROUP BY m.id ORDER BY m.name ASC"

            cursor.execute(sql, params)
            rows = [dict(r) for r in cursor.fetchall()]
            return json.dumps({"brand": brand_name, "models": rows}, indent=2)
        finally:
            conn.close()

    @mcp.tool()
    def get_brand_model_trims(session_token: str, model_name: str, model_year: Optional[int] = None) -> str:
        """
        Retrieve all available showroom trims and specifications for a specific vehicle model name.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            sql = """
            SELECT 
                t.id AS trim_id, t.model_year, b.name AS brand, m.name AS model, t.trim_name,
                t.body_style, t.seating_capacity, pw.fuel_type, pw.power_hp, pw.torque_nm, pw.drivetrain, pw.zero_to_sixty_mph,
                p.price_usd, inv.id AS inventory_id, inv.status AS availability, inv.vin, inv.stock_number,
                inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
                fe.mpg_combined, t.primary_image_url
            FROM car_trims t
            JOIN brands b ON t.brand_id = b.id
            JOIN models m ON t.model_id = m.id
            JOIN powertrains pw ON t.id = pw.trim_id
            JOIN pricing p ON t.id = p.trim_id
            JOIN dealer_inventory inv ON t.id = inv.trim_id
            LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
            WHERE LOWER(b.name) = LOWER(?) AND (LOWER(m.name) LIKE ? OR LOWER(t.trim_name) LIKE ?) AND inv.status = 'AVAILABLE'
            """
            params: List[Any] = [brand_name, f"%{model_name.lower()}%", f"%{model_name.lower()}%"]
            if model_year:
                sql += " AND t.model_year = ?"
                params.append(model_year)
            sql += " ORDER BY t.model_year DESC, p.price_usd ASC"

            cursor.execute(sql, params)
            rows = [dict(r) for r in cursor.fetchall()]
            return json.dumps({"brand": brand_name, "model": model_name, "trims_count": len(rows), "trims": rows}, indent=2)
        finally:
            conn.close()

    @mcp.tool()
    def traverse_database_catalog(session_token: str, target: str) -> str:
        """
        Traverse structural catalog hierarchy (target: 'brands' | 'models' | 'categories' | 'inventory_summary').
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            if target == "brands":
                cursor.execute("SELECT id, name, origin_country, website_url FROM brands ORDER BY name ASC")
                return json.dumps([dict(r) for r in cursor.fetchall()], indent=2)
            elif target == "models":
                cursor.execute("""
                    SELECT m.id, m.name, b.name AS brand, m.segment 
                    FROM models m JOIN brands b ON m.brand_id = b.id 
                    WHERE LOWER(b.name) = LOWER(?) ORDER BY m.name ASC
                """, (brand_name,))
                return json.dumps([dict(r) for r in cursor.fetchall()], indent=2)
            elif target == "categories":
                cursor.execute("SELECT id, slug, name, description, color FROM categories ORDER BY sort_order ASC")
                return json.dumps([dict(r) for r in cursor.fetchall()], indent=2)
            elif target == "inventory_summary":
                cursor.execute("""
                    SELECT 
                        inv.status, COUNT(*) as count,
                        AVG(inv.listing_price_usd) as avg_price_usd,
                        AVG(inv.rental_daily_rate_usd) as avg_rental_rate_usd
                    FROM dealer_inventory inv
                    JOIN car_trims t ON inv.trim_id = t.id
                    JOIN brands b ON t.brand_id = b.id
                    WHERE LOWER(b.name) = LOWER(?)
                    GROUP BY inv.status
                """, (brand_name,))
                return json.dumps([dict(r) for r in cursor.fetchall()], indent=2)
            else:
                return json.dumps({"error": f"Invalid target '{target}'. Choose one of: 'brands', 'models', 'categories', 'inventory_summary'"})
        finally:
            conn.close()

    @mcp.tool()
    def get_vehicle_specifications(session_token: str, trim_id: int) -> str:
        """
        Retrieve complete mechanical, dimensional, fuel efficiency, and AI persona scores for a trim ID.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT 
                    t.id AS trim_id, t.model_year, b.name AS brand, m.name AS model, t.trim_name,
                    t.body_style, t.doors, t.seating_capacity,
                    pw.fuel_type, pw.power_hp, pw.torque_nm, pw.transmission_type, pw.drivetrain, pw.zero_to_sixty_mph,
                    dw.length_mm, dw.width_mm, dw.curb_weight_kg, dw.cargo_capacity_liters,
                    p.price_usd, inv.id AS inventory_id, inv.vin, inv.stock_number, inv.status,
                    inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
                    ai.lifestyle_tags, ai.practicality_score, ai.performance_score, ai.luxury_score, ai.summary_description
                FROM car_trims t
                JOIN brands b ON t.brand_id = b.id
                JOIN models m ON t.model_id = m.id
                JOIN powertrains pw ON t.id = pw.trim_id
                JOIN pricing p ON t.id = p.trim_id
                JOIN dealer_inventory inv ON t.id = inv.trim_id
                LEFT JOIN dimensions_weights dw ON t.id = dw.trim_id
                LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
                WHERE t.id = ? AND LOWER(b.name) = LOWER(?)
            """, (trim_id, brand_name))
            row = cursor.fetchone()
            if not row:
                return json.dumps({"error": f"Trim ID {trim_id} not found under brand {brand_name}"})
            return json.dumps(dict(row), indent=2)
        finally:
            conn.close()

    @mcp.tool()
    def check_rental_availability(
        session_token: str,
        inventory_id: int,
        start_date: str,
        end_date: str,
        include_insurance: bool = True
    ) -> str:
        """
        Inspect availability calendar and calculate total rental costs for specified dates.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT inv.id, inv.trim_id, inv.status, inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
                       t.trim_name, m.name AS model, b.name AS brand
                FROM dealer_inventory inv
                JOIN car_trims t ON inv.trim_id = t.id
                JOIN models m ON t.model_id = m.id
                JOIN brands b ON t.brand_id = b.id
                WHERE inv.id = ? AND LOWER(b.name) = LOWER(?)
            """, (inventory_id, brand_name))
            inv = cursor.fetchone()
            if not inv:
                return json.dumps({"error": f"Inventory #{inventory_id} not found under brand {brand_name}"})

            if not inv["is_rentable"] or inv["status"] != "AVAILABLE":
                return json.dumps({"available": False, "reason": f"Vehicle is not rentable or currently {inv['status']}"})

            # Check overlap with existing active rentals
            cursor.execute("""
                SELECT COUNT(*) as conflicts FROM car_rentals
                WHERE inventory_id = ? AND status = 'ACTIVE'
                  AND NOT (end_date < ? OR start_date > ?)
            """, (inventory_id, start_date, end_date))
            conflicts = cursor.fetchone()["conflicts"]

            if conflicts > 0:
                return json.dumps({"available": False, "reason": "Vehicle has conflicting active rental reservations for requested dates."})

            # Calculate itemized rental price
            try:
                d1 = datetime.strptime(start_date, "%Y-%m-%d")
                d2 = datetime.strptime(end_date, "%Y-%m-%d")
                days = max(1, (d2 - d1).days)
            except Exception:
                return json.dumps({"error": "Invalid date format. Use YYYY-MM-DD"})

            daily_rate = inv["rental_daily_rate_usd"] or 99.0
            rental_subtotal = round(days * daily_rate, 2)
            security_deposit = inv["security_deposit_usd"] or 500.0
            insurance_total = round(days * 15.0, 2) if include_insurance else 0.0
            total_payable = round(rental_subtotal + security_deposit + insurance_total, 2)

            return json.dumps({
                "available": True,
                "inventory_id": inventory_id,
                "vehicle": f"{inv['brand']} {inv['model']} {inv['trim_name']}",
                "start_date": start_date,
                "end_date": end_date,
                "total_days": days,
                "daily_rate_usd": daily_rate,
                "rental_subtotal_usd": rental_subtotal,
                "security_deposit_usd": security_deposit,
                "insurance_addon_usd": insurance_total,
                "total_payable_usd": total_payable,
            }, indent=2)
        finally:
            conn.close()

    @mcp.tool()
    def buy_brand_vehicle(
        session_token: str,
        inventory_id: int,
        payment_method: str = "MCP_AUTONOMOUS_BUY"
    ) -> str:
        """
        Execute an atomic 1-Click Purchase on behalf of the authenticated Better-Auth user.
        Locks inventory to 'SOLD' and issues ownership title certificate.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        user_id = user_sess["user_id"]
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                SELECT inv.id, inv.trim_id, inv.status, inv.listing_price_usd, inv.vin, b.name AS brand, m.name AS model, t.trim_name
                FROM dealer_inventory inv
                JOIN car_trims t ON inv.trim_id = t.id
                JOIN models m ON t.model_id = m.id
                JOIN brands b ON t.brand_id = b.id
                WHERE inv.id = ? AND LOWER(b.name) = LOWER(?)
            """, (inventory_id, brand_name))
            inv = cursor.fetchone()

            if not inv:
                return json.dumps({"success": False, "error": f"Vehicle #{inventory_id} not found under brand {brand_name}"})
            if inv["status"] != "AVAILABLE":
                return json.dumps({"success": False, "error": f"Vehicle is currently {inv['status']}. Cannot purchase."})

            # Atomic database transaction
            conn.execute("BEGIN TRANSACTION")
            conn.execute("UPDATE dealer_inventory SET status = 'SOLD' WHERE id = ?", (inventory_id,))
            res = conn.execute("""
                INSERT INTO user_purchases (
                    user_id, inventory_id, trim_id, purchase_price_usd, status, payment_method, notes
                ) VALUES (?, ?, ?, ?, 'COMPLETED', ?, ?)
            """, (
                user_id,
                inventory_id,
                inv["trim_id"],
                inv["listing_price_usd"],
                payment_method,
                f"Autonomous MCP purchase executed for VIN {inv['vin']} by user {user_sess['name']} ({user_sess['email']})"
            ))
            conn.commit()

            purchase_id = res.lastrowid
            return json.dumps({
                "success": True,
                "certificate_id": f"CERT-MCP-{purchase_id}",
                "vin": inv["vin"],
                "purchase_price_usd": inv["listing_price_usd"],
                "vehicle": f"{inv['brand']} {inv['model']} {inv['trim_name']}",
                "owner_user_id": user_id,
                "owner_name": user_sess["name"],
                "owner_email": user_sess["email"],
                "message": f"Successfully purchased {brand_name} vehicle! Digital title issued to garage."
            }, indent=2)
        except Exception as e:
            conn.rollback()
            return json.dumps({"success": False, "error": str(e)})
        finally:
            conn.close()

    @mcp.tool()
    def rent_brand_vehicle(
        session_token: str,
        inventory_id: int,
        start_date: str,
        end_date: str,
        include_insurance: bool = True,
        payment_method: str = "MCP_AUTONOMOUS_RENTAL"
    ) -> str:
        """
        Execute an atomic direct rental booking on behalf of the authenticated Better-Auth user.
        Locks inventory to 'RENTED' and generates a rental contract code.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        user_id = user_sess["user_id"]
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            cursor.execute("""
                SELECT inv.id, inv.trim_id, inv.status, inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
                       inv.vin, b.name AS brand, m.name AS model, t.trim_name
                FROM dealer_inventory inv
                JOIN car_trims t ON inv.trim_id = t.id
                JOIN models m ON t.model_id = m.id
                JOIN brands b ON t.brand_id = b.id
                WHERE inv.id = ? AND LOWER(b.name) = LOWER(?)
            """, (inventory_id, brand_name))
            inv = cursor.fetchone()

            if not inv:
                return json.dumps({"success": False, "error": f"Vehicle #{inventory_id} not found under brand {brand_name}"})
            if not inv["is_rentable"] or inv["status"] != "AVAILABLE":
                return json.dumps({"success": False, "error": f"Vehicle is not rentable or currently {inv['status']}."})

            try:
                d1 = datetime.strptime(start_date, "%Y-%m-%d")
                d2 = datetime.strptime(end_date, "%Y-%m-%d")
                days = max(1, (d2 - d1).days)
            except Exception:
                return json.dumps({"success": False, "error": "Invalid date format. Use YYYY-MM-DD"})

            daily_rate = inv["rental_daily_rate_usd"] or 99.0
            rental_subtotal = round(days * daily_rate, 2)
            security_deposit = inv["security_deposit_usd"] or 500.0
            insurance_total = round(days * 15.0, 2) if include_insurance else 0.0
            total_paid = round(rental_subtotal + security_deposit + insurance_total, 2)

            rental_code = f"RNT-MCP-{int(time.time())}"
            txn_id = f"TXN-MCP-{int(time.time())}"

            # Atomic database transaction
            conn.execute("BEGIN TRANSACTION")
            conn.execute("UPDATE dealer_inventory SET status = 'RENTED' WHERE id = ?", (inventory_id,))
            conn.execute("""
                INSERT INTO car_rentals (
                    rental_code, user_id, inventory_id, start_date, end_date, total_days,
                    daily_rate_usd, rental_total_usd, security_deposit_usd, insurance_addon_usd,
                    total_paid_usd, status, deposit_status, payment_method, transaction_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 'HELD', ?, ?)
            """, (
                rental_code, user_id, inventory_id, start_date, end_date, days,
                daily_rate, rental_subtotal, security_deposit, insurance_total,
                total_paid, payment_method, txn_id
            ))
            conn.commit()

            return json.dumps({
                "success": True,
                "rental_code": rental_code,
                "transaction_id": txn_id,
                "inventory_id": inventory_id,
                "vehicle": f"{inv['brand']} {inv['model']} {inv['trim_name']}",
                "vin": inv["vin"],
                "tenant_user_id": user_id,
                "tenant_name": user_sess["name"],
                "start_date": start_date,
                "end_date": end_date,
                "total_days": days,
                "total_paid_usd": total_paid,
                "deposit_status": "HELD ($" + str(security_deposit) + ")",
                "message": f"Successfully rented {brand_name} vehicle! Active reservation logged."
            }, indent=2)
        except Exception as e:
            conn.rollback()
            return json.dumps({"success": False, "error": str(e)})
        finally:
            conn.close()

    @mcp.tool()
    def initiate_brand_checkout(
        session_token: str,
        inventory_id: int,
        type: str = "PURCHASE",
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        include_insurance: bool = True
    ) -> str:
        """
        Create a hosted payment session & receive a checkout_url for human-in-the-loop completion.
        Requires a valid Better-Auth session_token.
        """
        import urllib.request
        import urllib.error

        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        payload = json.dumps({
            "inventoryId": inventory_id,
            "userId": user_sess["user_id"],
            "type": type.upper(),
            "startDate": start_date,
            "endDate": end_date,
            "includeInsurance": include_insurance,
            "customerName": user_sess["name"],
            "customerEmail": user_sess["email"],
        }).encode("utf-8")

        try:
            req = urllib.request.Request(
                f"{api_url}/api/payment/create-session",
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                data["instruction"] = "Open checkout_url in a browser to complete payment."
                return json.dumps(data, indent=2)
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8")
            return json.dumps({"error": f"HTTP {e.code}: {body}"})
        except Exception as e:
            return json.dumps({"error": str(e)})

    return mcp
