---
name: ib-catalyst-cashflow-engine
description: >
  Forward Cash Catalyst Engine for StockSense India. Extracts quantified, evidence-backed
  near-term cash-flow and balance-sheet adjustments from company news, BSE/NSE corporate
  announcements, and quarterly concall highlights, applying them cleanly to Year 1–3 DCF
  projections and Step 3 Net Debt without hallucinating or double-counting.
---

# Forward Cash Catalyst Engine (`ib-catalyst-cashflow-engine`)

> **Desk Persona:** Goldman Sachs / J.P. Morgan GIR Equity Research Analyst covering event-driven earnings revisions and corporate filings on NSE/BSE.
> **Rule #1:** Trailing financial statements look backward; institutional price targets price **quantified, contracted, or officially announced forward catalysts**—never unverified rumors or vague bullish adjectives.

---

## Core Extraction & Cash-Flow Translation Rules

Inspect `newsItems` (company news, BSE/NSE filings, quarterly concall highlights) and extract only **quantified or formally announced** catalysts across 4 strictly typed buckets:

### 1. Large Order Wins / Deal TCV ($\ge 10\%$ of TTM Revenue)
- **Trigger Signals:** Order win, EPC contract, defense procurement, multi-year IT deal TCV, export supply agreement with an explicit ₹ Crore value (or USD million converted at ₹84/USD).
- **Materiality Gate:** Only apply when announced order value $\ge 10\%$ of TTM Sales (`orderCr / ttmSalesCr >= 0.10`), preventing small routine orders from adding noise.
- **Cash-Flow Mapping:**
  - Distribute incremental revenue across execution years (`Y1: 30%`, `Y2: 40%`, `Y3: 30%`).
  - Multiply by the industry's **incremental after-tax EBIT margin** (`sectorIncrementalEbitMargin × (1 - effectiveTaxRate)`).
  - Add directly to `Y1–Y3` Unlevered FCFF (capped at `+12%` of base annual FCFF per single order catalyst).

### 2. CWIP / Plant Commissioning & Capacity Ramp-Up
- **Trigger Signals:** Plant commissioning, commercial production commenced, gigafactory/smelter/refinery/unit commissioned, greenfield expansion live, CWIP capitalization.
- **Cash-Flow Mapping:**
  - Steps up **Y1–Y2** revenue/OCF utilization (`+2.5%` in Y1, `+3.5%` in Y2, `+2.0%` in Y3) as idle Capital Work-in-Progress begins generating cash.
  - Accelerates **expansion CapEx taper** by `15%` in Y2–Y3 since heavy construction outflows are completing.

### 3. Pricing / Tariff / Regulatory Catalysts
- **Trigger Signals:** Telecom ARPU / tariff hike, USFDA EIR / ANDA / final approval, regulatory tariff order (CERC/SERC), anti-dumping duty / safeguard duty, MSP/subsidy revision, price hike announced.
- **Cash-Flow Mapping:**
  - Translates into **incremental operating margin expansion** (`+50 bps` to `+150 bps` on Y1–Y3 unlevered OCF, proportional to industry operating leverage, after-tax).
  - Negative regulatory catalysts (USFDA OAI / Import Alert, adverse tariff cut, export ban) apply symmetrical downward margin hair-cuts (`-100 bps` to `-250 bps`).

### 4. Post-Balance-Sheet Deleveraging / Equity Raises
- **Trigger Signals:** QIP completed, IPO/OFS fresh issue proceeds, preferential allotment, stake sale / divestment, debt repayment / prepayment announced after the latest Balance Sheet date with an explicit ₹ Crore figure.
- **Balance-Sheet Bridge Mapping (Step 3 & WACC):**
  - **Debt paydown / divestment proceeds:** Reduces `Core Financial Borrowings` (or adds to `Cash & Liquid Investments`) directly in Step 3's Enterprise-to-Equity bridge by the quantified ₹ Crore amount (bounded at `≤ 40%` of current gross debt without audited filing confirmation).
  - **Fresh Equity Raise (QIP):** Adds cash proceeds to Step 3 Cash while noting dilution impact transparently.

---

## Anti-Hallucination & Risk-Control Guardrails

1. **Zero Rumor Pollution:** Never adjust projections for analyst target changes, generic macro headlines, or unquantified speculation ("eyes", "may consider", "sources say").
2. **Cumulative Catalyst Cap:** Total cumulative net catalyst impact on Enterprise Value is strictly bounded within **`[-12%, +15%]`** of the pre-catalyst fundamental DCF so news headlines refine—never hijack—the core cash-flow model.
3. **Full Audit Trail:** Every applied catalyst MUST emit a structured `AppliedCatalyst` record (`kind`, `headline`, `yearImpactCr`, `netDebtDeltaCr`, `rationale`) exposed on `ValuationSummary.catalysts` so users and Ask Lakshmi can inspect the exact ₹ Crore delta.
