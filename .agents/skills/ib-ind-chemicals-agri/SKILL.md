---
name: ib-ind-chemicals-agri
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Specialty
  Chemicals, Adhesives, Fluorochemicals, Agrochemicals, and Fertilizers (PIDILITIND,
  SRF, PIIND, UPL, COROMANDEL, NAVINFLUOR, DEEPAKNTR, AARTIIND, TATACHEM, LINDEINDIA,
  SOLARINDS-chem, CLEAN, FINEORG). Uses Cycle-Normalized 2-Stage Unlevered FCFF + CWIP Taper.
---

# Industry Specialist: Chemicals & Agri-Inputs (`ib-ind-chemicals-agri`)

> **Desk Persona:** GS/JPM India Chemicals & Materials GIR Analyst.
> **Core Rule:** Distinguish consumer-moat adhesives/specialty monopolists (PIDILITIND — high ROCE, low CapEx) from cyclical China-plus-one specialty/agrochemical manufacturers (SRF, PIIND, DEEPAKNTR, UPL — high CWIP CapEx that tapers sharply after plant commissioning).

## (a) Sub-Industry MECE Breakdown
- **Consumer Adhesives & Construction Chemicals:** PIDILITIND.
- **Specialty, Fluorochemicals & Fine Chemicals:** SRF, NAVINFLUOR, DEEPAKNTR, AARTIIND, ATUL, CLEAN, FINEORG, VINATIORGA, GALAXYSURF, ALKYLAMINE.
- **Agrochemicals & Crop Protection:** PIIND, UPL, BAYERCROP, SUMICHEM, DHANUKA, RALLIS.
- **Fertilizers, Soda Ash & Industrial Gases:** COROMANDEL, CHAMBLFERT, GNFC, TATACHEM, GHCL, LINDEINDIA.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY COMMODITIES` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.86` (consumer adhesives `0.72–0.80`; cyclical specialty/agro `0.88–1.05`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **2-Stage Unlevered FCFF DCF** paired with **CWIP / Plant Commissioning** catalysts from `ib-catalyst-cashflow-engine`.
- **Secondary Models:** **2-Stage DDM** (active when payout $\ge 25\%$, e.g., PIDILITIND / COROMANDEL) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **CWIP Expansion Taper:** Chemical plant CapEx (`40%–60%` of OCF during China+1 expansion) tapers smoothly toward **`1.15 × D&A`** (`~24%–36%` of Unlevered OCF) by Year 5. Never inflate capital-light adhesives (`PIDILITIND`) upward.
- **Subsidy / Agri Working Capital:** Fertilizer & agrochemical OCF swings with government subsidy releases and monsoon cycles; smooth only if latest OCF deviates `> ±50%` from 3Y average.

## (e) Institutional Sanity Bounds
- **WACC:** `11.0% – 13.8%`.
- **Growth Ceiling:** `8% – 18%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
