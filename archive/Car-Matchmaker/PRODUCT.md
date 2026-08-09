# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
React 18.3+ / React 19 + Vite 6 + TypeScript 5.7+ frontend with FastAPI (Python 3.13) + LangChain/LangGraph Deep Agents + FastMCP + Langfuse observability.

## Users
- **Vehicle Buyers & Renters (Sarah Chen / Active Shopper)**: Conversational car discovery, comparing technical specifications (HP, 0-60mph, range, fuel efficiency), tuning preferences through interactive in-chat forms, exploring lifestyle persona recommendations, and executing instant 1-Click vehicle purchases or flexible rentals.
- **Dealership Principals & Sales Executives (Alex Vance)**: Monitoring showroom inventory across BMW, Tesla, Ford, Toyota, Chevrolet, and Tata, managing real-time vehicle status transitions (`AVAILABLE` $\longleftrightarrow$ `SOLD` / `RENTED`), and reviewing autonomous AI buying agent transactions.
- **Autonomous AI Matchmaker Agents (Gemini 3.6 / GPT-5.6 / Claude Sonnet 5)**: Conducting multi-step preference interviews, querying brand-scoped FastMCP servers, evaluating mechanical tradeoffs, emitting declarative Google A2UI card streams, and completing atomic checkout.

## Product Purpose
`Car-Matchmaker` is an AI-powered conversational vehicle recommendation and autonomous buying engine. It replaces confusing dealership websites and static listings with a ChatGPT/Gemini-style intelligent conversational matchmaker. The agent interviews the user, traverses 3,301 master trims across 6 premier global brands in `car_database.sqlite`, streams live reasoning steps, renders rich dynamic UI cards via Google A2UI (not raw static HTML), and enables zero-friction in-chat 1-Click purchasing and rental checkout.

## Positioning
The first conversational automotive matchmaker powered by Google A2UI declarative streaming and FastMCP tools, allowing users to discover, compare, configure, and purchase or rent vehicles directly inside an AI chat thread without ever leaving the conversation.

## Operating Context
- Modern web application running on React 18/19, Vite, TypeScript, and FastAPI with Server-Sent Events (SSE).
- Real-time connection to SQLite database (`car_database.sqlite`) containing 3,301 trims and 3,288 live dealer inventory units across 6 global manufacturers.
- Built-in multi-provider LLM support (Google Gemini 3.6 Flash, OpenAI GPT-5.6, Anthropic Claude Sonnet 5, OpenRouter, Groq) with an accessible in-UI API key manager and a zero-key deterministic fallback mode.
- End-to-end telemetry and observability powered by Langfuse.

## Capabilities and Constraints
- **Conversational Preference Interview**: Step-by-step discovery capturing use case, category/body style, budget ceiling, daily rental budget, fuel type, seating capacity, target date, and lease/buy preferences.
- **A2UI Declarative Component Catalog**: 12 native luxury automotive components (CarCard, RecommendationCard, CompareTable, ProsConsTable, FinanceCard, DealerCard, TestDriveCard, PaymentCard, FormCard, ReasoningStepper, TitleCertificate, LifestylePersonaCard).
- **In-Chat Embedded MCP Apps**: Interactive Form-Filling App for real-time parameter tweaking and Mock Payment Gateway App for 1-Click checkout with refundable deposit and digital title issuance (`CERT-MCP-XXX`).
- **Deep Agent Multistep Memory**: Persistent state retention across interview, refinement, catalog search, persona scoring, comparison, and transaction phases.
- **Langfuse Observability**: Live latency, token usage, tool execution logs, and step tracking.

## Brand Commitments
- **Name**: `AI Car Matchmaker` (`car-matchmaker.com`)
- **Aesthetic Direction**: Light-theme luxury automotive pavilion inspired by crisp porcelain canvases (`#FAFAFC`), frosted titanium translucent borders (`#E2E8F0`), sapphire electric cobalt accents (`#2563EB`), emerald dealer verification badges (`#059669`), and warm gold persona indicators (`#D97706`).
- **Typography**: Pairing Outfit (display headings), Inter (clean reading UI), and JetBrains Mono (technical vehicle specs and VIN codes).

## Evidence on Hand
- Unified SQLite catalog (`car_database.sqlite`) containing 3,301 vehicle trims with detailed mechanical, dimensional, pricing, and AI recommendation metadata.
- Pre-existing brand-scoped MCP servers (`brand_server.py`, `payment_server.py`) in `Dealership/mcp_servers/`.
- Specifications in `specs/prd.md`, `specs/architecture.md`, `specs/a2ui-protocol-spec.md`, `specs/mcp-apps-spec.md`, `specs/llm-provider-spec.md`, and `specs/database-navigation-spec.md`.

## Product Principles
1. **Declarative UI, Zero Static HTML**: All agent-generated visual elements must be rendered through Google A2UI declarative JSON messages mapped to pre-approved React components.
2. **In-Chat Confinement**: The user must never be forced to navigate away to fill a form, adjust a filter, or complete payment; everything happens within the chat flow.
3. **Engineering Rigor & Data Integrity**: Vehicle specifications (HP, torque, 0-60mph, boot volume, MPG, EV range) must be exact and directly fetched from the relational catalog.
4. **Light-Theme Luxury Craft**: Premium automotive visual presentation with high contrast ($\ge 4.5:1$), tactile micro-interactions, and real vehicle photography.
5. **Universal Accessibility**: First-class support for frontier cloud LLMs with custom in-UI API key configuration and an offline deterministic fallback for immediate testability.

## Accessibility & Inclusion
- Strict high-contrast text ratios exceeding WCAG AA ($\ge 4.5:1$ for body, $\ge 3:1$ for display headers).
- Full keyboard navigation for all in-chat forms, sliders, and payment method selectors.
- Semantic HTML tags, clear ARIA labels, and visible focus rings on all interactive controls.
