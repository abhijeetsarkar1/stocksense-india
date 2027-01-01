---
name: ib-ind-capital-goods-defense
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Capital Goods,
  Defense, Aerospace, Railways, Heavy Electricals, and Industrial Machinery (HAL, BEL,
  MAZDOCK, SIEMENS, ABB, CUMMINSIND, BHEL, CGPower, THERMAX, POLYCAB). Uses
  Orderbook-Anchored 2-Stage Unlevered FCFF + Catalyst Engine.
---

# Industry Specialist: Capital Goods & Defense (`ib-ind-capital-goods-defense`)

> **Desk Persona:** GS/JPM India Industrials, Defense & Aerospace GIR Analyst.
> **Core Rule:** Defense PSUs (HAL, BEL, MAZDOCK) carry massive customer advances (negative NWC) and multi-year sovereign orderbooks (`3x–7x` Book-to-Bill). Never confuse customer contract advances (`Other Liabilities`) with financial debt.

## (a) Sub-Industry MECE Breakdown
- **Aerospace & Defense:** HAL, BEL, MAZDOCK, COCHINSHIP, BDL, DATAPATTNS, SOLARINDS.
- **Railways, Wagons & Rolling Stock:** RVNL, IRCON, TITAGARH, TEXRAIL, BEML.
- **Heavy Electricals, Power T&D Gear & Switchgears:** SIEMENS, ABB, CGPOWER, BHEL, HITACHI ENERGY, TRITURBINE, GE VERNOVA.
- **Industrial Machinery, Cables, Bearings & Compressors:** CUMMINSIND, THERMAX, POLYCAB, KEI, SCHAEFFLER, SKFINDIA, TIMKEN, ELGIEQUIP.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY INDIA DEFENCE` / `NIFTY INFRA` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.95` (Defense PSUs `0.90–1.05`; cyclical private cap-goods `0.95–1.10`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF (Orderbook-Anchored)** paired with [`ib-catalyst-cashflow-engine`](../ib-catalyst-cashflow-engine/SKILL.md) for large order wins ($\ge 10\%$ of TTM revenue).
- **Secondary Models:** **2-Stage DDM** (active for cash-rich Defense PSUs / MNC industrials when payout $\ge 25\%$) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Customer Advances Exclusion:** Defense & heavy equipment makers hold huge contract advances under `Other Liabilities`. Strictly exclude `Other Liabilities` from `Core Financial Borrowings`.
- **CapEx Intensity:** Moderate-to-light (`20%–35%` of Unlevered OCF), tapering cleanly to **`1.15 × D&A`** (`~22%–32%`).
- **Cash Treasury:** Defense PSUs hold vast sovereign advance cash balances; apply conservative liquid cash weight (`65%` Investments + `10%` Other Assets) so working-capital advances are not double-counted as excess distributable cash.

## (e) Institutional Sanity Bounds
- **WACC:** `11.5% – 14.2%`.
- **Growth Ceiling:** `10% – 22%` Year-1 compounding (backed by sovereign capex & indigenization), fading smoothly toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.40x – 2.10x` CMP.
