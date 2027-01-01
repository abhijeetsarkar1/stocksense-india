---
name: ib-ind-cement-building
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Cement & Building
  Materials — Grey/White Cement, Plastic Pipes, Ceramic Tiles, Sanitaryware, Plywood
  (ULTRACEMCO, AMBUJACEM, SHREECEM, GRASIM-cement, ACC, DALBHARAT, RAMCOCEM, JKCEMENT,
  ASTRAL, SUPREMEIND, FINPIPE, KAJARIACER, CERA, CENTURYPLY). Uses 2-Stage Unlevered
  FCFF + EV/Tonne Replacement Cost Sanity Check.
---

# Industry Specialist: Cement & Building Materials (`ib-ind-cement-building`)

> **Desk Persona:** GS/JPM India Cement & Building Products GIR Analyst.
> **Core Rule:** Cement is a regional oligopoly driven by capacity utilization, petcoke/power costs, and consolidation (ULTRACEMCO, AMBUJACEM). Expansion CapEx (`₹800–₹950/tonne` brownfield) tapers cleanly to maintenance CapEx (`~1.15 × D&A`) once clinker/grinding units commission.

## (a) Sub-Industry MECE Breakdown
- **Pan-India & Regional Cement Majors:** ULTRACEMCO, AMBUJACEM, SHREECEM, ACC, DALBHARAT, RAMCOCEM, JKCEMENT, NUVOCO, BIRLACORPN.
- **Plastic Pipes & Fittings:** SUPREMEIND, ASTRAL, FINPIPE, PRINCEPIPE.
- **Tiles, Sanitaryware, Plywood & Glass:** KAJARIACER, CERA, SOMANYCERA, CENTURYPLY, GREENPANEL, ASAHIINDIA.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY COMMODITIES` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.85` (cement `0.82–0.90`; pipes/tiles `0.85–0.95`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF** discounted at **WACC**, cross-checked against **EV/Tonne** replacement cost (`$110–$190/t` for pan-India Tier-1 cement).
- **Secondary Models:** **2-Stage DDM** (when payout $\ge 25\%$) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Clinker/Grinding CapEx Taper:** Capacity expansion bursts (`45%–62%` of OCF) taper smoothly toward **`1.05 × D&A`** (`~22%–28%` of Unlevered OCF) by Year 5 once brownfield kilns commission. Capital-light pipes/tiles (`SUPREMEIND`, `KAJARIACER`) keep their lower historical CapEx (`~18%–25%`).
- **Working Capital:** Cement trades near-zero/negative NWC (`dealer advance + short receivables`); preserve reported consolidated OCF conversion.

## (e) Institutional Sanity Bounds
- **WACC:** `10.8% – 13.4%`.
- **Growth Ceiling:** `8% – 16%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
