/**
 * Forward Cash Catalyst Engine (`.agents/skills/ib-catalyst-cashflow-engine/SKILL.md`).
 *
 * Extracts strictly quantified or formally announced near-term cash-flow and
 * balance-sheet catalysts from company news, BSE/NSE corporate announcements,
 * and quarterly concall highlights, applying them cleanly to Year 1–3 projections
 * and Step 3 Net Debt with anti-hallucination guardrails.
 */
import type { NewsItem } from "../stock-data";
import type {
  AppliedCatalyst,
  CatalystAdjustmentResult,
  DcfProjectionYear,
  IndustryStrategy,
} from "./types";

const RUMOR_RE = /\b(may\s+consider|eyes|reportedly|sources\s+say|rumour|rumor|speculat|target\s+price|brokerage\s+sees)\b/i;

function extractAmountInCrores(text: string): number | null {
  // Match ₹12,500 crore / Rs 4,500 cr / INR 1,200 crore
  const inrCr = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(?:lakh\s*)?(?:cr(?:ore)?s?)\b/i);
  if (inrCr?.[1]) {
    const raw = Number(inrCr[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) {
      return /lakh\s*cr/i.test(inrCr[0]) ? raw * 100000 : raw;
    }
  }
  // Match $500 million / USD 1.2 billion -> convert to ₹ Crores at ₹84/USD
  const usdBn = text.match(/(?:\$|usd\s*)([\d,]+(?:\.\d+)?)\s*(?:bn|billion)\b/i);
  if (usdBn?.[1]) {
    const raw = Number(usdBn[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) return Math.round(raw * 8400);
  }
  const usdMn = text.match(/(?:\$|usd\s*)([\d,]+(?:\.\d+)?)\s*(?:mn|m|million)\b/i);
  if (usdMn?.[1]) {
    const raw = Number(usdMn[1].replace(/,/g, ""));
    if (Number.isFinite(raw) && raw > 0) return Math.round(raw * 8.4);
  }
  return null;
}

export function applyNewsCatalysts(
  baseProjection: DcfProjectionYear[],
  newsItems: NewsItem[] | undefined,
  context: {
    ttmSalesCr: number | null;
    effectiveTaxRate: number;
    discountRate: number;
    totalDebtCr: number;
    strategy: IndustryStrategy;
  },
): CatalystAdjustmentResult {
  if (!baseProjection.length || !newsItems?.length) {
    return {
      adjustedProjections: baseProjection,
      netDebtDeltaCr: 0,
      catalysts: [],
    };
  }

  const projections = baseProjection.map((p) => ({ ...p }));
  const catalysts: AppliedCatalyst[] = [];
  let netDebtDeltaCr = 0;

  const r = Math.max(context.discountRate, 0.05);
  const t = context.effectiveTaxRate;
  const salesCr = context.ttmSalesCr && context.ttmSalesCr > 0 ? context.ttmSalesCr : null;
  const incEbitMargin = context.strategy.incrementalEbitMargin;

  // Track which catalyst categories have already fired (at most 1 per category to avoid double-counting)
  const seenKinds = new Set<string>();

  for (const item of newsItems.slice(0, 10)) {
    const text = `${item.headline} ${item.summary ?? ""}`;
    if (RUMOR_RE.test(text)) continue;

    // 1. Large Order Wins / Deal TCV (>= 10% of TTM Revenue)
    if (
      !seenKinds.has("order-win") &&
      /\b(order\s*win|bags?\s+order|wins?\s+order|contract\s+worth|deal\s+tcv|tcv\s+of|loa\s+worth|procurement\s+contract|secured\s+order)\b/i.test(
        text,
      )
    ) {
      const orderCr = extractAmountInCrores(text);
      if (orderCr && salesCr && orderCr / salesCr >= 0.1) {
        seenKinds.add("order-win");
        const weights = [0.3, 0.4, 0.3];
        let totalFcffDelta = 0;
        for (let i = 0; i < Math.min(3, projections.length); i++) {
          const yr = projections[i]!;
          const rawDelta = orderCr * weights[i]! * incEbitMargin * (1 - t);
          const cappedDelta = Math.min(rawDelta, yr.fcfCr * 0.12);
          yr.fcfCr = Math.round(yr.fcfCr + cappedDelta);
          yr.ocfCr = Math.round(yr.ocfCr + cappedDelta);
          yr.pvCr = Math.round(yr.fcfCr / Math.pow(1 + r, yr.yearIndex));
          totalFcffDelta += cappedDelta;
        }
        catalysts.push({
          kind: "order-win",
          headline: item.headline,
          fcffDeltaCr: Math.round(totalFcffDelta),
          netDebtDeltaCr: 0,
          rationale: `Quantified order/TCV (~₹${Math.round(orderCr).toLocaleString("en-IN")} Cr, ≥10% of TTM sales) distributed across Y1–Y3 at ${(incEbitMargin * 100).toFixed(0)}% incremental EBIT margin after tax.`,
        });
        continue;
      }
    }

    // 2. CWIP / Plant Commissioning & Capacity Ramp-Up
    if (
      !seenKinds.has("cwip-commissioning") &&
      !context.strategy.useEquityDiscounting &&
      /\b(commissioned|commences?\s+commercial\s+production|plant\s+commissioned|capacity\s+commissioned|new\s+unit\s+commissioned|gigafactory.*live|cwip\s+capitalis)\b/i.test(
        text,
      )
    ) {
      seenKinds.add("cwip-commissioning");
      const ocfBumps = [0.025, 0.035, 0.02];
      const capexReliefs = [0.0, 0.08, 0.08];
      let totalFcffDelta = 0;
      for (let i = 0; i < Math.min(3, projections.length); i++) {
        const yr = projections[i]!;
        const ocfAdd = yr.ocfCr * ocfBumps[i]!;
        const capexDrop = yr.capexCr * capexReliefs[i]!;
        const delta = Math.min(ocfAdd + capexDrop, yr.fcfCr * 0.1);
        yr.ocfCr = Math.round(yr.ocfCr + ocfAdd);
        yr.capexCr = Math.max(0, Math.round(yr.capexCr - capexDrop));
        yr.fcfCr = Math.round(yr.fcfCr + delta);
        yr.pvCr = Math.round(yr.fcfCr / Math.pow(1 + r, yr.yearIndex));
        totalFcffDelta += delta;
      }
      catalysts.push({
        kind: "cwip-commissioning",
        headline: item.headline,
        fcffDeltaCr: Math.round(totalFcffDelta),
        netDebtDeltaCr: 0,
        rationale: "CWIP commissioning steps up Y1–Y2 asset utilization while accelerating expansion CapEx taper.",
      });
      continue;
    }

    // 3. Pricing / Tariff / Regulatory Catalysts (positive & negative)
    if (
      !seenKinds.has("pricing-regulatory") &&
      /\b(tariff\s+hike|arpu\s+hike|usfda\s+(?:final\s+)?approval|usfda\s+eir|anti[- ]dumping\s+duty|price\s+hike|usfda\s+oai|import\s+alert|regulatory\s+ban)\b/i.test(
        text,
      )
    ) {
      seenKinds.add("pricing-regulatory");
      const isNegative = /\b(oai|import\s+alert|ban|penalty|cut)\b/i.test(text);
      const marginShift = isNegative ? -0.015 : 0.012;
      let totalFcffDelta = 0;
      for (let i = 0; i < Math.min(3, projections.length); i++) {
        const yr = projections[i]!;
        const rawDelta = yr.ocfCr * marginShift * (1 - t);
        const cappedDelta = Math.max(-yr.fcfCr * 0.08, Math.min(yr.fcfCr * 0.08, rawDelta));
        yr.fcfCr = Math.max(1, Math.round(yr.fcfCr + cappedDelta));
        yr.pvCr = Math.round(yr.fcfCr / Math.pow(1 + r, yr.yearIndex));
        totalFcffDelta += cappedDelta;
      }
      catalysts.push({
        kind: "pricing-regulatory",
        headline: item.headline,
        fcffDeltaCr: Math.round(totalFcffDelta),
        netDebtDeltaCr: 0,
        rationale: isNegative
          ? "Adverse regulatory/USFDA action modeled as a conservative near-term Y1–Y3 margin headwind."
          : "Announced tariff/pricing or USFDA approval modeled as incremental Y1–Y3 after-tax margin expansion.",
      });
      continue;
    }

    // 4. Post-Balance-Sheet Deleveraging / Equity Raises
    if (
      !seenKinds.has("deleveraging-equity") &&
      !context.strategy.useEquityDiscounting &&
      /\b(qip\s+(?:completed|raised|closes?)|debt\s+(?:repaid|prepaid|reduced|repayment)|deleverag|stake\s+sale\s+(?:completed|proceeds)|divestment\s+proceeds)\b/i.test(
        text,
      )
    ) {
      const amountCr = extractAmountInCrores(text);
      if (amountCr && amountCr > 0) {
        seenKinds.add("deleveraging-equity");
        const maxAllowed = context.totalDebtCr > 0 ? Math.max(context.totalDebtCr * 0.4, 500) : 5000;
        const appliedReduction = Math.round(Math.min(amountCr, maxAllowed));
        netDebtDeltaCr -= appliedReduction;
        catalysts.push({
          kind: "deleveraging-equity",
          headline: item.headline,
          fcffDeltaCr: 0,
          netDebtDeltaCr: -appliedReduction,
          rationale: `Post-balance-sheet deleveraging / equity raise reduces Step 3 Net Debt by ₹${appliedReduction.toLocaleString("en-IN")} Cr.`,
        });
      }
    }
  }

  // Enforce strict cumulative catalyst EV guardrail: [-12%, +15%] of pre-catalyst explicit PV
  const basePvSum = baseProjection.reduce((s, p) => s + p.pvCr, 0);
  const newPvSum = projections.reduce((s, p) => s + p.pvCr, 0);
  if (basePvSum > 0 && catalysts.length > 0) {
    const ratio = newPvSum / basePvSum;
    if (ratio > 1.15 || ratio < 0.88) {
      const targetRatio = ratio > 1.15 ? 1.15 : 0.88;
      const scale = targetRatio / ratio;
      for (const yr of projections) {
        yr.fcfCr = Math.max(1, Math.round(yr.fcfCr * scale));
        yr.pvCr = Math.max(1, Math.round(yr.pvCr * scale));
      }
    }
  }

  return {
    adjustedProjections: projections,
    netDebtDeltaCr,
    catalysts,
  };
}
