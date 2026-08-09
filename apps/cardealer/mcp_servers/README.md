# 🚗 Structured MCP Server Package (`mcp_servers`)

This package houses the production-grade Model Context Protocol (MCP) servers for `cardealer.com`.

---

## 📁 Package Directory Structure

```
Dealership/mcp_servers/
├── __init__.py         # Package exports (create_brand_mcp_server, create_payment_mcp_server, etc.)
├── auth.py             # Better-Auth session verification logic (verify_better_auth_session)
├── db.py               # SQLite database connection utilities (get_db_connection)
├── brand_server.py     # Brand-Scoped MCP Server implementation (FastMCP)
├── payment_server.py   # Standalone Gateway Payment MCP Server implementation (FastMCP)
├── README.md           # Documentation (this file)
└── tests/
    ├── __init__.py
    └── test_mcp_servers.py # Comprehensive integration test suite
```

---

## 🚀 Running the Servers

### 1. Launch a Brand-Scoped MCP Server
```bash
# BMW Brand Server
python3 mcp_brand_server.py --brand BMW

# Tesla Brand Server
python3 mcp_brand_server.py --brand Tesla
```

### 2. Launch Standalone Payment Gateway MCP Server
```bash
python3 mcp_payment_server.py --api-url http://localhost:3000
```

### 3. Run Automated Integration Test Suite
```bash
python3 test_mcp_servers.py
```
