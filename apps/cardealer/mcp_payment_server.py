"""
Standalone Payment Gateway Model Context Protocol (MCP) Server Entrypoint Runner
"""

import sys
import argparse
from mcp_servers.payment_server import create_payment_mcp_server

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Standalone Payment Gateway Production FastMCP Server")
    parser.add_argument("--api-url", default="http://localhost:3000", help="Base URL of Next.js app")
    args = parser.parse_args()

    mcp = create_payment_mcp_server(args.api_url)
    mcp.run()
