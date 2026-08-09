# 🏛️ Project Constitution: AI Car Matchmaker & Autonomous Buying Engine

<!-- version: 1.1.0 -->
<!-- status: ACTIVE & ENFORCED -->

## Preamble
The **AI Car Matchmaker** (`Car-Matchmaker`) is an intelligent, conversational vehicle recommendation and autonomous purchasing engine. It bridges human automotive intent (use cases, lifestyle personas, budget constraints, lease/buy preferences, and target dates) with an authoritative catalog of 3,301+ master vehicle trims across premier global automotive manufacturers (BMW, Tesla, Ford, Toyota, Chevrolet, Tata) and an active dealer inventory of 3,288 units.

This document establishes the unbreakable technical, architectural, and design tenets of the project. Every module, protocol, endpoint, component, and agent interaction MUST strictly conform to these articles.

---

## Article I: Spec-Driven Development (SDD) Invariance
1. **Spec Before Implementation**: No production code, API endpoint, database query, or UI component shall be written without an approved specification document in `specs/` or a formal schema.
2. **Schema Uniformity**: All interfaces between the Frontend (React + Vite), Backend (FastAPI), Agent Harness (LangChain Deep Agents / LangGraph), Model Context Protocol (FastMCP), and UI Protocol (Google A2UI) MUST share synchronized TypeScript types and Pydantic v2 schemas.
3. **Traceability**: Every feature change must directly map to a requirement in `specs/prd.md` or `specs/architecture.md`.

---

## Article II: Stack & Version Commandments
The system shall strictly employ the latest verified stable stack:

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React + Vite + TypeScript | React `^18.3.1` / `19`, Vite `^6.0.0`, TS `^5.7.0` | High-velocity SPA chat interface & dynamic A2UI renderer |
| **Styling & Icons** | Vanilla CSS + Tailwind CSS + Lucide React | Tailwind `^4.0.0` / `^3.4.17`, Lucide `^0.470.0` | Light-theme luxury automotive design system (`/impeccable` standard) |
| **Backend Framework** | FastAPI (Python 3.13) + Uvicorn Standard | FastAPI `^0.115.0`, Uvicorn `^0.34.0` | Async REST, Server-Sent Events (SSE) streaming, and tool endpoints |
| **Data Validation** | Pydantic v2 | Pydantic `^2.10.0` | Strict schema validation for A2UI payloads, chat messages, and tools |
| **Agent Harness** | LangChain & LangGraph Deep Agents | LangChain `^1.3.14`, LangGraph `^1.2.10` | Multi-step agent memory, structured task planning, and tool execution |
| **MCP Layer** | FastMCP SDK | FastMCP `^3.4.6` | Direct protocol bridge to `Dealership/mcp_servers/` & SQLite catalog |
| **Observability** | Langfuse SDK | Langfuse `^4.14.3` | OpenTelemetry spans, token telemetry, latency logging, and step tracing |
| **Primary Database** | SQLite (WAL mode) | `car_database.sqlite` | Authoritative catalog of 3,301 trims and 3,288 active dealer units |

---

## Article III: Frontier LLM Lineup & Persistent Key Invariance
1. **Latest Frontier Models Supported**:
   - **Google Gemini**: `gemini-3.6-flash`, `gemini-3.5-flash`, `gemini-3.5-flash-lite`
   - **OpenAI**: `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-5.6-luna` (1M Context)
   - **Anthropic**: `claude-sonnet-5`, `claude-opus-4.8`, `claude-opus-4.7`, `claude-opus-4.6` (1M Context)
   - **OpenRouter Free Tier**: `google/gemma-4-31b-it:free`, `nvidia/nemotron-3-ultra-550b-a55b:free`, `cohere/north-mini-code:free`, `poolside/laguna-s-2.1:free`, `inclusionai/ling-3.0-tiny:free`
   - **Groq & Offline**: `llama-3.3-70b-versatile` and `deterministic-matchmaker-v1`
2. **Persistent In-UI Key Management**: An accessible Settings drawer allows users to configure and persist their API keys in browser `localStorage`.
3. **Deterministic Fallback Engine**: If no API key is provided, the backend engages its built-in deterministic heuristic matchmaker ensuring 100% zero-latency offline testability.

---

## Article IV: Google A2UI Declarative Protocol Standard
All agent UI is streamed as declarative Google A2UI JSON messages across the 12-component automotive catalog (`CarCard`, `RecommendationCard`, `CompareTable`, `ProsConsTable`, `FinanceCard`, `DealerCard`, `TestDriveCard`, `PaymentCard`, `FormCard`, `ReasoningStepper`, `TitleCertificate`, `LifestylePersonaCard`).

---

## Article V: In-Chat Embedded MCP Apps
Parameter tuning (`FormCard`) and mock payment checkout (`PaymentCard`) are rendered directly within the chat stream without page navigation.
