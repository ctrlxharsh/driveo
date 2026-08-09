import json
import time
import asyncio
from typing import Dict, Any, Optional
from fastapi import FastAPI, Request, HTTPException, Depends, Header, Body
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse

from .config import settings
from .schemas.chat import ChatRequest, MCPActionRequest, AuthSessionPayload
from .agent.deep_agent import run_deep_agent_stream
from .agent.tools import (
    search_brand_cars,
    search_brand_models,
    get_brand_model_trims,
    get_vehicle_specifications,
    create_dealership_payment_session,
    verify_and_settle_dealership_payment,
    buy_brand_vehicle,
    rent_brand_vehicle
)
from .a2ui.generator import generate_title_certificate, generate_payment_card
from .mcp_manager import mcp_registry
from .db import get_db_connection

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI Car Matchmaker & Autonomous Buying Engine powered by LangChain Deep Agents, Google A2UI, and FastMCP."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def verify_better_auth_session(session_token: Optional[str]) -> Optional[Dict[str, Any]]:
    """
    Validate a Better-Auth session token against SQLite session and user tables.
    """
    if not session_token:
        return None
    conn = get_db_connection()
    try:
        now_ms = int(time.time() * 1000)
        cursor = conn.cursor()
        cursor.execute("""
            SELECT s.id AS session_id, s.userId AS user_id, s.expiresAt, u.name, u.email, u.role, u.image
            FROM session s
            JOIN user u ON s.userId = u.id
            WHERE s.token = ? AND s.expiresAt > ?
        """, (session_token, now_ms))
        row = cursor.fetchone()
        return dict(row) if row else None
    finally:
        conn.close()

DEMO_USERS = {
    "dealer": {
        "id": "usr_dealer_alex_vance",
        "name": "Alex Vance (Dealer Principal)",
        "email": "ctrlxharsh@gmail.com",
        "role": "dealer",
        "image": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80",
        "title": "Verified Dealer Principal",
        "token": "sess_dealer_demo"
    },
    "user": {
        "id": "usr_buyer_sarah_chen",
        "name": "Sarah Chen (Vehicle Buyer)",
        "email": "harsh.awasthik@gmail.com",
        "role": "user",
        "image": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        "title": "Verified Vehicle Buyer",
        "token": "sess_buyer_demo"
    }
}

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database_connected": True
    }

@app.get("/api/auth/session")
async def get_session(request: Request, authorization: Optional[str] = Header(None)):
    """
    Verify or retrieve the active Better-Auth session.
    """
    token = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
    if not token:
        token = request.query_params.get("session_token")

    if token:
        user_sess = verify_better_auth_session(token)
        if user_sess:
            return {"user": user_sess, "session_token": token, "authenticated": True}

    return {"user": None, "authenticated": False, "message": "No active Better-Auth session found. Please sign in."}

@app.post("/api/auth/session")
async def handle_auth_session(body: AuthSessionPayload):
    """
    Authenticate, register, or demo-login into Better-Auth SQLite session.
    """
    conn = get_db_connection()
    now_ms = int(time.time() * 1000)
    expires_at = now_ms + (1000 * 60 * 60 * 24 * 7) # 7 days

    try:
        cursor = conn.cursor()

        if body.action in ["demo_login", "switch_role"]:
            demo_key = "dealer" if body.role == "dealer" else "user"
            demo_user = DEMO_USERS[demo_key]
            # Check by email or id to prevent UNIQUE constraint failure
            cursor.execute("SELECT id FROM user WHERE email = ? OR id = ?", (demo_user["email"], demo_user["id"]))
            existing = cursor.fetchone()
            actual_user_id = existing["id"] if existing else demo_user["id"]
            if not existing:
                cursor.execute("""
                    INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
                    VALUES (?, ?, ?, 1, ?, ?, ?, ?)
                """, (actual_user_id, demo_user["name"], demo_user["email"], demo_user["role"], now_ms, now_ms, demo_user["image"]))
            else:
                cursor.execute("""
                    UPDATE user SET name = ?, role = ?, updatedAt = ? WHERE id = ?
                """, (demo_user["name"], demo_user["role"], now_ms, actual_user_id))
            
            demo_user_res = dict(demo_user)
            demo_user_res["id"] = actual_user_id

            # Ensure session token exists
            cursor.execute("DELETE FROM session WHERE token = ?", (demo_user["token"],))
            cursor.execute("""
                INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, '127.0.0.1', 'Car-Matchmaker Web', ?, ?)
            """, (f"sid_{demo_key}_{now_ms}", actual_user_id, demo_user["token"], expires_at, now_ms, now_ms))
            conn.commit()

            # Automatically connect MCP servers for active session
            mcp_registry.connect_all_servers()

            return {
                "success": True,
                "user": demo_user_res,
                "session_token": demo_user["token"]
            }

        elif body.action == "login":
            if not body.email:
                raise HTTPException(status_code=400, detail="Email is required for login.")
            
            clean_email = body.email.strip().lower()
            cursor.execute("SELECT id, name, email, role, image FROM user WHERE LOWER(email) = ?", (clean_email,))
            row = cursor.fetchone()
            
            if not row:
                # Check if email matches demo user
                demo_key = None
                if clean_email == DEMO_USERS["dealer"]["email"].lower():
                    demo_key = "dealer"
                elif clean_email == DEMO_USERS["user"]["email"].lower():
                    demo_key = "user"

                if demo_key:
                    demo_u = DEMO_USERS[demo_key]
                    user_id = demo_u["id"]
                    name = demo_u["name"]
                    role = demo_u["role"]
                    image_url = demo_u["image"]
                else:
                    user_id = f"usr_{now_ms}"
                    role = "dealer" if "dealer" in clean_email or "fleet" in clean_email else "user"
                    name = clean_email.split("@")[0].replace(".", " ").title()
                    image_url = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80"

                try:
                    cursor.execute("""
                        INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
                        VALUES (?, ?, ?, 1, ?, ?, ?, ?)
                    """, (user_id, name, clean_email, role, now_ms, now_ms, image_url))
                    conn.commit()
                except Exception:
                    pass

                cursor.execute("SELECT id, name, email, role, image FROM user WHERE LOWER(email) = ?", (clean_email,))
                row = cursor.fetchone()

            if not row:
                raise HTTPException(status_code=400, detail="Failed to log in or create user.")

            # Validate password against Better-Auth account table
            if body.password and body.password.strip():
                cursor.execute("CREATE TABLE IF NOT EXISTS account (id TEXT PRIMARY KEY, userId TEXT NOT NULL, accountId TEXT NOT NULL, providerId TEXT NOT NULL, password TEXT, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL)")
                cursor.execute("SELECT password FROM account WHERE userId = ? AND providerId = 'credential'", (row["id"],))
                acc_row = cursor.fetchone()
                
                if acc_row and acc_row["password"]:
                    if body.password.strip() != acc_row["password"]:
                        raise HTTPException(status_code=400, detail=f"Invalid password for {clean_email}. (Buyer: buyer123 / Dealer: dealer123)")
                else:
                    # Store password for future logins
                    try:
                        cursor.execute("""
                            INSERT INTO account (id, userId, accountId, providerId, password, createdAt, updatedAt)
                            VALUES (?, ?, ?, 'credential', ?, ?, ?)
                        """, (f"acc_{now_ms}", row["id"], clean_email, body.password.strip(), now_ms, now_ms))
                        conn.commit()
                    except Exception:
                        pass

            token = f"sess_{int(time.time()*1000)}_{row['id']}"
            cursor.execute("""
                INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, '127.0.0.1', 'Car-Matchmaker Web', ?, ?)
            """, (f"sid_{now_ms}", row["id"], token, expires_at, now_ms, now_ms))
            conn.commit()

            user_dict = dict(row)
            user_dict["token"] = token
            user_dict["title"] = "Verified Dealer Principal" if row["role"] == "dealer" else "Verified Vehicle Buyer"
            
            # Automatically connect MCP servers upon login
            mcp_registry.connect_all_servers()
            
            return {"success": True, "user": user_dict, "session_token": token}

        elif body.action == "register":
            if not body.email or not body.name:
                raise HTTPException(status_code=400, detail="Name and email are required for registration.")
            
            clean_email = body.email.strip().lower()
            user_id = f"usr_{now_ms}"
            user_role = body.role or "user"
            image_url = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"

            try:
                cursor.execute("""
                    INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
                    VALUES (?, ?, ?, 1, ?, ?, ?, ?)
                """, (user_id, body.name, clean_email, user_role, now_ms, now_ms, image_url))
            except Exception:
                cursor.execute("SELECT id, name, email, role, image FROM user WHERE LOWER(email) = ?", (clean_email,))
                row = cursor.fetchone()
                if row:
                    user_id = row["id"]

            if body.password and body.password.strip():
                try:
                    cursor.execute("CREATE TABLE IF NOT EXISTS account (id TEXT PRIMARY KEY, userId TEXT NOT NULL, accountId TEXT NOT NULL, providerId TEXT NOT NULL, password TEXT, createdAt INTEGER NOT NULL, updatedAt INTEGER NOT NULL)")
                    cursor.execute("""
                        INSERT INTO account (id, userId, accountId, providerId, password, createdAt, updatedAt)
                        VALUES (?, ?, ?, 'credential', ?, ?, ?)
                    """, (f"acc_{now_ms}", user_id, clean_email, body.password.strip(), now_ms, now_ms))
                except Exception:
                    pass

            token = f"sess_{now_ms}_{user_id}"
            cursor.execute("""
                INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, '127.0.0.1', 'Car-Matchmaker Web', ?, ?)
            """, (f"sid_{now_ms}", user_id, token, expires_at, now_ms, now_ms))
            conn.commit()

            new_user = {
                "id": user_id,
                "name": body.name,
                "email": clean_email,
                "role": user_role,
                "image": image_url,
                "title": "Authorized Dealer" if user_role == "dealer" else "Verified Buyer",
                "token": token
            }
            
            mcp_registry.connect_all_servers()
            return {"success": True, "user": new_user, "session_token": token}

        elif body.action == "logout":
            return {"success": True, "message": "Logged out successfully."}

        else:
            raise HTTPException(status_code=400, detail=f"Invalid action: {body.action}")
    finally:
        conn.close()

@app.get("/api/mcp/servers")
async def get_mcp_servers(
    request: Request,
    authorization: Optional[str] = Header(None)
):
    """
    List all exposed FastMCP servers and their authentication status.
    """
    token = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
    if not token:
        token = request.query_params.get("session_token")

    is_authenticated = False
    if token:
        user_sess = verify_better_auth_session(token)
        if user_sess:
            is_authenticated = True

    servers = mcp_registry.list_servers(session_authenticated=is_authenticated)
    total_connected = sum(1 for s in servers if s["status"] == "CONNECTED")
    
    return {
        "servers": servers,
        "total_active": len(servers),
        "total_connected": total_connected,
        "is_authenticated_session": is_authenticated
    }

@app.post("/api/mcp/servers/{server_id}/connect")
async def connect_mcp_server(
    server_id: str,
    payload: Dict[str, Any] = Body(default={}),
    authorization: Optional[str] = Header(None)
):
    token = payload.get("session_token")
    if not token and authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
    
    auth_key = payload.get("auth_key")
    res = mcp_registry.connect_server(server_id, auth_key=auth_key)
    return res

@app.post("/api/mcp/servers/connect-all")
async def connect_all_mcp_servers():
    return mcp_registry.connect_all_servers()

@app.post("/api/mcp/servers/{server_id}/disconnect")
async def disconnect_mcp_server(server_id: str):
    return mcp_registry.disconnect_server(server_id)

@app.post("/api/mcp/servers/add")
async def add_mcp_server(payload: Dict[str, Any]):
    server_id = payload.get("id") or f"custom_{int(time.time())}"
    name = payload.get("name") or "Custom MCP Server"
    command = payload.get("command") or ""
    tools = payload.get("tools") or ["custom_tool"]
    auth_key = payload.get("auth_key")
    return mcp_registry.add_custom_server(server_id, name, command, tools, auth_key=auth_key, auto_connect=True)

@app.get("/api/catalog/stats")
async def get_catalog_stats():
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM car_trims")
        trim_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM dealer_inventory WHERE status = 'AVAILABLE'")
        avail_count = cursor.fetchone()[0]
        
        cursor.execute("SELECT b.name, COUNT(t.id) as trims FROM brands b JOIN car_trims t ON b.id = t.brand_id GROUP BY b.name")
        brand_breakdown = [dict(r) for r in cursor.fetchall()]

        return {
            "total_trims": trim_count,
            "available_inventory": avail_count,
            "brands": brand_breakdown,
            "mcp_servers_count": len(mcp_registry.servers),
            "supported_models": [
                "Google Gemini 3.6 Flash", "Gemini 3.5 Flash", "Gemini 3.5 Flash-Lite",
                "OpenAI GPT-5.6 Sol", "GPT-5.6 Terra", "GPT-5.6 Luna",
                "Claude Sonnet 5", "Claude Opus 4.8", "Claude Opus 4.7",
                "OpenRouter Frontier", "Groq Llama 3.3 70B", "Deterministic Fallback"
            ]
        }
    finally:
        conn.close()

@app.post("/api/chat/stream")
async def chat_stream(request: Request, body: ChatRequest):
    """
    Streaming SSE endpoint emitting thoughts, reasoning steps, text chunks, and Google A2UI declarative surfaces.
    Requires a valid Better-Auth session_token.
    """
    # Verify Better-Auth session
    token = body.session_token
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "").strip()

    user_sess = verify_better_auth_session(token)
    if not user_sess:
        async def auth_required_generator():
            yield {
                "event": "error",
                "data": json.dumps({
                    "type": "error",
                    "data": "401 Unauthorized: Better-Auth authentication required. Please sign in or use 1-Click Demo Login to enable the AI Car Matchmaker and FastMCP tools.",
                    "session_id": body.session_id
                })
            }
        return EventSourceResponse(auth_required_generator())

    async def event_generator():
        try:
            async for stream_event in run_deep_agent_stream(
                message=body.message,
                session_id=body.session_id,
                llm_config=body.llm_config,
                applied_filters=body.applied_filters
            ):
                if await request.is_disconnected():
                    break
                payload = json.dumps({
                    "type": stream_event.event_type,
                    "session_id": stream_event.session_id,
                    "data": stream_event.data
                })
                yield {"event": stream_event.event_type, "data": payload}
        except Exception as e:
            err_payload = json.dumps({"type": "error", "data": str(e), "session_id": body.session_id})
            yield {"event": "error", "data": err_payload}

    return EventSourceResponse(event_generator())

@app.post("/api/payment/create-session")
async def create_payment_session_endpoint(payload: Dict[str, Any], request: Request):
    """
    Create a payment session with itemized breakdown on the Dealership Payment Gateway.
    """
    raw_inv_id = payload.get("inventoryId") or payload.get("inventory_id") or 1
    try:
        inventory_id = int(raw_inv_id)
    except (ValueError, TypeError):
        inventory_id = 1

    token = payload.get("session_token")
    user_sess = verify_better_auth_session(token) if token else None
    user_id = user_sess["user_id"] if user_sess else (payload.get("userId") or "usr_buyer_sarah_chen")
    user_name = user_sess["name"] if user_sess else (payload.get("customerName") or "Sarah Chen")
    user_email = user_sess["email"] if user_sess else (payload.get("customerEmail") or "harsh.awasthik@gmail.com")

    result = create_dealership_payment_session(
        inventory_id=inventory_id,
        user_id=user_id,
        user_name=user_name,
        user_email=user_email,
        action_type=payload.get("type", "PURCHASE"),
        start_date=payload.get("startDate") or payload.get("start_date"),
        end_date=payload.get("endDate") or payload.get("end_date"),
        include_insurance=payload.get("includeInsurance", True)
    )
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result

@app.post("/api/payment/verify")
async def verify_payment_endpoint(payload: Dict[str, Any]):
    """
    Verify payment on Dealership Payment Gateway and atomically settle transaction.
    """
    session_id = payload.get("session_id") or payload.get("sessionId")
    raw_inv_id = payload.get("inventory_id") or payload.get("inventoryId") or 1
    try:
        inventory_id = int(raw_inv_id)
    except (ValueError, TypeError):
        inventory_id = 1

    if not session_id:
        raise HTTPException(status_code=400, detail="session_id is required.")

    token = payload.get("session_token")
    user_sess = verify_better_auth_session(token) if token else None
    user_id = user_sess["user_id"] if user_sess else (payload.get("userId") or "usr_buyer_sarah_chen")
    user_name = user_sess["name"] if user_sess else (payload.get("customerName") or "Sarah Chen")
    user_email = user_sess["email"] if user_sess else (payload.get("customerEmail") or "harsh.awasthik@gmail.com")

    result = verify_and_settle_dealership_payment(
        session_id=session_id,
        inventory_id=inventory_id,
        user_id=user_id,
        user_name=user_name,
        user_email=user_email,
        action_type=payload.get("type", "PURCHASE"),
        payment_method=payload.get("payment_method", "CARD"),
        start_date=payload.get("start_date") or payload.get("startDate"),
        end_date=payload.get("end_date") or payload.get("endDate"),
        include_insurance=payload.get("include_insurance", True)
    )
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Payment verification failed."))
    return result

@app.post("/api/mcp-apps/execute-action")
async def execute_mcp_app_action(payload: MCPActionRequest):
    """
    Execute embedded in-chat MCP App transactions (Payment Gateway Checkout & Verification).
    """
    user_sess = verify_better_auth_session(payload.session_token) if payload.session_token else None
    user_id = user_sess["user_id"] if user_sess else "usr_buyer_sarah_chen"
    user_name = user_sess["name"] if user_sess else "Sarah Chen"
    user_email = user_sess["email"] if user_sess else "harsh.awasthik@gmail.com"

    action = payload.action
    if action in ["buy_brand_vehicle", "verify_payment"]:
        if not payload.inventory_id:
            raise HTTPException(status_code=400, detail="inventory_id required for purchase.")
        
        sess_id = payload.payment_session_id or f"pay_sess_{int(time.time()*1000)}"
        result = verify_and_settle_dealership_payment(
            session_id=sess_id,
            inventory_id=payload.inventory_id,
            user_id=user_id,
            user_name=user_name,
            user_email=user_email,
            action_type="PURCHASE",
            payment_method=payload.payment_method or "CARD"
        )
        if result.get("success"):
            cert_comp = generate_title_certificate(result)
            return {"success": True, "result": result, "a2ui_component": cert_comp.model_dump()}
        else:
            return {"success": False, "error": result.get("error")}

    elif action == "rent_brand_vehicle":
        if not payload.inventory_id:
            raise HTTPException(status_code=400, detail="inventory_id required for rental.")
        
        sess_id = payload.payment_session_id or f"pay_sess_{int(time.time()*1000)}"
        start_date = payload.start_date or "2026-08-15"
        end_date = payload.end_date or "2026-08-19"
        result = verify_and_settle_dealership_payment(
            session_id=sess_id,
            inventory_id=payload.inventory_id,
            user_id=user_id,
            user_name=user_name,
            user_email=user_email,
            action_type="RENTAL",
            payment_method=payload.payment_method or "CARD",
            start_date=start_date,
            end_date=end_date,
            include_insurance=payload.include_insurance
        )
        if result.get("success"):
            cert_comp = generate_title_certificate(result)
            return {"success": True, "result": result, "a2ui_component": cert_comp.model_dump()}
        else:
            return {"success": False, "error": result.get("error", "Rental authorization failed")}

    elif action == "create_payment_session":
        if not payload.inventory_id:
            raise HTTPException(status_code=400, detail="inventory_id required to create payment session.")
        result = create_dealership_payment_session(
            inventory_id=payload.inventory_id,
            user_id=user_id,
            user_name=user_name,
            user_email=user_email,
            action_type="PURCHASE",
            start_date=payload.start_date,
            end_date=payload.end_date,
            include_insurance=payload.include_insurance
        )
        return {"success": "error" not in result, "session": result}

    elif action == "schedule_test_drive":
        return {
            "success": True,
            "message": "Concierge test drive scheduled successfully! An executive specialist will arrive at your requested slot."
        }

    else:
        raise HTTPException(status_code=400, detail=f"Unknown action: {action}")

