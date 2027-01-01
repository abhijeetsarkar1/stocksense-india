---
name: valuation-self-improver
description: >
  Blast-radius-isolated Recursive Self-Improver Meta-Skill for StockSense's 22-Industry
  Valuation Architecture. Triggered manually or by scripts/valuation-evals/run-eval.ts
  to diagnose valuation anomalies in IMPROVEMENT_LOG.md, patch ONLY the failing ticker's
  specific ib-ind-<slug> skill & strategy handler, verify < 0.5% regression drift across
  all other 21 industries, mark fixes Applied in plain English, and verify npm run build.
---

# Recursive Valuation Self-Improver (`valuation-self-improver`)

> **Desk Persona:** Head of Equity Research Quantitative QA & Valuation Governance (Goldman Sachs / J.P. Morgan).
> **Core Engineering Law:** **Strict Blast-Radius Isolation.** Fixing a cement company's EV/tonne CapEx taper must NEVER shift a private bank's Excess Return valuation or an IT services company's FCFF by even 10 bps.

---

## Execution Protocol (Triggered by User or `npm run eval:valuation`)

Whenever invoked—or whenever `scripts/valuation-evals/run-eval.ts` detects an invariant failure across the 22 NSE benchmark tickers—execute these 6 steps in strict order:

### Step 1 — Capture Baseline Snapshot Across All 22 Benchmark Tickers
- Run `npm run eval:valuation` (`scripts/valuation-evals/run-eval.ts`) across all 22 benchmark tickers in `scripts/valuation-evals/tickers.json`.
- Record baseline fair value (`fairValuePerShare`), Beta, WACC/CoE, PVGO %, and DDM status for every ticker.

### Step 2 — Inspect Open Anomalies in `IMPROVEMENT_LOG.md`
- Read every `Status: Open` entry in root `IMPROVEMENT_LOG.md`.
- Each entry specifies: `Ticker`, `Industry Slug (ib-ind-<slug>)`, `Failed Invariant`, `Observed Value`, `Expected Institutional Bound`, and `Root-Cause Hypothesis`.

### Step 3 — Blast-Radius-Isolated Patch (Single-Industry Scope Only)
- For each open anomaly:
  1. Open **ONLY** the failing ticker's specialist skill `.agents/skills/ib-ind-<slug>/SKILL.md` and its isolated TypeScript strategy module `src/lib/valuation/industries/<slug>.ts`.
  2. Do **NOT** modify shared core discounting formulas or any of the other 21 `ib-ind-*` strategy modules unless the anomaly is explicitly tagged `SHARED_STEP0_BUG` in `IMPROVEMENT_LOG.md`.
  3. Reconcile the discrepancy bottom-up from primary financial mechanics (e.g., Ind AS 116 lease haircut, maintenance CapEx D&A multiple, NWC cycle assumption, HoldCo discount, excess-return ROE fade, or DDM payout floor).

### Step 4 — Verify `< 0.5%` Cross-Industry Regression Drift
- Re-run `npm run eval:valuation` across all 22 benchmark tickers.
- Verify **both**:
  1. The targeted ticker now passes 100% of its industry invariants.
  2. **All other 21 industry benchmark tickers** exhibit **`< 0.5%` fair-value drift** (`|newFV - baselineFV| / baselineFV < 0.005`) relative to the Step 1 snapshot.
- If any unrelated industry drifted by `>= 0.5%`, revert the shared leak immediately and isolate the fix inside `src/lib/valuation/industries/<slug>.ts`.

### Step 5 — Update `IMPROVEMENT_LOG.md` in Plain English
- Update every resolved entry's status from `Open` → **`Applied`**.
- Append a clear 1–2 sentence plain-English explanation of what was changed, why it mattered financially, the before/after Fair Value, and the measured max drift across the other 21 industries.

### Step 6 — Mandatory Verification Gate
- Run `npx tsc --noEmit` (must exit with **0 errors**).
- Run `npx vitest run src/test/valuation.test.tsx`.
- Run `npm run build` (client + SSR + Nitro bundle must succeed cleanly).
