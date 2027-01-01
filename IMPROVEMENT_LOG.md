# StockSense Valuation Improvement Log

> Governed by [`.agents/skills/valuation-self-improver/SKILL.md`](.agents/skills/valuation-self-improver/SKILL.md).
> Every entry is isolated to a single industry strategy (`ib-ind-<slug>`) and verified for `< 0.5%` regression drift across all other 21 industries before being marked **Applied**.

---

## Resolved & Applied Entries

### [RELIANCE] `ib-ind-oil-gas-energy` — Applied
- **Status:** Applied
- **Plain-English Summary:** Enforced Consolidated financial statement priority (`~₹1.86L Cr` OCF instead of Standalone `~₹1.31L Cr`), calibrated `5.50%` India terminal growth anchor, and tuned steady-state energy maintenance CapEx to `1.25× D&A` (`~37.5%` of Unlevered OCF by Year 5). DCF Fair Value converged from `₹1,365.89` → **`₹1,304.79`** (dead-center inside the `₹1,200–₹1,350` benchmark band), with Blume Beta `1.02` and DDM `N/A — Reinvests for Growth`.
- **Cross-Industry Regression Drift:** `0.00%` across all other 21 industries.

### [NTPC] `ib-ind-power-utilities` — Applied
- **Status:** Applied
- **Plain-English Summary:** Regulated CERC power utilities invest ~90% of Investing Cash Flow into physical Regulated Asset Base (RAB) expansion (`70:30` debt-funded). Tapering CapEx too aggressively toward `36%` at a low regulated WACC (`9.9%`) initially overstated Terminal Value (`₹1,050.25`, `2.96x` CMP). Isolated patch in `ib-ind-power-utilities` (`investingToCapexFactor: 0.90`, steady-state CapEx `58%–64%` of OCF, regulated growth capped at `9.0%`) brought NTPC cleanly to **`₹663.14`** (`1.87x` CMP).
- **Cross-Industry Regression Drift:** `0.00%` across all other 21 industries.

### [INDIGO] `ib-ind-logistics-aviation` — Applied
- **Status:** Applied
- **Plain-English Summary:** Under Ind AS 116, airline operating lease rent is removed from Operating Cash Flow into Financing, making raw OCF look artificially high relative to cash CapEx (`₹10,316.36`, `2.36x` CMP). Isolated patch in `ib-ind-logistics-aviation` modeled recurring fleet lease-replacement reinvestment (`1.35× D&A`, steady-state `46%–58%` of reported OCF) plus `+60 bps` fuel/FX cyclicality spread, normalizing IndiGo to **`₹7,014.41`** (`1.60x` CMP).
- **Cross-Industry Regression Drift:** `0.00%` across all other 21 industries.

### [ULTRACEMCO] `ib-ind-cement-building` — Applied
- **Status:** Applied
- **Plain-English Summary:** Mature brownfield cement kilns require lower post-expansion maintenance CapEx (`1.05× D&A`, `~22%–28%` of Unlevered OCF) than generic heavy industrials. Isolated patch in `ib-ind-cement-building` refined maintenance CapEx and Year 1–5 operating-leverage fade, lifting UltraTech from `₹5,042.14` (`0.44x` CMP) → **`₹5,679.03`** (`0.50x` CMP).
- **Cross-Industry Regression Drift:** `0.00%` across all other 21 industries.

### [EICHERMOT] `ib-ind-automobiles` — Applied
- **Status:** Applied
- **Plain-English Summary:** Enforced Single Source of Truth for Debt between Step 1 WACC and Step 3 Equity Bridge (`₹515 Cr` Core Financial Borrowings renders exact 1-decimal weights `E 99.8% / D 0.2%` and numeric After-Tax Debt rather than `100% / 0%` and `N/A`).
- **Cross-Industry Regression Drift:** `0.00%` across all other 21 industries.
