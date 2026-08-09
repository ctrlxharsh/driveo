# 🏛️ Project Constitution: Car Matchmaker Chat & Dealership MCP Apps

<!-- version: 1.0.0 -->
<!-- status: ACTIVE & ENFORCED -->

## Preamble
The **Car Matchmaker Chat Application** (`Driveo` / `apps/driveo`) is a standalone, AI-powered conversational vehicle discovery and purchasing workspace. It couples a responsive frontend built with React, Vite, CopilotKit, AG-UI, and Deep Agents (TypeScript) with hosted **Model Context Protocol (MCP) Applications** running on the CarDealer backend (`apps/cardealer/mcp-app-server`).

This document defines the architectural, security, design, and Spec-Driven Development (SDD) rules governing all components of this ecosystem.

---

## Article I: Spec-Driven Development (SDD) Mandate
1. **Spec Before Code**: No component, agent state graph, MCP application, or API route shall be developed without an approved specification document inside `specs/`.
2. **Schema Invariance**: All data contracts between the Chat UI, Deep Agents TypeScript orchestrator, Better-Auth session context, and TS MCP Apps MUST share synchronized TypeScript types and JSON schemas.
3. **Traceability**: Every feature implementation must map directly to requirements in `specs/prd.md`, `specs/architecture.md`, or `specs/mcp_apps_spec.md`.

---

## Article II: Stack & Technical Standard
The workspace shall strictly adhere to the following stack:

| Layer | Technology | Purpose & Version Requirement |
| :--- | :--- | :--- |
| **Frontend UI** | React + Vite + TypeScript | Modern SPA for low-latency agent interaction (`React 19`, `Vite 6`) |
| **Agent Copilot UI** | CopilotKit + AG-UI Protocol | In-chat interactive component rendering and agent hook management |
| **Agent Runtime** | Deep Agents (TypeScript / LangChain JS) | Multi-step agent graph, tool invocation, and decision orchestration |
| **Authentication** | Better-Auth | Secure session management, sign-in, sign-up, and user identity |
| **MCP Server Engine** | Official `@modelcontextprotocol/sdk` + MCP Apps Extension | Exposed by CarDealer (`apps/cardealer/mcp-app-server`) hosting Filter Form & Payment Gateway Apps |
| **Multi-Provider LLM** | OpenAI / Google Gemini / Groq / OpenRouter | API key entry saved in browser `localStorage`, model lists fetched dynamically |
| **Notification Engine** | Node SMTP (Nodemailer / Ethereal) | Asynchronous dual email dispatch (Dealership + Customer notifications) |

---

## Article III: Workflow & Execution Flow Tenets
1. **Auth First**: Users authenticate via Better-Auth before initiating conversational vehicle discovery.
2. **Interactive Form MCP App**: When requirements are discussed, the agent displays the **Filter Form MCP App** embedded directly in chat.
3. **Inventory Query**: Submitting filters queries the Dealership catalog and returns available matching vehicle models.
4. **Model Selection**: The user selects or agent recommends a specific model and configuration.
5. **Payment Gateway MCP App**: Upon model selection, the agent triggers the **Payment Gateway MCP App** in chat (supporting Rent vs Buy options, payment method selection, and billing details).
6. **Dual SMTP Confirmation**: Transaction completion triggers two distinct SMTP emails:
   - **Dealership Email**: Contains customer info, selected trim, inventory ID, purchase/rent type, and payment transaction ref.
   - **Customer Email**: Contains order confirmation, breakdown, vehicle specs, and delivery schedule.

---

## Article IV: Data Privacy & Key Persistence
1. **Client-Side Key Vault**: User API keys (OpenAI, Gemini, etc.) MUST be stored safely in browser `localStorage` and never transmitted to third-party databases.
2. **Database Integrity**: Inventory state mutations (`dealer_inventory.status = 'SOLD'`) and transaction logs MUST execute atomically in SQLite WAL mode.
