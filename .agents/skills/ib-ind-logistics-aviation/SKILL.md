---
name: ib-ind-logistics-aviation
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Aviation,
  Shipping, Rail/Road Logistics, Express Parcel, and Supply Chain (INDIGO/InterGlobe,
  CONCOR, DELHIVERY, BLUEDART, GESHIP, SCI, TCI, VRL, ALLCARGO, AEGISLOG).
  Uses Ind AS 116 Aircraft/Fleet Lease-Adjusted 2-Stage Unlevered FCFF.
---

# Industry Specialist: Logistics & Aviation (`ib-ind-logistics-aviation`)

> **Desk Persona:** GS/JPM India Transport, Aviation & Logistics GIR Analyst.
> **Core Rule:** Indian airlines (INDIGO) capitalize massive **Ind AS 116 aircraft operating leases** (`~₹55,000+ Cr`) directly into `Borrowings` alongside huge free cash reserves (`~₹35,000+ Cr`)! Without recognizing liquid cash reserves AND applying lease-normalized core debt hygiene, an airline's Step 3 Equity Bridge gets distorted catastrophically.

## (a) Sub-Industry MECE Breakdown
- **Passenger & Cargo Aviation:** INDIGO (InterGlobe Aviation), SPICEJET.
- **Container Rail, Multimodal & Express Logistics:** CONCOR, DELHIVERY, BLUEDART, TCI, TCIEXP, VRLLOG, MAHLOG, ALLCARGO.
- **Shipping, Tankers & Liquid Logistics:** GESHIP, SCI, AEGISLOG, SEAMEC.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY INFRA` / `NIFTY SERVICES SECTOR` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.98` (fuel & cycle-sensitive aviation `1.05–1.20`; rail/3PL logistics `0.85–0.98`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Ind AS 116 Lease-Adjusted 2-Stage Unlevered FCFF DCF** discounted at **WACC** (strictly synchronizing `Core Financial Borrowings` in Step 1 WACC and Step 3 Bridge).
- **Secondary Models:** **EV/EBITDAR Cross-Check** (for airlines) and **PVGO** (DDM active for CONCOR/GESHIP/BLUEDART when payout $\ge 25\%$).

## (d) Industry-Specific CapEx & Working Capital Rules
- **Ind AS 116 Aircraft / Warehouse Lease Hygiene:** Enforce Step 0 `Interest ÷ Borrowings` filter so low-coupon capitalized lease obligations are normalized cleanly (and recognize airline free cash + restricted cash properly via `65%` Investments + `18%` Other Assets for Aviation/Logistics where cash sits inside `Other Assets` bank deposits!).
- **Fleet / Hub Lease-Replacement CapEx Taper:** Because Ind AS 116 shifts aircraft lease rent out of OCF into Financing, model recurring fleet lease-replacement reinvestment explicitly (`1.35 × D&A`, steady-state `46%–58%` of reported Ind AS OCF) plus `+60 bps` fuel/FX cyclicality spread so airline FCFF is never overstated.

## (e) Institutional Sanity Bounds
- **WACC:** `10.5% – 14.0%`.
- **Growth Ceiling:** `9% – 18%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.40x – 2.15x` CMP.
