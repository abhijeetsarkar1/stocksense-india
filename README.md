# StockSense India

Build "StockSense Invest", a long-term stock research app for Indian equities. Use your default stack.
No login, no database, no external APIs yet. Use local sample data; save watchlist and last ticker in
localStorage. Clean light theme, mobile friendly.

Stocks: RELIANCE, TCS, HDFCBANK, INFY, TMPV (searching TATAMOTORS opens TMPV).
All data is SYNTHETIC: show a "SAMPLE DATA" pill, a source badge and date on each section, and never
present values as real. Fictional news and fictional brokers ("Sample Broker A") only.
Keep data access in one file so a live API can replace it later.

Search bar, then 3 tabs:
1. Financial Health: metric cards for P/E, forward P/E, PEG, EV/EBITDA, P/B, dividend yield, ROE, ROCE,
OPM, net margin, 3Y/5Y revenue and profit CAGR, cash flow/EBITDA, debt/equity, interest coverage,
promoter %, pledge %, FII/DII trend. For HDFCBANK replace EV/EBITDA, ROCE, OPM, cash flow/EBITDA,
debt/equity and interest coverage with ROA, NIM, gross NPA, net NPA and capital adequacy.
Each card compares with sector median and own 5-year median: green if better, red if worse, grey if
within 5%, with an arrow. Pledge above 5% is always red.
Hover/tap tooltip explains each metric using the stock's number, e.g. "At a P/E of 15.4x you pay ₹15.40
for every ₹1 of annual profit", plus a one-line rule of thumb.
Below: Pros and Cons lists and a verdict (Quality at Fair Value / Strong Business but Expensive /
Value Trap Warning / Mixed). Calculate it in code and show the scoring rules.
2. Peers: sortable table against 3 peers (market cap, price, P/E, PEG, ROE, ROCE, D/E, 3Y growth, OPM;
bank metrics for banks), best value highlighted, and a rule-based verdict sentence.
3. News and Calls: company news with Bullish/Neutral/Bearish pills, a sector/macro/policy panel, and a
broker table (rating, target, upside %, date, warning if older than 30 days).

Footer: "Educational tool. Not investment advice." No placeholder text or dead buttons.

---

## P&L Forecasting Methodology

StockSense Invest includes a deterministic, in-house **3-to-5-Year Profit & Loss Forecasting Engine** (`forecastProfitAndLoss` in `src/lib/analysis.ts`) built on standard corporate finance valuation principles taught in premier B-schools (IIMs / ISB / NMIMS). All forecasts are generated deterministically from audited historical financials and same-industry peer medians—never scraped from third-party analyst websites.

### Core Frameworks Used

1. **Top-Down Blended Growth with Competitive Mean Reversion (Revenue):**
   - Year 0 (`FY0`) is anchored on the company's latest completed annual Revenue.
   - Company Historical Growth ($g_{\text{company}}$) uses the 3-year Revenue CAGR (or trailing YoY growth when shorter history exists), winsorized to `[-10%, +35%]` so single-year spikes or turnaround outliers do not distort multi-year projections.
   - Industry Benchmark Growth ($g_{\text{industry}}$) is derived from the active sector's peer median 3-year sales growth (bounded to `[4%, 22%]`, defaulting to `10.5%` India nominal GDP benchmark if unavailable).
   - **Year-1 Balanced Growth** weights company momentum more heavily ($70\% \, g_{\text{company}} + 30\% \, g_{\text{industry}}$, gently cross-checked against TTM momentum when TTM exceeds `FY0`), then linearly **mean-reverts** across years $t = 1 \dots N$ toward the sustainable industry benchmark rate ($g_{\text{terminal}}$ bounded to `[6%, 15%]`).
2. **Percent-of-Sales Pro Forma Modeling (Operating Costs & Below-EBITDA Line Items):**
   - Operating Expenses are **not** grown at a flat rate independent of sales; instead, Operating Profit Margin (`OPM %` = $\text{EBITDA} / \text{Revenue}$) converges smoothly from `FY0` toward the sector median margin (70% company base + 30% sector median in Balanced mode), and $\text{Expenses}_t = \text{Revenue}_t - \text{EBITDA}_t$.
   - **Depreciation & Amortization (D&A)** is modeled as a stable `% of Revenue` using the company's 3-year historical D&A-to-Sales ratio (or a sector-specific norm fallback when historical D&A is unavailable).
3. **Bank / NBFC NII-Based Adaptation (`stock.isBank === true`):**
   - Because banks and NBFCs do not operate on manufacturing COGS/EBITDA, the engine adapts the top line to **Net Interest Income (`NII` = Revenue − Interest Expended)**, scaling Interest Expended with the funding base (with modest ±50 bps NIM spread sensitivity across scenarios), deducting Operating Expenses & Provisions to arrive at **Financing Profit**, and adding Other Income less D&A to arrive at **EBT**.

### Line-by-Line Cascade Equations

#### Non-Bank Corporates
- $\text{Revenue}_t = \text{Revenue}_{t-1} \times \left(1 + \frac{g_t}{100}\right)$
- $\text{EBITDA}_t = \text{Revenue}_t \times \frac{\text{Projected OPM}_t}{100}$
- $\text{Operating Expenses}_t = \text{Revenue}_t - \text{EBITDA}_t$
- $\text{D\&A}_t = \text{Revenue}_t \times \frac{\text{D\&A \% of Sales}}{100}$
- $\text{EBIT}_t = \text{EBITDA}_t - \text{D\&A}_t$
- $\text{Interest}_t = \text{Interest}_{\text{FY0}}$ *(held anchored to latest debt burden)*
- $\text{EBT}_t = \text{EBIT}_t + \text{Other Income}_{\text{3Y median}} - \text{Interest}_t$
- $\text{Tax}_t = \begin{cases} \text{EBT}_t \times \frac{\text{Effective Tax Rate}}{100} & \text{if } \text{EBT}_t > 0 \\ 0 & \text{if } \text{EBT}_t \le 0 \end{cases}$
- $\text{PAT}_t = \text{EBT}_t - \text{Tax}_t$
- $\text{Net Profit Margin \%}_t = \frac{\text{PAT}_t}{\text{Revenue}_t} \times 100$
- $\text{EPS}_t = \frac{\text{PAT}_t}{\text{Implied Diluted Shares}_{\text{FY0}}}$

#### Banks & NBFCs
- $\text{NII}_t = \text{Revenue}_t - \text{Interest Expended}_t$
- $\text{Financing Profit}_t = \text{Revenue}_t \times \frac{\text{Projected Financing Margin}_t}{100}$
- $\text{Operating Expenses \& Provisions}_t = \text{NII}_t - \text{Financing Profit}_t$
- $\text{EBT}_t = \text{Financing Profit}_t + \text{Other Income}_{\text{3Y median}} - \text{D\&A}_t$
- $\text{PAT}_t$ and $\text{Net Profit Margin \%}_t$ follow the same positive-EBT tax and margin cascade above.

### Scenario Driver Spreads (Pessimistic / Balanced / Optimistic)

Switching scenarios adjusts **explicit driver inputs in basis points** and recalculates the entire P&L cascade deterministically (never hardcoding rupee outputs):

| Scenario | Persona Mapping | Revenue Growth Driver Spread | Operating Margin (`OPM %`) Spread | Financial Rationale |
| :--- | :--- | :---: | :---: | :--- |
| **Pessimistic (Bear Case)** | `prudent` | **`-350 bps`** (`-3.50%`) | **`-175 bps`** (`-1.75%`) | Stress-tests macro/demand slowdown and input-cost margin compression. |
| **Balanced (Base Case)** | `balanced` | **`0 bps`** (Baseline) | **`0 bps`** (Baseline) | 70/30 company-to-sector Year-1 blend fading toward sector median with steady OPM convergence. |
| **Optimistic (Bull Case)** | `aggressive` | **`+300 bps`** (`+3.00%`) | **`+125 bps`** (`+1.25%`) | Models market-share gains and modest operating leverage expansion toward top-quartile peers. |

*(Terminal growth in Year N receives 65% of the scenario revenue spread so long-run competitive mean reversion remains realistic.)*

### Core Financial Assumptions & Modeling Limitations

- **Indian Corporate Tax Rate Benchmark:** Positive EBT is taxed at the blended trailing effective tax rate (bounded between `20%` and `30%`) and India's statutory corporate rate under **Section 115BAA (~25.17%**: 22% base + 10% surcharge + 4% health & education cess). Loss-making years ($\text{EBT}_t \le 0$) incur `0%` tax.
- **Anchored Interest Expense (Non-Banks):** Annual interest expense is held flat at the company's latest `FY0` debt burden rather than scaling linearly with revenue growth.
- **Stable D&A-to-Sales Ratio:** Capital intensity (`D&A / Revenue`) is anchored to the trailing 3-year historical average (or sector norm when historical D&A is absent).
- **Organic Standalone Operations:** Projections assume **no unannounced M&A, equity dilution/buybacks, major debt restructuring, regulatory tariff shocks, or extraordinary one-off items** during the 3-to-5-year forecast window. Forecasted columns end with capital **`E`** (e.g., `Mar 2027E`) and are strictly illustrative estimates—not company guidance or investment advice.

---

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5ba0a7a7-dbb1-4bcf-b178-33d0fbd92bfb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
