# Design System & Visual Authority: AI Car Matchmaker

<!-- impeccable:design-schema 1 -->

## 1. Visual World & Aesthetic Philosophy
The **AI Car Matchmaker** visual world is modeled after a **Light-Theme Luxury Automotive Pavilion**. It evokes the luminous, sunlit atmosphere of a premier architectural automotive showroom:
- **Canvas**: Clean, bright, airy porcelain and snow white (`#FAFAFC`, `#FFFFFF`, `#F8FAFC`).
- **Surfaces & Cards**: Frosted titanium card containers with ultra-subtle translucent glass borders (`#E2E8F0` / `rgba(226, 232, 240, 0.8)`), soft natural ambient depth, and luminous card backdrops.
- **Primary Accents**: High-velocity sapphire electric cobalt (`#2563EB`, `#1D4ED8`, `#3B82F6`) delivering crisp, energetic focus for primary actions and active state indicators.
- **Verification & Badges**: Emerald green (`#059669`, `#10B981`) for official dealer verification, title certificates, and availability status; warm amber gold (`#D97706`) for AI persona indicators.
- **Typography Tone**: Prestigious display headings (Outfit), crisp readable copy (Inter), and precision monospace metrics (JetBrains Mono).

---

## 2. Color Palette & Semantic Tokens

```css
:root {
  /* Background Canvas */
  --bg-canvas: #FAFAFC;
  --bg-surface: #FFFFFF;
  --bg-surface-elevated: #F8FAFC;
  --bg-surface-frosted: rgba(255, 255, 255, 0.85);
  --bg-surface-hover: #F1F5F9;
  
  /* Text & Foreground */
  --text-primary: #0F172A;      /* Slate 900 - High contrast >= 14:1 */
  --text-secondary: #475569;    /* Slate 600 - High contrast >= 6.5:1 */
  --text-tertiary: #64748B;     /* Slate 500 - Contrast >= 4.5:1 */
  --text-muted: #94A3B8;        /* Slate 400 */
  --text-inverse: #FFFFFF;
  
  /* Borders & Dividers */
  --border-subtle: #E2E8F0;     /* Slate 200 */
  --border-strong: #CBD5E1;     /* Slate 300 */
  --border-focus: #2563EB;      /* Sapphire Cobalt */
  
  /* Brand Accent: Sapphire Electric Cobalt */
  --accent-primary: #2563EB;
  --accent-hover: #1D4ED8;
  --accent-subtle: #EFF6FF;     /* Blue 50 */
  --accent-border: #BFDBFE;     /* Blue 200 */
  
  /* Semantic Badges */
  --badge-emerald-bg: #ECFDF5;
  --badge-emerald-text: #065F46;
  --badge-emerald-border: #A7F3D0;
  
  --badge-amber-bg: #FFFBEB;
  --badge-amber-text: #92400E;
  --badge-amber-border: #FDE68A;
  
  --badge-rose-bg: #FFF1F2;
  --badge-rose-text: #9F1239;
  --badge-rose-border: #FECDD3;

  /* Shadows (Natural soft offset blur, no hard harsh boxes) */
  --shadow-sm: 0 1px 2px 0 rgba(15, 23, 42, 0.05);
  --shadow-md: 0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05);
  --shadow-lg: 0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04);
  --shadow-glow: 0 0 20px -3px rgba(37, 99, 235, 0.15);

  /* Radii */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 20px;
  --radius-pill: 9999px;
}
```

---

## 3. Typography Architecture

```
Display Headings: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif
Body Copy:        'Inter', -apple-system, BlinkMacSystemFont, sans-serif
Technical Specs:  'JetBrains Mono', monospace
```

### Hierarchy Scale
- **H1 / Main Title**: `text-2xl font-bold tracking-tight text-slate-900` (Outfit)
- **H2 / Card Headings**: `text-lg font-semibold tracking-tight text-slate-900` (Outfit)
- **H3 / Section Subtitles**: `text-sm font-semibold text-slate-800` (Outfit)
- **Body Regular**: `text-sm font-normal text-slate-700 leading-relaxed` (Inter)
- **Body Small / Captions**: `text-xs font-medium text-slate-500` (Inter)
- **Technical Metrics / VIN**: `text-xs font-mono font-semibold tracking-wide text-slate-800` (JetBrains Mono)

---

## 4. Google A2UI Declarative Component Standards
Every A2UI card rendered in the chat flow must obey these strict design invariants:

1. **Card Scaffold (`CarCard`)**:
   - High-resolution vehicle photography with subtle 16:9 aspect ratio and rounded top corners (`rounded-t-xl`).
   - Floating brand badge (e.g. BMW, Tesla, Ford) and availability pill in top corner.
   - 3-column spec metric bar (Horsepower, 0-60mph, Fuel/Range) with clean icons and JetBrains Mono values.
   - AI Compatibility score bar with colored gradient fill.
   - Dual action row: "Instant Buy" (solid sapphire button) and "Quick Rent" (tinted sapphire outline button).
2. **Comparison Matrix (`CompareTable`)**:
   - Horizontal scrollable tabular grid with sticky header.
   - Alternating subtle rows (`#F8FAFC` / `#FFFFFF`) with clear metric labels (Drivetrain, Seating, Boot, MPG, Price).
   - "Winner" highlight tag for the superior metric in each row.
3. **In-Chat Form App (`FormCard`)**:
   - Interactive sliders for Budget Range ($15k - $150k) and Daily Rental Rate ($30 - $400).
   - Clickable pill groups for Fuel Type (Electric, Hybrid, Gasoline, PHEV, Diesel) and Body Style (SUV, Sedan, Hatchback, Truck).
   - Instant "Update Recommendations" button emitting declarative update events to the agent.
4. **In-Chat Checkout App (`PaymentCard`)**:
   - Itemized financial breakdown: Listing Price / Daily Subtotal, Refundable Security Deposit ($500), Optional Collision Coverage ($15/day).
   - Interactive Payment Method Tabs: Credit/Debit Card, Instant UPI (with QR code), Net Banking, and Zero-Cost EMI.
   - Simulated 1-Click Purchase button with loading spinner and instant transition to `TitleCertificate`.
5. **Digital Title Certificate (`TitleCertificate`)**:
   - Official luxury certificate border with emerald verification seal (`#059669`).
   - Official Certificate ID (`CERT-MCP-XXX`), VIN number, buyer name, timestamp, and celebratory confetti animation.

---

## 5. Craft Floor Rules
- **No Cheesy Gradients**: Plain, accessible gradient fills only on accent badges or progress meters; text remains solid high-contrast slate (`#0F172A`).
- **No Gray Text on Colored Backdrops**: All subtext on colored surfaces must use tints of the foreground hue.
- **Smooth Spring Micro-Animations**: Buttons, cards, and modal drawers use `transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1)`.
- **Contrast Guarantee**: Text contrast $\ge 4.5:1$ across all states (normal, hover, active, disabled).
