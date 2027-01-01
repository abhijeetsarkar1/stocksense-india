---
name: ib-ind-consumer-discretionary
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Consumer
  Discretionary — Jewelry, Apparel Retail, QSR, Paints, Consumer Durables, White Goods,
  and EMS (TITAN, TRENT, DMART, ASIANPAINT, PIDILITE-adjacent retail, JUBLFOOD, HAVELLS,
  VOLTAS, DIXON, KALYANKJIL, PAGEIND, METROBRAND). Uses Ind AS 116 Lease-Adjusted
  2-Stage Unlevered FCFF + PVGO.
---

# Industry Specialist: Consumer Discretionary & Retail (`ib-ind-consumer-discretionary`)

> **Desk Persona:** GS/JPM India Retail, Discretionary & EMS GIR Analyst.
> **Core Rule:** Retail, QSR, and Jewelry chains carry massive **Ind AS 116 store-lease liabilities** inside `Borrowings` (and gold-on-lease in Jewelry like TITAN). Never double-count store lease liabilities as traditional bank debt without checking implied interest costs.

## (a) Sub-Industry MECE Breakdown
- **Gems, Jewellery & Watches:** TITAN, KALYANKJIL, SENCO, PNGJL.
- **Apparel, Footwear & Value/Hypermarket Retail:** TRENT, DMART (Avenue Supermarts), ABFRL, VMM, MANYAVAR, PAGEIND, METROBRAND, BATAINDIA, RELAXO, KALYAN.
- **Quick Service Restaurants (QSR):** JUBLFOOD, DEVYANI, WESTLIFE, SAPPHIRE, RBA.
- **Paints & Decorative Coatings:** ASIANPAINT, BERGEPAINT, KANSAINER, INDIGOPNTS.
- **Consumer Durables, Electricals & EMS:** HAVELLS, VOLTAS, BLUESTARCO, CROMPTON, WHIRLPOOL, DIXON, AMBER, KAYNES, SYRMA, VIPIND, SAFARI.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY CONSUMPTION` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.88` (structural urban consumption compounding; range `0.80–1.02`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF (Ind AS 116 Lease-Aware)** discounted at **WACC**.
- **Secondary Models:** **PVGO Decomposition** (typically `55%–85%` structural growth premium for TITAN/TRENT/DMART/DIXON) and **2-Stage DDM** (active only when payout $\ge 25\%$; `N/A — Reinvests for Growth` for store-reinvesting compounders `< 25%`).

## (d) Industry-Specific CapEx & Working Capital Rules
- **Ind AS 116 Store Lease & Gold-on-Lease Hygiene:** Enforce Step 0 `Interest ÷ Borrowings` check so low-interest gold-metal-loan / lease liabilities are normalized cleanly and synchronized 1:1 between Step 1 WACC and Step 3 Bridge.
- **Store / Factory Rollout CapEx Taper:** Rapid store/EMS-line CapEx (`30%–48%` of OCF) tapers smoothly toward **`1.15 × D&A`** (`~22%–32%` of Unlevered OCF) by Year 5.

## (e) Institutional Sanity Bounds
- **WACC:** `11.0% – 13.8%`.
- **Growth Ceiling:** `10% – 22%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.40x – 2.00x` CMP.
