---
name: ib-ind-automobiles
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Automobiles &
  Auto Ancillaries (EICHERMOT, MARUTI, TATAMOTORS, M&M, BAJAJ-AUTO, TVSMOTOR,
  HEROMOTOCO, MOTHERSON, BHARATFORG, MRF, APOLLOTYRE). Uses Cycle-Normalized
  2-Stage Unlevered FCFF, exact Single-Source Debt WACC, and PVGO.
---

# Industry Specialist: Automobiles & Auto Ancillaries (`ib-ind-automobiles`)

> **Desk Persona:** GS/JPM India Autos & Mobility GIR Analyst.
> **Core Rule:** Distinguish cash-rich 2W/PV OEMs (near-zero debt, negative working capital, high ROCE like EICHERMOT/MARUTI/BAJAJ-AUTO) from levered global OEMs/ancillaries (TATAMOTORS/MOTHERSON). Enforce strict Single Source of Truth for Debt between Step 1 WACC and Step 3 Bridge.

## (a) Sub-Industry MECE Breakdown
- **Two-Wheelers & Three-Wheelers:** EICHERMOT, BAJAJ-AUTO, TVSMOTOR, HEROMOTOCO.
- **Passenger Vehicles (PV), SUVs & Tractors:** MARUTI, M&M, HYUNDAI, ESCORTS.
- **Commercial Vehicles (CV) & Global Luxury OEMs:** TATAMOTORS, ASHOKLEY.
- **Auto Components, Forgings, Bearings & Tyres:** MOTHERSON, BHARATFORG, SONACOMS, BOSCHLTD, UNO MINDA, MRF, APOLLOTYRE, BALKRISIND, CEATLTD.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY AUTO` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.92` (2W/PV OEMs `0.85–0.95`; CV/global ancillaries `1.00–1.15`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF** discounted at **WACC** (strictly synchronizing `Core Financial Borrowings` in Step 1 WACC weights—e.g., `E 99.8% / D 0.2%` on `₹515 Cr` debt—and Step 3 bridge).
- **Secondary Models:** **2-Stage DDM** (active for high-payout OEMs like HEROMOTOCO/BAJAJ-AUTO when payout $\ge 25\%$; `N/A — Reinvests for Growth` when `< 25%`) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **EV & Model-Refresh CapEx Taper:** OEM EV platform & tooling CapEx (`35%–52%` of OCF) tapers smoothly toward **`1.15 × D&A`** (`~28%–36%` of Unlevered OCF) by Year 5. Never inflate capital-light 2W OEMs whose CapEx is already `< 28%`.
- **Negative Working Capital:** Indian OEMs collect dealer advances upfront; maintain neutral-to-favorable NWC without artificial drag.
- **Treasury Surplus:** Cash-rich OEMs (Maruti, Eicher, Bajaj Auto) hold massive liquid bond/MF treasuries under `Investments`; reflect liquid portion (`65%` Investments + `10%` Other Assets) in Step 3 `+ Cash`.

## (e) Institutional Sanity Bounds
- **WACC:** `11.2% – 14.0%`.
- **Growth Ceiling:** `8% – 18%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
