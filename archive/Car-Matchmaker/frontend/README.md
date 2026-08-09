# 🏎️ Frontend: AI Car Matchmaker (React + Vite + TypeScript + Google A2UI)

The frontend delivers an intelligent, ChatGPT/Gemini-style conversational interface powered by Google A2UI (Agent-to-UI protocol https://a2ui.org/) and embedded in-chat MCP Apps.

---

## 🎨 UI/UX Features & Standards (`/impeccable`)

* **Light-Theme Luxury Pavilion**: Luminous porcelain canvas (`#FAFAFC`), frosted titanium glassmorphism, high-contrast slate text (`#0F172A`), sapphire electric cobalt accents (`#2563EB`), and emerald verification badges.
* **12-Component A2UI Declarative Suite**:
  - `CarCard`: Luxury showcase card with photography, HP, 0-60, range, and 1-Click action triggers.
  - `RecommendationCard`: Personalized compatibility score and rationale.
  - `CompareTable`: Side-by-side spec comparison table for up to 4 trims.
  - `ProsConsTable`: Honest strengths and tradeoffs.
  - `FinanceCard`: Live loan & lease calculator with down-payment slider.
  - `DealerCard`: Showroom location, verified dealer principal, and live stock count.
  - `TestDriveCard`: In-chat VIP test drive scheduling with date/slot selection.
  - `PaymentCard`: In-chat mock checkout gateway with Card, UPI, Net Banking, and EMI options.
  - `FormCard`: In-chat parameter refinement with budget & daily rental rate sliders.
  - `ReasoningStepper`: Live collapsible agent thinking process and search logs.
  - `TitleCertificate`: Digital Certificate of Title (`CERT-MCP-XXX`) with celebratory confetti.
  - `LifestylePersonaCard`: AI lifestyle compatibility radar (Family, Track, Eco, Luxury).
* **In-UI Persistent Model & Key Manager**:
  - Dedicated Settings drawer to configure API keys for Google Gemini 3.6 Flash, OpenAI GPT-5.6, Claude Sonnet 5, OpenRouter, and Groq, plus a zero-key deterministic fallback.

---

## 🚀 Running Locally

```bash
cd Car-Matchmaker/frontend
npm install
npm run dev
```

The dev server will launch at `http://localhost:5173`.
