---
name: ib-ind-banking
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Banking
  (Private Sector Banks, PSU Banks, Small Finance Banks). Uses Equity Cash Flow /
  Excess Return on Equity discounted strictly at Cost of Equity (r_e) with RBI
  Tier-1 capital retention rules. Never applies Enterprise WACC or subtracts deposits/borrowings.
---

# Industry Specialist: Banking (`ib-ind-banking`)

> **Desk Persona:** GS/JPM India Financials GIR Equity Analyst.
> **Core Rule:** Deposits and interbank borrowings are a bank's raw material inventory, NOT capital structure debt. Never run Enterprise EV/WACC DCF on a bank.

## (a) Sub-Industry MECE Breakdown
- **Private Sector Banks:** Universal large-cap and mid-cap retail/corporate banks (e.g., HDFCBANK, ICICIBANK, KOTAKBANK, AXISBANK, INDUSINDBK, FEDERALBNK).
- **Public Sector Banks (PSBs):** Government-owned commercial banks (e.g., SBIN, BANKBARODA, PNB, CANBK, UNIONBANK).
- **Small Finance Banks (SFBs) & Payment Banks:** High-NIM granular MFI/MSME lenders (e.g., AUBANK, EQUITASBNK, UJJIVANSFB).

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY BANK` (fallback `^NSEI`).
- **Unlevered / Equity Beta Prior ($\beta_E$):** `0.98` (large private banks `0.92–1.05`; PSBs/SFBs `1.05–1.25`). Do NOT relever via Hamada $D/E$ because bank leverage is regulatory CRAR-governed.

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Excess Return / Equity Cash Flow Model (FCFE / Residual Income)** discounted strictly at **CAPM Cost of Equity ($r_e$)**.
  - Distributable Equity Cash Flow $= \text{Net Profit (PAT)} - \text{Required Tier-1 Capital Retention}$.
  - Capital Retention Rate $= \frac{\text{Loan Growth } g}{\text{Sustainable ROE}}$ (typically `20%–32%` of PAT for `13%–16%` credit growth at `15%–18%` ROE).
- **Secondary Models:** **Justified P/B** ($\frac{\text{ROE} - g}{r_e - g}$), **2-Stage DDM** (active when payout $\ge 25\%$), and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **CapEx / Retention:** Replace physical CapEx with **Regulatory Capital Retention** (default `25%` of PAT, scaling down to `20%` as credit growth moderates to terminal GDP).
- **Working Capital ($\Delta\text{NWC}$):** Not applicable; credit-deposit spreads flow through Net Interest Income (NII) and credit-cost provisions.
- **Enterprise-to-Equity Bridge:** Skip `+ Cash` and `− Debt` completely (`cashCr = 0`, `totalDebtCr = 0`); PV of Equity Cash Flows equals Intrinsic Equity Value directly.

## (e) Institutional Sanity Bounds
- **Discount Rate ($r_e$):** `11.5% – 15.5%` (strictly `Cost of Equity (rₑ)`, `E 100% / D 0%`, `After-Tax Debt: N/A`).
- **Terminal Growth ($g$):** `5.50%` anchor (bounded `[3.0%, 6.0%]`, strictly $\le r_e - 1.5\%$).
- **Implied P/B Sanity Band:** `0.8x – 4.0x` book value (PSBs `0.8x–1.8x`; premier private banks `1.8x–3.8x`).
- **Fair Value vs. CMP Guardrail:** Flag anomaly in `IMPROVEMENT_LOG.md` if DCF/Excess-Return fair value deviates outside `0.45x – 2.10x` CMP without an explicit GNPA/capital-raise catalyst.
