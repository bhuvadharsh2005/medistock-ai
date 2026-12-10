# Design System: MediStock AI Platform

**Project Resource:** `projects/15528434252290762274`  
**Design System Resource:** `assets/canvas_node_node_6844590154996903966` (`MediStock AI — Atmospheric Glass`, v1)  
**Verification Scope:** Extracted from Stitch MCP `get_project`, `list_screens`, `list_design_systems`, and all **10/10 downloaded screen HTML files** (`01 · Dashboard Overview` through `10 · Settings & Preferences`). All 10 screens share an identical `<script id="tailwind-config">` (`tailwind.config.js`) and `<style>` block.

---

## 1. Visual Theme & Atmosphere

MediStock AI connects hospitals, clinics, and regional pharmacies to predict medicine shortages, prevent expiry waste, and orchestrate intelligent redistribution.

- **Aesthetic Philosophy:** "Atmospheric Glass" — a nature-inspired, frosted-glass healthcare supply intelligence interface balancing luminous calm with clinical precision.
- **Backdrop vs. Workspace:** A full-bleed scenic sky-and-meadow photographic backdrop sits behind a floating translucent white glass application frame (`max-w-[1440px]`), paired with a pastel multicolour-washed translucent sidebar.
- **Voice & Content Strategy:**
  - **Tone:** Calm, precise, action-oriented. Never alarmist, never vague.
  - **Capitalisation:** Title Case for page headings, navigation items, and KPI labels; Sentence case for subtitles, alerts, and table cells.
  - **Domain Terminology:** *Facility*, *Batch*, *Days Remaining*, *Lead Time*, *Transferable Surplus*, *FEFO*.
  - **Actions:** Verb-first labels (*Explore Opportunities*, *Review Proposal*, *Approve Transfer*, *Export CSV*, *Add Medicine*).
  - **Numbers & Dates:** `tabular-nums` for all counts, percentages, and stock levels; dates formatted as `MMM DD, YYYY` (e.g., `Dec 07, 2026`).

---

## 2. Global Color Palette & Roles

Anchored on muted clinical teal (`primary`) for trust and primary actions, clinical blue (`secondary`) for data visualizations, and warm orange (`accent`) for AI insights and opportunity highlights. Semantic status colors (`success`, `warning`, `error`) are reserved strictly for inventory health, expiry urgency, and stockout risk.

### Semantic & Brand Accent Tokens (Shared)

| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `accent` | `#E87D42` | Warm orange accent for AI insights, threshold dashed lines, and donut chart Near Expiry arc |
| `accent-soft` | `#FBD8BF` | Soft peach fill for AI Opportunity / What-if / KPI Risk card gradients |
| `on-accent-soft` | `#5C2A0E` | Text/icon foreground on `accent-soft` |
| `success` | `#0F7653` | Healthy inventory status, positive trend indicators, live indicator dot, verification check icons |
| `on-success` | `#FFFFFF` | Foreground on solid `success` |
| `success-container` | `#DCFCE7` | Healthy badge pill & pipeline step background |
| `on-success-container` | `#0F5132` | Healthy badge pill & pipeline step text |
| `warning` | `#B45309` | Near-expiry indicator, moderate risk, pending warning status |
| `on-warning` | `#FFFFFF` | Foreground on solid `warning` |
| `warning-container` | `#FEF3C7` | Near Expiry / Low Stock / Pending Authorization / Human Approval pill background |
| `on-warning-container` | `#78350F` | Text inside `warning-container` |

### Light Mode Tokens (`light.*`)

| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `primary` | `#005B59` | Muted clinical teal — primary buttons, active nav icon, focus rings, brand gradient start |
| `on-primary` | `#FFFFFF` | Foreground on primary actions |
| `primary-container` | `#D2F2F0` | Soft teal chip (KPI icon circles, AI banner pill, selected table row `/30`, network map gradient) |
| `on-primary-container` | `#003736` | Foreground inside `primary-container` |
| `secondary` | `#1D5A9A` | Clinical sky/navy blue — historical chart curves, brand gradient end, Low Stock arc |
| `on-secondary` | `#FFFFFF` | Foreground on `secondary` |
| `secondary-container` | `#DCEBFA` | Soft sky-blue gradient stop (`card-action`, What-if panel, Explainable Card, area fill) |
| `on-secondary-container` | `#163B63` | Foreground inside `secondary-container` |
| `tertiary` | `#7A4226` | Warm earth tone (e.g., Transfer Proposal activity label) |
| `on-tertiary` | `#FFFFFF` | Foreground on `tertiary` |
| `tertiary-container` | `#FFE4D9` | Soft warm container |
| `on-tertiary-container` | `#522209` | Foreground inside `tertiary-container` |
| `error` | `#C83232` | Critical stockout/expiry alerts, destructive actions, numeric badge `4`, bell dot, depletion forecast |
| `on-error` | `#FFFFFF` | Foreground on `error` |
| `error-container` | `#FEE2E2` | Critical / Urgent status pill background, delete button hover |
| `on-error-container` | `#881313` | Critical / Urgent status pill text |
| `background` | `#F4F7F6` | Base `<body>` background fallback |
| `on-background` | `#1E242B` | Primary text on `background` |
| `surface` | `#F7FAF9` | Main surface base, scenic overlay bottom stop (`to-light-surface/30`) |
| `surface-dim` | `#E3E8E7` | Dimmed surface tone |
| `surface-bright` | `#FFFFFF` | Shell border (`border-light-surface-bright/85`), sidebar border (`/60`), topbar tint (`/40`), gradient midpoints |
| `surface-container-lowest` | `#FFFFFF` | Elevated cards (`/90`), modals/drawers (`/95`), active nav item, topbar controls (`/90`), profile card (`/70`) |
| `surface-container-low` | `#F6F3EE` | Warm-cream container base, table headers (`/50` or `/60`), row hover (`/40` or `/50`), inner metric boxes (`/70`) |
| `surface-container` | `#EEF1F0` | Search input fill (`/80`), filter select fill (`/70`), progress bar tracks, chart gridlines |
| `surface-container-high` | `#E4E8E7` | Higher-emphasis neutral container |
| `surface-container-highest` | `#D9DFDD` | Highest neutral container step |
| `on-surface` | `#1E242B` | Deep charcoal primary text |
| `surface-variant` | `#DCE5E4` | Neutral surface variant |
| `on-surface-variant` | `#4A5560` | Secondary/muted text, nav links, table headers, subtitles, chart axis labels |
| `outline` | `#6E7983` | Form control borders |
| `outline-variant` | `#D5DDE0` | Subtle borders & dividers (`/30`, `/40`, `/50`, `/60`) |
| `inverse-surface` | `#1E242B` | High-contrast dark pills (`Export Brief`, `Export PDF`, `#toast`, AI sparkle icon badge) |
| `inverse-on-surface` | `#F4F7F6` | Foreground on `inverse-surface` |
| `inverse-primary` | `#89D3D1` | Toast check icon (`text-light-inverse-primary`) |
| `shadow` | `#0F172A` | Ambient shadow base (`rgba(15, 23, 42, 0.16)`) |
| `scrim` | `#0F172A` | Backdrop scrim (`bg-light-scrim/30` for drawers/mobile sidebar, `backdrop:bg-light-scrim/40` for modals) |

### Dark Mode Tokens (`dark.*` — Defined in `tailwind.config`)

*(Note: All 10 Stitch HTML screens currently render with `light-*` classes; `dark-*` tokens are registered in `tailwind.config` for `darkMode: 'class'` support.)*

| Token | Hex | Token | Hex |
| :--- | :--- | :--- | :--- |
| `primary` | `#89D3D1` | `on-primary` | `#003736` |
| `primary-container` | `#126967` | `on-primary-container` | `#D2F2F0` |
| `secondary` | `#93C5FD` | `on-secondary` | `#0F294A` |
| `secondary-container` | `#1E3A5F` | `on-secondary-container` | `#DCEBFA` |
| `tertiary` | `#FFB694` | `on-tertiary` | `#522209` |
| `tertiary-container` | `#7A4226` | `on-tertiary-container` | `#FFE4D9` |
| `error` | `#FCA5A5` | `on-error` | `#690005` |
| `error-container` | `#93000A` | `on-error-container` | `#FEE2E2` |
| `background` | `#101516` | `on-background` | `#E4E9EA` |
| `surface` | `#121819` | `surface-dim` | `#0C1011` |
| `surface-bright` | `#262E30` | `surface-container-lowest` | `#0D1213` |
| `surface-container-low` | `#192021` | `surface-container` | `#1F2728` |
| `surface-container-high` | `#293233` | `surface-container-highest` | `#343E40` |
| `on-surface` | `#E4E9EA` | `surface-variant` | `#343E40` |
| `on-surface-variant` | `#B8C4C6` | `outline` | `#869295` |
| `outline-variant` | `#343E40` | `inverse-surface` | `#E4E9EA` |
| `inverse-on-surface` | `#1E242B` | `inverse-primary` | `#005B59` |
| `shadow` | `#000000` | `scrim` | `#000000` |

---

## 3. Typography & Font Sizes

Loaded from Google Fonts across all 10 screens:
- `Inter` (`wght@400;500;600;700`) — `font-display`, `font-headline`, `font-title`, `font-body`, `font-label`
- `JetBrains Mono` (`wght@400;500`) — `font-mono` (used for Medicine IDs, Batch numbers, and range slider readouts)
- **Tabular Figures:** `tabular-nums` applied to all KPI metrics, table counts, dates, days left, and slider readouts.

| Token | Font Family | Size | Weight | Line Height | Letter Spacing | Primary Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg` | Inter | `40px` | `600` | `48px` | `-0.75px` | Top KPI metric numbers (`24`, `156`, `08`, `12`, `$42.8k`, `-85%`) |
| `display-lg-mobile` | Inter | `28px` | `600` | `34px` | `-0.5px` | Mobile display scale token |
| `headline-lg` | Inter | `28px` | `600` | `36px` | `-0.5px` | Main `<h1>` page titles across all 10 screens |
| `headline-md` | Inter | `22px` | `600` | `28px` | `-0.25px` | AI Opportunity headline, donut center figure, simulated days readout |
| `title-lg` | Inter | `18px` | `600` | `24px` | `-0.15px` | Card `<h2>` titles, facility names, modal/drawer headings |
| `title-md` | Inter | `15px` | `600` | `22px` | `0px` | Brand title (`MediStock AI`), KPI card labels, sub-section headings |
| `body-lg` | Inter | `15px` | `400` | `22px` | `0px` | Long-form body copy |
| `body-md` | Inter | `14px` | `400` | `20px` | `0px` | Page subtitles, search inputs, AI reasoning prose, modal descriptions, activity descriptions |
| `body-sm` | Inter | `12px` | `400` | `18px` | `0px` | Subtitles inside cards, table cells on dense tables (`01`, `02`, `07`), timestamps |
| `label-lg` | Inter | `14px` | `500` | `20px` | `0px` | Sidebar nav items (`font-semibold` when active), primary/secondary pill buttons |
| `label-md` | Inter | `12px` | `500` | `16px` | `0.1px` | Table `<th>` headers, filter selects, status badges, header pills |
| `label-sm` | Inter | `11px` | `500` | `14px` | `0.2px` | Brand subtitle, numeric badge `4`, stat micro-labels, pipeline steps |
| `mono-sm` | JetBrains Mono | `12px` | `500` | `16px` | `0px` | Medicine IDs (`MED-104`), Batch IDs (`B-2026-882`), drawer IDs |

---

## 4. Multicolour Atmospheric Background & Gradients

### Full-Screen Scenic Backdrop (All 10 Screens)
```html
<div class="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
  <img src="../../images/scenic_sky_meadow.jpg" alt class="w-full h-full object-cover scale-105">
  <div class="absolute inset-0 bg-gradient-to-b from-light-surface-bright/20 via-transparent to-light-surface/30"></div>
</div>
```
- **Image Asset:** `scenic_sky_meadow.jpg` (embedded as `data:image/jpeg;base64,...` in exported Stitch HTML, `scale-105` `object-cover`).
- **Atmosphere Scrim:** Vertical Tailwind gradient `from-light-surface-bright/20 via-transparent to-light-surface/30` (`rgba(255,255,255,0.20)` -> `transparent` -> `rgba(247,250,249,0.30)`).

### Shell Atmospheric Wash (`.shell-glass-wash`)
Used on the outer `max-w-[1440px]` application container across all 10 screens:
```css
.shell-glass-wash {
  background:
    radial-gradient(circle at 88% 12%, rgba(220, 235, 250, 0.42) 0%, transparent 45%),
    radial-gradient(circle at 75% 88%, rgba(251, 216, 191, 0.32) 0%, transparent 45%),
    rgba(255, 255, 255, 0.78);
  box-shadow: 0 24px 64px -12px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.85);
}
```
- Top-right cool sky-blue glow (`rgba(220, 235, 250, 0.42)`) + bottom-right warm peach glow (`rgba(251, 216, 191, 0.32)`) over `rgba(255, 255, 255, 0.78)`.

### Sidebar Pastel Rainbow Wash (`.sidebar-glass-wash`)
Used on `<aside id="app-sidebar">` across all 10 screens:
```css
.sidebar-glass-wash {
  background:
    radial-gradient(circle at 12% 8%, rgba(253, 213, 182, 0.58) 0%, transparent 48%),
    radial-gradient(circle at 85% 24%, rgba(244, 206, 224, 0.50) 0%, transparent 46%),
    radial-gradient(circle at 22% 46%, rgba(214, 232, 250, 0.50) 0%, transparent 50%),
    radial-gradient(circle at 78% 68%, rgba(226, 215, 245, 0.52) 0%, transparent 48%),
    radial-gradient(circle at 20% 92%, rgba(252, 220, 192, 0.55) 0%, transparent 50%),
    linear-gradient(180deg, rgba(255, 250, 245, 0.82) 0%, rgba(252, 248, 250, 0.78) 50%, rgba(255, 249, 242, 0.82) 100%);
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.78), inset -1px 0 0 rgba(255, 255, 255, 0.45);
}
```
Five alternating pastel orbs (peach -> rose -> sky blue -> lavender -> apricot) layered over a warm cream vertical translucent gradient.

### Component & Chart Gradients
- **Brand Logo Mark:** `bg-gradient-to-br from-light-primary to-light-secondary` (`#005B59` -> `#1D5A9A`)
- **Stockout Risks KPI Card (Screen 01):** `bg-gradient-to-br from-light-surface-container-lowest/95 via-light-surface-bright/90 to-accent-soft/45`
- **AI Opportunity Card (Screen 01):** `bg-gradient-to-br from-light-secondary-container via-light-surface-bright to-accent-soft`
- **What-if Simulation Panel (Screen 04):** `bg-gradient-to-br from-light-secondary-container/60 via-light-surface-bright to-accent-soft/50`
- **AI Explainable Priority #1 Card (Screen 08):** `bg-gradient-to-br from-light-secondary-container/70 via-light-surface-bright to-accent-soft/60`
- **Regional Topology Map Container (Screen 03):** `bg-gradient-to-br from-light-secondary-container/40 via-light-surface to-light-primary-container/30`
- **Forecast Area Chart SVG Fill (Screen 01):** `#forecastFill` linear gradient (`#DCEBFA` `0.9` -> `#DCEBFA` `0.08`)
- **Depletion Chart SVG Fill (Screen 04):** `#depFill` linear gradient (`#DCEBFA` `0.85` -> `#FEE2E2` `0.25`)

---

## 5. Glassmorphism, Borders, Shadows & Corner Radii

| Element | Background & Blur | Border | Shadow | Radius |
| :--- | :--- | :--- | :--- | :--- |
| **Outer App Shell** | `.shell-glass-wash backdrop-blur-2xl` | `border border-light-surface-bright/85` | `0 24px 64px -12px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.85)` | `rounded-2xl` (`28px`) |
| **Sidebar Rail** | `.sidebar-glass-wash backdrop-blur-2xl` | `border-r border-light-surface-bright/60` | `inset 1px 1px 0 rgba(255,255,255,0.78), inset -1px 0 0 rgba(255,255,255,0.45)` | Square edge (inside `overflow-hidden` `rounded-2xl`) |
| **Top Header Bar** | `bg-light-surface-bright/40` | `border-b border-light-outline-variant/30` | None | — |
| **Active Sidebar Nav Pill** | `bg-light-surface-container-lowest` | `border border-light-outline-variant/40` | `shadow-sm` | `rounded-full` (`9999px`) |
| **Profile Footer Card** | `bg-light-surface-container-lowest/70` | `border border-light-outline-variant/40` | None | `rounded-md` (`16px`) |
| **Content / KPI / Table Cards** | `bg-light-surface-container-lowest/90 backdrop-blur-md` | `border border-light-outline-variant/50` | `shadow-sm` | `rounded-lg` (`20px`) |
| **Inner Sub-Panels** (Activity, Formulas, Route Boxes) | `bg-light-surface-container-low/70` (or `/85` lowest in AI card) | `border border-light-outline-variant/40` | None | `rounded-md` (`16px`) |
| **Modals (`<dialog>`)** | `bg-light-surface-container-lowest/95 backdrop-blur-xl` | `border border-light-outline-variant/60` | `shadow-2xl`; `backdrop:bg-light-scrim/40` (component spec adds `backdrop:backdrop-blur-sm`) | `rounded-xl` (`24px`) |
| **Slide-Over Drawers (`<dialog>`)** | `bg-light-surface-container-lowest/95 backdrop-blur-xl` | `border-l border-light-outline-variant/60` | `shadow-2xl`; `backdrop:bg-light-scrim/30` | `rounded-l-xl` (`24px` left corners) |
| **Toast Pill** | `bg-light-inverse-surface text-light-inverse-on-surface` | None | `shadow-lg` | `rounded-full` (`9999px`) |
| **Form Inputs / Selects (Modal)** | Default/white | `border-light-outline-variant` | None | `rounded-DEFAULT` (`12px`) |
| **Checkboxes** | Default | `border-light-outline` (table) | None | `rounded-sm` (`6px`) or `rounded` |
| **Topbar Inputs / Filter Selects / Buttons / Badges** | `bg-light-surface-container/80` or `lowest/90` | `border-light-outline-variant/40` or `/50` | `shadow-sm` (primary/with-icon) | `rounded-full` (`9999px`) |

---

## 6. Layout, Spacing & Motion Rules

- **Viewport Padding around Floating Shell:** `p-3 sm:p-5 lg:p-6`
- **Shell Frame:** `w-full max-w-[1440px] min-h-screen flex flex-col lg:flex-row overflow-hidden`
- **Sidebar Width:** `w-72` (`288px`) in all 10 actual screen HTML implementations (`shrink-0 p-4 flex flex-col justify-between`). *(Note: The abstract `designMd` prose mentioned `248px`, while every authored Stitch screen uses `w-72` / `288px`.)*
- **Header Padding:** `px-5 lg:px-8 py-4`
- **Main Content Padding & Vertical Rhythm:** `p-5 lg:p-8 flex flex-col gap-6` (`max-w-4xl` constraint on Screen 10 Settings)
- **Spacing Scale (`4px/8px` grid):** `gutter-xs: 4px`, `gutter-sm: 8px`, `gutter-md: 16px`, `gutter-lg: 24px`, `gutter-xl: 32px`, `section: 24px`, `page-margin: 24px`
- **Motion:**
  - `state-change`: `150ms` `0ms` `ease-out`
  - `surface-enter`: `220ms` `0ms` `cubic-bezier(0.2, 0, 0, 1)` (used for sidebar drawer slide-in)
  - `surface-exit`: `150ms` `0ms` `cubic-bezier(0.3, 0, 1, 1)`
