---
name: ib-ind-infra-epc
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Infrastructure,
  EPC Construction, Roads/Highways (HAM/BOT), Ports, and Airports (LT, ADANIPORTS,
  GMRAIRPORT, IRB, KNRCON, PNCINFRA, NCC, KEC, KALPATPOWR). Uses 2-Stage Unlevered
  FCFF / SOTP with strict SPV vs. core debt discipline.
---

# Industry Specialist: Infrastructure & EPC (`ib-ind-infra-epc`)

> **Desk Persona:** GS/JPM India Infrastructure & Engineering GIR Analyst.
> **Core Rule:** Pure EPC contractors are working-capital intensive (`receivables + retention money`), while Port/Airport/Toll BOT operators have long-duration concession cash flows with high upfront CapEx that tapers sharply post-commissioning.

## (a) Sub-Industry MECE Breakdown
- **Diversified EPC & Turnkey Engineering:** LT (Larsen & Toubro), NCC, KEC, KPIL, AFCONS.
- **Highways, Toll Roads & HAM/BOT Operators:** IRB, GRINFRA, KNRCON, PNCINFRA, HGINFRA, ASHOKA.
- **Ports, Terminals & Airport Operators:** ADANIPORTS, JSWINFRA, GMRAIRPORT.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY INFRA` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.94` (Ports/L&T `0.88–0.98`; levered road EPC/BOT `1.00–1.15`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF** (plus SOTP note where financial/IT subsidiaries exist, e.g., L&T's LTIM/LTTS/LTF stakes) + Order-Win Catalyst integration.
- **Secondary Models:** **2-Stage DDM** (when payout $\ge 25\%$) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Non-Recourse SPV & Project Debt:** Consolidate on the same basis as project OCF (`Consolidated`). Strip non-interest operational liabilities cleanly using the Step 0 `Interest ÷ Borrowings` check while keeping Step 1 WACC Debt and Step 3 Bridge Debt 100% identical.
- **CapEx Taper:** Heavy port/airport/toll expansion CapEx (`45%–62%` of OCF) tapers smoothly to **`1.15 × D&A`** (`~30%–38%` of Unlevered OCF) by Year 5.
- **Working Capital:** Factor EPC receivable cycles transparently; avoid inflating base OCF from one-off mobilization advances.

## (e) Institutional Sanity Bounds
- **WACC:** `10.8% – 13.8%`.
- **Growth Ceiling:** `8% – 18%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
