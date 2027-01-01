---
name: ib-ind-diversified-conglomerates
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Multi-Business
  Conglomerates & Holding Companies (BAJAJFINSV, ADANIENT, GRASIM, TATAINVEST,
  BAJAJHLDNG, GODREJIND, MAHSCOOTER, SWANENERGY, DCMShriram, 3MINDIA). Uses
  SOTP-Adjusted Consolidated Valuation with Institutional Holding-Company (HoldCo) Discount.
---

# Industry Specialist: Diversified Conglomerates & HoldCos (`ib-ind-diversified-conglomerates`)

> **Desk Persona:** GS/JPM India Conglomerates & Special Situations GIR Analyst.
> **Core Rule:** Pure multi-vertical holding companies and financial conglomerates (BAJAJFINSV holding Bajaj Finance + Bajaj Allianz Life/General; GRASIM holding UltraTech + Paints + VSF; ADANIENT incubating Airports + New Energy) trade with an institutional **Sum-of-the-Parts (SOTP) Holding Company Discount (`10%–20%`)** due to dividend leakage, capital-allocation friction, and minority-interest attribution.

## (a) Sub-Industry MECE Breakdown
- **Financial & Insurance Holding Conglomerates:** BAJAJFINSV, BAJAJHLDNG, TATAINVEST, CHOLAHLDNG, JSW-HoldCo.
- **Industrial & Incubation Multi-Vertical Conglomerates:** ADANIENT, GRASIM, GODREJIND, DCMSHRIRAM, CENTURYTEXT/ABREL, 3MINDIA.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY 50` / `NIFTY 500` (fallback `^NSEI`).
- **Unlevered / Equity Beta Prior:** `1.02` (multi-sector market proxy; financial holdcos `1.05`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **SOTP-Adjusted Consolidated Valuation** (Equity Cash Flow at $r_e$ for Financial HoldCos like BAJAJFINSV where subsidiary lending/insurance float sits on balance sheet; Consolidated Unlevered FCFF at WACC for Industrial Conglomerates like ADANIENT/GRASIM) with an explicit **`12%` Holding-Company / Minority-Interest Discount** applied to consolidated equity value so minority stakes (e.g., Bajaj Finserv's ~51% economic share of Bajaj Finance) are never double-counted 100% to parent shareholders!
- **Secondary Models:** **PVGO** and **2-Stage DDM** (only when payout $\ge 25\%$).

## (d) Industry-Specific CapEx & Working Capital Rules
- **Minority Interest & HoldCo Leakage Adjustment:** Consolidated P&L/Cash Flow includes 100% of partially owned subsidiaries (e.g., BAJAJFINSV owns ~51% of BAF and 74% of Insurance; GRASIM owns ~57% of UltraTech). Applying a `12%` structural HoldCo/SOTP discount prevents systematic overvaluation of parent shares.
- **Financial Conglomerate Switch:** When a holding company's core subsidiaries are NBFCs & Insurers (e.g., `BAJAJFINSV`), strictly use **Equity Cash Flow discounted at Cost of Equity ($r_e$)** rather than subtracting subsidiary NBFC borrowings in an EV bridge!

## (e) Institutional Sanity Bounds
- **Discount Rate:** `11.5% – 14.5%` ($r_e$ for financial HoldCos; WACC for industrial conglomerates).
- **HoldCo SOTP Discount:** `10% – 15%` (default `12%`).
- **Fair Value vs. CMP Guardrail:** Flag anomaly if fair value deviates outside `0.45x – 2.00x` CMP.
