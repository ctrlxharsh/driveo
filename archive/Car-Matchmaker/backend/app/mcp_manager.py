import os
import sys
import json
import time
import asyncio
from typing import Dict, Any, List, Optional
from pathlib import Path
from .db import get_db_connection
from .config import settings

class MCPServerEntry:
    def __init__(
        self,
        id: str,
        name: str,
        brand: Optional[str],
        command: str,
        tools: List[str],
        status: str = "DISCONNECTED",
        requires_auth: bool = True,
        auth_key: Optional[str] = None
    ):
        self.id = id
        self.name = name
        self.brand = brand
        self.command = command
        self.tools = tools
        self.status = status
        self.requires_auth = requires_auth
        self.auth_key = auth_key
        self.latency_ms = 8.5

class MCPRegistry:
    def __init__(self):
        dealership_dir = str(Path(__file__).resolve().parent.parent.parent.parent.parent / "apps" / "cardealer")
        python_bin = sys.executable

        brand_tools = [
            "search_brand_cars",
            "search_brand_models",
            "get_brand_model_trims",
            "get_vehicle_specifications",
            "check_rental_availability",
            "initiate_brand_checkout",
            "buy_brand_vehicle",
            "rent_brand_vehicle"
        ]

        self.servers: Dict[str, MCPServerEntry] = {
            "bmw_mcp": MCPServerEntry(
                id="bmw_mcp",
                name="BMW Brand MCP Server",
                brand="BMW",
                command=f"{python_bin} {dealership_dir}/mcp_brand_server.py --brand BMW",
                tools=brand_tools
            ),
            "tesla_mcp": MCPServerEntry(
                id="tesla_mcp",
                name="Tesla Brand MCP Server",
                brand="Tesla",
                command=f"{python_bin} {dealership_dir}/mcp_brand_server.py --brand Tesla",
                tools=brand_tools
            ),
            "ford_mcp": MCPServerEntry(
                id="ford_mcp",
                name="Ford Brand MCP Server",
                brand="Ford",
                command=f"{python_bin} {dealership_dir}/mcp_brand_server.py --brand Ford",
                tools=brand_tools
            ),
            "toyota_mcp": MCPServerEntry(
                id="toyota_mcp",
                name="Toyota Brand MCP Server",
                brand="Toyota",
                command=f"{python_bin} {dealership_dir}/mcp_brand_server.py --brand Toyota",
                tools=brand_tools
            ),
            "chevrolet_mcp": MCPServerEntry(
                id="chevrolet_mcp",
                name="Chevrolet Brand MCP Server",
                brand="Chevrolet",
                command=f"{python_bin} {dealership_dir}/mcp_brand_server.py --brand Chevrolet",
                tools=brand_tools
            ),
            "tata_mcp": MCPServerEntry(
                id="tata_mcp",
                name="Tata Brand MCP Server",
                brand="Tata",
                command=f"{python_bin} {dealership_dir}/mcp_brand_server.py --brand Tata",
                tools=brand_tools
            ),
            "payment_mcp": MCPServerEntry(
                id="payment_mcp",
                name="Dealership Payment Gateway MCP Server",
                brand=None,
                command=f"{python_bin} {dealership_dir}/mcp_payment_server.py",
                tools=["create_payment_session", "get_session_status", "verify_payment"]
            ),
        }
        # Track explicitly authenticated server IDs across the application session
        self.connected_server_ids: set = set()
        self.fastmcp_instances: Dict[str, Any] = {}

    def get_fastmcp_server(self, brand: Optional[str] = None, is_payment: bool = False) -> Any:
        dealership_dir = str(Path(__file__).resolve().parent.parent.parent.parent / "Dealership")
        if dealership_dir not in sys.path:
            sys.path.append(dealership_dir)

        if is_payment:
            if "payment" not in self.fastmcp_instances:
                from mcp_servers.payment_server import create_payment_mcp_server
                self.fastmcp_instances["payment"] = create_payment_mcp_server()
            return self.fastmcp_instances["payment"]

        target_brand = (brand or "BMW").upper()
        if target_brand not in self.fastmcp_instances:
            from mcp_servers.brand_server import create_brand_mcp_server
            self.fastmcp_instances[target_brand] = create_brand_mcp_server(target_brand)
        return self.fastmcp_instances[target_brand]

    async def call_mcp_tool(
        self,
        tool_name: str,
        arguments: dict,
        brand: Optional[str] = None,
        session_token: str = "sess_buyer_demo"
    ) -> Any:
        import inspect
        is_payment = tool_name in ["create_payment_session", "get_session_status", "verify_payment"]
        server = self.get_fastmcp_server(brand=brand, is_payment=is_payment)

        args = dict(arguments)
        if "session_token" not in args:
            args["session_token"] = session_token

        tool = await server.get_tool(tool_name)
        if tool and hasattr(tool, "fn"):
            param_names = set(inspect.signature(tool.fn).parameters.keys())
            args = {k: v for k, v in args.items() if k in param_names}

        res = await server.call_tool(tool_name, args)
        if hasattr(res, "content") and res.content:
            raw_text = res.content[0].text
            try:
                parsed = json.loads(raw_text)
                return parsed
            except Exception:
                return raw_text
        return res

    def call_mcp_tool_sync(
        self,
        tool_name: str,
        arguments: dict,
        brand: Optional[str] = None,
        session_token: str = "sess_buyer_demo"
    ) -> Any:
        import concurrent.futures
        coro = self.call_mcp_tool(tool_name, arguments, brand=brand, session_token=session_token)
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            loop = None

        if loop and loop.is_running():
            with concurrent.futures.ThreadPoolExecutor() as pool:
                return pool.submit(lambda: asyncio.run(coro)).result()
        else:
            return asyncio.run(coro)

    def list_servers(self, session_authenticated: bool = False) -> List[Dict[str, Any]]:
        result = []
        for s in self.servers.values():
            is_connected = s.id in self.connected_server_ids
            current_status = "CONNECTED" if is_connected else "DISCONNECTED"
            result.append({
                "id": s.id,
                "name": s.name,
                "brand": s.brand,
                "command": s.command,
                "tools": s.tools,
                "status": current_status,
                "requires_auth": s.requires_auth,
                "latency_ms": s.latency_ms if is_connected else 0
            })
        return result

    def connect_server(self, server_id: str, auth_key: Optional[str] = None) -> Dict[str, Any]:
        if server_id not in self.servers:
            return {"success": False, "error": f"Server '{server_id}' not found."}
        server = self.servers[server_id]
        if auth_key:
            server.auth_key = auth_key
        server.status = "CONNECTED"
        self.connected_server_ids.add(server_id)
        return {"success": True, "server_id": server_id, "status": "CONNECTED"}

    def connect_all_servers(self) -> Dict[str, Any]:
        for sid, server in self.servers.items():
            server.status = "CONNECTED"
            self.connected_server_ids.add(sid)
        return {"success": True, "total_connected": len(self.servers)}

    def disconnect_server(self, server_id: str) -> Dict[str, Any]:
        if server_id not in self.servers:
            return {"success": False, "error": f"Server '{server_id}' not found."}
        server = self.servers[server_id]
        server.status = "DISCONNECTED"
        self.connected_server_ids.discard(server_id)
        return {"success": True, "server_id": server_id, "status": "DISCONNECTED"}

    def add_custom_server(
        self,
        id: str,
        name: str,
        command: str,
        tools: List[str],
        auth_key: Optional[str] = None,
        auto_connect: bool = True
    ) -> Dict[str, Any]:
        initial_status = "CONNECTED" if auto_connect else "DISCONNECTED"
        entry = MCPServerEntry(
            id=id,
            name=name,
            brand=None,
            command=command,
            tools=tools,
            status=initial_status,
            requires_auth=True,
            auth_key=auth_key
        )
        self.servers[id] = entry
        if auto_connect:
            self.connected_server_ids.add(id)
        return {
            "success": True,
            "server": {
                "id": entry.id,
                "name": entry.name,
                "command": entry.command,
                "tools": entry.tools,
                "status": entry.status,
                "requires_auth": entry.requires_auth
            }
        }

mcp_registry = MCPRegistry()


