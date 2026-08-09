"""
Brand-Scoped Model Context Protocol (MCP) Server Entrypoint Runner
"""

import sys
import argparse
from mcp_servers.brand_server import create_brand_mcp_server
from mcp_servers.auth import verify_better_auth_session

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Brand-Scoped Production FastMCP Server")
    parser.add_argument("--brand", default="BMW", help="Brand scope (e.g. BMW, Tesla, Ford, Toyota, Chevrolet, Tata)")
    parser.add_argument("--api-url", default="http://localhost:3000", help="Base URL of Next.js app")
    args = parser.parse_args()

    mcp = create_brand_mcp_server(args.brand, args.api_url)
    mcp.run()
