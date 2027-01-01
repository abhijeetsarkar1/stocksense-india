---
name: ib-valuation-router
description: >
  Master MECE 22-Industry Investment Banking Valuation Router for StockSense India
  (NSE/BSE equities), covering all 12 NSE Macro-Sectors, 22 Sectors, 59 Industries,
  and 197 Basic Industries. Mandatory entry point whenever loading, auditing, or
  modifying the Financial Health / Valuation tab, src/lib/valuation/**, or Ask Lakshmi
  valuation explanations. Enforces Step 0 Data Hygiene and routes to exact ib-ind-*
  specialist skills and ib-catalyst-cashflow-engine.
---

# Master IB Valuation Router (`ib-valuation-router`)

> **Desk Persona:** Global Investment Research (GIR) Equity Analyst & Investment Banking Associate (Goldman Sachs / J.P. Morgan Mumbai Desk).
> **Operating Ethos:** Line-item accuracy or nothing. Reconcile bottom-up from primary Ind AS filings, tie every balance sheet bridge to the rupee, reject hand-waving, and never let an unverified or mixed-basis number enter a valuation model.
> **Canonical Authorities:** Brealey, Myers, Allen & Edmans (*Principles of Corporate Finance*, 14th Ed.) and Aswath Damodaran (*Investment Valuation* & India Country Risk Benchmarks).

---

## CRITICAL PRECEDENCE RULE

Where legacy code, generic heuristics, or fallback ratios conflict with this router or the routed `ib-ind-<slug>/SKILL.md` specialist skill, **the skill files take strict precedence**. Preserve existing UI themes, interactive sliders, open-access layout (never add Pro/Premium paywalls), and core discounting algebra, while enforcing every data-hygiene and industry-specific modeling rule below.

---

## Step 0 — Mandatory Data Hygiene Gate (Run Before Every Model)

No DCF, Excess Return, Appraisal Value, SOTP, or DDM may run until every input clears all 7 institutional hygiene checks in `sanitizeValuationInputs()`:

1. **Consolidated Financial Statements Priority (Strict Same-Basis Integrity):**
   - Always prioritize **Consolidated** Income Statement (P&L), Balance Sheet, and Cash Flow Statement over Standalone whenever a company has subsidiaries (unless consolidated filings genuinely do not exist).
   - Actively inspect upstream HTML (e.g., Screener.in `"View Consolidated"` link) and upgrade from Standalone to Consolidated automatically.
   - **Never mix reporting bases:** P&L (`EBITDA`, `EBIT`, `D&A`, `Interest`, `Tax %`), Balance Sheet (`Core Financial Borrowings`, `Cash & Liquid Investments`), and Cash Flow (`OCF`, `CapEx`) MUST come from the **exact same** reporting basis. Never subtract Consolidated Debt from a valuation driven by Standalone or estimated Cash Flows.
2. **₹ Crores Monetary Normalization:**
   - Normalize every flow and stock metric (`Market Cap`, `Sales`, `EBITDA`, `EBIT`, `D&A`, `Interest`, `OCF`, `CapEx`, `Borrowings`, `Cash`) strictly to **₹ Crores** (`1 Cr = 10^7 INR`). Guard against raw INR rupee feeds (`> 1e9`).
3. **Bonus / Split-Adjusted Diluted Share Count Reconciliation:**
   - Primary diluted share anchor: $\text{Diluted Shares (Cr)} = \frac{\text{Market Cap (₹ Cr)}}{\text{CMP (₹)}}$.
   - Cross-check against P&L implied shares ($\frac{\text{Latest Net Profit}}{\text{Latest EPS}}$). Trust live `Market Cap ÷ CMP` as the bonus/split-adjusted count so unadjusted historical EPS rows never distort per-share fair value.
4. **Ind AS 116 Lease, Non-Debt Liabilities & Interest Tax-Shield Normalization:**
   - On Indian consolidated Balance Sheets (Ind AS 116), `Borrowings` often bundles Right-of-Use (ROU) lease liabilities, deferred spectrum payables, and operational financial obligations alongside core debt.
   - Cross-check `Interest ÷ Reported Borrowings`: when implied debt cost falls `< 7.2%` on material debt (`> ₹500 Cr`), isolate **Core Interest-Bearing Financial Borrowings** (`Interest ÷ 8.0%`, floored at `72%` of reported borrowings, adjusted per industry specialist rules for Retail/Aviation/Telecom lease intensity).
   - **Unlevered Cash Flow Reconciliation (Ind AS 7 vs. GAAP):**
     - Under **Ind AS 7**, Finance Costs are added back inside Operating Cash Flow and paid under Financing; adjust out only the interest tax shield ($-\text{Interest} \times t$) when `OCF > 1.05 × (NOPAT + D&A)`.
     - Under **post-interest OCF** (`OCF <= 1.05 × (NOPAT + D&A)`), add back after-tax interest ($+\text{Interest} \times (1 - t)$). Never discount post-interest OCF at WACC.
5. **Single Source of Truth for Debt (Step 1 WACC ↔ Step 3 Equity Bridge):**
   - The exact same `Core Financial Borrowings` ($D$) used to compute Market-Value WACC weights ($E / (E+D)$, $D / (E+D)$, using $E = \text{Market Cap}$, never book equity) MUST be subtracted in Step 3's Enterprise-to-Equity bridge.
   - Display `After-Tax Debt: N/A` and `E 100% / D 0%` **ONLY** when `Core Financial Borrowings === 0` (or for Financial Services where equity discounting applies). Whenever `Core Financial Borrowings > 0` (even small debt like Eicher Motors' `₹515 Cr` vs. `₹2.32L Cr` market cap), display exact 1-decimal weights (`E 99.8% / D 0.2%`) and numeric $k_d(1 - t)$.
6. **CapEx & D&A Line-Item Hygiene:**
   - Normalize CapEx strictly as a positive outflow magnitude (`Math.abs`). Check explicit `Fixed Assets Purchased / CapEx` rows first, then `OCF − FCF`, then `Math.abs(Investing Cash Flow) × industryCapexFactor`.
   - Prefer explicit P&L `Depreciation`; if missing, derive $\text{D\&A} = \text{EBITDA} - \text{EBIT} = \text{Operating Profit} - (\text{PBT} + \text{Interest} - \text{Other Income})$.
7. **Effective Tax Rate Clamp & Default Terminal Growth Anchor:**
   - Clamp any positive reported `Tax %` (or `1 − PAT/PBT`) strictly to **$t \in [15\%, 35\%]$** (default `25.17%` Section 115BAA when missing/non-positive).
   - Default India long-run nominal GDP terminal growth anchor: **$g_{\text{terminal}} = 5.50\%$** (slider range `3.0%–6.0%`, always strictly $\le \text{Discount Rate} - 1.5\%$).

---

## Deterministic MECE Lookup Matrix (12 Macro-Sectors · 22 Sectors · 59 Industries · 197 Basic Industries)

Route EVERY listed NSE/BSE company deterministically via `resolveIndustryStrategy(sector, industry, basicIndustry, stock)` in priority order:

### Override Tier 0 (Structural Financial Distress / Pre-Profit Guardrail)
- **Condition:** Negative latest Net Profit AND negative Operating Profit (or negative/near-zero 3Y OCF with no positive PAT path) outside pre-scale consumer-internet leaders with positive contribution margin (`ib-ind-consumer-internet`), OR explicit distressed/turnaround tag.
- **Route →** [`ib-ind-microcap-turnaround`](../ib-ind-microcap-turnaround/SKILL.md)

### MECE 22-Industry Routing Table

| # | Slug | NSE Macro-Sector(s) | Mapped NSE Sectors / Industries / Basic Industries (MECE Coverage of 59 Industries & 197 Basic Industries) | Primary Model | Benchmark Index |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `ib-ind-banking` | Financial Services | Private Sector Banks, Public Sector Banks, Small Finance Banks, Payment Banks, Regional Rural / Foreign Banks | Excess Return / Equity CF ($r_e$) | `NIFTY BANK` |
| 2 | `ib-ind-nbfc-fintech` | Financial Services | NBFCs, Housing Finance (HFC), Microfinance, Stock Exchanges, Depositories, AMCs, Broking, Wealth Mgmt, Credit Rating, Fintech Lending/Payments | Excess Return / FCFE ($r_e$) | `NIFTY FIN SERVICE` |
| 3 | `ib-ind-insurance` | Financial Services | Life Insurance, General Insurance, Health Insurance, Reinsurance | Appraisal Value (EV + VNB) / Equity CF | `NIFTY FIN SERVICE` |
| 4 | `ib-ind-it-services` | Information Technology | IT Consulting & Software, IT-Enabled Services (BPO/KPO), ER&D, SaaS / Enterprise Products, Digital Transformation | 2-Stage FCFF + PVGO | `NIFTY IT` |
| 5 | `ib-ind-consumer-internet` | Consumer Discretionary / IT | Quick Commerce, Food Delivery, E-Commerce Marketplaces, Online Travel (OTA), Matrimony, Classifieds, EdTech, Gaming Platforms | 2-Stage FCFF (Margin Ramp) + PVGO | `NIFTY INDIA DIGITAL` |
| 6 | `ib-ind-automobiles` | Consumer Discretionary | Passenger Cars, 2/3-Wheelers, Commercial Vehicles, Tractors, EV OEMs, Auto Components/Ancillaries, Tyres, Forgings, Castings | 2-Stage FCFF (Cycle-Normalized) | `NIFTY AUTO` |
| 7 | `ib-ind-capital-goods-defense` | Industrials | Aerospace & Defense, Railways & Wagons, Heavy Electrical Equipment, Switchgears, Transformers, Turbines, Industrial Machinery, Cables, Bearings, Compressors | 2-Stage FCFF (Orderbook-Anchored) | `NIFTY INDIA DEFENCE` |
| 8 | `ib-ind-infra-epc` | Industrials / Services | Civil Construction, EPC Turnkey, Highways & Toll Roads (HAM/BOT), Ports & Port Services, Airports, Urban Metro Infra | 2-Stage FCFF / SOTP (EPC + BOT) | `NIFTY INFRA` |
| 9 | `ib-ind-real-estate` | Realty / Consumer Disc. | Residential & Commercial Developers, Township Builders, REITs, Hotels, Resorts & Hospitality | NAV / Pre-Sales FCFF | `NIFTY REALTY` |
| 10 | `ib-ind-fmcg-staples` | Fast Moving Consumer Goods | Packaged Foods, Personal Care, Household Products, Beverages, Tea/Coffee, Edible Oil, Dairy, Tobacco & Cigarettes | 2-Stage FCFF + 2-Stage DDM | `NIFTY FMCG` |
| 11 | `ib-ind-consumer-discretionary` | Consumer Discretionary | Gems & Jewellery, Apparel & Footwear Retail, QSR / Restaurants, Paints, Consumer Durables, White Goods, EMS / Contract Electronics, Luggage | 2-Stage FCFF (Ind AS 116 Adj.) + PVGO | `NIFTY CONSUMPTION` |
| 12 | `ib-ind-pharma-healthcare` | Healthcare | Formulations/Generics, APIs, CDMO/CRAMS, Specialty/Biosimilars, Hospitals, Diagnostics, Medical Devices, Pharmacy Retail | 2-Stage FCFF + Pipeline Catalyst | `NIFTY PHARMA` |
| 13 | `ib-ind-chemicals-agri` | Commodities | Specialty Chemicals, Fluorochemicals, Adhesives, Agrochemicals, Pesticides, Fertilizers, Soda Ash, Chlor-Alkali, Industrial Gases | 2-Stage FCFF (Cycle-Normalized) | `NIFTY COMMODITIES` |
| 14 | `ib-ind-metals-mining` | Commodities | Integrated Steel, Sponge Iron, Zinc, Aluminum, Copper, Precious Metals, Iron Ore, Coal Mining, Industrial Minerals | Mid-Cycle FCFF + 2-Stage DDM | `NIFTY METAL` |
| 15 | `ib-ind-oil-gas-energy` | Energy | Oil Refining & Marketing (O2C), Upstream E&P, Gas Transmission, City Gas Distribution (CGD), LNG Terminals, Lubricants, Petrochemicals | 2-Stage FCFF / SOTP + DDM | `NIFTY OIL & GAS` |
| 16 | `ib-ind-power-utilities` | Utilities | Thermal Power Generation, Hydro, Solar/Wind Renewables, Power Transmission Grids, Power Distribution, Power Trading | Regulated FCFF + 2-Stage DDM | `NIFTY ENERGY` |
| 17 | `ib-ind-telecom-media` | Telecommunication / Media | Mobile Telecom Operators, Fiber/Tower Infra, Broadband, TV Broadcasting, Multiplexes, Film Production, Print & Digital Media | 2-Stage FCFF (Spectrum/Lease Adj.) | `NIFTY MEDIA` / `NIFTY INFRA` |
| 18 | `ib-ind-cement-building` | Commodities / Consumer Disc. | Grey & White Cement, Ready-Mix Concrete, Plastic Pipes & Fittings, Ceramic Tiles, Sanitaryware, Plywood/Laminates, Glass | 2-Stage FCFF + EV/Tonne Sanity | `NIFTY COMMODITIES` |
| 19 | `ib-ind-logistics-aviation` | Services | Passenger & Cargo Airlines, Shipping, Container Rail, 3PL Road Logistics, Express Parcel, Cold Chain, Warehousing | 2-Stage FCFF (Lease-Adjusted) | `NIFTY INFRA` |
| 20 | `ib-ind-textiles-paper` | Consumer Disc. / Commodities | Cotton/Synthetic Yarn, Home Textiles, Apparel Exports, Technical Textiles, Paper & Paper Products, Corrugated & Flexible Packaging | 2-Stage FCFF (WC-Normalized) | `NIFTY COMMODITIES` |
| 21 | `ib-ind-diversified-conglomerates` | Diversified / Financial Services | Multi-Business Conglomerates & Holding Companies (with 3+ distinct listed/unlisted operating verticals where SOTP holding-company discount applies) | SOTP-Adjusted FCFF (HoldCo Discount) | `NIFTY 50` |
| 22 | `ib-ind-microcap-turnaround` | All (Distressed / Pre-Profit) | Loss-Making, Pre-Profit, High-Leverage Turnaround, Restructuring, or Deep-Cyclical Negative-Earnings Issuers | Conservative Normalized FCFF / Liquidation Floor | `NIFTY SMALLCAP 250` |

---

## Mandatory Post-Routing Pipeline

1. **Execute Industry Specialist Strategy:** Load the matched `.agents/skills/ib-ind-<slug>/SKILL.md` rules via `src/lib/valuation/industries/<slug>.ts`.
2. **Apply Forward Cash Catalysts:** Pass the base 5-year projection and fetched company news/corporate announcements through [`ib-catalyst-cashflow-engine`](../ib-catalyst-cashflow-engine/SKILL.md) (`applyNewsCatalysts()`).
3. **Verify DDM Guardrail & PVGO:**
   - Only run 2-Stage DDM when trailing payout ratio $\ge 25\%$; display `N/A — Reinvests for Growth` when `< 25%`, and `N/A — Company retains 100% of earnings for reinvestment (see DCF & PVGO)` when yield is `0%`.
   - Compute PVGO decomposition: $\text{No-Growth Value} = E_1 / r_e$, $\text{PVGO} = P_0 - (E_1 / r_e)$.
4. **Audit & Self-Improve via Isolated Eval Loop:** Whenever `npm run eval:valuation` logs an anomaly in `IMPROVEMENT_LOG.md`, hand off exclusively to [`valuation-self-improver`](../valuation-self-improver/SKILL.md).
