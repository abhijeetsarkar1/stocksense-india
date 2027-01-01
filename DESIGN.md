# StockSense Invest — Design System (`DESIGN.md`)

## Core Architecture

- **Single-Dropdown Standalone Theme System:** Replaces the Light/Dark toggle with 6 independent, self-contained themes (3 Daylight, 3 After-Hours) activated via `data-theme="<id>"` on `<html>` with `color-scheme: light | dark`.
- **100% Token-Driven Styling:** Every surface, border, typography tier, chart candle/indicator, table stripe, and AI drawer element reads from semantic CSS custom properties in `src/styles.css`. No hardcoded Tailwind palette utilities (`bg-white`, `bg-slate-900`, `text-gray-500`, hex chart strokes) in UI components.
- **Typography & Data Clarity:** `Plus Jakarta Sans` (500–800) for display headings & hero KPIs + `Inter` (400–700) with `tabular-nums` for body copy, ratio numerals, prices, and tables; `IBM Plex Mono` reserved strictly for NSE tickers, formulas, and code badges. Neutral `1px` card perimeters (`surface-elevated` sheen on dark themes), 3-tier radii (`8px` controls, `12px` cards, `16px` shells), and explicit `150–250ms` transitions with `prefers-reduced-motion` compliance.

## Semantic CSS Custom Properties

| Token | Alias in Tailwind v4 / shadcn | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `--background` | Page background canvas |
| `--bg-card` | `--card`, `--surface`, `--popover` | Elevated card, table, popover, and drawer surface |
| `--text-primary` | `--foreground`, `--ink` | Primary headings, numbers, and body text (≥ 13:1 on card) |
| `--text-secondary` | `--muted-foreground`, `--ink-secondary` | Labels, metadata, axis ticks (≥ 6:1 on card) |
| `--border-subtle` | `--border`, `--input` | Hairline dividers and card outlines |
| `--accent-primary` | `--primary`, `--action`, `--ring` | Unified brand/interactive accent |
| `--metric-positive` | `--positive` | Gains, strong grades, bullish candles (≥ 5:1 on card) |
| `--metric-negative` | `--negative`, `--destructive` | Losses, red flags, bearish candles (≥ 5:1 on card) |

## 6 Standalone Themes

### Daylight Themes

1. **Lavender Blush** (`lavender-blush`, `color-scheme: light`)
   - Airy blush-pink canvas (`#FBF6F9`), porcelain cards (`#FFFFFF`), frosted lavender secondary panels (`#F5EFF8`), charcoal-plum ink (`#221828`), mulberry plum accent (`#7B3B6E`), jade positive (`#0F7657`), crimson rose negative (`#BE2E45`).
2. **Paper Ledger** (`paper-ledger`, `color-scheme: light`, default)
   - Archival linen canvas (`#F5F6F4`), crisp white cards (`#FFFFFF`), fountain-pen ink (`#121821`), Oxford navy accent (`#1B3B6F`), institutional emerald (`#0D7A52`), print crimson (`#C42D35`).
3. **Matcha Mist** (`matcha-mist`, `color-scheme: light`)
   - Celadon mist canvas (`#F2F6F3`), mineral ivory cards (`#FCFDFC`), pine-charcoal ink (`#16241D`), ceremonial forest accent (`#276749`), teal-jade positive (`#0F7B58`), kiln terracotta-red negative (`#B9382C`).

### After-Hours Themes

4. **Obsidian Mint** (`obsidian-mint`, `color-scheme: dark`)
   - Neutral obsidian canvas (`#0B0F14`), graphite cards (`#121820`), alabaster ink (`#EDF2F7`), luminous mint-jade accent (`#22C997`), high-clarity emerald (`#34D399`), signal coral-red (`#F87171`).
5. **Midnight Espresso** (`midnight-espresso`, `color-scheme: dark`)
   - Zero-blue-light roasted espresso canvas (`#120F0D`), dark walnut cards (`#1B1613`), warm parchment ink (`#F3ECE2`), burnished champagne gold accent (`#DDA64B`), warm mint-emerald (`#4ADE9F`), vermilion-coral (`#F26D63`).
6. **Nordic Slate** (`nordic-slate`, `color-scheme: dark`)
   - Halation-free fjord-slate canvas (`#141923`), arctic slate cards (`#1C2331`), ice-white ink (`#E9EFF7`), glacier cobalt accent (`#6BA1FF`), seafoam emerald (`#3DD5A3`), frost coral-red (`#F47272`).

---

## Studio Experience — Apple iPad Pro Binary Color System

When `data-experience="studio"` is active, the 6 Classic themes are hidden and replaced by two dedicated Studio appearances persisted via `stocksense-studio-theme` (defaulting to `dark`):

| Token | Studio Dark (Pitch Black) | Studio Light (Pure White) |
| :--- | :--- | :--- |
| `--bg-canvas` | `#000000` | `#FFFFFF` |
| `--bg-card` | `#1D1D1F` | `#F5F5F7` |
| `--bg-elevated` | `#2C2C2E` | `#FFFFFF` |
| `--text-primary` | `#F5F5F7` | `#1D1D1F` |
| `--text-secondary` | `#86868B` | `#6E6E73` |
| `--border-subtle` | `rgba(255, 255, 255, 0.12)` | `#D2D2D7` |
| `--accent-primary` | `#2997FF` | `#0071E3` |
| `--metric-positive` | `#30D158` | `#248A3D` |
| `--metric-negative` | `#FF453A` | `#D70015` |
| Frosted Header | `rgba(0, 0, 0, 0.78)` + `blur(20px) saturate(180%)` | `rgba(255, 255, 255, 0.78)` + `blur(20px) saturate(180%)` |

