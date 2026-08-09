# Multi-Provider Frontier LLM & Persistent Key Configuration Specification
# AI Car Matchmaker & Autonomous Buying Engine

## 1. Supported Frontier Models & Providers

The system integrates directly with verified frontier LLM models across OpenAI, Anthropic, Google Gemini, OpenRouter, and Groq:

### 1.1 OpenAI (1M Context Frontier Tier)
* **`gpt-5.6-sol`**: OpenAI flagship multimodal reasoning model with 1M context ($5 prompt / $30 completion). Ideal for deep conversational automotive trade-off analysis.
* **`gpt-5.6-terra`**: Balanced high-throughput reasoning model ($2.5 prompt / $15 completion).
* **`gpt-5.6-luna`**: High-velocity, lightweight 1M context model ($1 prompt / $6 completion).

### 1.2 Anthropic (1M Context Agentic Tier)
* **`claude-sonnet-5`**: Flagship agentic coding and conversational reasoning model with 1M context ($3 prompt / $15 completion).
* **`claude-opus-4.8`**: Deep synthesis and complex multi-step planning model ($5 prompt / $25 completion).
* **`claude-opus-4.7`**: High-capacity autonomous decision engine ($5 prompt / $25 completion).
* **`claude-opus-4.6`**: Verified benchmark frontier model ($5 prompt / $25 completion).

### 1.3 Google Gemini (Agentic Era Tier)
* **`gemini-3.6-flash`**: Highest-intelligence flagship Flash model for real-time declarative UI synthesis.
* **`gemini-3.5-flash`**: Sustained frontier-level intelligence optimized for long-horizon agentic workflows and sub-agent deployment.
* **`gemini-3.5-flash-lite`**: Ultra-low-latency multimodal model optimized for high-throughput execution and instant responses.

### 1.4 OpenRouter (Free Frontier Endpoints)
* **`google/gemma-4-31b-it:free`**: Open-weights frontier instruction-tuned model.
* **`nvidia/nemotron-3-ultra-550b-a55b:free`**: Ultra-scale 550B parameter expert model.
* **`cohere/north-mini-code:free`**: Specialized code & tool routing engine.
* **`poolside/laguna-s-2.1:free`**: High-velocity reasoning model.
* **`inclusionai/ling-3.0-tiny:free`**: Ultra-fast compact open inference model.

### 1.5 Groq & Deterministic Fallback
* **`llama-3.3-70b-versatile`**: Ultra-fast inference (<150ms TTFT).
* **`deterministic-matchmaker-v1`**: Instant local zero-key fallback with realistic reasoning streams and direct SQLite catalog queries.

---

## 2. In-UI Persistent API Key Manager

* **Storage**: Encrypted in browser `localStorage` under `car_matchmaker_llm_settings`.
* **Transport**: Passed in request headers via `X-LLM-Config` JSON payload.
* **Dynamic Model Switching**: Users can select any model from the dropdown or radio selector in the Settings drawer, with instant live application to subsequent chat turns.
