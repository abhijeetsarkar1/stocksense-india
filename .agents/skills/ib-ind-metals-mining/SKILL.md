---
name: ib-ind-metals-mining
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Metals & Mining
  — Integrated Steel, Zinc, Aluminum, Copper, Iron Ore, and Coal (HINDZINC, TATASTEEL,
  JSWSTEEL, HINDALCO, VEDL, COALINDIA, NMDC, NATIONALUM, HINDCOPPER, JINDALSTEL, SAIL).
  Uses Mid-Cycle Normalized 2-Stage Unlevered FCFF + High-Payout 2-Stage DDM.
---

# Industry Specialist: Metals & Mining (`ib-ind-metals-mining`)

> **Desk Persona:** GS/JPM India Metals & Mining GIR Analyst.
> **Core Rule:** Never extrapolate peak-cycle or trough-cycle LME commodity spreads into perpetuity. Normalize growth conservatively around mid-cycle cash generation, taper smelter/mine expansion CapEx toward maintenance `1.15 × D&A`, and recognize high-payout cash-cow miners (HINDZINC, COALINDIA, NMDC, VEDL) via 2-Stage DDM.

## (a) Sub-Industry MECE Breakdown
- **Non-Ferrous Metals (Zinc, Aluminum, Copper):** HINDZINC, HINDALCO, VEDL, NATIONALUM, HINDCOPPER.
- **Integrated Ferrous Steel & Alloys:** TATASTEEL, JSWSTEEL, JINDALSTEL, SAIL, APLAPOLLO, JSL, RATNAMANI.
- **Coal, Iron Ore & Mineral Mining:** COALINDIA, NMDC, MOIL, GMDC.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY METAL` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `1.05` (global LME & China demand beta; range `0.95–1.25`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Mid-Cycle 2-Stage Unlevered FCFF DCF** discounted at market-value **WACC** (strictly synchronizing `Core Financial Borrowings` between Step 1 WACC and Step 3 bridge).
- **Secondary Models:** **2-Stage DDM** (crucial institutional anchor for high-dividend miners like HINDZINC, COALINDIA, VEDL, NMDC with `60%–100%+` payout ratios) and **EV/EBITDA Mid-Cycle Cross-Check** (`5.5x–8.5x`).

## (d) Industry-Specific CapEx & Working Capital Rules
- **Smelter / Brownfield CapEx Taper:** Heavy blast-furnace / smelter expansion CapEx (`40%–62%` of OCF) tapers cleanly toward **`1.15 × D&A`** (`~28%–38%` of Unlevered OCF) by Year 5.
- **Commodity Growth Discipline:** Cap Year-1 mid-cycle cash-flow growth at **`12%`** (preventing peak-cycle EBITDA spikes from exploding Terminal Value), fading toward **`5.0%–5.5%`** terminal growth.

## (e) Institutional Sanity Bounds
- **WACC:** `11.5% – 14.8%`.
- **Growth Ceiling:** `5.5% – 12.0%` mid-cycle compounding (never extrapolate `25%+` peak-cycle commodity spikes).
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
