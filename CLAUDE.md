# StockSense India — Claude & Agent Governance

Follow all rules in `AGENTS.md` (including Lovable constraints on `supabase/migrations/`, generated files, and secrets).

## Mandatory Valuation Skill Routing

Whenever loading, auditing, or modifying the **Financial Health / Valuation tab**, `src/lib/valuation.ts`, `src/lib/valuation/**`, valuation data loaders in `src/lib/stock-data.ts`, `src/components/stock/valuation-panel.tsx`, or Ask Lakshmi valuation explanations:

1. **Always read `.agents/skills/ib-valuation-router/SKILL.md` first.**
2. Route the company deterministically via the 22-Industry MECE Lookup Matrix to its exact specialist skill in `.agents/skills/ib-ind-<slug>/SKILL.md`.
3. Apply quantified near-term cash-flow catalysts using `.agents/skills/ib-catalyst-cashflow-engine/SKILL.md`.
4. When diagnosing or fixing valuation anomalies surfaced by `npm run eval:valuation` (`scripts/valuation-evals/run-eval.ts`) in `IMPROVEMENT_LOG.md`, strictly follow the blast-radius isolation protocol in `.agents/skills/valuation-self-improver/SKILL.md`.

## Product Guardrails

- Keep all stock data access centralized in `src/lib/stock-data.ts`.
- Keep all UI features, valuation breakdowns, sliders, and themes open and unlocked (never introduce Premium/Pro paywalls or gating logic).
- Maintain `0` TypeScript errors (`npx tsc --noEmit`) and clean production builds (`npm run build`).
