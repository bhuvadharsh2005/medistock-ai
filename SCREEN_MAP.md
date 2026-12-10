# Screen Map & Architecture: MediStock AI Platform

**Project:** `MediStock AI Platform` (`projects/15528434252290762274`)  
**Type:** `DESIGN_V2` (`WEB`, `PRIVATE`)  
**Retrieval Status:** All **10/10 screen HTML files** (`01`–`10`) and the **Design System** (`node_6844590154996903966`) were retrieved and inspected.  
**Note on Screenshots:** Stitch `list_screens` and `get_screen` return `screenshot: {}` (empty) for individual screens; only a project-level `thumbnailScreenshot` exists (`projects/15528434252290762274/files/5286951530291474807`). However, all 10 full HTML documents (including embedded base64 `scenic_sky_meadow.jpg` and `avatar_elena.jpg` assets) were downloaded and verified.

---

## 1. Screen Names & Identifiers (Item 1)

| # | Stitch Screen Title | HTML `<title>` & Internal Route Path | Stitch Screen ID (`projects/15528434252290762274/screens/...`) | Dimensions (`W × H`) | Canvas `(x, y)` |
| :- | :--- | :--- | :--- | :--- | :--- |
| DS | `MediStock AI - Design System` | `MediStock AI — Atmospheric Glass` | `assets/canvas_node_node_6844590154996903966` | `960 × 1440` | `(-1060, 0)` |
| 01 | `01 · Dashboard Overview` | `Dashboard Overview — MediStock AI` (`../dashboard/DashboardOverview.html`) | `node_17630455052009743853` | `1280 × 1494` | `(0, 586)` |
| 02 | `02 · Medicine Inventory` | `Medicine Inventory — MediStock AI` (`../inventory/MedicineInventory.html`) | `node_15220528224193315506` | `1280 × 1074` | `(1380, 586)` |
| 03 | `03 · Healthcare Network` | `Healthcare Network — MediStock AI` (`../facilities/HealthcareNetwork.html`) | `node_16472990771237440638` | `1280 × 1129` | `(2760, 586)` |
| 04 | `04 · Stockout Predictions` | `Stockout Predictions — MediStock AI` (`../stockout-predictions/StockoutPredictions.html`) | `node_5552748850711177485` | `1280 × 1182` | `(0, 2328)` |
| 05 | `05 · Expiry Intelligence` | `Expiry Intelligence — MediStock AI` (`../expiry-intelligence/ExpiryIntelligence.html`) | `node_14721693043909906889` | `1280 × 1074` | `(1374, 2336)` |
| 06 | `06 · Smart Redistribution` | `Smart Redistribution — MediStock AI` (`../smart-redistribution/SmartRedistribution.html`) | `node_1878830107370011738` | `1280 × 1074` | `(2760, 2328)` |
| 07 | `07 · Procurement Planning` | `Procurement Planning — MediStock AI` (`../procurement/ProcurementPlanning.html`) | `node_4711759012488180434` | `1280 × 1074` | `(-38, 3579)` |
| 08 | `08 · AI Decision Center` | `AI Decision Center — MediStock AI` (`../ai-decision-center/AIDecisionCenter.html`) | `node_18353091170552441930` | `1280 × 1074` | `(1380, 3750)` |
| 09 | `09 · Reports & Analytics` | `Reports & Analytics — MediStock AI` (`../reports/SupplyChainReports.html`) | `node_12541445838637994555` | `1280 × 1074` | `(2760, 3750)` |
| 10 | `10 · Settings & Preferences` | `Settings & Preferences — MediStock AI` (`../settings/Settings.html`) | `node_14618201841959365639` | `1280 × 1074` | `(0, 5024)` |

---

## 2. Shared Sidebar & Navigation Structure (Item 3)

Every screen wraps its content in the same floating shell (`p-3 sm:p-5 lg:p-6` -> `max-w-[1440px] min-h-screen shell-glass-wash backdrop-blur-2xl rounded-2xl flex flex-col lg:flex-row overflow-hidden`) with a `w-72` (`288px`) left sidebar (`#app-sidebar`).

### Primary Navigation (9 Items, Exact Order)
1. **Dashboard** (`grid_view`) -> `../dashboard/DashboardOverview.html`
2. **Inventory** (`inventory_2`) -> `../inventory/MedicineInventory.html`
3. **Facilities** (`local_hospital`) -> `../facilities/HealthcareNetwork.html`
4. **Stockout Predictions** (`trending_down`) -> `../stockout-predictions/StockoutPredictions.html`
5. **Expiry Intelligence** (`event_busy`) -> `../expiry-intelligence/ExpiryIntelligence.html`
6. **Smart Redistribution** (`swap_horiz`) -> `../smart-redistribution/SmartRedistribution.html`
7. **Procurement Planning** (`shopping_cart`) -> `../procurement/ProcurementPlanning.html`
8. **AI Decision Center** (`psychology`) -> `../ai-decision-center/AIDecisionCenter.html`
9. **Reports & Analytics** (`bar_chart`) -> `../reports/SupplyChainReports.html`

### Footer Navigation & Profile Block
1. **Notifications** (`notifications`) + red pill badge `4`:
   - Screen `01`: `<button>` calling `openNotifications()` (`#notifications-drawer`).
   - Screen `02`: `<button>` calling `openToast('4 active supply alerts require attention')`.
   - Screens `03`–`10`: `<a>` linking back to `../dashboard/DashboardOverview.html`.
2. **Settings** (`settings`) -> `../settings/Settings.html` (active pill on Screen `10`).
3. **Help & Support** (`help`):
   - Screen `01`: `<button>` opening `#help-modal`.
   - Screens `02`–`10`: `<a>` linking to `../settings/Settings.html`.
4. **User Profile Card** -> `<a>` linking to `../settings/Settings.html` (`avatar_elena.jpg`, `Dr. Elena Vance`, `Supply Chain Director`).

---

## 3. Per-Screen Layouts, Headers & Modals (Items 2, 4, 12, 13)

### 01 · Dashboard Overview
- **Top Header:** Mobile menu button + Search (`Search medicines, facilities, batches...`) | Facility `<select>` (`#facility-selector`: All 24 Facilities / Metro General / St. Jude Regional / Mercy Valley / Northside Pharmacy Hub — dynamically updates KPIs) + Date `<select>` (`Dec 07, 2026`, `Last 7 Days`, `Last 30 Days`) + Notifications bell button (red dot) + Help icon button + `Elena V.` profile pill.
- **Page Header:** `Healthcare Supply Intelligence` + subtitle + right CTAs: `Review Transfers` (secondary -> Screen 06) and `Export Brief` (dark inverse -> Screen 09).
- **Main Layout (`gap-6`):**
  1. **4-Column KPI Row** (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`): `Total Facilities` (`24`), `Medicines Tracked` (`156`), `Stockout Risks` (`08`, warm gradient card), `Near-Expiry` (`12`). Each has icon badge, delta, subtitle, and progress bar.
  2. **12-Column Main Grid** (`grid-cols-1 lg:grid-cols-12 gap-6`):
     - **Left (`lg:col-span-5`):** (A) `Inventory Health` SVG Donut Chart (`72% / 13% / 10% / 5%`, link `Details` -> Screen 02); (B) `AI Opportunity` gradient card (`Redistribute 340 surplus units before expiry`, `+$42.8k saved`, CTA `Explore Opportunities` -> Screen 06).
     - **Right (`lg:col-span-7`):** (C) `Medicine Demand Forecast` SVG Area/Line chart (`Historical`, `Predicted`, `Threshold`, `Optimal` pill); (D) `Recent Supply Alerts` 5-column table (3 rows, `View All` -> Screen 04).
  3. **Recent Network Activity** (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`): 4 activity cards (`Inventory Update`, `Prediction Alert`, `Transfer Proposal`, `Procurement`).
- **Overlays:** `#notifications-drawer` (right slide-over `<dialog>`) and `#help-modal` (centered `<dialog>`).

### 02 · Medicine Inventory
- **Top Header:** Mobile menu + Live Search (`#inv-search`: `Search medicine name, ID, or batch...`) | Facility `<select>` (synced with `#filter-facility`) + Date `<select>` + Notifications bell (`openToast`) + `Elena V.` pill.
- **Page Header:** `Medicine Inventory` + subtitle + `Export CSV` (secondary -> toast) and `Add Medicine` (primary -> `#add-medicine-modal`).
- **Main Layout:**
  1. **Filter Bar Card** (`p-4 flex-wrap gap-3`): Category `<select>`, Facility `<select>`, Stock Status `<select>`, right-aligned live counter (`Showing 6 of 6 batches`).
  2. **Interactive Table Card** (`10` columns): `Medicine Name` (clickable -> `#detail-drawer`), `ID` (`mono-sm`), `Category`, `Facility`, `Batch` (`mono-sm`), `Available Qty`, `Daily Use`, `Expiry Date`, `Status` badge, `Actions` (`visibility`, `edit` +100 restock, `delete`).
- **Overlays:** `#add-medicine-modal` (`max-w-2xl`, 10-field 2-col form), `#detail-drawer` (`max-w-md` slide-over + `+100 Units` button), `#delete-modal` (`alertdialog`), `#toast`.

### 03 · Healthcare Network
- **Top Header:** Mobile menu + Search (`Search facilities or locations...`) | Region `<select>` (`All Regions (24)`, `Northern District`, `Metro Core`) + `Elena V.` pill.
- **Page Header:** `Healthcare Network` + subtitle + `Add Facility` (primary -> `#add-facility-modal`).
- **Main Layout:**
  1. **12-Column Topology + Health Row:**
     - **Left (`lg:col-span-7`):** `Regional Supply Topology` card (`4 Active Routes` badge + SVG hub-and-spoke network map: `St. Jude Regional` HUB, `Metro General -3d`, `Northside Hub +60`, `Mercy Valley Exp`, `Riverview Clinic 96%`).
     - **Right (`lg:col-span-5`):** `Facility Health Comparison` card with 4 horizontal progress bars (`98%`, `94%`, `79%`, `64%`).
  2. **2-Column Facility Cards Grid** (`grid-cols-1 md:grid-cols-2 gap-5`): 4 cards (`Metro General Hospital`, `St. Jude Regional Medical`, `Mercy Valley Clinic`, `Northside Pharmacy Hub`), each with status badge, facility type, 3-stat strip (`Medicines`, `Health`, `Surplus`), `View Facility` (-> Screen 02), and `Edit` (-> `#add-facility-modal`).
- **Overlays:** `#add-facility-modal` (`max-w-md`, 3-field form).

### 04 · Stockout Predictions
- **Top Header:** Mobile menu + Search (`Search predictions by medicine or facility...`) | Forecast horizon `<select>` (`Next 14 Days`, `Next 30 Days`) + `Elena V.` pill.
- **Page Header:** `Predictive Stockout Intelligence` + subtitle.
- **Main Layout:**
  1. **4-Column Metrics Row:** `Critical Risk` (`03`), `Moderate Risk` (`05`), `Avg Days to Stockout` (`6.4d`), `Facilities Affected` (`07`).
  2. **12-Column Chart + Simulator Row:**
     - **Left (`lg:col-span-7`):** `Predicted Stock Depletion — Insulin Glargine` SVG line/area chart (`Stockout: Dec 10` badge, Safety Stock Threshold `60 units`, `Zero Stockout` pill).
     - **Right (`lg:col-span-5`):** `What-if Simulation` gradient card with 3 range sliders (`Current Stock`, `Daily Demand`, `Supplier Lead Time`) and live `Simulated Days Remaining` + status badge card.
  3. **Predicted Stockout Risk Queue Table** (`8` columns, clickable rows -> `#explain-modal`).
- **Overlays:** `#explain-modal` (`max-w-lg`, includes `Find Donor Stock` link -> Screen 06).

### 05 · Expiry Intelligence
- **Top Header:** Mobile menu + Search (`Search expiring batches...`) | `Elena V.` pill.
- **Page Header:** `Medicine Expiry Intelligence` + subtitle.
- **Main Layout:**
  1. **4-Column Expiry Window Cards:** `Expiring in 7 Days` (`04`), `Expiring in 30 Days` (`12`), `Expiring in 90 Days` (`28`), `Potential Waste Units` (`1,480`).
  2. **Batch Expiry Horizon Card:** Stacked 4-segment horizontal bar (`12%` / `24%` / `34%` / `30%`) + 4-item legend.
  3. **Batch-Level Expiry Table** (`9` columns, 3 rows): Action column contains `Transfer Eligible Stock` (-> Screen 06), `Prioritize FEFO` badge, and `Pause Reorder` (-> Screen 07).

### 06 · Smart Redistribution
- **Top Header:** Mobile menu + Search (`Search donor or receiver proposals...`) | `Human Approval Required` warning pill.
- **Page Header:** `Smart Resource Redistribution` + subtitle.
- **Main Layout:**
  1. **AI Verification & Approval Pipeline Card:** 8-step grid (`grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2`): `1. Detect Shortage` .. `6. Calc Surplus` (green), `7. Proposal Ready` (teal), `8. Human Approval` (amber).
  2. **2-Column Proposal Cards Grid** (`grid-cols-1 lg:grid-cols-2 gap-6`):
     - Proposal 1 (`Insulin Glargine 100U/mL`: `St. Jude Regional → Metro General`, 25 units) & Proposal 2 (`Ceftriaxone 1g Vial`: `Mercy Valley → Northside Hub`, 80 units).
     - Each includes status badge, risk badge, 2×2 metric box, `Expected Benefit` text, `Approve Transfer` (updates status badge), `Reject Proposal`, and `View Details` (-> `#proposal-detail-modal`).
- **Overlays:** `#proposal-detail-modal` (`max-w-lg`, 3-point verification checklist).

### 07 · Procurement Planning
- **Top Header:** Mobile menu + Search (`Search procurement orders...`) | `Export Procurement Report` button + `Generate Recommendations` primary button (both trigger `#toast`).
- **Page Header:** `Intelligent Procurement` + subtitle.
- **Main Layout:**
  1. **4-Column Metrics Row:** `Requiring Procurement` (`09`), `Est. Purchase Volume` (`3,240`), `Pending Approvals` (`06`), `Lead-Time Risk` (`02`).
  2. **12-Column Table + Formula Row** (`items-start`):
     - **Left (`lg:col-span-8`):** `8`-column interactive procurement table (`Insulin Glargine`, `Atorvastatin`, `Azithromycin`; clicking a row updates the right panel).
     - **Right (`lg:col-span-4`):** `Transparent Formula` panel (`30d Forecasted Demand`, `Safety Stock Buffer`, `Current Stock`, `Pending Transfer Credit`, `Recommended Order`) + `Review & Approve Order` button (-> `#toast`).
- **Overlays:** `#toast`.

### 08 · AI Decision Center
- **Top Header:** Mobile menu + `Explainable AI Engine · Live Inventory Sync` primary-container badge | `Elena V.` pill.
- **Page Header:** `AI Supply Decision Center` + subtitle.
- **Main Layout:**
  1. **4-Column Impact Analysis Row:** `Shortage Risk Reduction` (`-85%`), `Wastage Avoided` (`$42.8k`), `Units Redistributed` (`340`), `Procurement Avoided` (`18%`).
  2. **12-Column Recommendations + Simulator Row:**
     - **Left (`lg:col-span-7`):** `Priority #1 · Critical Shortage` gradient card (`Confidence: 96%`, `Explainable Reasoning`, `Suggested Action` inner box, `Review Transfer Proposal` -> Screen 06, `Inspect Forecast` -> Screen 04) + `Priority #2 · Expiry Prevention` white glass card (`Confidence: 94%`).
     - **Right (`lg:col-span-5`):** `Scenario Comparison Simulator` card with 2 range sliders (`Demand Surge (%)`, `Transfer Allocation (units)`) and 2-col comparison readout (`Baseline Coverage` `3.0 days` vs `Simulated Coverage` `4.1 days`).

### 09 · Reports & Analytics
- **Top Header:** Mobile menu + Facility `<select>` (`All 24 Facilities`, `Metro General Hospital`, `St. Jude Regional`) + Date `<select>` (`December 2026`, `Q4 2026`) | `Elena V.` pill.
- **Page Header:** `Supply Chain Reports` + subtitle.
- **Main Layout:**
  - **6 Report Cards Grid** (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5`):
    1. `Inventory Health Report`
    2. `Medicine Consumption Report`
    3. `Stockout Prediction Report`
    4. `Expiry & Wastage Report`
    5. `Redistribution Report`
    6. `Procurement Report`
  - Each card includes `Export CSV` (outline) and `Export PDF` (dark `inverse-surface`) buttons triggering `#toast`.
- **Overlays:** `#toast`.

### 10 · Settings & Preferences
- **Top Header:** Mobile menu + `Workspace Configuration` label | `Save Changes` primary pill button (-> `#toast`).
- **Main Layout (`max-w-4xl`):**
  1. **Page Header:** `Settings & Preferences` + subtitle.
  2. **Profile Card:** `w-16 h-16` avatar, `Dr. Elena Vance`, `Regional Supply Chain Director · Role: Authorized Transfer Approver`, `Verified Approver` green pill badge.
  3. **2-Column Preferences Grid** (`grid-cols-1 md:grid-cols-2 gap-6`):
     - `Facility Preferences`: `Default Network Scope` `<select>`, `Safety Stock Floor (days)` numeric `<input>`.
     - `Notification Preferences`: 3 checkbox toggles (`Critical stockout alerts (< 5 days)`, `Near-expiry batch warnings (30 days)`, `AI redistribution proposals`).
- **Overlays:** `#toast`.

---

## 4. Responsive Layout Behavior (Item 14)

- **Shell Outer Padding:** `p-3` (<640px) -> `sm:p-5` (>=640px) -> `lg:p-6` (>=1024px).
- **Sidebar Drawer Breakpoint (`lg:` / `1024px`):**
  - `< 1024px`: Sidebar is fixed off-canvas (`-translate-x-full`), toggled via topbar `menu` button (`lg:hidden`) with `#mobile-sidebar-backdrop` scrim and sidebar `close` button (`lg:hidden`).
  - `>= 1024px`: Shell switches from `flex-col` to `lg:flex-row`; sidebar becomes `lg:static lg:translate-x-0` (`w-72`).
- **Topbar Profile Pill:** `hidden sm:inline-flex` (hidden below `640px`, visible `>= 640px` alongside sidebar profile card).
- **Content Grids:**
  - KPI rows: `grid-cols-1` -> `sm:grid-cols-2` -> `xl:grid-cols-4` (`1280px`).
  - Split analytics panels: `grid-cols-1` -> `lg:grid-cols-12` (5/7 or 7/5 or 8/4 splits).
  - Facility & Preferences cards: `grid-cols-1` -> `md:grid-cols-2`.
  - Report cards: `grid-cols-1` -> `md:grid-cols-2` -> `xl:grid-cols-3`.
  - Pipeline steps (Screen 06): `grid-cols-2` -> `sm:grid-cols-4` -> `lg:grid-cols-8`.
  - Tables: Wrapped in `w-full overflow-x-auto` for horizontal scrolling on narrow viewports.

---

## 5. Relationships Between Pages (Item 15)

### Global Mesh (All 10 Pages)
- Every screen links to all **9 primary routes** + `Settings` (`10`) via the persistent left sidebar, and links the brand logo to `01 · Dashboard Overview` and the profile footer/header chip to `10 · Settings & Preferences`.
- On Screens `03`–`10`, the footer `Notifications` link routes to `01 · Dashboard Overview`, and `Help & Support` links to `10 · Settings & Preferences` (whereas Screen `01` opens local `#notifications-drawer` and `#help-modal`, and Screen `02` triggers a toast for Notifications).

### Explicit In-Page Cross-Screen Flows
| Source Screen | Trigger Element | Destination Screen |
| :--- | :--- | :--- |
| `01 · Dashboard Overview` | `Review Transfers` header button | `06 · Smart Redistribution` |
| `01 · Dashboard Overview` | `Export Brief` header button | `09 · Reports & Analytics` |
| `01 · Dashboard Overview` | Inventory Health `Details` link | `02 · Medicine Inventory` |
| `01 · Dashboard Overview` | AI Opportunity `Explore Opportunities` CTA | `06 · Smart Redistribution` |
| `01 · Dashboard Overview` | Recent Supply Alerts `View All` link | `04 · Stockout Predictions` |
| `03 · Healthcare Network` | Facility card `View Facility` button (×4) | `02 · Medicine Inventory` |
| `04 · Stockout Predictions` | Explanation modal `Find Donor Stock` CTA | `06 · Smart Redistribution` |
| `05 · Expiry Intelligence` | Table row `Transfer Eligible Stock` CTA | `06 · Smart Redistribution` |
| `05 · Expiry Intelligence` | Table row `Pause Reorder` CTA | `07 · Procurement Planning` |
| `08 · AI Decision Center` | Priority #1 `Review Transfer Proposal` CTA | `06 · Smart Redistribution` |
| `08 · AI Decision Center` | Priority #1 `Inspect Forecast` CTA | `04 · Stockout Predictions` |
