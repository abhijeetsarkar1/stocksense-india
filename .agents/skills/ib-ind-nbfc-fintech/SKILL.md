---
name: ib-ind-nbfc-fintech
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian NBFCs, HFCs,
  Microfinance, Exchanges, Depositories, AMCs, Broking, and Fintech Platforms.
  Applies Equity Cash Flow / Excess Return (r_e) for balance-sheet lenders and
  asset-light FCFF/FCFE for fee-based capital-market intermediaries.
---

# Industry Specialist: NBFCs, Capital Markets & Fintech (`ib-ind-nbfc-fintech`)

> **Desk Persona:** GS/JPM India Diversified Financials & Fintech GIR Analyst.
> **Core Rule:** Distinguish **balance-sheet lenders** (NBFCs/HFCs/MFIs—value strictly on Equity Cash Flows at $r_e$) from **fee-based market infrastructure** (Exchanges/Depositories/AMCs—asset-light high-FCF cash generators).

## (a) Sub-Industry MECE Breakdown
- **Retail & Diversified NBFCs:** Consumer durable, vehicle, gold, and MSME financiers (e.g., BAJFINANCE, CHOLAFIN, SHRIRAMFIN, MUTHOOTFIN, JIOFIN).
- **Housing Finance Companies (HFCs) & Power/Infra Financiers:** LICHSGFIN, PNBHOUSING, PFC, RECLTD, IRFC.
- **Microfinance (NBFC-MFI):** CREDITACC, SPANDANA.
- **Capital Market Infrastructure & Wealth/AMCs:** Exchanges (BSE, MCX, IEX), Depositories (CDSL), AMCs (HDFCAMC, NAM-INDIA), Brokers/Wealth (ANGELONE, 360ONE, NUVAMA).
- **Fintech Payments & Lending:** Digital payment rails & loan originators (e.g., PAYTM, POLICYBZR).

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY FIN SERVICE` (fallback `^NSEI`).
- **Equity Beta Prior:** `1.08` for NBFCs/HFCs (`1.00–1.30`); `0.95` for Exchanges/AMCs/Depositories (`0.85–1.10`).

## (c) Primary & Secondary Valuation Models
- **Primary Model (Lenders — NBFC/HFC/MFI):** **Excess Return / Equity Cash Flow (FCFE)** discounted at **Cost of Equity ($r_e$)** — debt is funding inventory, NEVER subtracted in an EV bridge.
- **Primary Model (Fee-Based — Exchanges/AMCs/CDSL):** **2-Stage FCFF / FCFE** (nearly debt-free, `>85%` cash conversion).
- **Secondary Models:** **Justified P/B** for lenders, **2-Stage DDM** (for PSU lenders PFC/REC and AMCs/Exchanges with payout $\ge 25\%$), and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Balance-Sheet Lenders:** Capital retention `25%–32%` of PAT to maintain `CRAR >= 15%` during `18%–25%` AUM compounding, tapering to `20%` by Year 5. No EV debt deduction (`totalDebtCr = 0` in EV bridge).
- **Exchanges / AMCs / Depositories:** Physical CapEx minimal (`8%–14%` of OCF — tech servers & regulatory infra), zero working-capital drag.

## (e) Institutional Sanity Bounds
- **Discount Rate ($r_e$):** `12.0% – 16.5%` (`Cost of Equity (rₑ)` for balance-sheet lenders).
- **Growth Ceiling:** Cap Year-1 sustainable PAT/AUM growth at `22%`, fading smoothly toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if fair value falls outside `0.40x – 2.20x` CMP.
