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
