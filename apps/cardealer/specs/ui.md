# UI/UX Design System Specification: cardealer.com

## 1. Design Language & Impeccable Philosophy

Inspired by [`logo.png`](file:///Users/harsh/Code/amulate/Dealership/logo.png), `cardealer.com` employs an ultra-sleek, luxury automotive design language. It combines dark obsidian backdrops, radiant electric cobalt highlights, titanium typography, and high-density technical data badges.

---

## 2. Color Tokens

| Token | Hex / Value | Semantic Role |
| :--- | :--- | :--- |
| `background` | `#060913` | Deep obsidian canvas |
| `surface-card` | `rgba(16, 27, 56, 0.65)` | Frosted glass panel backdrop |
| `surface-elevated` | `rgba(22, 36, 71, 0.85)` | Elevated modal and sticky drawer backdrop |
| `border-subtle` | `rgba(56, 189, 248, 0.12)` | Glassmorphism card borders |
| `border-hover` | `rgba(56, 189, 248, 0.35)` | Interactive glowing state border |
| `brand-electric` | `#2563EB` / `#38BDF8` | Primary CTA, Buy button, and active pills |
| `accent-emerald` | `#10B981` | Dealer authorized badge, owned garage verified status, success state |
| `accent-rose` | `#EF4444` | Sold indicator and destructive actions |
| `accent-amber` | `#F59E0B` | AI Persona highlights and luxury executive tags |
| `payment-gold` | `#D97706` / `#FCD34D` | Payment method icons, EMI badges |

---

## 3. Typography Hierarchy

- **Display & Headings**: `Outfit`, weights `700` and `900` with tight tracking (`tracking-tight`).
- **Body & Controls**: `Inter` / `Outfit`, weights `400`, `500`, and `600`.
- **Engineering Specs & Pricing**: `JetBrains Mono` / `Outfit`, tabular numerals for horsepower, acceleration, torque, and price figures.
- **Payment Data** (card numbers, transaction IDs, OTP): `JetBrains Mono`, letter-spaced, monospace for readability and realism.

---

## 4. Components & Micro-Interactions

### 4.1 CarCard (`src/components/inventory/CarCard.tsx`)
- High-res photo container with aspect ratio `16:9` and fallback error handlers.
- Condition chip: `NEW` (Emerald), `CERTIFIED_PRE_OWNED` (Sky), `USED` (Amber).
- High-precision 3-spec ribbon: `Power HP`, `Fuel / Combined MPG`, `Drivetrain`.
- Buy button opens the multi-step CheckoutModal (replaces old 1-click).
- Side-by-side comparison toggle with checkmark state.

### 4.2 CompareDrawer (`src/components/inventory/CompareDrawer.tsx`)
- Sticky floating bottom tray visible when $\ge 1$ car is selected.
- Thumbnails with brand labels and price tags.
- Direct navigation to `/compare`.

### 4.3 CheckoutModal (`src/components/inventory/BuyModal.tsx`)
A 4-step Razorpay-style payment modal rendered as an overlay:

**Step 1 — Order Summary**
- Vehicle thumbnail, year, trim name, VIN, condition chip.
- Price breakdown table: Base Price, Processing Fee (1.5%), Home Delivery ($299), Documentation ($149).
- Total in bold JetBrains Mono.
- "Proceed to Payment" CTA.

**Step 2 — Payment Method**
- Tab row: `💳 Card` | `📱 UPI` | `🏦 Net Banking` | `📅 EMI`
- **Card Tab**: Card number input (groups of 4, masked), MM/YY expiry, CVV. Card brand auto-detection (Visa/MC/Amex from prefix).
- **UPI Tab**: UPI ID input (`@format` validated) + static mock QR code placeholder.
- **Net Banking Tab**: Searchable bank dropdown (SBI, HDFC, ICICI, Axis, Kotak + 10 others).
- **EMI Tab**: Tenure picker (6/12/18/24 months) with live monthly installment calculation. Interest rate shown (mock: 14% APR).
- Amount always pinned at bottom of modal.
- "Pay $XX,XXX" CTA.

**Step 3 — OTP Verification**
- "Verifying with your bank..." spinner animation (1s).
- Then: 6-digit OTP input grid (individual cells).
- Demo hint shown: "Use `123456` to proceed".
- Auto-submit on 6th digit entry.
- "Verify & Complete" CTA.

**Step 4 — Success**
- `canvas-confetti` celebration blast (multi-color).
- `✅ Payment Successful` badge.
- Transaction ID (`TXN-XXXXXXXX`), Certificate ID (`CERT-XXXX`), VIN — all in JetBrains Mono.
- "View in My Garage" and "Continue Shopping" CTAs.

### 4.4 Hosted Checkout Page (`/checkout`)
- Full-page equivalent of CheckoutModal (no modal overlay, full viewport).
- Rendered when a user follows a `checkout_url` from the MCP payment server.
- Shows vehicle details fetched from `/api/payment/session/[sessionId]`.
- Same 4-step state machine and design as the modal.
- "Powered by cardealer.com" attribution footer with secure badge.

### 4.5 AuthModal (`src/components/auth/AuthModal.tsx`)
- Fast demo switches: `Alex Vance (Dealer Principal)` and `Sarah Chen (Vehicle Buyer)`.
- Email/password tabs for sign-in and new account creation.
