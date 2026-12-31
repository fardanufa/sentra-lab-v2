---
name: SENTRA LAB
description: Sistem Manajemen Aset Digital dan Risiko Keamanan Siber (Laboratorium Terisolasi)
colors:
  brand-primary: "#5b4bd5"
  brand-deep: "#5848d6"
  brand-bright: "#6b5ce7"
  brand-soft: "#a78bfa"
  brand-wash: "#f2f0ff"
  surface-app-light: "#f4f6fa"
  surface-card-light: "#ffffff"
  surface-elevated-light: "#f8f9fc"
  surface-muted-light: "#eef1f6"
  surface-app-dark: "#07060e"
  surface-card-dark: "#0e0c18"
  surface-elevated-dark: "#151226"
  ink-light: "#151f30"
  ink-secondary-light: "#415064"
  ink-muted-light: "#526071"
  ink-dark: "#f3f1ff"
  ink-secondary-dark: "#bcb6d6"
  ink-muted-dark: "#9890b8"
  risk-critical: "#b93838"
  risk-high: "#9a520b"
  risk-medium: "#2558a5"
  risk-low: "#5b4bd5"
  badge-amber: "#b45309"
  badge-red: "#c62828"
  badge-blue: "#1d4ed8"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Plus Jakarta Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Plus Jakarta Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Plus Jakarta Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1
  mono:
    fontFamily: "JetBrains Mono, Cascadia Code, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.brand-primary}"
    textColor: "{colors.surface-card-light}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.brand-deep}"
  card:
    backgroundColor: "{colors.surface-card-light}"
    rounded: "{rounded.lg}"
    padding: "24px"
  badge-solid:
    backgroundColor: "{colors.brand-primary}"
    textColor: "{colors.surface-card-light}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  input:
    backgroundColor: "{colors.surface-card-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 14px"
---

# Design System: SENTRA LAB

## Overview

**Creative North Star: "The Isolated Security Observatory"**

SENTRA LAB is an operational cybersecurity dashboard for monitoring digital assets, HTTP logs, vulnerabilities, and calculated risk scores inside an isolated laboratory. The visual language balances precision and restraint in light mode with a focused obsidian-violet observatory theme in dark mode.

Every surface separates **data provenance** (`OBSERVED_LAB`, `SYNTHETIC`, `DERIVED_LAB`) from presentation, avoids fabricated telemetry, and preserves WCAG AA contrast across light and dark themes.

**Key Characteristics:**
- Clean geometric sans (`Plus Jakarta Sans`) paired with tabular numerals on every KPI, latency, timestamp, and risk score.
- True monospace fallback stack (`--font-mono`) reserved for code streams, event identifiers, and formulas.
- Semantic indigo-violet primary ramp (`--color-brand-*`) with four solid WCAG AA summary-card tones (`--stat-indigo-*` through `--stat-navy-*`).
- Calm tinted rows rather than heavy left-side accent bars for status and severity tables.
- Reduced-motion support that stops continuous/spatial animation while keeping subtle focus and hover feedback cues.

## Colors

All colors resolve through `:root` and `.dark` CSS custom properties defined in `frontend/src/styles/index.css`.

### Primary
- **Observatory Indigo** (`#5b4bd5`): Primary action buttons, brand pill surfaces, active tab fills, and online indicators (6.15:1 contrast with white).
- **Deep Indigo** (`#5848d6`): Hover state for primary buttons and light-mode active links (6.34:1 contrast with white).
- **Violet Highlight** (`#a78bfa`): Dark-mode inline brand links, active nav icons, and chart accents.

### Neutral
- **App Canvas** (`#f4f6fa` light / `#07060e` dark): Background behind the sidebar, navbar, and scrollable main shell.
- **Card Surface** (`#ffffff` light / `#0e0c18` dark): Primary panel and table container surface.
- **Elevated Surface** (`#f8f9fc` light / `#151226` dark): Table headers, search fields, and recessed info wells.
- **Ink / Secondary / Muted**: `#151f30` / `#415064` / `#526071` in light mode and `#f3f1ff` / `#bcb6d6` / `#9890b8` in dark mode (all >= 4.5:1 against their matching surfaces).

### Risk & Provenance
- **Critical** (`#b93838` / badge `#c62828`): High-urgency security findings and risk scores `75–100`.
- **High** (`#9a520b` / badge `#b45309`): Elevated severity and amber solid pills (`5.02:1` with white).
- **Medium** (`#2558a5` / badge `#1d4ed8`): Moderate risk (`25–49.99`) and system-derived calculation badges.
- **Low** (`#5b4bd5`): Baseline risk (`0–24.99`) and healthy operational status.

### Named Rules
**The Truthful Origin Rule.** Never display `OBSERVED_LAB` on mock datasets or synthesize placeholder sparkline series when real telemetry is absent.
**The Full-Surface Tint Rule.** Distinguish severity rows with subtle full-row tints (`--row-*-bg`) and solid score pills rather than thick one-sided accent bars.

## Typography

**Display / Body Fonts:** `Plus Jakarta Sans`, falling back to `Segoe UI`, `system-ui`, and platform sans. **Mono Font:** `JetBrains Mono`, `Cascadia Code`, `ui-monospace`, `SFMono-Regular`, `Menlo`, `monospace`.

### Hierarchy
- **Display** (700, 26–34px, 1.18 line-height, -0.025em tracking): Login headline and HeroBanner greeting.
- **Headline** (700, 22px, 1.25 line-height, -0.02em tracking): Page titles inside `PageHeader`.
- **Title** (700, 15.5–16px, 1.35 line-height, -0.015em tracking): Card and table section headers.
- **Body** (400–500, 13–14px, 1.5 line-height): Table cells, descriptions, and form inputs.
- **Label** (600, 11–12px, 1.0 line-height): Badges, status pills, uppercase table column headers, and filter controls.

## Layout

- **Shell:** Viewport-locked flex container (`h-dvh overflow-hidden`) with collapsible desktop sidebar (`252px` expanded / `68px` collapsed), sticky `68px` navbar, and scrollable `<main id="main-content">` capped at `1440px`.
- **Breakpoints:** Mobile-first single column expanding at `sm` (640px), `md` (768px), `lg` (1024px sidebar dock), and `xl` (1280px 4-up KPI and 12-column bento grids).
- **Skip Navigation:** Visually hidden skip link moves keyboard focus directly to `#main-content`.

## Elevation & Depth

Light mode combines soft ambient shadows (`--card-shadow`) with crisp `1px` hairlines (`--line`). Dark mode deepens ambient shadows while keeping surfaces separated by subtle indigo-tinted borders (`#292446`).

**Shadow Vocabulary:**
- `--card-shadow` (light): `0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px -12px rgba(15, 23, 42, 0.08)`
- `--card-shadow-hover` (light): `0 2px 6px rgba(15, 23, 42, 0.05), 0 12px 26px -12px rgba(15, 23, 42, 0.12)`
- `--card-shadow` (dark): `0 2px 6px rgba(0, 0, 0, 0.45), 0 12px 28px -14px rgba(0, 0, 0, 0.72)`

## Shapes

- **Cards & Summary Panels:** `16px` radius (`rounded-2xl`).
- **Buttons, Inputs, & Icon Containers:** `8px–12px` radius (`rounded-lg` / `rounded-xl`).
- **Badges & Status Pills:** Full pill (`rounded-full`).

## Components

- **Buttons (`Button.jsx`):** `md` (`40px`) and `sm` (`36px`) heights with visible 2px focus rings (`focus-visible:ring-2`).
- **Badges (`Badge.jsx`, `StatusDot.jsx`, `DataOriginBadge.jsx`, `RiskBadge.jsx`):** Solid pills using `--badge-*-bg` / `--origin-*-bg` tokens guaranteeing WCAG AA contrast in both themes; `Badge` supports `showDot`.
- **StatCard (`StatCard.jsx`):** Solid four-step indigo ramp (`--stat-*-bg`). Renders sparkline SVG only when `series` has >= 2 real points.
- **Navigation (`Sidebar.jsx`, `Navbar.jsx`):** Active nav links use full subtle border, background tint, and icon color (no side-tab stripe). Mobile drawer supports Escape close and restores focus to the opener button.
- **Forms (`FormField.jsx`, `SearchBar.jsx`, `Pagination.jsx`):** Programmatic labels via `htmlFor` or `aria-label` on every input and icon button.

## Do's and Don'ts

### Do:
- **Do** use semantic CSS variables (`--badge-*`, `--origin-*`, `--stat-*`, `--row-*`, `--chart-*`) instead of raw hex literals.
- **Do** apply `tabular-nums` to all numeric KPIs, risk scores, latencies, counts, and timestamps.
- **Do** keep interactive icon buttons at least `36×36px` (`h-9 w-9`) and label them with `aria-label`.
- **Do** wrap wide tables in `overflow-x-auto` containers and provide keyboard-operable `<button>` triggers for row actions.
- **Do** label mock data honestly with `DATA_ORIGINS.SYNTHETIC`.

### Don't:
- **Don't** pass raw hex strings for status/risk tones outside `frontend/src/styles/index.css`.
- **Don't** add `border-l-4` or vertical `w-[3px]` accent stripes inside rounded cards, rows, or nav links.
- **Don't** ship fallback fake sparkline arrays when real series data is missing.
- **Don't** use `teal-*` tokens for new code; prefer the canonical `brand-*` aliases.
- **Don't** use a wildcard `transition-duration: 0.01ms !important` rule under `prefers-reduced-motion`.
