/**
 * Deterministic MECE 22-Industry Strategy Router
 * (`.agents/skills/ib-valuation-router/SKILL.md`).
 *
 * Maps all 12 NSE Macro-Sectors, 22 Sectors, 59 Industries, and 197 Basic Industries
 * cleanly to one of 22 isolated IndustryStrategy modules in `src/lib/valuation/industries/`.
 */
import type { IndustrySlug, IndustryStrategy } from "../types";
import { automobilesStrategy } from "./automobiles";
import { bankingStrategy } from "./banking";
import { capitalGoodsDefenseStrategy } from "./capital-goods-defense";
import { cementBuildingStrategy } from "./cement-building";
import { chemicalsAgriStrategy } from "./chemicals-agri";
import { consumerDiscretionaryStrategy } from "./consumer-discretionary";
import { consumerInternetStrategy } from "./consumer-internet";
import { diversifiedConglomeratesStrategy } from "./diversified-conglomerates";
import { fmcgStaplesStrategy } from "./fmcg-staples";
import { infraEpcStrategy } from "./infra-epc";
import { insuranceStrategy } from "./insurance";
import { itServicesStrategy } from "./it-services";
import { logisticsAviationStrategy } from "./logistics-aviation";
import { metalsMiningStrategy } from "./metals-mining";
import { microcapTurnaroundStrategy } from "./microcap-turnaround";
import { nbfcFintechStrategy } from "./nbfc-fintech";
import { oilGasEnergyStrategy } from "./oil-gas-energy";
import { pharmaHealthcareStrategy } from "./pharma-healthcare";
import { powerUtilitiesStrategy } from "./power-utilities";
import { realEstateStrategy } from "./real-estate";
import { telecomMediaStrategy } from "./telecom-media";
import { textilesPaperStrategy } from "./textiles-paper";

export const INDUSTRY_STRATEGIES: Record<IndustrySlug, IndustryStrategy> = {
  "ib-ind-banking": bankingStrategy,
  "ib-ind-nbfc-fintech": nbfcFintechStrategy,
  "ib-ind-insurance": insuranceStrategy,
  "ib-ind-it-services": itServicesStrategy,
  "ib-ind-consumer-internet": consumerInternetStrategy,
  "ib-ind-automobiles": automobilesStrategy,
  "ib-ind-capital-goods-defense": capitalGoodsDefenseStrategy,
  "ib-ind-infra-epc": infraEpcStrategy,
  "ib-ind-real-estate": realEstateStrategy,
  "ib-ind-fmcg-staples": fmcgStaplesStrategy,
  "ib-ind-consumer-discretionary": consumerDiscretionaryStrategy,
  "ib-ind-pharma-healthcare": pharmaHealthcareStrategy,
  "ib-ind-chemicals-agri": chemicalsAgriStrategy,
  "ib-ind-metals-mining": metalsMiningStrategy,
  "ib-ind-oil-gas-energy": oilGasEnergyStrategy,
  "ib-ind-power-utilities": powerUtilitiesStrategy,
  "ib-ind-telecom-media": telecomMediaStrategy,
  "ib-ind-cement-building": cementBuildingStrategy,
  "ib-ind-logistics-aviation": logisticsAviationStrategy,
  "ib-ind-textiles-paper": textilesPaperStrategy,
  "ib-ind-diversified-conglomerates": diversifiedConglomeratesStrategy,
  "ib-ind-microcap-turnaround": microcapTurnaroundStrategy,
};

export const ALL_INDUSTRY_SLUGS = Object.keys(INDUSTRY_STRATEGIES) as IndustrySlug[];

/**
 * Exact NSE ticker overrides for canonical multi-vertical, insurance, fintech-turnaround,
 * or consumer-internet companies where generic upstream sector strings can be ambiguous.
 */
const TICKER_INDUSTRY_OVERRIDES: Record<string, IndustrySlug> = {
  // Banking
  HDFCBANK: "ib-ind-banking",
  ICICIBANK: "ib-ind-banking",
  SBIN: "ib-ind-banking",
  KOTAKBANK: "ib-ind-banking",
  AXISBANK: "ib-ind-banking",
  INDUSINDBK: "ib-ind-banking",
  BANKBARODA: "ib-ind-banking",
  PNB: "ib-ind-banking",
  AUBANK: "ib-ind-banking",
  // NBFC & Capital Markets
  BAJFINANCE: "ib-ind-nbfc-fintech",
  CHOLAFIN: "ib-ind-nbfc-fintech",
  SHRIRAMFIN: "ib-ind-nbfc-fintech",
  JIOFIN: "ib-ind-nbfc-fintech",
  PFC: "ib-ind-nbfc-fintech",
  RECLTD: "ib-ind-nbfc-fintech",
  IRFC: "ib-ind-nbfc-fintech",
  MUTHOOTFIN: "ib-ind-nbfc-fintech",
  BSE: "ib-ind-nbfc-fintech",
  CDSL: "ib-ind-nbfc-fintech",
  MCX: "ib-ind-nbfc-fintech",
  IEX: "ib-ind-nbfc-fintech",
  HDFCAMC: "ib-ind-nbfc-fintech",
  // Insurance
  SBILIFE: "ib-ind-insurance",
  HDFCLIFE: "ib-ind-insurance",
  ICICIPRULI: "ib-ind-insurance",
  ICICIGI: "ib-ind-insurance",
  LICI: "ib-ind-insurance",
  STARHEALTH: "ib-ind-insurance",
  GICRE: "ib-ind-insurance",
  // IT Services
  TCS: "ib-ind-it-services",
  INFY: "ib-ind-it-services",
  HCLTECH: "ib-ind-it-services",
  WIPRO: "ib-ind-it-services",
  TECHM: "ib-ind-it-services",
  LTIM: "ib-ind-it-services",
  PERSISTENT: "ib-ind-it-services",
  KPITTECH: "ib-ind-it-services",
  // Consumer Internet
  ETERNAL: "ib-ind-consumer-internet",
  ZOMATO: "ib-ind-consumer-internet",
  SWIGGY: "ib-ind-consumer-internet",
  NYKAA: "ib-ind-consumer-internet",
  NAUKRI: "ib-ind-consumer-internet",
  INDIAMART: "ib-ind-consumer-internet",
  POLICYBZR: "ib-ind-consumer-internet",
  // Automobiles
  EICHERMOT: "ib-ind-automobiles",
  MARUTI: "ib-ind-automobiles",
  TATAMOTORS: "ib-ind-automobiles",
  "M&M": "ib-ind-automobiles",
  "BAJAJ-AUTO": "ib-ind-automobiles",
  TVSMOTOR: "ib-ind-automobiles",
  HEROMOTOCO: "ib-ind-automobiles",
  MOTHERSON: "ib-ind-automobiles",
  BHARATFORG: "ib-ind-automobiles",
  MRF: "ib-ind-automobiles",
  // Capital Goods & Defense
  HAL: "ib-ind-capital-goods-defense",
  BEL: "ib-ind-capital-goods-defense",
  MAZDOCK: "ib-ind-capital-goods-defense",
  SIEMENS: "ib-ind-capital-goods-defense",
  ABB: "ib-ind-capital-goods-defense",
  CUMMINSIND: "ib-ind-capital-goods-defense",
  CGPOWER: "ib-ind-capital-goods-defense",
  POLYCAB: "ib-ind-capital-goods-defense",
  BHEL: "ib-ind-capital-goods-defense",
  // Infra & EPC
  LT: "ib-ind-infra-epc",
  ADANIPORTS: "ib-ind-infra-epc",
  GMRAIRPORT: "ib-ind-infra-epc",
  IRB: "ib-ind-infra-epc",
  // Real Estate & Hospitality
  DLF: "ib-ind-real-estate",
  GODREJPROP: "ib-ind-real-estate",
  MACROTECH: "ib-ind-real-estate",
  OBEROIRLTY: "ib-ind-real-estate",
  PRESTIGE: "ib-ind-real-estate",
  PHOENIXLTD: "ib-ind-real-estate",
  INDHOTEL: "ib-ind-real-estate",
  // FMCG Staples
  ITC: "ib-ind-fmcg-staples",
  HINDUNILVR: "ib-ind-fmcg-staples",
  NESTLEIND: "ib-ind-fmcg-staples",
  BRITANNIA: "ib-ind-fmcg-staples",
  TATACONSUM: "ib-ind-fmcg-staples",
  DABUR: "ib-ind-fmcg-staples",
  MARICO: "ib-ind-fmcg-staples",
  GODREJCP: "ib-ind-fmcg-staples",
  VBL: "ib-ind-fmcg-staples",
  COLPAL: "ib-ind-fmcg-staples",
  // Consumer Discretionary
  TITAN: "ib-ind-consumer-discretionary",
  TRENT: "ib-ind-consumer-discretionary",
  DMART: "ib-ind-consumer-discretionary",
  ASIANPAINT: "ib-ind-consumer-discretionary",
  JUBLFOOD: "ib-ind-consumer-discretionary",
  HAVELLS: "ib-ind-consumer-discretionary",
  DIXON: "ib-ind-consumer-discretionary",
  KALYANKJIL: "ib-ind-consumer-discretionary",
  // Pharma & Healthcare
  SUNPHARMA: "ib-ind-pharma-healthcare",
  CIPLA: "ib-ind-pharma-healthcare",
  DRREDDY: "ib-ind-pharma-healthcare",
  DIVISLAB: "ib-ind-pharma-healthcare",
  APOLLOHOSP: "ib-ind-pharma-healthcare",
  MAXHEALTH: "ib-ind-pharma-healthcare",
  LALPATHLAB: "ib-ind-pharma-healthcare",
  // Chemicals & Agri
  PIDILITIND: "ib-ind-chemicals-agri",
  SRF: "ib-ind-chemicals-agri",
  PIIND: "ib-ind-chemicals-agri",
  UPL: "ib-ind-chemicals-agri",
  COROMANDEL: "ib-ind-chemicals-agri",
  DEEPAKNTR: "ib-ind-chemicals-agri",
  // Metals & Mining
  HINDZINC: "ib-ind-metals-mining",
  TATASTEEL: "ib-ind-metals-mining",
  JSWSTEEL: "ib-ind-metals-mining",
  HINDALCO: "ib-ind-metals-mining",
  VEDL: "ib-ind-metals-mining",
  COALINDIA: "ib-ind-metals-mining",
  NMDC: "ib-ind-metals-mining",
  NATIONALUM: "ib-ind-metals-mining",
  HINDCOPPER: "ib-ind-metals-mining",
  // Oil, Gas & Integrated Energy
  RELIANCE: "ib-ind-oil-gas-energy",
  ONGC: "ib-ind-oil-gas-energy",
  IOC: "ib-ind-oil-gas-energy",
  BPCL: "ib-ind-oil-gas-energy",
  HINDPETRO: "ib-ind-oil-gas-energy",
  GAIL: "ib-ind-oil-gas-energy",
  PETRONET: "ib-ind-oil-gas-energy",
  IGL: "ib-ind-oil-gas-energy",
  // Power & Utilities
  NTPC: "ib-ind-power-utilities",
  POWERGRID: "ib-ind-power-utilities",
  TATAPOWER: "ib-ind-power-utilities",
  ADANIPOWER: "ib-ind-power-utilities",
  ADANIGREEN: "ib-ind-power-utilities",
  JSWENERGY: "ib-ind-power-utilities",
  NHPC: "ib-ind-power-utilities",
  // Telecom & Media
  BHARTIARTL: "ib-ind-telecom-media",
  INDUSTOWER: "ib-ind-telecom-media",
  TATACOMM: "ib-ind-telecom-media",
  SUNTV: "ib-ind-telecom-media",
  PVRINOX: "ib-ind-telecom-media",
  // Cement & Building Materials
  ULTRACEMCO: "ib-ind-cement-building",
  AMBUJACEM: "ib-ind-cement-building",
  SHREECEM: "ib-ind-cement-building",
  ACC: "ib-ind-cement-building",
  DALBHARAT: "ib-ind-cement-building",
  SUPREMEIND: "ib-ind-cement-building",
  ASTRAL: "ib-ind-cement-building",
  KAJARIACER: "ib-ind-cement-building",
  // Logistics & Aviation
  INDIGO: "ib-ind-logistics-aviation",
  CONCOR: "ib-ind-logistics-aviation",
  DELHIVERY: "ib-ind-logistics-aviation",
  BLUEDART: "ib-ind-logistics-aviation",
  GESHIP: "ib-ind-logistics-aviation",
  IRCTC: "ib-ind-logistics-aviation",
  // Textiles & Paper
  KPRMILL: "ib-ind-textiles-paper",
  TRIDENT: "ib-ind-textiles-paper",
  WELSPUNLIV: "ib-ind-textiles-paper",
  GOKEX: "ib-ind-textiles-paper",
  JKPAPER: "ib-ind-textiles-paper",
  UFLEX: "ib-ind-textiles-paper",
  // Diversified Conglomerates & HoldCos
  BAJAJFINSV: "ib-ind-diversified-conglomerates",
  BAJAJHLDNG: "ib-ind-diversified-conglomerates",
  ADANIENT: "ib-ind-diversified-conglomerates",
  GRASIM: "ib-ind-diversified-conglomerates",
  TATAINVEST: "ib-ind-diversified-conglomerates",
  GODREJIND: "ib-ind-diversified-conglomerates",
  // Pre-Profit / Turnaround / Special Situations
  PAYTM: "ib-ind-microcap-turnaround",
  IDEA: "ib-ind-microcap-turnaround",
};

const MECE_RULES: { slug: IndustrySlug; pattern: RegExp }[] = [
  { slug: "ib-ind-insurance", pattern: /\b(?:insur\w*|reinsur\w*|life\s+insur\w*|general\s+insur\w*|health\s+insur\w*)\b/i },
  { slug: "ib-ind-diversified-conglomerates", pattern: /\b(?:holding\s+compan\w*|holdco|diversified\s+conglomerate\w*|financial\s+conglomerate\w*)\b/i },
  { slug: "ib-ind-banking", pattern: /\b(?:bank\w*|private\s+sector\s+bank\w*|public\s+sector\s+bank\w*|small\s+finance\s+bank\w*)\b/i },
  { slug: "ib-ind-nbfc-fintech", pattern: /\b(?:nbfc\w*|housing\s+finance|hfc\w*|microfinance|stock\s+exchange\w*|depositor\w*|asset\s+management|amc\w*|brok(?:ing|er\w*)|wealth\s+management|financial\s+services|credit\s+rating\w*|fintech\w*)\b/i },
  { slug: "ib-ind-consumer-internet", pattern: /\b(?:quick\s+commerce|food\s+deliver\w*|food\s+tech|e-?commerce|online\s+platform\w*|internet\s+retail|classified\w*|matrimony|online\s+travel|ota|digital\s+platform\w*)\b/i },
  { slug: "ib-ind-it-services", pattern: /\b(?:it\s+services|software|it\s+consulting|bpo|kpo|er&d|saas|information\s+technology|computers?\s*-\s*software)\b/i },
  { slug: "ib-ind-automobiles", pattern: /\b(?:auto\w*|two[\s-]*wheeler\w*|passenger\s+car\w*|commercial\s+vehicle\w*|tractor\w*|tyre\w*|tire\w*|forging\w*|motor\w*)\b/i },
  { slug: "ib-ind-capital-goods-defense", pattern: /\b(?:defen[cs]e|aerospace|railway\w*|wagon\w*|heavy\s+electrical\w*|switchgear\w*|transformer\w*|turbine\w*|industrial\s+machinery|capital\s+goods|bearing\w*|compressor\w*|cable\w*)\b/i },
  { slug: "ib-ind-infra-epc", pattern: /\b(?:epc|civil\s+construction|highway\w*|toll\s+road\w*|port\w*|airport\w*|infrastructure|engineering\s*-\s*construction)\b/i },
  { slug: "ib-ind-real-estate", pattern: /\b(?:real\s+estate|realty|reit\w*|residential\s+developer\w*|commercial\s+developer\w*|hotel\w*|resort\w*|hospitality)\b/i },
  { slug: "ib-ind-fmcg-staples", pattern: /\b(?:fmcg|consumer\s+staple\w*|consumer\s+defensive|packaged\s+food\w*|personal\s+care|household\s+product\w*|beverage\w*|tobacco|cigarette\w*|dairy|edible\s+oil\w*|tea|coffee)\b/i },
  { slug: "ib-ind-consumer-discretionary", pattern: /\b(?:jewel\w*|gems|apparel\s+retail|footwear|qsr|restaurant\w*|paint\w*|consumer\s+durable\w*|white\s+good\w*|ems|electronics\s+manufacturing|retail\w*|luggage|consumer\s+discretionary|consumer\s+cyclical)\b/i },
  { slug: "ib-ind-pharma-healthcare", pattern: /\b(?:pharma\w*|healthcare|health\s+care|hospital\w*|diagnostic\w*|biotech\w*|api\w*|cdmo|crams|biosimilar\w*|medical\s+device\w*)\b/i },
  { slug: "ib-ind-chemicals-agri", pattern: /\b(?:chemical\w*|adhesive\w*|agrochem\w*|pesticide\w*|fertilizer\w*|fluorochem\w*|soda\s+ash|industrial\s+gas\w*|specialty\s+chem\w*)\b/i },
  { slug: "ib-ind-metals-mining", pattern: /\b(?:metal\w*|mining|steel|zinc|alumin\w*|copper|iron\s+ore|coal|sponge\s+iron|ferro\w*|non[\s-]*ferrous)\b/i },
  { slug: "ib-ind-oil-gas-energy", pattern: /\b(?:oil|gas|refin\w*|petrochem\w*|o2c|upstream|city\s+gas|cgd|lng|lubricant\w*|energy\s*&\s*conglomerate\w*)\b/i },
  { slug: "ib-ind-power-utilities", pattern: /\b(?:power|utilit\w*|renewable\w*|solar|wind|transmission\s+grid\w*|hydro|electricity)\b/i },
  { slug: "ib-ind-telecom-media", pattern: /\b(?:telecom\w*|wireless|tower\s+infra\w*|broadband|media|broadcasting|multiplex\w*|entertainment|film\w*|music)\b/i },
  { slug: "ib-ind-cement-building", pattern: /\b(?:cement\w*|building\s+material\w*|plastic\s+pipe\w*|pvc\s+pipe\w*|ceramic\s+tile\w*|sanitaryware|plywood|laminate\w*|glass)\b/i },
  { slug: "ib-ind-logistics-aviation", pattern: /\b(?:airline\w*|aviation|shipping|logistics|freight|container\s+rail|courier\w*|express\s+parcel|warehousing|cold\s+chain|transport\w*)\b/i },
  { slug: "ib-ind-textiles-paper", pattern: /\b(?:textile\w*|garment\w*|yarn\w*|apparel\s+export\w*|paper\w*|packaging|corrugated|flexible\s+packaging)\b/i },
];

/**
 * Deterministically maps any NSE/BSE company into one of the 22 MECE Industry Specialist Strategies.
 * Priority:
 *  1. Exact NSE ticker override (canonical multi-vertical / insurance / turnaround precision)
 *  2. Tier 0 Structural Distress / Pre-Profit override (negative PAT + negative/missing OpProfit)
 *  3. MECE regex lookup across basicIndustry -> industry -> sector
 *  4. Conservative Industrial/Diversified fallback
 */
export function resolveIndustryStrategy(
  sector: string | undefined,
  industry?: string | undefined,
  basicIndustry?: string | undefined,
  context?: {
    ticker?: string | undefined;
    isBank?: boolean | undefined;
    latestNetProfitCr?: number | null | undefined;
    latestOpProfitCr?: number | null | undefined;
  },
): IndustryStrategy {
  const tickerKey = context?.ticker?.trim().toUpperCase();
  if (tickerKey && TICKER_INDUSTRY_OVERRIDES[tickerKey]) {
    return INDUSTRY_STRATEGIES[TICKER_INDUSTRY_OVERRIDES[tickerKey]!];
  }

  const combined = `${basicIndustry ?? ""} ${industry ?? ""} ${sector ?? ""}`.trim();

  // Tier 0 Distress / Pre-Profit override (except Consumer Internet leaders which carry their own margin-ramp strategy)
  const isConsumerInternet = /\b(quick\s+commerce|food\s+deliver|e-?commerce|internet\s+retail|digital\s+platform)\b/i.test(
    combined,
  );
  if (
    !isConsumerInternet &&
    typeof context?.latestNetProfitCr === "number" &&
    context.latestNetProfitCr < 0 &&
    typeof context?.latestOpProfitCr === "number" &&
    context.latestOpProfitCr <= 0
  ) {
    return INDUSTRY_STRATEGIES["ib-ind-microcap-turnaround"];
  }

  if (context?.isBank) {
    if (/\b(insur|reinsur)\b/i.test(combined)) return INDUSTRY_STRATEGIES["ib-ind-insurance"];
    if (/\b(nbfc|hfc|housing|microfinance|finserv|holding)\b/i.test(combined)) {
      return INDUSTRY_STRATEGIES["ib-ind-nbfc-fintech"];
    }
    return INDUSTRY_STRATEGIES["ib-ind-banking"];
  }

  for (const rule of MECE_RULES) {
    if (rule.pattern.test(combined)) {
      return INDUSTRY_STRATEGIES[rule.slug];
    }
  }

  // Fallback for unclassified mid/small caps
  return INDUSTRY_STRATEGIES["ib-ind-capital-goods-defense"];
}
