# 🚗 AI Car Matchmaker & Autonomous Buying Engine

> **Intelligent, conversational vehicle recommendation and 1-Click acquisition engine built with React + Vite, FastAPI (Python 3.13), LangChain Deep Agents, Google A2UI (Agent-to-UI Protocol), and FastMCP tools.**

---

## 🌟 Key Highlights

* **💬 Conversational Preference Interview**: Step-by-step interview discovering use cases, category, budget, fuel type, seating capacity, and target dates.
* **🎨 Google A2UI Declarative Protocol (https://a2ui.org/)**: Zero raw static HTML. Renders 12 rich native luxury cards (`CarCard`, `RecommendationCard`, `CompareTable`, `ProsConsTable`, `FinanceCard`, `DealerCard`, `TestDriveCard`, `PaymentCard`, `FormCard`, `ReasoningStepper`, `TitleCertificate`, `LifestylePersonaCard`).
* **⚡ In-Chat Embedded MCP Apps**: Inline parameter form refinement and mock payment gateway with Card, UPI, Net Banking, and Zero-Cost EMI rendered *directly inside the chat stream*.
* **🧠 Multi-Step Agent Memory**: LangGraph Deep Agent loop retaining state across interview, research, persona scoring, and transaction phases.
* **🗄️ Relational Catalog of 3,301 Trims**: FastMCP tools directly querying `Dealership/car_database.sqlite` across BMW, Tesla, Ford, Toyota, Chevrolet, and Tata.
* **🤖 Multi-Provider Frontier LLMs**: Google Gemini 3.6 Flash, OpenAI GPT-5.6, Anthropic Claude Sonnet 5, OpenRouter, Groq, plus an instant offline deterministic fallback.
* **📊 Langfuse Observability**: OpenTelemetry tracing for agent spans, tool execution latency, and token metrics.
* **💎 Light-Theme Luxury Craft**: Porclain canvas (`#FAFAFC`), frosted titanium borders, high-contrast slate typography (`#0F172A`), sapphire cobalt accents (`#2563EB`), and emerald verification badges.

---

## 📁 Repository Structure

```
Car-Matchmaker/
├── CONSTITUTION.md                    # Core architectural constitution & tech invariants
├── PRODUCT.md                         # Durable product truth per /impeccable
├── DESIGN.md                          # Light-theme visual world, typography & craft floor
├── specs/
│   ├── prd.md                         # Product Requirements Document
│   ├── architecture.md                # System Architecture & Multi-Agent Dataflow
│   ├── a2ui-protocol-spec.md          # Google A2UI Declarative Component Spec (12 components)
│   ├── mcp-apps-spec.md               # In-Chat MCP Apps (Form & Payment Gateway) Spec
│   ├── llm-provider-spec.md           # Multi-Provider LLM & Persistent Key Manager Spec
│   └── database-navigation-spec.md    # Pre-instructions & Catalog Traversal Strategy
├── backend/                           # FastAPI + LangChain Deep Agent + FastMCP + Langfuse
│   ├── README.md                      # Backend guide
│   ├── requirements.txt               # Locked dependencies
│   └── app/                           # Core FastAPI application
└── frontend/                          # React 18/19 + Vite 6 + TypeScript 5.7+ + Tailwind
    ├── README.md                      # Frontend guide
    ├── package.json                   # Dependencies
    └── src/                           # A2UI Dynamic Renderer, Chat & 12 A2UI Cards
```

---

## 🚀 Quickstart Guide

### 1. Backend Setup
```bash
cd Car-Matchmaker/backend
source ../.venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend Setup
```bash
cd Car-Matchmaker/frontend
npm install
npm run dev
```

Visit **`http://localhost:5173`** in your browser.
