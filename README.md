# 🚗 Amulate: AI Automotive Matchmaker & Autonomous Dealership Network

> **Production Monorepo Architecture** combining **Driveo** (AI Conversational Vehicle Purchasing Agent), **CarDealer.com** (Multi-Brand Dealership Platform & FastMCP App Server), and **Car Scraper** (Automotive Data Pipeline & FastMCP Catalog).

---

## 🌟 Architecture Overview

```mermaid
flowchart TD
    subgraph Client ["apps/driveo (React 19 + Vite - Port 5173)"]
        UI["Conversational UI (CopilotKit + AG-UI)"]
        AuthClient["Better-Auth Session Client"]
        MCPClient["MCP Extension Client"]
    end

    subgraph Dealership ["apps/cardealer (Next.js 15 - Port 3000 & Node/TS MCP - Port 4000)"]
        NextApp["CarDealer.com Admin & Marketplace"]
        MCPServer["Node/TS MCP App Server (Port 4000)"]
        FastMCPCluster["Python FastMCP Brand & Payment Servers"]
        SQLite[("car_database.sqlite (3,301 Trims)")]
    end

    subgraph Scraper ["services/car-scraper (Python)"]
        Pipeline["Data Pipeline & Normalizer"]
        CarMCP["Python FastMCP Car Catalog Server"]
    end

    UI --> AuthClient
    UI --> MCPClient
    MCPClient -->|HTTP / JSON-RPC| MCPServer
    MCPServer --> SQLite
    FastMCPCluster --> SQLite
    Pipeline --> SQLite
    CarMCP --> SQLite
```

---

## 📁 Repository Structure

```
amulate/
├── apps/
│   ├── driveo/               # 💬 Driveo AI Car Matchmaker (React 19 + Vite + CopilotKit) - Port 5173
│   └── cardealer/            # 🏢 CarDealer.com Marketplace (Next.js 15) - Port 3000
│       └── mcp-app-server/   # 🔌 Node/TS MCP Apps & Better-Auth Server - Port 4000
├── services/
│   └── car-scraper/          # 🕷️ Automotive Data Pipeline & Python FastMCP Car Catalog Server
├── Dockerfile                # 🐳 Unified Master Dockerfile for Entire Monorepo
├── entrypoint.sh             # ⚡ Master Process Startup Manager
├── docker-compose.yml        # 📦 Docker Compose Multi-Container Configuration
├── README.md                 # 📖 Comprehensive Deployment & Startup Guide
└── .gitignore                # 🔒 Git Exclusions
```

---

## 📦 Single Monorepo Docker Image: Push & Pull (Recommended)

The entire Amulate monorepo is packaged into **1 unified Docker image**. You can build, push to Docker Hub, or run it with 1 single command.

### 1. Push the Monorepo to Docker Hub

```bash
# 1. Log in to Docker Hub
docker login

# 2. Build the single unified monorepo image
docker build -t <your-username>/amulate:latest .

# 3. Push the entire monorepo to Docker Hub
docker push <your-username>/amulate:latest
```

---

### 2. How Anyone Can Pull & Run Your Entire Monorepo

Anyone on any machine can download and run your complete monorepo instantly:

```bash
# Pull and run the entire monorepo with all 3 open ports
docker run -d \
  -p 3000:3000 \
  -p 4000:4000 \
  -p 5173:5173 \
  --name amulate-app \
  <your-username>/amulate:latest
```

Check running status with `docker ps`:
```bash
docker ps
```

---

## 🐳 Quickstart Guide: Docker Compose

If using Docker Compose orchestrator:

### Start All Monorepo Services
```bash
docker compose up --build -d
```

### Stop Docker Services
```bash
docker compose down
```

---

## 💻 Quickstart Guide: Local Native Startup (Step-by-Step)

If running directly on your host machine without Docker:

### Step 1: Launch CarDealer.com Marketplace
```bash
cd apps/cardealer
npm run dev
# 🌐 Runs on http://localhost:3000
```

### Step 2: Launch Node/TS MCP Apps & Better-Auth Server
```bash
cd apps/cardealer/mcp-app-server
npm run dev
# 🌐 Runs on http://localhost:4000
```

### Step 3: Launch FastMCP Brand & Payment Server Cluster
```bash
cd apps/cardealer
python3 run_all_mcp_servers.py
```

### Step 4: Launch Car Scraper & Catalog MCP Server
```bash
cd services/car-scraper
python3 mcp_car_server.py
```

### Step 5: Launch Driveo AI Vehicle Purchasing Agent UI
```bash
cd apps/driveo
npm run dev
# 🌐 Runs on http://localhost:5173
```

---

## 🔍 Verification & Port Reference

- **Driveo Conversational Agent**: [http://localhost:5173](http://localhost:5173)
- **CarDealer Marketplace Portal**: [http://localhost:3000](http://localhost:3000)
- **MCP Server Health API**: [http://localhost:4000/health](http://localhost:4000/health)
- **Unified Better-Auth API**: [http://localhost:4000/api/auth/users](http://localhost:4000/api/auth/users)
