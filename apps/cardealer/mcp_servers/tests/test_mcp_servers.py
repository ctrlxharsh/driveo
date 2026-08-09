"""
Automated End-to-End Integration Test Suite for Production Brand & Gateway MCP Servers
"""

import sys
import os
import json
import asyncio

# Ensure parent directory is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from mcp_servers.auth import verify_better_auth_session
from mcp_servers.brand_server import create_brand_mcp_server
from mcp_servers.payment_server import create_payment_mcp_server

VALID_TOKEN = "sess_buyer_demo"
INVALID_TOKEN = "sess_invalid_token_999"

def parse_mcp_res(res) -> dict:
    if hasattr(res, 'content') and len(res.content) > 0:
        txt = res.content[0].text
        return json.loads(txt)
    elif isinstance(res, str):
        return json.loads(res)
    elif isinstance(res, dict):
        return res
    return {}

async def run_async_tests():
    print("==================================================================")
    print("  CAR RENTAL & DEALERSHIP PLATFORM — PRODUCTION MCP TEST SUITE  ")
    print("==================================================================")

    # 1. Test Better-Auth Session Validation
    print("\n[TEST 1] Verifying Better-Auth Token Authentication...")
    invalid_sess = verify_better_auth_session(INVALID_TOKEN)
    assert invalid_sess is None, "❌ Invalid token should be rejected"
    print("  ✅ Invalid token successfully rejected (401 Unauthorized)")

    valid_sess = verify_better_auth_session(VALID_TOKEN)
    assert valid_sess is not None, "❌ Valid token should be authenticated"
    assert valid_sess["email"] == "harsh.awasthik@gmail.com", "❌ User email mismatch"
    print(f"  ✅ Valid token authenticated: {valid_sess['name']} ({valid_sess['email']})")

    # Initialize Brand MCP Server for BMW & Gateway MCP Server
    bmw_mcp = create_brand_mcp_server(brand_name="BMW")
    gateway_mcp = create_payment_mcp_server()

    # 2. Test Invalid Token Tool Access
    print("\n[TEST 2] Testing Tool Execution with Invalid Better-Auth Token...")
    res_unauth = await bmw_mcp.call_tool("search_brand_cars", {"session_token": INVALID_TOKEN, "max_price_usd": 80000})
    unauth_data = parse_mcp_res(res_unauth)
    assert "error" in unauth_data, "❌ Should return error for invalid token"
    assert "401 Unauthorized" in unauth_data["error"], "❌ Error message should mention 401 Unauthorized"
    print("  ✅ Access denied with 401 Unauthorized for unauthenticated agent call")

    # 3. Test Form-Style Brand Car Search
    print("\n[TEST 3] Testing Brand Car Search with Form Parameters...")
    search_res = await bmw_mcp.call_tool("search_brand_cars", {
        "session_token": VALID_TOKEN,
        "max_price_usd": 120000,
        "fuel_type": "Gasoline",
        "limit": 5
    })
    search_data = parse_mcp_res(search_res)
    assert "results" in search_data, "❌ Search output missing results key"
    print(f"  ✅ Form search returned {search_data['count']} matching BMW vehicles")

    # 4. Test Catalog Traversal
    print("\n[TEST 4] Testing Database Catalog Traversal...")
    traverse_cats = await bmw_mcp.call_tool("traverse_database_catalog", {"session_token": VALID_TOKEN, "target": "categories"})
    cats_data = parse_mcp_res(traverse_cats)
    assert isinstance(cats_data, list) and len(cats_data) > 0, "❌ Catalog categories traversal failed"
    print(f"  ✅ Database catalog categories traversed: {len(cats_data)} categories found")

    # 5. Test Payment Gateway MCP Server Unauthenticated Call Rejection
    print("\n[TEST 5] Testing Payment Gateway MCP Server Authentication...")
    gate_unauth = await gateway_mcp.call_tool("create_payment_session", {"session_token": INVALID_TOKEN, "inventory_id": 1})
    gate_unauth_data = parse_mcp_res(gate_unauth)
    assert "error" in gate_unauth_data and "401 Unauthorized" in gate_unauth_data["error"], "❌ Payment MCP invalid token failed"
    print("  ✅ Payment Gateway MCP rejected unauthenticated call with 401 Unauthorized")

    print("\n==================================================================")
    print("  ✅ ALL PRODUCTION MCP TEST SUITES PASSED PERFECTLY!            ")
    print("==================================================================")

if __name__ == "__main__":
    asyncio.run(run_async_tests())
