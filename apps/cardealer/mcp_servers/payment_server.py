"""
Standalone Payment Gateway Production-Grade Model Context Protocol (MCP) Server for cardealer.com
Built with official FastMCP SDK (fastmcp).
"""

import sys
import os
import json
import time
import argparse
import urllib.request
import urllib.error
from typing import Dict, Any, Optional
from fastmcp import FastMCP

from .db import get_db_connection
from .auth import verify_better_auth_session

def create_payment_mcp_server(api_url: str = "http://localhost:3000") -> FastMCP:
    mcp = FastMCP("Payment Gateway MCP Server")

    def _post(path: str, payload: dict) -> Dict[str, Any]:
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            f"{api_url.rstrip('/')}{path}",
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8")
            try:
                return json.loads(body)
            except Exception:
                return {"error": f"HTTP {e.code}: {body}"}
        except Exception as e:
            return {"error": str(e)}

    def _get(path: str) -> Dict[str, Any]:
        req = urllib.request.Request(f"{api_url.rstrip('/')}{path}", method="GET")
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8")
            try:
                return json.loads(body)
            except Exception:
                return {"error": f"HTTP {e.code}: {body}"}
        except Exception as e:
            return {"error": str(e)}

    @mcp.tool()
    def create_payment_session(
        session_token: str,
        inventory_id: int,
        type: str = "PURCHASE",
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        include_insurance: bool = True
    ) -> str:
        """
        Create a payment session (PURCHASE or RENTAL) for any vehicle unit across brands.
        Returns checkout_url for human-in-the-loop completion.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        payload = {
            "inventoryId": inventory_id,
            "userId": user_sess["user_id"],
            "type": type.upper(),
            "startDate": start_date,
            "endDate": end_date,
            "includeInsurance": include_insurance,
            "customerName": user_sess["name"],
            "customerEmail": user_sess["email"],
        }
        res = _post("/api/payment/create-session", payload)
        if "error" not in res:
            res["instruction"] = "Open checkout_url in a browser to complete payment. Poll get_session_status to verify."
        return json.dumps(res, indent=2)

    @mcp.tool()
    def get_session_status(session_token: str, session_id: str) -> str:
        """
        Poll the status of a created payment session (PENDING | COMPLETED | EXPIRED).
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        res = _get(f"/api/payment/session/{session_id}")
        return json.dumps(res, indent=2)

    @mcp.tool()
    def verify_payment(
        session_token: str,
        session_id: str,
        payment_method: str = "CARD"
    ) -> str:
        """
        Programmatically verify and complete a payment session (mock settlement).
        Executes atomic purchase or rental reservation upon completion.
        Requires a valid Better-Auth session_token.
        """
        user_sess = verify_better_auth_session(session_token)
        if not user_sess:
            return json.dumps({"error": "401 Unauthorized: Invalid or expired Better-Auth session token."})

        valid_methods = {"CARD", "UPI", "NET_BANKING", "EMI"}
        if payment_method.upper() not in valid_methods:
            return json.dumps({"error": f"payment_method must be one of: {', '.join(sorted(valid_methods))}"})

        payload = {
            "session_id": session_id,
            "payment_method": payment_method.upper(),
        }
        res = _post("/api/payment/verify", payload)
        return json.dumps(res, indent=2)

    return mcp
