# Component Specifications: MediStock AI

**Sources:** Stitch Design System Manifest (`assets/canvas_node_node_6844590154996903966`) + all 10 downloaded Stitch screen HTML files (`01`–`10`).

---

## 1. Icons (`material-symbols-outlined`)

All 29 Material Symbols Outlined icons observed across the 10 screens:

| Icon Name | Size(s) | Styling & Usage |
| :--- | :--- | :--- |
| `medical_services` | `20px` | Sidebar brand emblem (`w-9 h-9 rounded-DEFAULT bg-gradient-to-br from-light-primary to-light-secondary`) |
| `grid_view` | `20px` | Sidebar nav: Dashboard (`FILL: 1` when active) |
| `inventory_2` | `20px` | Sidebar nav: Inventory (`FILL: 1` when active) |
| `local_hospital` | `18px`, `20px` | Sidebar nav: Facilities (`FILL: 1` when active); KPI 1 icon chip |
| `trending_down` | `20px` | Sidebar nav: Stockout Predictions (`FILL: 1` when active) |
| `event_busy` | `18px`, `20px` | Sidebar nav: Expiry Intelligence (`FILL: 1` when active); KPI 4 icon chip |
| `swap_horiz` | `18px`, `20px` | Sidebar nav: Smart Redistribution (`FILL: 1` when active); `Review Transfers` button |
| `shopping_cart` | `20px` | Sidebar nav: Procurement Planning (`FILL: 1` when active) |
| `psychology` | `20px` | Sidebar nav: AI Decision Center (`FILL: 1` when active) |
| `bar_chart` | `20px` | Sidebar nav: Reports & Analytics (`FILL: 1` when active) |
| `notifications` | `20px` | Sidebar bottom Notifications trigger & topbar alert bell button |
| `settings` | `20px` | Sidebar bottom Settings link (`FILL: 1` when active) |
| `help` | `20px` | Sidebar bottom Help & Support + topbar help button (Screen 01) |
| `menu` | `20px` | Mobile topbar hamburger button (`lg:hidden`) |
| `close` | `20px` | Mobile sidebar close, modal close, drawer close buttons |
| `search` | `18px` | Topbar search input leading icon |
| `download` | `18px` | `Export Brief` (Screen 01) & `Export CSV` (Screen 02) buttons |
| `medication` | `18px` | KPI 2 (`Medicines Tracked`) icon chip |
| `warning` | `18px` | KPI 3 (`Stockout Risks`) icon chip |
| `arrow_upward` | `16px` | Positive facility count delta (`+2 active`) |
| `auto_awesome` | `14px`, `16px` | AI Opportunity badge (Screen 01) & Explainable AI header pill (Screen 08) |
| `arrow_forward` | `18px`, `20px` | `Explore Opportunities` CTA & interactive card chevron |
| `add` | `18px` | `Add Medicine` primary button (Screen 02) |
| `visibility` | `18px` | Inventory table row view-details action button (Screen 02) |
| `edit` | `18px` | Inventory table row quick-restock action button (Screen 02) |
| `delete` | `18px` | Inventory table row delete action button (Screen 02) |
| `check_circle` | `18px` | Toast confirmation icon (Screens 02, 07, 09, 10) & Transfer checklist items (Screen 06) |
| `add_business` | `18px` | `Add Facility` primary button (Screen 03) |
| `tune` | `16px` | `What-if Simulation` header label icon (Screen 04) |

*(Plus `trending_up` in the Design System card sheet.)*

---

## 2. Navigation Shell & Header Components

### Left Sidebar (`<aside id="app-sidebar">`)
- **Container:** `fixed lg:static inset-y-0 left-0 z-50 w-72 shrink-0 sidebar-glass-wash backdrop-blur-2xl border-r border-light-surface-bright/60 flex flex-col justify-between p-4 transition-transform duration-surface-enter -translate-x-full lg:translate-x-0 min-h-screen`
- **Mobile Backdrop:** `#mobile-sidebar-backdrop` (`fixed inset-0 bg-light-scrim/30 backdrop-blur-sm z-40 hidden lg:hidden`)
- **Brand Block:** `w-9 h-9 rounded-DEFAULT bg-gradient-to-br from-light-primary to-light-secondary` + `MediStock AI` (`title-md`) + `Healthcare Supply Intelligence` (`label-sm`).
- **Primary Nav (`<nav aria-label="Primary" class="flex flex-col gap-1">`):**
  - Inactive item: `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container-lowest/60 hover:text-light-on-surface transition-colors duration-state-change`
  - Active item: `flex items-center gap-3 px-3.5 py-2.5 rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm border border-light-outline-variant/40` with icon `text-light-primary` + `font-variation-settings: 'FILL' 1;` and `font-semibold` text.
- **Footer Block (`pt-4 border-t border-light-outline-variant/40`):**
  - `Notifications` row with `badge-numeric` (`4`)
  - `Settings` link (active pill on Screen 10)
  - `Help & Support` trigger/link
  - Profile card (`p-2.5 rounded-md bg-light-surface-container-lowest/70 border border-light-outline-variant/40`): `w-9 h-9 rounded-full object-cover` avatar (`avatar_elena.jpg`), `Dr. Elena Vance` (`label-lg`), `Supply Chain Director` (`body-sm`).

### Top Navigation Header (`<header>`)
- **Container:** `px-5 lg:px-8 py-4 border-b border-light-outline-variant/30 flex flex-wrap items-center justify-between gap-4 bg-light-surface-bright/40`
- **Mobile Menu Trigger:** `lg:hidden w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50`
- **Search Input:** `w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-md focus:bg-light-surface-container-lowest focus:border-light-primary` (used on Screens 01–07)
- **Pill `<select>` Dropdowns:** `pl-3.5 pr-8 py-2 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50 text-label-md text-light-on-surface` (Facility, Region, Date, Forecast Horizon)
- **Header Icon Buttons:** `w-10 h-10 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50` (Notifications bell with `w-2 h-2 rounded-full bg-light-error` unread dot; Help icon on Screen 01)
- **Compact Profile Pill:** `hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-light-surface-container-lowest/90 border border-light-outline-variant/50` (`w-7 h-7` avatar + `Elena V.`)

---

## 3. Badges (`components/badge.html`)

| Variant | Classes | Usage Observed |
| :--- | :--- | :--- |
| `badge-numeric` | `min-w-[20px] h-5 px-1.5 rounded-full bg-light-error text-light-on-error tabular-nums text-label-sm` | Sidebar notification count `4` |
| `badge-dot` | `w-2.5 h-2.5 rounded-full bg-success` (or `w-2 h-2 bg-light-error` on bell) | Legend dots, notification dot |
| `badge-success` | `gap-1.5 px-2.5 py-0.5` (or `px-3 py-1`) `rounded-full bg-success-container text-on-success-container` + `1.5` dot | `Matched`, `Healthy`, `Donor Hub`, `Verified Approver`, `Healthy Buffer`, `Approved · Dispatch Scheduled` |
| `badge-warning` | `gap-1.5 px-2.5 py-0.5` (or `px-3 py-1`) `rounded-full bg-warning-container text-on-warning-container` + `1.5` dot | `Action Due`, `Near Expiry`, `Low Stock`, `2 Expiring`, `High`, `Pending Authorization`, `Human Approval Required` |
| `badge-error` | `gap-1.5 px-2.5 py-0.5` (or `px-3 py-1`) `rounded-full bg-light-error-container text-light-on-error-container` + `1.5` dot | `Critical`, `3 Shortages`, `Critical Risk`, `Urgent`, `Stockout: Dec 10`, `Rejected by Operator` |
| Neutral / Info Pills | `bg-light-secondary-container text-light-on-secondary-container` or `bg-light-primary-container text-light-on-primary-container` | `Medium`, `Standard`, `4 Active Routes`, `Explainable AI Engine` |

---

## 4. Buttons (`components/button.html` + Screen Variants)

- **Primary Pill:** `px-5 py-2.5` (or `py-2`) `rounded-full bg-light-primary text-light-on-primary shadow-sm hover:opacity-90` (`Add Medicine`, `Add Facility`, `Approve Transfer`, `Save Batch`, `Review & Approve Order`, `Save Changes`)
- **Secondary Glass Pill:** `px-4 py-2` (or `px-5 py-2.5`) `rounded-full bg-light-surface-container-lowest/90 text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container` (`Review Transfers`, `Export CSV`, `Export Procurement Report`, `Cancel`)
- **Inverse Dark Pill (`with-icon`):** `px-5 py-2 rounded-full bg-light-inverse-surface text-light-inverse-on-surface shadow-sm hover:opacity-90` (`Export Brief`, `Export PDF`)
- **Outline Destructive Pill (Screen 06):** `px-4 py-2 rounded-full border border-light-error text-light-error text-label-lg hover:bg-light-error-container` (`Reject Proposal`)
- **Solid Destructive Pill (Modal Alert):** `px-5 py-2 rounded-full bg-light-error text-light-on-error` (`Delete Record`)
- **Table Row Action Icon Buttons (Screen 02):** `p-1 rounded-full hover:bg-light-surface-container text-light-on-surface-variant hover:text-light-primary` (or `hover:bg-light-error-container hover:text-light-error` for delete)

---

## 5. Cards & Spacing

- **KPI Card (`card-elevated`):** `bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm flex flex-col justify-between gap-3 h-full`.
  - Screen 01 adds a `w-8 h-8` circular tinted icon chip, delta label (`+2 active`, `94.8% ok`, `3 critical`, `1,480 units`), and a `h-1.5 rounded-full` mini progress bar.
  - Screen 01 KPI 3 (`Stockout Risks`) uses a warm glass gradient: `bg-gradient-to-br from-light-surface-container-lowest/95 via-light-surface-bright/90 to-accent-soft/45 border-light-surface-bright/80`.
  - Screens 04, 05, 07, 08 use simplified 3-line KPI cards (`title-md`, `display-lg`, `body-sm`).
- **AI Action Card (`card-action`):** `bg-gradient-to-br from-light-secondary-container via-light-surface-bright to-accent-soft rounded-lg p-6 border border-light-outline-variant/40 shadow-sm flex flex-col justify-between gap-5` (Screen 01; variations on Screens 04 and 08).
- **Content / Chart / Report / Facility Cards:** `p-6` (or `p-5` for Facility & Report grid cards), `rounded-lg` (`20px`), `border-light-outline-variant/50`, `shadow-sm`.
- **Card Grid Gaps:** `gap-4` for 4-up KPI rows (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`); `gap-5` for 2-up Facility cards & 3-up Report cards; `gap-6` for 12-column analytical grids (`lg:grid-cols-12`).

---

## 6. Charts & Data Visualizations

1. **Inventory Health Donut Chart (Screen 01):**
   - Inline `<svg viewBox="0 0 120 120" class="w-full h-full -rotate-90">` inside `w-40 h-40` container (`r="46"`, `stroke-width="14"`, `stroke-linecap="round"`).
   - Segments: Track `#EEF1F0`, Healthy `72%` (`#0F7653`), Low Stock `13%` (`#1D5A9A`), Near Expiry `10%` (`#E87D42`), Critical `5%` (`#C83232`). Center overlay: `156` (`headline-md`) / `Medicines` (`label-sm`).
2. **Medicine Demand Forecast Area/Line Chart (Screen 01):**
   - Inline `<svg viewBox="0 0 640 220" class="w-full h-52">`.
   - Horizontal `#EEF1F0` gridlines, dashed threshold line `#E87D42`, `#forecastFill` gradient area, solid `#1D5A9A` historical Bezier curve, dashed `#005B59` predicted Bezier curve, dark `#1E242B` data nodes + `#005B59` Today node + `#E87D42` rounded pill callout (`Optimal`).
3. **Regional Supply Topology Network Map (Screen 03):**
   - Inline `<svg viewBox="0 0 600 240" class="w-full h-56">` inside `rounded-md bg-gradient-to-br from-light-secondary-container/40 via-light-surface to-light-primary-container/30 p-4`.
   - Circular nodes (`r="24"` Hub `#005B59`, `r="18"`/`16` spokes `#C83232`, `#0F7653`, `#B45309`, `#1D5A9A`) connected by solid and `6 4` dashed corridor lines.
4. **Facility Health Horizontal Progress Bars (Screen 03):**
   - `w-full h-2 rounded-full bg-light-surface-container` tracks with semantic fill bars (`98%`, `94%`, `79%`, `64%`).
5. **Predicted Stock Depletion Curve (Screen 04):**
   - Inline `<svg viewBox="0 0 600 220" class="w-full h-52">` with `#depFill` gradient, `#E87D42` dashed safety stock threshold (`60 units`), `#1D5A9A` historical line, `#C83232` dashed forecast line, and `#C83232` `Zero Stockout` pill marker.
6. **Batch Expiry Horizon Segmented Bar (Screen 05):**
   - `w-full h-4 rounded-full bg-light-surface-container overflow-hidden flex` (`12%` error, `24%` warning, `34%` secondary, `30%` success) with 4-dot legend.

---

## 7. Tables & Forms

### Tables
- **Outer Card:** `bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg border border-light-outline-variant/50 shadow-sm overflow-hidden` + `w-full overflow-x-auto`.
- **Header Row:** `border-b border-light-outline-variant/60 bg-light-surface-container-low/50` (or `/60` on Screen 02; no fill inside Screen 01 embedded card).
- **Body Rows:** `divide-y divide-light-outline-variant/40`, `hover:bg-light-surface-container-low/40` (or `/50` + `cursor-pointer` on interactive tables `02`, `04`, `07`).
- **Tables Across Screens:**
  - `01` Recent Supply Alerts (5 cols: Medicine, Facility, Risk, Days Left, Status)
  - `02` Medicine Inventory (10 cols: Medicine Name, ID `mono-sm`, Category, Facility, Batch `mono-sm`, Available Qty, Daily Use, Expiry Date, Status, Actions)
  - `04` Predicted Stockout Risk Queue (8 cols: Medicine, Facility, Current Stock, Daily Use, Days Left, Lead Time, Stockout Date, Risk Level; row click opens explanation modal)
  - `05` Batch-Level Expiry Table (9 cols: Medicine, Facility, Batch ID `mono-sm`, Available, Expiry Date, Days Left, Expected Use, Surplus, Recommended Action)
  - `07` Procurement Recommendations Table (8 cols: Medicine, Facility, Stock, 30d Demand, Safety, Reorder Pt, Order Qty, Priority; row click updates Transparent Formula panel)

### Forms & Interactive Inputs
- **Modal Form Inputs/Selects (Screens 02, 03) & Settings Inputs (Screen 10):** `w-full rounded-DEFAULT border-light-outline-variant text-body-md focus:border-light-primary focus:ring-light-primary` with `block text-label-md text-light-on-surface-variant mb-1` labels.
- **Filter Bar `<select>` Pills (Screen 02):** `px-3.5 py-2 rounded-full bg-light-surface-container/70 border border-light-outline-variant/50 text-label-md`.
- **Range Sliders (Screens 04, 08):** `<input type="range" class="w-full accent-light-primary">` paired with `font-mono tabular-nums` live numeric readouts.
- **Checkboxes (Screen 10):** `<input type="checkbox" class="rounded text-light-primary focus:ring-light-primary">` inside `flex items-center justify-between gap-3 cursor-pointer` rows.

---

## 8. Modals, Drawers & Toasts

| Component | Screen(s) | Geometry & Layout |
| :--- | :--- | :--- |
| `#notifications-drawer` (`modal-drawer`) | `01` | Right slide-over `<dialog>`: `ml-auto mr-0 my-0 min-h-screen w-full max-w-md rounded-l-xl p-6`, 3 stacked semantic alert cards (`error-container/50`, `warning-container/60`, `primary-container/50`) |
| `#help-modal` (`modal-standard`) | `01` | Centered `<dialog>`: `max-w-md w-full rounded-xl p-6`, title + support copy + `Got it` primary pill |
| `#add-medicine-modal` (`modal-standard`) | `02` | Centered `<dialog>`: `max-w-2xl w-full rounded-xl p-6`, `grid-cols-1 sm:grid-cols-2 gap-4` 10-field form + `Cancel` / `Save Batch` footer |
| `#detail-drawer` (`modal-drawer`) | `02` | Right slide-over `<dialog>`: `max-w-md rounded-l-xl p-6`, mono ID + medicine title + 6-row summary box + `Add +100 Units Stock` CTA |
| `#delete-modal` (`modal-alert`) | `02` | Centered `role="alertdialog"`: `max-w-md w-full rounded-xl p-6`, `Cancel` + `Delete Record` (`bg-light-error`) |
| `#add-facility-modal` (`modal-standard`) | `03` | Centered `<dialog>`: `max-w-md w-full rounded-xl p-6`, 3-field vertical form + `Cancel` / `Save Facility` |
| `#explain-modal` (`modal-standard`) | `04` | Centered `<dialog>`: `max-w-lg w-full rounded-xl p-6`, AI risk explanation + `Close` / `Find Donor Stock` link |
| `#proposal-detail-modal` (`modal-standard`) | `06` | Centered `<dialog>`: `max-w-lg w-full rounded-xl p-6`, 3-item green `check_circle` verification checklist + `Close` |
| `#toast` (Feedback Toast) | `02`, `07`, `09`, `10` | `fixed bottom-6 right-6 z-50 px-4 py-3 rounded-full bg-light-inverse-surface text-light-inverse-on-surface shadow-lg flex items-center gap-2` (auto-hides in `3000ms`) |
