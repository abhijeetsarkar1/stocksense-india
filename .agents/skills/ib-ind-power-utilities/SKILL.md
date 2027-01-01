---
name: ib-ind-power-utilities
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Power & Utilities
  — Thermal Generation, Renewables, Transmission Grids, Distribution, and Power Trading
  (NTPC, POWERGRID, TATAPOWER, ADANIPOWER, ADANIGREEN, ADANIENSOL, JSWENERGY, NHPC,
  SJVN, TORNTPOWER, CESC, IEX-adjacent). Uses Regulated-ROE 2-Stage FCFF + 2-Stage DDM.
---

# Industry Specialist: Power & Utilities (`ib-ind-power-utilities`)

> **Desk Persona:** GS/JPM India Power, Grids & Renewables GIR Analyst.
> **Core Rule:** Indian regulated utilities (NTPC, POWERGRID, NHPC) earn CERC-guaranteed `15.5%` post-tax regulated ROE on capitalized equity (`70:30` debt-to-equity project financing). Never penalize their regulated project leverage with an industrial CapEx-forever assumption—once CWIP plants commission, maintenance CapEx collapses to `~1.15 × D&A`.

## (a) Sub-Industry MECE Breakdown
- **Regulated Thermal & Hydro Generation:** NTPC, NHPC, SJVN, NLCINDIA.
- **Power Transmission Grids:** POWERGRID, ADANIENSOL.
- **Integrated Private Power & Distribution:** TATAPOWER, TORNTPOWER, CESC, JSWENERGY, ADANIPOWER.
- **Pure-Play Solar / Wind Renewables:** ADANIGREEN, NTPCGREEN, WAAREEENER, SUZLON.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY ENERGY` / `NIFTY PSE` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.58` (CERC cost-plus regulated tariff stability; range `0.52–0.70`, higher `0.85` for merchant/levered renewables).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Regulated 2-Stage Unlevered FCFF DCF** paired with **CWIP Commissioning** catalysts (`ib-catalyst-cashflow-engine`) and Market-Value **WACC** (levered tax shield lowers WACC cleanly to `9.0%–10.8%`).
- **Secondary Models:** **2-Stage DDM** (high-signal anchor for NTPC, POWERGRID, NHPC, CESC with `35%–65%` dividend payout ratios) and **Regulated P/B Cross-Check**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **CWIP-to-Asset CapEx Taper:** Regulated utilities deploy ~90% of Investing Cash Flow directly into physical power/grid RAB CapEx (`58%–65%` of OCF); taper conservatively toward **`1.75 × D&A` (`58%–64%` of Unlevered OCF)** and cap regulated growth at `5.5%–9.0%` so low regulated WACC (`~9.5%–10.5%`) does not inflate Terminal Value.
- **WACC Tax Shield:** Maintain exact `Core Financial Borrowings` parity between Step 1 WACC (`D ~30%–45%`) and Step 3 Equity Bridge so the after-tax debt shield offsets debt subtraction symmetrically.

## (e) Institutional Sanity Bounds
- **WACC:** `8.8% – 11.8%` (low unlevered beta + significant debt tax shield).
- **Growth Ceiling:** `6% – 14%` Year-1 compounding (regulated RAB addition + renewable GW ramp), fading to `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.10x` CMP.
