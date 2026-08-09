# 🚀 Backend: AI Car Matchmaker API & Deep Agent Harness

The FastAPI backend powers the **AI Car Matchmaker** using LangChain / LangGraph Deep Agent loops, Google A2UI streaming protocols, FastMCP Dealership tool bridges, and Langfuse telemetry.

---

## 🛠️ Architecture

* **FastAPI 0.115+**: Async REST & Server-Sent Events (SSE) streaming engine (`/api/chat/stream`).
* **Deep Agent Loop**: LangGraph-based multi-step agent with state persistence across conversational turns.
* **Dealership MCP Tool Bridge**: Direct integration with `Dealership/car_database.sqlite` (3,301 trims, 3,288 live units).
* **Multi-Provider LLM Switcher**: Google Gemini 3.6 Flash, OpenAI GPT-5.6, Anthropic Claude Sonnet 5, OpenRouter, Groq, with an instant deterministic offline fallback.
* **Google A2UI Declarative Generator**: Emits structured JSON surfaces (`createSurface`, `updateComponents`, `updateDataModel`) directly to the client.
* **Langfuse Tracing**: Complete observability for spans, tool calls, and token metrics.

---

## 📦 Running the Server

```bash
cd Car-Matchmaker/backend
source ../.venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
