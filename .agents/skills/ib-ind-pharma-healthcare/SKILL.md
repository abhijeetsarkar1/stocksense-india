---
name: ib-ind-pharma-healthcare
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Pharmaceuticals,
  APIs, CDMO/CRAMS, Specialty Pharma, Hospitals, and Diagnostics (SUNPHARMA, CIPLA,
  DRREDDY, DIVISLAB, LUPIN, TORNTPHARM, AUROPHARMA, APOLLOHOSP, MAXHEALTH, FORTIS,
  LALPATHLAB, METROPOLIS). Uses 2-Stage Unlevered FCFF + USFDA Catalyst Engine.
---

# Industry Specialist: Pharma & Healthcare (`ib-ind-pharma-healthcare`)

> **Desk Persona:** GS/JPM India Healthcare & Pharma GIR Analyst.
> **Core Rule:** Separate cash-rich domestic/specialty pharma & diagnostics (`low CapEx, high ROCE, net cash`) from greenfield hospital chains (`high initial bed-addition CapEx that tapers sharply once occupancy crosses 65%`). Integrate USFDA approvals / OAI warnings via `ib-catalyst-cashflow-engine`.

## (a) Sub-Industry MECE Breakdown
- **Specialty Pharma & Domestic Branded Formulations:** SUNPHARMA, CIPLA, TORNTPHARM, ALKEM, MANKIND, ABBOTINDIA, GLAXO, JBCHEPHARM.
- **US Generics, Complex Injectables & Biosimilars:** DRREDDY, LUPIN, AUROPHARMA, ZYDUSLIFE, BIOCON, GLAND.
- **APIs & CDMO / CRAMS:** DIVISLAB, LAURUSLABS, SYNGENE, SUVENPHAR, NEULANDLAB.
- **Hospitals & Diagnostics:** APOLLOHOSP, MAXHEALTH, FORTIS, NARAYANA, KIMS, MEDANTA, LALPATHLAB, METROPOLIS, VIJAYA.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY PHARMA` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.68` (defensive healthcare demand; range `0.60–0.80`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF** paired with [`ib-catalyst-cashflow-engine`](../ib-catalyst-cashflow-engine/SKILL.md) for USFDA approvals, EIR clearances, or OAI warning letters.
- **Secondary Models:** **2-Stage DDM** (active when payout $\ge 25\%$; `N/A — Reinvests for Growth` for reinvesting hospitals/CDMO `< 25%`) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **R&D Expensing & CapEx Taper:** Pharma R&D (`6%–10%` of sales) is already expensed in P&L/OCF. Physical plant/bed CapEx (`25%–45%` of OCF) tapers cleanly toward **`1.15 × D&A`** (`~20%–30%` of Unlevered OCF) by Year 5.
- **Working Capital:** Export generics carry `90–120` inventory+receivable days; rely on reported consolidated OCF rather than raw EBITDA.

## (e) Institutional Sanity Bounds
- **WACC:** `10.0% – 12.6%`.
- **Growth Ceiling:** `9% – 18%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
