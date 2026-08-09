# System Architecture & Technical Specification
# AI Car Matchmaker & Autonomous Buying Engine

## 1. Architectural Overview

The **AI Car Matchmaker** is organized into four clean, loosely-coupled architectural tiers:

```mermaid
flowchart TD
    subgraph Client Tier [Frontend: React + Vite + TypeScript]
        ChatUI["💬 Chat Interface (ChatHeader, MessageList, ChatInput)"]
        A2UI_Engine["🎨 A2UI Declarative Renderer (12 Native Cards)"]
        MCP_Apps["⚡ In-Chat Embedded MCP Apps (FormCard, PaymentCard)"]
        KeyStore["🔑 In-UI Persistent API Key Manager (localStorage)"]
        
        ChatUI --> A2UI_Engine
        ChatUI --> MCP_Apps
        ChatUI --> KeyStore
    end

    subgraph API Tier [FastAPI Python 3.13 Gateway]
        REST["REST Endpoints (/api/chat, /api/settings, /api/mcp-apps)"]
        SSE["📡 SSE Streaming Engine (/api/chat/stream)"]
        LangfuseSpan["📊 Langfuse Observability & Span Tracer"]
        
        REST --> LangfuseSpan
        SSE --> LangfuseSpan
    end

    subgraph Agent Tier [LangChain & LangGraph Deep Agent Harness]
        Memory["🧠 Multistep Agent Memory (5 Phases)"]
        Planner["📋 Task Planner & Reasoning Loop (write_todos)"]
        LLM_Router["🤖 Multi-Provider LLM Router"]
        
        LLM_Router -->|Gemini 3.6| Gemini["Google Gemini 3.6 Flash / 3.0 Pro"]
        LLM_Router -->|GPT-5.6| OpenAI["OpenAI GPT-5.6 / GPT-5"]
        LLM_Router -->|Claude 5| Anthropic["Claude Sonnet 5 / Opus 5"]
        LLM_Router -->|OpenRouter| OR["OpenRouter Frontier Models"]
        LLM_Router -->|Groq| Groq["Groq Ultra-Fast Llama-3.3"]
        LLM_Router -->|Offline Zero-Key| Heuristic["Deterministic Heuristic Matchmaker"]
    end

    subgraph Data & MCP Tier [Dealership Catalog & FastMCP Bridge]
        BrandMCP["🚗 FastMCP Brand Server Bridge"]
        PayMCP["💳 FastMCP Payment Server Bridge"]
        DB[("🗄️ car_database.sqlite (3,301 trims, 3,288 units)")]
        
        BrandMCP --> DB
        PayMCP --> DB
    end

    Client Tier <-->|HTTP REST & SSE Stream| API Tier
    API Tier <--> Agent Tier
    Agent Tier <--> Data & MCP Tier
```

---

## 2. Component Communication & Data Flow Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React A2UI Client
    participant FastAPI as FastAPI Backend
    participant Agent as LangGraph Deep Agent
    participant MCP as Dealership FastMCP Tools
    participant DB as car_database.sqlite
    participant Langfuse as Langfuse Tracing

    User->>Frontend: Sends preference prompt ("Looking for electric SUV under $60k")
    Frontend->>FastAPI: POST /api/chat/stream {message, session_id, api_keys, active_model}
    FastAPI->>Langfuse: Start Trace (session_id, user_intent)
    FastAPI->>Agent: Invoke Deep Agent Loop with Multistep Memory
    
    Agent->>Agent: Step 1: Reasoning & Task Planning (emit live A2UI ReasoningStep)
    Agent-->>FastAPI: Yield ReasoningStep event
    FastAPI-->>Frontend: SSE event: reasoning_step ("Filtering 3,301 catalog trims...")
    
    Agent->>MCP: Call search_brand_cars(fuel_type="Electric", body_style="SUV", max_price_usd=60000)
    MCP->>DB: SQL Query with parameters
    DB-->>MCP: Returns 18 candidate vehicles
    MCP-->>Agent: Raw vehicle trim records
    
    Agent->>MCP: Call get_vehicle_specifications(trim_id=142)
    MCP->>DB: Fetch mechanical specs & AI persona metadata
    DB-->>MCP: Detailed HP, 0-60, Range, Dimensions, Persona Scores
    MCP-->>Agent: Trim specifications
    
    Agent->>Agent: Step 2: Assemble Declarative A2UI JSON payload
    Agent-->>FastAPI: Yield A2UI surface (CarCard, SpecMatrix, RecommendationCard)
    FastAPI-->>Frontend: SSE event: a2ui_surface {surfaceId, components: [...]}
    Frontend->>Frontend: A2UI Engine renders native luxury React components
    
    User->>Frontend: Clicks "Instant Buy" on Tesla Model Y
    Frontend->>Frontend: Render In-Chat PaymentCard MCP App
    User->>Frontend: Selects "Card" payment & clicks "Authorize $52,490"
    Frontend->>FastAPI: POST /api/mcp-apps/execute-action {tool: "buy_brand_vehicle", inventory_id: 142}
    FastAPI->>MCP: buy_brand_vehicle(inventory_id=142)
    MCP->>DB: Atomic Transaction: UPDATE dealer_inventory SET status='SOLD', INSERT user_purchases
    DB-->>MCP: Transaction confirmed, CERT-MCP-1049 generated
    MCP-->>FastAPI: Title Certificate payload
    FastAPI-->>Frontend: A2UI TitleCertificate component with confetti animation
    FastAPI->>Langfuse: End Trace (success, latency_ms, tokens)
```

---

## 3. Multistep Agent Memory Architecture
The agent maintains a structured state object in `backend/app/agent/memory.py`:

```python
class AgentSessionState(BaseModel):
    session_id: str
    phase: Literal["INTERVIEW", "REFINEMENT", "CATALOG_QUERY", "RECOMMENDATION", "CHECKOUT"]
    interview_answers: Dict[str, Any] = {
        "use_case": None,
        "body_style": None,
        "budget_max_usd": None,
        "daily_rate_max_usd": None,
        "fuel_type": None,
        "min_seating": None,
        "mode": "BUY",  # "BUY" or "RENT"
        "target_date": None,
    }
    shortlisted_trims: List[int] = []
    active_checkout_inventory_id: Optional[int] = None
    purchase_history: List[Dict[str, Any]] = []
    message_history: List[Dict[str, str]] = []
    active_surface_id: Optional[str] = None
```

---

## 4. In-UI Persistent API Key Manager

Users can configure their API keys directly within the chat interface:

```typescript
export interface ModelConfig {
  provider: 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'groq' | 'offline';
  modelId: string;
  apiKey?: string;
  customEndpoint?: string;
}
```

* Keys are persisted securely in the browser's `localStorage` (`car_matchmaker_api_keys`).
* The frontend passes keys per-request in the secure `X-LLM-Config` header.
* If no key is set, the system seamlessly defaults to the deterministic offline matchmaker.

---

## 5. Observability & Langfuse Telemetry
* Every turn creates a trace in Langfuse with metadata: `session_id`, `active_model`, `provider`, `turn_count`, `tools_called`.
* Individual tool calls (`search_brand_cars`, `get_vehicle_specifications`, `buy_brand_vehicle`) generate distinct nested spans with inputs, execution latency (ms), and output status.
* Token count and estimated cost are calculated and exposed on the chat header HUD.
