---
name: ib-ind-oil-gas-energy
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Oil, Gas &
  Integrated Energy — Refining/O2C, Upstream E&P, Gas Transmission, CGD, and Integrated
  Energy Giants (RELIANCE, ONGC, IOC, BPCL, HINDPETRO, GAIL, PETRONET, IGL, MGL, GUJGASLTD,
  CASTROLIND). Uses Consolidated Unlevered FCFF / SOTP with CWIP & CapEx taper.
---

# Industry Specialist: Oil, Gas & Integrated Energy (`ib-ind-oil-gas-energy`)

> **Desk Persona:** GS/JPM India Energy, Refining & Integrated Conglomerates GIR Analyst.
> **Core Rule:** Always enforce **Consolidated** statements (e.g., RELIANCE consolidated O2C + Jio + Retail `~₹1.86L Cr` OCF, never Standalone `~₹1.31L Cr`), strip non-debt/lease liabilities via Step 0 `Interest ÷ Borrowings`, and taper heavy 5G/New Energy/refinery expansion CapEx smoothly toward maintenance `1.15 × D&A` (`~35%–38%` of Unlevered OCF) by Year 5.

## (a) Sub-Industry MECE Breakdown
- **Integrated Refining, Petrochemicals (O2C) & Digital/Retail Energy:** RELIANCE.
- **Oil Marketing Companies (OMCs):** IOC, BPCL, HINDPETRO, MRPL, CHENNPETRO.
- **Upstream Exploration & Production (E&P):** ONGC, OIL.
- **Gas Transmission, LNG Terminals & City Gas Distribution (CGD):** GAIL, PETRONET, IGL, MGL, GUJGASLTD, ATGL, GSPL.
- **Lubricants & Specialties:** CASTROLIND, GULFOILLUB.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY OIL & GAS` / `NIFTY ENERGY` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.88` (RELIANCE/CGD `0.85–0.92`; OMCs/Upstream `0.90–1.05`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Consolidated 2-Stage Unlevered FCFF DCF** (with Ind AS 7 interest tax-shield reconciliation and smooth CapEx taper) discounted at Market-Value **WACC**.
- **Secondary Models:** **2-Stage DDM** (high-signal for PSU Oil/Gas payers ONGC, IOC, BPCL, GAIL, PETRONET with payout $\ge 25\%$; strictly `N/A — Reinvests for Growth` for RELIANCE at `~10%` payout) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Heavy Expansion CapEx Taper:** Refinery upgrades, 5G rollout, New Energy gigafactories, and CGD pipelines drive Y1 CapEx to `50%–62%` of Unlevered OCF; taper linearly toward **`1.25 × D&A`** (`~37%–38%` of Unlevered OCF) by Year 5.
- **Core Financial Borrowings Hygiene:** Strip bundled lease / deferred spectrum / non-debt liabilities when `Interest ÷ Reported Borrowings < 7.2%` while keeping Step 1 WACC Debt and Step 3 Bridge Debt 100% identical.

## (e) Institutional Sanity Bounds
- **WACC:** `10.5% – 13.2%`.
- **Default Terminal Growth:** `5.50%` India nominal GDP anchor.
- **RELIANCE Reference Sanity Check:** Consolidated OCF (`~₹1.86L Cr` base), Blume Beta `~1.02`, PVGO `~60%`, DDM `N/A — Reinvests for Growth`, DCF Fair Value `~₹1,200–₹1,350/share`.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
