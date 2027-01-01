---
name: ib-ind-insurance
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Life, General,
  Health, and Reinsurance companies (SBILIFE, HDFCLIFE, ICICIPRULI, ICICIGI, STARHEALTH,
  GICRE). Uses Appraisal Value / Equity Distributable Surplus discounted at Cost of Equity (r_e).
---

# Industry Specialist: Insurance (`ib-ind-insurance`)

> **Desk Persona:** GS/JPM India Insurance & Actuarial Equity Analyst.
> **Core Rule:** Accounting PAT understates economic value creation in growing life insurers because acquisition costs hit Year 1 while renewal margins compound over 10–20 years. Discount distributable equity earnings / VNB accretion strictly at Cost of Equity ($r_e$).

## (a) Sub-Industry MECE Breakdown
- **Life Insurance:** Bancassurance and agency life carriers (e.g., SBILIFE, HDFCLIFE, ICICIPRULI, LICI, MAXHEALTH/MFSL).
- **General / Non-Life Insurance:** Motor, fire, marine, crop, and commercial P&C (e.g., ICICIGI, NIACL, GODIGIT).
- **Standalone Health Insurance & Reinsurance:** STARHEALTH, NIVABUPA, GICRE.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY FIN SERVICE` (fallback `^NSEI`).
- **Equity Beta Prior:** `0.88` (defensive float + long-duration liabilities; range `0.78–1.05`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Appraisal Value Proxy / Distributable Equity Cash Flow** ($\text{Appraisal Value} = \text{Embedded Value (EV)} + \text{Structural Value of New Business (VNB)}$), proxied cleanly from consolidated equity earnings + solvency surplus discounted at **Cost of Equity ($r_e$)**.
- **Secondary Models:** **P/EV & VNB Multiple Cross-Check**, **PVGO**, and **2-Stage DDM** (only when payout $\ge 25\%$).

## (d) Industry-Specific CapEx & Working Capital Rules
- **Solvency Retention (IRDAI Floor 1.5x):** Retain `18%–24%` of economic equity earnings to fund new-business strain and maintain solvency ratio `> 1.8x`.
- **Policyholder Float & Reserves:** Policyholder liabilities are operating float, NEVER financial debt (`isBank / equity-discounting = true`, `totalDebtCr = 0` in EV bridge).

## (e) Institutional Sanity Bounds
- **Discount Rate ($r_e$):** `11.0% – 14.5%` (`Cost of Equity (rₑ)`).
- **Terminal Growth ($g$):** `5.50%` (reflecting long-term structural under-penetration of Indian insurance).
- **Fair Value vs. CMP Guardrail:** Flag anomaly if fair value falls outside `0.45x – 2.10x` CMP.
