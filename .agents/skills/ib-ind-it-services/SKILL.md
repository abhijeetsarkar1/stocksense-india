---
name: ib-ind-it-services
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian IT Services,
  Consulting, ER&D, BPO/KPO, and Enterprise Software (TCS, INFY, HCLTECH, WIPRO,
  TECHM, LTIM, PERSISTENT, KPITTECH). Uses asset-light 2-Stage Unlevered FCFF,
  2-Stage DDM (high payout), and PVGO.
---

# Industry Specialist: IT Services & Software (`ib-ind-it-services`)

> **Desk Persona:** GS/JPM India Technology & IT Services GIR Analyst.
> **Core Rule:** Indian Tier-1/Tier-2 IT is one of the highest-ROIC, lowest-CapEx cash-conversion engines globally (`CFO/EBITDA 85%–100%`, CapEx `6%–14%` of OCF). Never artificially inflate CapEx upward toward industrial maintenance ratios.

## (a) Sub-Industry MECE Breakdown
- **Tier-1 & Mid-Cap IT Consulting / Outsourcing:** TCS, INFY, HCLTECH, WIPRO, TECHM, LTIM, COFORGE, MPHASIS, PERSISTENT.
- **Engineering R&D (ER&D) & Embedded Software:** LTTS, TATAELXSI, KPITTECH, CYIENT.
- **BPO / KPO & Enterprise SaaS:** FIRSTSOURCE, ECLERX, OFSS, NEWGEN, INTELLECT.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY IT` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.86` (range `0.78–0.98`; USD revenue hedge cushions domestic cyclicality).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF** discounted at **WACC** (exact market-value weights including small Ind AS 116 office lease liabilities if `Core Debt > 0`; never show `N/A` when `Core Debt > 0`).
- **Secondary Models:** **2-Stage DDM** (active for high-payout Tier-1 leaders like TCS/INFY/HCLTECH distributing `55%–95%` of PAT via dividends + buybacks) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **CapEx Intensity:** Capital-light (`8%–16%` of Unlevered OCF — laptops, cloud seats, campus maintenance). Strictly enforce `targetCapexIntensity = Math.min(baseCapexIntensity, 0.18)` so steady-state CapEx NEVER gets pushed upward.
- **Working Capital:** Receivable days (`60–75 DSO`) stable; net cash position (`Investments + Cash >> Debt`) adds meaningfully to Step 3 Equity Value.
- **Ind AS 116 Office Leases:** Keep core financial debt synchronized identically between Step 1 WACC (`E 99.x% / D 0.x%`) and Step 3 Equity Bridge.

## (e) Institutional Sanity Bounds
- **WACC:** `11.0% – 13.8%`.
- **Year-1 Growth Ceiling:** `6% – 18%` (Tier-1 `7%–11%`; high-growth ER&D/mid-cap `12%–18%`), fading toward `5.50%` terminal growth.
- **DDM Guardrail:** Active whenever payout $\ge 25\%$; `N/A — Reinvests for Growth` for reinvesting SaaS/mid-caps `< 25%`.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.50x – 1.85x` CMP.
