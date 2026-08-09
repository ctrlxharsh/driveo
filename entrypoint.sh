#!/bin/sh

set -e

export DB_PATH="${DB_PATH:-/app/apps/cardealer/car_database.sqlite}"

echo "=========================================================="
echo "🚗 Starting Amulate Unified Monorepo Platform Container..."
echo "=========================================================="

# 1. Start CarDealer Next.js Marketplace (Port 3000)
echo "🚀 [1/5] Launching CarDealer.com Marketplace (Port 3000)..."
cd /app/apps/cardealer && PORT=3000 npm run dev &

# 2. Start Node/TS MCP Apps & Better-Auth Server (Port 4000)
echo "🚀 [2/5] Launching Node/TS MCP App & Auth Server (Port 4000)..."
cd /app/apps/cardealer/mcp-app-server && PORT=4000 npm run dev &

# 3. Start FastMCP Python Brand & Payment Cluster
echo "🚀 [3/5] Launching FastMCP Brand & Payment Servers..."
cd /app/apps/cardealer && python3 run_all_mcp_servers.py &

# 4. Start Car Scraper Catalog MCP Server
echo "🚀 [4/5] Launching Car Scraper Catalog Server..."
cd /app/services/car-scraper && python3 mcp_car_server.py &

# 5. Start Driveo AI Vehicle Matchmaker UI (Port 5173)
echo "🚀 [5/5] Launching Driveo AI Matchmaker Frontend (Port 5173)..."
cd /app/apps/driveo && npm run dev -- --host 0.0.0.0 --port 5173 &

echo "=========================================================="
echo "✅ Monorepo Services Active:"
echo "   - CarDealer Marketplace : http://localhost:3000"
echo "   - MCP App & Auth Server : http://localhost:4000"
echo "   - Driveo AI Matchmaker  : http://localhost:5173"
echo "=========================================================="

# Keep container running and handle termination signals
trap "exit 0" INT TERM
while true; do
  sleep 2
done
