---
name: ib-ind-real-estate
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Real Estate
  Developers, REITs, and Hotels/Hospitality (DLF, GODREJPROP, MACROTECH/Lodha,
  OBEROIRLTY, PRESTIGE, PHOENIXLTD, EMBASSY/MINDSPACE, INDHOTEL, EIHOTEL, CHALET).
  Uses NAV / Pre-Sales Cash Flow FCFF with revenue-recognition lag awareness.
---

# Industry Specialist: Real Estate, REITs & Hospitality (`ib-ind-real-estate`)

> **Desk Persona:** GS/JPM India Real Estate & Hospitality GIR Analyst.
> **Core Rule:** Under Ind AS 115 (Project Completion Method), real estate P&L revenue lags actual cash collections (`Pre-Sales`) by 3–4 years. Operating Cash Flow captures true customer collection velocity far better than accounting PAT.

## (a) Sub-Industry MECE Breakdown
- **Residential & Township Developers:** DLF, MACROTECH (Lodha), GODREJPROP, OBEROIRLTY, PRESTIGE, SOBHA, BRIGADE, SIGNATURE.
- **Commercial Office, Retail Malls & REITs:** PHOENIXLTD, EMBASSY, MINDSPACE, BIRET, NXST.
- **Hotels, Resorts & Hospitality:** INDHOTEL (Taj), EIHOTEL (Oberoi), CHALET, LEMONTREE, JUNIPER.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY REALTY` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `1.04` (rate-sensitive developers `1.00–1.20`; annuity malls/REITs `0.78–0.90`; hotels `0.95–1.08`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Pre-Sales / Collections Unlevered FCFF DCF** (anchored on consolidated OCF & annuity rentals, discounted at WACC) with **NAV (Net Asset Value)** cross-check.
- **Secondary Models:** **2-Stage DDM** (mandatory for REITs distributing $\ge 90\%$ NDCF; `N/A — Reinvests for Growth` for land-bank reinvesting developers `< 25%` payout) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Land Bank & Annuity CapEx Taper:** Development & hotel-room expansion CapEx (`35%–55%` of OCF) tapers cleanly toward **`1.15 × D&A`** (`~25%–36%` of Unlevered OCF) by Year 5 as completed annuity/hotel assets throw off high-margin cash.
- **Customer Advances vs. Core Debt:** Exclude customer booking advances (`Other Liabilities`) from `Core Financial Borrowings`. Retain strict Step 1 ↔ Step 3 debt parity.

## (e) Institutional Sanity Bounds
- **WACC:** `11.5% – 14.5%`.
- **Growth Ceiling:** `9% – 20%` Year-1 cash-flow growth fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.40x – 2.20x` CMP.
