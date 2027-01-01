---
name: ib-ind-microcap-turnaround
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Loss-Making, Pre-Profit,
  Fintech Turnaround, or Distressed Indian Equities (PAYTM, IDEA-distressed, YESBANK-turnaround,
  loss-making microcaps). Applies Conservative Normalized Path-to-Profitability FCFF,
  high risk-adjusted WACC, Cash-Burn Runway awareness, and zero-DDM guardrail.
---

# Industry Specialist: Pre-Profit, Turnaround & Distressed (`ib-ind-microcap-turnaround`)

> **Desk Persona:** GS/JPM Special Situations, Distressed Debt & Turnaround GIR Analyst.
> **Core Rule:** Standard trailing-OCF DCF explodes or outputs nonsense (`₹1/share` or negative EV) when a company is temporarily loss-making (e.g., PAYTM post-RBI PPBL reset, distressed turnarounds). Value strictly on **Normalized Steady-State Unit Economics (Sales × Normalized Target FCF Margin)** discounted at a higher **Distress/Execution-Adjusted WACC (`+150 bps` execution risk premium)**, anchored by Net Cash / Liquidation Floor!

## (a) Sub-Industry MECE Breakdown
- **Pre-Profit / Post-Regulatory Reset Fintech & Platforms:** PAYTM (One97 Communications), loss-making digital/SaaS issuers.
- **High-Leverage Turnaround & Restructuring Issuers:** Loss-making cyclical/telecom/industrial issuers with negative PAT and negative or erratic OCF.
- **Microcap Early-Stage Scale-Up Companies:** Sub-₹5,000 Cr issuers undergoing initial operating leverage inflection.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY SMALLCAP 250` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `1.25` (elevated idiosyncratic & execution risk; range `1.15–1.50`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Normalized Margin-Recovery 2-Stage Unlevered FCFF + Net Cash Floor** — when reported OCF or PAT is negative/depressed (`< 4%` of Sales), derive a conservative normalized Year-1→Year-5 operating cash flow ramp anchored on `Sales × Normalized FCF Margin` (`6%–10%` by Year 5), discounted at **WACC + `1.0%–1.5%` execution risk premium**, plus liquid Net Cash in Step 3!
- **Secondary Models:** **EV/Sales Cross-Check** and **Net Cash / Book Value Liquidation Floor**.
- **DDM:** Always **`N/A — Company retains 100% of earnings for reinvestment (see DCF & PVGO)`**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Cash Runway & Treasury Protection:** For net-cash turnarounds (e.g., PAYTM holding `₹8,000+ Cr` cash & liquid investments), preserve full liquid treasury recognition (`75%` Investments + `15%` Other Assets) in Step 3 `+ Cash` so intrinsic value never drops below liquidation cash value.
- **Conservative CapEx Discipline:** Cap maintenance/platform CapEx at `20%–28%` of normalized steady-state cash flow.

## (e) Institutional Sanity Bounds
- **Discount Rate (WACC + Execution Premium):** `13.5% – 17.5%`.
- **Terminal Growth:** Conservative `5.0% – 5.5%` (never aggressive).
- **Liquidation Floor:** Fair value per share must NEVER be below `0.85 × Net Cash per Share` when Net Cash is positive.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if fair value deviates outside `0.35x – 2.25x` CMP.
