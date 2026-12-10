# Implementation Plan: MediStock AI

**Status:** **Design Extraction Complete — Ready for Review Before Implementation** (do not start coding yet).  
**Target Stitch Project:** `MediStock AI Platform` (`projects/15528434252290762274`)

---

## 1. Design Extraction Summary

All **10 desktop screens** (`01 · Dashboard Overview` through `10 · Settings & Preferences`) and the **MediStock AI — Atmospheric Glass** design system (`assets/canvas_node_node_6844590154996903966`) have been retrieved from Stitch MCP and documented across:
- `DESIGN.md` — Color palette (light/dark/semantic), `Inter` + `JetBrains Mono` typography, `scenic_sky_meadow.jpg` backdrop, `.shell-glass-wash` & `.sidebar-glass-wash` radial/linear gradients, glassmorphism blur/borders/shadows, corner radii, spacing, and motion tokens.
- `COMPONENTS.md` — 29 `material-symbols-outlined` icons, sidebar & topbar shells, badges, buttons, KPI/action/interactive cards, 6 inline SVG/bar visualizations, 5 tables, forms/sliders/toggles, 7 `<dialog>` modals/drawers, and `#toast`.
- `SCREEN_MAP.md` — Complete 10-screen inventory, per-screen layouts, toolbar differences, responsive breakpoints, and all cross-screen navigation flows.

### Important Alignment Notes (Preserving Existing Design)
1. **Sidebar Width:** Actual screen HTML files use `w-72` (`288px`) on desktop (`lg:static w-72`), whereas the abstract `designMd` text mentioned `248px`. Preserve `w-72` (`288px`) to match all 10 rendered Stitch screens.
2. **Embedded Media Assets:** The Stitch HTML embeds two JPEG assets as base64 (`scenic_sky_meadow.jpg` and `avatar_elena.jpg`). During implementation, extract these exact image bytes from the downloaded Stitch HTML (`steps/67/output.txt`) into `public/images/` so visuals match 1:1.
3. **Screenshots Metadata:** Individual screen `screenshot` fields in Stitch (`list_screens` / `get_screen`) are `{}` (empty); all visual specifications were extracted directly from the full HTML/CSS/SVG source of all 10 screens.

---

## 2. Recommended Implementation Phases (Pending Go-Ahead)

### Phase 1: Project Scaffolding & Design Tokens
1. Initialize Vite + React + TypeScript + Tailwind CSS (preserving `tailwind.config.js` exact tokens from Stitch: `light-*`, `dark-*`, `accent*`, `success*`, `warning*`, custom font sizes with line-height/letter-spacing, spacing tokens, borderRadius tokens, and transition tokens).
2. Load Google Fonts (`Inter` 400–700, `JetBrains Mono` 400–500, `Material Symbols Outlined` variable weight/fill) in `index.html`.
3. Add `.shell-glass-wash`, `.sidebar-glass-wash`, and `.material-symbols-outlined` exact CSS rules in `src/index.css`.
4. Extract `scenic_sky_meadow.jpg` and `avatar_elena.jpg` from Stitch HTML into `public/images/`.

### Phase 2: Shared Application Shell & Core UI Primitives
1. **AppShell (`src/components/layout/AppShell.tsx`):**
   - Fixed scenic backdrop + overlay scrim (`bg-gradient-to-b from-light-surface-bright/20 via-transparent to-light-surface/30`).
   - Centered `max-w-[1440px]` `.shell-glass-wash backdrop-blur-2xl rounded-2xl` container.
   - `AppSidebar` (`w-72`, `.sidebar-glass-wash`, mobile off-canvas drawer with `#mobile-sidebar-backdrop`, 9 primary nav links with `FILL: 1` active indicator, footer Notifications/Settings/Help links, `Dr. Elena Vance` profile card).
   - `TopHeader` slot supporting per-screen search, facility/region/date/horizon pill selects, notification bell + unread dot, help trigger, action buttons, and `Elena V.` compact pill.
2. **Design System Primitives (`src/components/ui/`):**
   - `Badge` (`numeric`, `dot`, `success`, `warning`, `error`, `info`)
   - `Button` (`primary`, `secondary`, `inverse`, `destructive`, `destructive-outline`, `icon`)
   - `Card` (`elevated`, `action`, `interactive`)
   - `Modal` & `Drawer` (`<dialog>` or accessible portal matching exact `rounded-xl` / `rounded-l-xl`, `backdrop-blur-xl`, scrim, and close button)
   - `Toast` (`fixed bottom-6 right-6 rounded-full bg-light-inverse-surface`)

### Phase 3: Data Layer & Interactive State
1. Centralize realistic facility, medicine batch, prediction, expiry, redistribution proposal, procurement formula, and report datasets in `src/data/` so KPI selectors, inventory CRUD (`Add Medicine`, `+100` restock, `Delete`), facility filters, risk queue explanations, proposal approvals/rejections, procurement formula selection, and sliders share consistent state across routes.

### Phase 4: Implement All 10 Screens (`01`–`10`)
1. `/dashboard` (`01 · Dashboard Overview`): Facility-reactive 4 KPI row, SVG Inventory Health Donut, AI Opportunity card, SVG Demand Forecast chart, Recent Supply Alerts table, Recent Network Activity grid, Notifications drawer, Help modal.
2. `/inventory` (`02 · Medicine Inventory`): Multi-filter bar + search, 10-column interactive batch table, Add Medicine modal, Batch Detail drawer, Delete confirmation alertdialog, CSV export toast.
3. `/facilities` (`03 · Healthcare Network`): SVG Regional Supply Topology map, Facility Health Comparison bars, 4 Facility cards, Add/Edit Facility modal.
4. `/stockout-predictions` (`04 · Stockout Predictions`): 4 risk KPIs, SVG Stock Depletion curve, interactive What-if Simulation sliders, Risk Queue table + Risk Explanation modal.
5. `/expiry-intelligence` (`05 · Expiry Intelligence`): 4 expiry window KPIs, stacked Batch Expiry Horizon bar, 9-column FEFO expiry table with cross-links.
6. `/smart-redistribution` (`06 · Smart Redistribution`): 8-step AI Verification pipeline strip, 2 interactive Transfer Proposal cards with Approve/Reject status updates & Verification Checklist modal.
7. `/procurement` (`07 · Procurement Planning`): 4 procurement KPIs, 8-column order table wired to live Transparent Formula breakdown card, header report/recommendation triggers.
8. `/ai-decision-center` (`08 · AI Decision Center`): 4 impact KPIs, Priority #1 & #2 explainable reasoning cards, Scenario Comparison Simulator sliders.
9. `/reports` (`09 · Reports & Analytics`): Facility/Date header filters, 6-card report grid with CSV/PDF export toasts.
10. `/settings` (`10 · Settings & Preferences`): `max-w-4xl` workspace with Dr. Elena Vance profile card, Facility Preferences form, Notification Preferences toggles, and Save Changes toast.

### Phase 5: Verification
- Verify exact visual parity against every downloaded Stitch HTML screen (`01`–`10`) at desktop (`1280px`/`1440px`), tablet (`768px`), and mobile (`375px`) viewports, plus keyboard/dialog accessibility and all cross-screen navigation links.
