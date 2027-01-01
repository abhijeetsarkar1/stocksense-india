---
name: ib-ind-textiles-paper
description: >
  Goldman Sachs / J.P. Morgan GIR Industry Specialist Skill for Indian Textiles, Apparel
  Exports, Technical Textiles, Paper, and Packaging (KPRMILL, TRIDENT, WELSPUNLIV,
  GOKEX, VTL/Vardhman, ARVIND, RAYMOND, GARFIBRES, JKPAPER, TNPL, WSTCSTPAPR,
  UFLEX, EPLL, MOLDTKPAC). Uses Working-Capital-Normalized 2-Stage Unlevered FCFF.
---

# Industry Specialist: Textiles, Apparel Exports & Paper/Packaging (`ib-ind-textiles-paper`)

> **Desk Persona:** GS/JPM India Export Manufacturing & Packaging GIR Analyst.
> **Core Rule:** Integrated garment exporters (KPRMILL, WELSPUNLIV, GOKEX) and paper/packaging leaders (JKPAPER, EPLL) are working-capital cyclical (seasonal cotton/pulp procurement). Anchor on consolidated cash conversion and taper mill-modernization CapEx cleanly toward `1.15 × D&A`.

## (a) Sub-Industry MECE Breakdown
- **Integrated Textiles, Yarn & Apparel Exports:** KPRMILL, VTL (Vardhman), GOKEX, WELSPUNLIV, TRIDENT, ARVIND, RAYMOND, SPAL, KITEX.
- **Technical Textiles & Industrial Fabrics:** GARFIBRES, SRF-tech, NTFIL.
- **Paper, Board & Flexible/Rigid Packaging:** JKPAPER, WSTCSTPAPR, TNPL, ANDHRAPAP, UFLEX, EPLL, MOLDTKPAC, HUHTAMAKI, TCPLPACK.

## (b) Exact NSE Sectoral Benchmark Index & Beta Prior
- **NSE Sectoral Benchmark:** `NIFTY COMMODITIES` / `NIFTY MIDCAP 150` (fallback `^NSEI`).
- **Unlevered Asset Beta Prior ($\beta_A$):** `0.88` (integrated exporters `0.82–0.92`; cyclical yarn/paper `0.90–1.05`).

## (c) Primary & Secondary Valuation Models
- **Primary Model:** **Working-Capital-Normalized 2-Stage Unlevered FCFF DCF** discounted at **WACC**.
- **Secondary Models:** **2-Stage DDM** (when payout $\ge 25\%$) and **PVGO**.

## (d) Industry-Specific CapEx & Working Capital Rules
- **Cotton / Pulp Working Capital:** Smooth OCF only when seasonal inventory build creates a `> ±45%` single-year swing vs. 3-year average.
- **Mill / Packaging Line CapEx Taper:** Capacity expansion bursts (`38%–55%` of OCF) taper smoothly to **`1.15 × D&A`** (`~25%–35%` of Unlevered OCF) by Year 5.

## (e) Institutional Sanity Bounds
- **WACC:** `11.0% – 13.8%`.
- **Growth Ceiling:** `7% – 16%` Year-1 compounding fading toward `5.50%` terminal growth.
- **Fair Value vs. CMP Guardrail:** Flag anomaly if DCF fair value deviates outside `0.45x – 2.00x` CMP.
