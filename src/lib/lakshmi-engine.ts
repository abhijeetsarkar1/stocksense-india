/**
 * Screen-aware context serialization, zero-jargon multilingual wealth-manager engine,
 * investor discovery & suitability advisor, cross-ticker comparison, and market discovery
 * helpers for "Ask Lakshmi".
 *
 * Pure functions built directly on METRICS, assessMetric, computeVerdict,
 * forecastProfitAndLoss, and peerVerdict from analysis.ts.
 */
import {
  METRICS,
  assessMetric,
  buildProsCons,
  computeVerdict,
  forecastProfitAndLoss,
  metricsFor,
  peerVerdict,
  summarizeBrokerCalls,
  type Grade,
  type InvestorPersona,
  type Tone,
} from "./analysis";
import { getLakshmiLanguage, type LakshmiLanguageCode } from "./lakshmi-languages";
import type { MetricKey, StockBundle } from "./stock-data";
import { computeIntrinsicValuation, type ValuationSummary } from "./valuation";

export interface LakshmiMetricContext {
  key: MetricKey;
  label: string;
  fullName: string;
  formula: string;
  value: number;
  formattedValue: string;
  sectorMedian: number;
  formattedSectorMedian: string;
  fiveYearMedian: number;
  formattedFiveYearMedian: string;
  status: Tone;
  grade: Grade;
  explanation: string;
  ruleOfThumb: string;
  personaRationale: string;
}

export interface LakshmiForecastScenarioSummary {
  salesCagr5Y: number;
  profitCagr5Y: number | null;
  targetOpmPct: number;
  targetNetMarginPct: number;
}

export interface LakshmiChartTrendSummary {
  oneYearReturnPct: number | null;
  vs200DayAvgPct: number | null;
  trendLabel: "uptrend" | "sideways" | "pullback";
}

export type LakshmiScopeMode = "stock-only" | "all-stocks";

export interface LakshmiScopeMismatch {
  targetMode: LakshmiScopeMode;
  originalQuestion: string;
}

export interface ActiveStockMeta {
  ticker: string;
  companyName: string;
  aliases?: string[] | undefined;
}

export interface LakshmiStockContext {
  ticker: string;
  companyName: string;
  aliases?: string[] | undefined;
  sector: string;
  industry?: string | undefined;
  isBank: boolean;
  price: number;
  marketCapCr: number;
  asOf: string;
  persona: InvestorPersona;
  verdictLabel: string;
  verdictReason: string;
  qualityScore: number;
  qualityMax: number;
  valuationScore: number;
  valuationMax: number;
  metrics: LakshmiMetricContext[];
  pros: string[];
  cons: string[];
  peerSummary: string;
  peerNames: string[];
  topHeadlines: string[];
  brokerStance: string;
  brokerAvgTarget?: number | undefined;
  upcomingQuarterNote?: string | undefined;
  chartTrend?: LakshmiChartTrendSummary | undefined;
  forecastScenarios?:
    | {
        pessimistic: LakshmiForecastScenarioSummary;
        balanced: LakshmiForecastScenarioSummary;
        optimistic: LakshmiForecastScenarioSummary;
      }
    | undefined;
  valuation?: ValuationSummary | undefined;
}

export type RiskBucketId = "safe" | "moderate" | "aggressive";

export interface LakshmiTopFundHolder {
  name: string;
  pctHeld?: number | undefined;
  reportDate?: string | undefined;
}

export interface LakshmiInstitutionalOwnership {
  institutionsPctHeld?: number | undefined;
  insidersPctHeld?: number | undefined;
  topFunds: LakshmiTopFundHolder[];
  topInstitutions: LakshmiTopFundHolder[];
  aumDisclosureNote: string;
  isLive: boolean;
}

export interface LakshmiGttPlan {
  entryZoneLow: number;
  entryZoneHigh: number;
  target12To18MLow: number;
  target12To18MHigh: number;
  trailingStopPctMin: number;
  trailingStopPctMax: number;
  initialGttTriggerPrice: number;
  stepUpRule: string;
  whyNotTightStopNote: string;
}

export interface LakshmiBasketStock {
  ticker: string;
  name: string;
  sector: string;
  bucket: RiskBucketId;
  price: number;
  marketCapCr: number;
  allocationInr: number;
  bucketWeightPct: number;
  portfolioWeightPct: number;
  verdictLabel: string;
  growthDrivers: string;
  pros: [string, string];
  cons: [string, string];
  ownership: LakshmiInstitutionalOwnership;
  gttPlan: LakshmiGttPlan;
}

export interface LakshmiTraceStep {
  id: string;
  label: string;
  detail: string;
  status: "done" | "fallback" | "running";
  durationMs?: number | undefined;
}

export interface AdvisorRiskSplit {
  aggressivePct: number;
  moderatePct: number;
  safePct: number;
  autoComputedBucket?: RiskBucketId | undefined;
}

export interface AdvisorProfile {
  deployableAmountInr?: number | undefined;
  portfolioSharePct?: number | undefined;
  riskSplit?: AdvisorRiskSplit | undefined;
  horizonYears?: string | undefined;
  targetReturnRange?: string | undefined;
  drawdownTolerancePct?: number | undefined;
}

export type DiscoveryCardKind = "capital" | "risk-split" | "horizon-return";

export interface LakshmiDiscoveryOption {
  key: "A" | "B" | "C" | "D";
  label: string;
  sublabel?: string | undefined;
  replyText: string;
  profilePatch?: Partial<AdvisorProfile> | undefined;
  focusCustom?: boolean | undefined;
}

export interface LakshmiDiscoveryCard {
  kind: DiscoveryCardKind;
  stepNumber: number;
  totalSteps: number;
  question: string;
  helperText?: string | undefined;
  options: LakshmiDiscoveryOption[];
}

export interface LakshmiPortfolioBasket {
  totalInvestmentInr: number;
  portfolioSharePct?: number | undefined;
  horizonLabel: string;
  drawdownTolerancePct?: number | undefined;
  sourceLabel: string;
  researchTrace?: LakshmiTraceStep[] | undefined;
  buckets: {
    id: RiskBucketId;
    budgetInr: number;
    weightPct: number;
    stocks: LakshmiBasketStock[];
  }[];
}

export interface InvestorGoalProfile {
  horizon?: "short" | "medium" | "long" | undefined;
  horizonLabel?: string | undefined;
  targetReturnPct?: number | undefined;
  goalStyle?: "steady" | "balanced" | "aggressive" | undefined;
  riskComfort?: "low" | "moderate" | "high" | undefined;
  totalAmountInr?: number | undefined;
  portfolioSharePct?: number | undefined;
  drawdownTolerancePct?: number | undefined;
  bucketSplit?: { safe: number; moderate: number; aggressive: number } | undefined;
}

export interface LakshmiStarterChip {
  id: string;
  question: string;
  tone: "bad" | "good" | "info";
}

export interface LakshmiRecommendedStock {
  ticker: string;
  name: string;
  sector: string;
  price: number;
  marketCapCr: number;
  verdictLabel: string;
  plainPro: string;
  plainRisk: string;
}

export interface LakshmiStructuredReply {
  answer: string;
  quickReplies?: string[] | undefined;
  discoveryCard?: LakshmiDiscoveryCard | undefined;
  recommendedStocks?: LakshmiRecommendedStock[] | undefined;
  portfolioBasket?: LakshmiPortfolioBasket | undefined;
  updatedProfile?: InvestorGoalProfile | undefined;
  updatedAdvisorProfile?: AdvisorProfile | undefined;
  researchTrace?: LakshmiTraceStep[] | undefined;
  scopeMismatch?: LakshmiScopeMismatch | undefined;
}

export interface DiscoveryIntent {
  wantsDiscovery: boolean;
  sectorHint?: string | undefined;
  styleHint?: "steady" | "growth" | "low-debt" | "dividend" | "value" | undefined;
  riskHint?: "low" | "moderate" | "high" | undefined;
}

/* -------------------------------------------------------------------------- */
/*  Zero-Jargon Plain-Language Metric Glossary (EN / HI / Hinglish)           */
/* -------------------------------------------------------------------------- */

interface PlainMetricTranslation {
  en: { nameAndMeaning: string; goodNote: string; badNote: string; neutralNote: string };
  hi: { nameAndMeaning: string; goodNote: string; badNote: string; neutralNote: string };
  "hi-Latn": { nameAndMeaning: string; goodNote: string; badNote: string; neutralNote: string };
}

const PLAIN_METRICS: Record<MetricKey, PlainMetricTranslation> = {
  pe: {
    en: {
      nameAndMeaning: "Price-to-Earnings — which shows how many rupees you pay today for every ₹1 of annual profit the company earns",
      goodNote: "the share price looks reasonable compared to its profit and peers",
      badNote: "the share price is on the expensive side relative to current profits",
      neutralNote: "the share price sits fairly close to its usual range",
    },
    hi: {
      nameAndMeaning: "कमाई के मुकाबले शेयर का भाव — यानी कंपनी के हर ₹1 सालाना मुनाफे के लिए आप आज कितने रुपये चुका रहे हैं",
      goodNote: "मुनाफे के हिसाब से शेयर का भाव अभी उचित लग रहा है",
      badNote: "अभी की कमाई के हिसाब से शेयर का भाव थोड़ा महंगा चल रहा है",
      neutralNote: "शेयर का भाव अपने सामान्य दायरे के आसपास है",
    },
    "hi-Latn": {
      nameAndMeaning: "Price-to-Earnings — yaani company ke har ₹1 saalana profit ke liye aap aaj kitne rupaye de rahe hain",
      goodNote: "profit ke hisaab se share price abhi reasonable lag raha hai",
      badNote: "abhi ki kamai ke mukable share price thoda mehnga chal raha hai",
      neutralNote: "share price apni normal range ke aas-paas hai",
    },
  },
  forwardPe: {
    en: {
      nameAndMeaning: "Expected Next-Year Price-to-Earnings — which compares today's share price against profits expected over the next 12 months",
      goodNote: "expected profit growth makes next year's price look fairer",
      badNote: "even after factoring in next year's expected profit, the price remains steep",
      neutralNote: "forward pricing is roughly in line with peers",
    },
    hi: {
      nameAndMeaning: "अगले साल की अनुमानित कमाई के मुकाबले भाव — यह देखता है कि आने वाले 12 महीनों के मुनाफे के हिसाब से आज का भाव कैसा है",
      goodNote: "अगले साल की संभावित कमाई के हिसाब से भाव बेहतर दिख रहा है",
      badNote: "अगले साल की कमाई जोड़ने के बाद भी भाव महंगा है",
      neutralNote: "आने वाले साल के हिसाब से भाव औसत के करीब है",
    },
    "hi-Latn": {
      nameAndMeaning: "Agle saal ki expected kamai ke mukable share price — jo batata hai ki next 12 months ke profit ke hisaab se aaj ka price kaisa hai",
      goodNote: "agle saal ke expected profit ke hisaab se price kaafi fair lag raha hai",
      badNote: "next year ki growth jodne ke baad bhi price kaafi high hai",
      neutralNote: "agle saal ke hisaab se pricing average ke kareeb hai",
    },
  },
  peg: {
    en: {
      nameAndMeaning: "Price-to-Earnings Growth — which checks whether the share price is fair compared to how fast the company's profits are growing",
      goodNote: "you are getting the company's profit growth at a sensible price",
      badNote: "you are paying a steep price relative to how fast profits are actually growing",
      neutralNote: "the price roughly matches the company's growth speed",
    },
    hi: {
      nameAndMeaning: "मुनाफे की रफ़्तार के मुकाबले शेयर की कीमत — यह देखता है कि कंपनी जितनी तेज़ी से मुनाफा बढ़ा रही है, उस हिसाब से भाव सही है या महंगा",
      goodNote: "कंपनी की ग्रोथ के मुकाबले शेयर की कीमत संतुलित है",
      badNote: "मुनाफा बढ़ने की रफ़्तार के मुकाबले अभी शेयर काफी महंगा पड़ रहा है",
      neutralNote: "ग्रोथ और कीमत में ठीक-ठाक संतुलन है",
    },
    "hi-Latn": {
      nameAndMeaning: "Price-to-Earnings Growth — jo check karta hai ki company jitni tezi se profit badha rahi hai, uske mukable share price fair hai ya mehnga",
      goodNote: "company ki profit growth ke hisaab se share price kaafi sensible hai",
      badNote: "profit badhne ki speed ke mukable aap abhi kaafi zyada price de rahe hain",
      neutralNote: "share price aur growth speed lagbhag balance mein hain",
    },
  },
  evEbitda: {
    en: {
      nameAndMeaning: "Total Business Value versus Operating Cash Profit — which compares what the whole business costs (including debt) against its yearly core operating earnings",
      goodNote: "the overall business valuation looks comfortable after accounting for debt",
      badNote: "the total business valuation looks rich compared to core operating profits",
      neutralNote: "business valuation is close to sector norms",
    },
    hi: {
      nameAndMeaning: "कर्ज़ सहित पूरी कंपनी की कीमत बनाम मुख्य कामकाज का मुनाफा — यह बताता है कि पूरी कंपनी कितने साल के मुख्य मुनाफे के बराबर कीमत पर मिल रही है",
      goodNote: "कर्ज़ जोड़ने के बाद भी कंपनी की कीमत संतुलित है",
      badNote: "मुख्य कामकाज की कमाई के मुकाबले कंपनी काफी महंगी है",
      neutralNote: "कंपनी का मूल्यांकन सेक्टर के औसत के करीब है",
    },
    "hi-Latn": {
      nameAndMeaning: "Poori company ki value (karz jodkar) versus core business profit — jo batata hai ki debt sahit business kitna mehnga ya sasta hai",
      goodNote: "debt milakar bhi business ki valuation comfortable lag rahi hai",
      badNote: "core operating profit ke mukable poori company ki price kaafi zyada hai",
      neutralNote: "business valuation sector average ke aas-paas hai",
    },
  },
  pb: {
    en: {
      nameAndMeaning: "Price-to-Book Value — which compares the share price against the company's net accounting assets (what belongs to shareholders after subtracting all liabilities)",
      goodNote: "the share price is modest relative to the company's net assets",
      badNote: "investors are paying a heavy premium over net asset value",
      neutralNote: "the price-to-assets level is close to peers",
    },
    hi: {
      nameAndMeaning: "शुद्ध संपत्ति के मुकाबले शेयर का भाव — यानी कंपनी की कुल संपत्ति में से कर्ज़ घटाने के बाद बचे हिस्से के मुकाबले आप कितना दे रहे हैं",
      goodNote: "कंपनी की शुद्ध संपत्ति के हिसाब से भाव उचित है",
      badNote: "शुद्ध संपत्ति के मुकाबले भाव काफी ऊँचा है",
      neutralNote: "संपत्ति के मुकाबले भाव औसत के करीब है",
    },
    "hi-Latn": {
      nameAndMeaning: "Price-to-Book Value — yaani company ke net assets (assets minus liabilities) ke mukable aap share ke liye kitna pay kar rahe hain",
      goodNote: "net assets ke hisaab se share price reasonable hai",
      badNote: "net asset value ke mukable price par kaafi bada premium lag raha hai",
      neutralNote: "assets ke hisaab se price peers ke barabar hi hai",
    },
  },
  divYield: {
    en: {
      nameAndMeaning: "Annual Cash Dividend Return — the regular yearly cash payout shareholders receive for every ₹100 invested",
      goodNote: "it offers a healthy regular cash payout while you hold the stock",
      badNote: "regular cash dividend payouts are very small, so returns depend mostly on share price growth",
      neutralNote: "the yearly cash dividend is modest and typical for its sector",
    },
    hi: {
      nameAndMeaning: "सालाना नकद लाभांश (डिविडेंड) — यानी हर ₹100 के निवेश पर कंपनी हर साल सीधे नकद कितना लौटाती है",
      goodNote: "यह कंपनी शेयर रखने पर अच्छा नियमित नकद लाभांश देती है",
      badNote: "नियमित नकद लाभांश बहुत कम है, इसलिए कमाई मुख्यतः शेयर का भाव बढ़ने पर निर्भर करेगी",
      neutralNote: "सालाना नकद लाभांश सामान्य स्तर पर है",
    },
    "hi-Latn": {
      nameAndMeaning: "Saalana cash dividend return — yaani har ₹100 lagane par company aapko har saal seedha cash kitna deti hai",
      goodNote: "is stock mein regular cash dividend achha milta hai",
      badNote: "cash dividend kaafi kam hai, toh return mainly share price badhne par depend karega",
      neutralNote: "yearly cash payout sector ke hisaab se normal hai",
    },
  },
  roe: {
    en: {
      nameAndMeaning: "Return on Shareholders' Money — how much yearly net profit the business creates from every ₹100 of owners' capital",
      goodNote: "management is generating strong profits from shareholders' money",
      badNote: "profit generated on shareholders' money is weaker than strong peers",
      neutralNote: "returns on shareholders' money are steady and around average",
    },
    hi: {
      nameAndMeaning: "शेयरधारकों के पैसे पर सालाना मुनाफा — यानी कंपनी मालिकों के हर ₹100 पर हर साल कितना शुद्ध लाभ कमा रही है",
      goodNote: "कंपनी शेयरधारकों के पैसे पर बहुत अच्छा मुनाफा बना रही है",
      badNote: "शेयरधारकों के पैसे पर मुनाफे की दर बाकी अच्छी कंपनियों से कमज़ोर है",
      neutralNote: "शेयरधारकों के पैसे पर रिटर्न औसत के आसपास है",
    },
    "hi-Latn": {
      nameAndMeaning: "Return on Equity — yaani shareholders ke lagaye har ₹100 par company har saal kitna net profit kama rahi hai",
      goodNote: "company shareholders ke paise par zabardast profit bana rahi hai",
      badNote: "shareholders ke paise par kamai thodi kamzor lag rahi hai",
      neutralNote: "shareholders ke paise par return average ke aas-paas hai",
    },
  },
  roce: {
    en: {
      nameAndMeaning: "Return on Total Business Capital — how efficiently the company turns every ₹100 of combined equity and borrowed money into operating profit",
      goodNote: "the company uses its overall capital very efficiently",
      badNote: "returns on total invested capital are low, meaning capital isn't working hard enough",
      neutralNote: "capital efficiency is steady and in line with peers",
    },
    hi: {
      nameAndMeaning: "कुल लगाई गई पूँजी पर कमाई — यानी कंपनी अपने पैसे और कर्ज़ दोनों को मिलाकर हर ₹100 पर कितना कामकाजी मुनाफा निकालती है",
      goodNote: "कंपनी अपनी कुल पूँजी का बहुत समझदारी और कुशलता से इस्तेमाल कर रही है",
      badNote: "कुल लगाई गई पूँजी पर कमाई कमज़ोर है",
      neutralNote: "पूँजी का इस्तेमाल सामान्य स्तर पर है",
    },
    "hi-Latn": {
      nameAndMeaning: "Return on Capital Employed — yaani company apne paise aur udhaar (debt) dono ko milakar har ₹100 par kitna business profit nikaal rahi hai",
      goodNote: "company apni total capital ko bahut smartly use kar rahi hai",
      badNote: "total business capital par kamai thodi dheemi hai",
      neutralNote: "capital efficiency sector ke average jaisi hi hai",
    },
  },
  opm: {
    en: {
      nameAndMeaning: "Core Operating Profit Margin — how many rupees stay with the company out of every ₹100 of sales after paying day-to-day running costs",
      goodNote: "healthy operating margins show strong pricing power and cost control",
      badNote: "thin operating margins leave less cushion if raw material or operating costs rise",
      neutralNote: "operating margins are steady compared to peers",
    },
    hi: {
      nameAndMeaning: "मुख्य कामकाज का मुनाफा मार्जिन — यानी हर ₹100 की बिक्री में रोज़मर्रा के खर्च निकालने के बाद कंपनी के पास कितने रुपये बचते हैं",
      goodNote: "मज़बूत मार्जिन दिखाता है कि कंपनी की कीमत तय करने की ताक़त अच्छी है",
      badNote: "मार्जिन पतला है, इसलिए खर्च बढ़ने पर मुनाफे पर जल्दी असर पड़ सकता है",
      neutralNote: "कामकाज का मार्जिन अपने सेक्टर के आसपास है",
    },
    "hi-Latn": {
      nameAndMeaning: "Operating Profit Margin — yaani har ₹100 ki sales mein se rozmarra ke kharche nikaalne ke baad company ke paas kitne rupaye bachte hain",
      goodNote: "strong margin dikhata hai ki company ke paas achhi pricing power aur cost control hai",
      badNote: "margin thoda patla hai — agar costs badhi toh profit par jaldi pressure aa sakta hai",
      neutralNote: "operating margin peers ke aas-paas steady hai",
    },
  },
  netMargin: {
    en: {
      nameAndMeaning: "Final Net Profit Margin — how many rupees of pure profit remain out of every ₹100 of sales after paying all expenses, interest, and taxes",
      goodNote: "a healthy share of every rupee of sales reaches final profit",
      badNote: "only a small sliver of sales turns into final profit after costs and taxes",
      neutralNote: "final profit margin sits near industry norms",
    },
    hi: {
      nameAndMeaning: "अंतिम शुद्ध मुनाफा मार्जिन — हर ₹100 की बिक्री में सारे खर्च, ब्याज और टैक्स चुकाने के बाद अंत में कितने रुपये बचते हैं",
      goodNote: "बिक्री का अच्छा हिस्सा अंतिम शुद्ध मुनाफे में बदल रहा है",
      badNote: "सारे खर्च और टैक्स के बाद बहुत कम हिस्सा मुनाफे में बच रहा है",
      neutralNote: "अंतिम मुनाफा मार्जिन सामान्य स्तर पर है",
    },
    "hi-Latn": {
      nameAndMeaning: "Final Net Profit Margin — yaani har ₹100 ki sales mein saare kharche, interest aur tax dene ke baad aakhir mein kitna pure profit bachta hai",
      goodNote: "sales ka achha hissa final net profit ban raha hai",
      badNote: "saare expenses aur tax ke baad bahut kam profit bach raha hai",
      neutralNote: "final net margin sector ke hisaab se normal hai",
    },
  },
  revCagr3: {
    en: {
      nameAndMeaning: "3-Year Average Yearly Sales Growth — the steady annual pace at which total business revenue has expanded over the last 3 years",
      goodNote: "customer demand and sales have been growing at a strong pace",
      badNote: "sales expansion over the last 3 years has been slower than peers",
      neutralNote: "3-year sales growth has been steady",
    },
    hi: {
      nameAndMeaning: "पिछले 3 साल की औसत सालाना बिक्री बढ़त — यानी कंपनी की कुल बिक्री हर साल औसतन कितनी तेज़ी से बढ़ी है",
      goodNote: "पिछले 3 साल में कंपनी की बिक्री और मांग तेज़ी से बढ़ी है",
      badNote: "पिछले 3 साल में बिक्री की रफ़्तार थोड़ी धीमी रही है",
      neutralNote: "बिक्री की बढ़त सामान्य और स्थिर रही है",
    },
    "hi-Latn": {
      nameAndMeaning: "Pichhle 3 saal ki average saalana sales growth — yaani company ki total kamai har saal kitni speed se badhi hai",
      goodNote: "pichhle 3 saal mein company ki demand aur sales achhi speed se badhi hai",
      badNote: "3 saal mein sales ki growth peers ke mukable thodi dheemi rahi hai",
      neutralNote: "sales growth steady aur normal rahi hai",
    },
  },
  revCagr5: {
    en: {
      nameAndMeaning: "5-Year Average Yearly Sales Growth — how steadily total revenue has compounded each year over the last 5 years",
      goodNote: "long-term customer demand has been consistently healthy",
      badNote: "long-term 5-year revenue growth has lagged expectations",
      neutralNote: "5-year sales expansion is right around sector norms",
    },
    hi: {
      nameAndMeaning: "पिछले 5 साल की औसत सालाना बिक्री बढ़त — लंबे समय में कंपनी का कारोबार हर साल कितनी गति से बढ़ा है",
      goodNote: "5 साल में लगातार अच्छी कारोबारी बढ़त दिख रही है",
      badNote: "लंबे समय में बिक्री की रफ़्तार कमज़ोर रही है",
      neutralNote: "5 साल की बिक्री बढ़त औसत के करीब है",
    },
    "hi-Latn": {
      nameAndMeaning: "Pichhle 5 saal ki average saalana sales growth — jo dikhati hai ki lambe samay mein business kitni consistency se badha hai",
      goodNote: "5 saal se consistently achhi sales growth dikh rahi hai",
      badNote: "5 saal ki long-term sales growth thodi slow rahi hai",
      neutralNote: "5 saal ki sales growth average ke aas-paas hai",
    },
  },
  profitCagr3: {
    en: {
      nameAndMeaning: "3-Year Average Yearly Profit Growth — the annual speed at which bottom-line net profits have grown over the past 3 years",
      goodNote: "profits have been compounding at an encouraging pace",
      badNote: "profit growth over the past 3 years has been sluggish",
      neutralNote: "3-year profit growth has tracked close to the sector average",
    },
    hi: {
      nameAndMeaning: "पिछले 3 साल की औसत सालाना मुनाफा बढ़त — यानी कंपनी का शुद्ध मुनाफा हर साल औसतन कितनी तेज़ी से बढ़ा है",
      goodNote: "कंपनी का मुनाफा अच्छी रफ़्तार से बढ़ रहा है",
      badNote: "पिछले 3 साल में मुनाफे की बढ़त धीमी पड़ी है",
      neutralNote: "मुनाफा बढ़त सामान्य दायरे में है",
    },
    "hi-Latn": {
      nameAndMeaning: "Pichhle 3 saal ki average saalana profit growth — yaani company ka final profit har saal kitni tezi se badha hai",
      goodNote: "company ka profit achhi speed se compound ho raha hai",
      badNote: "pichhle 3 saal mein profit growth thodi slow rahi hai",
      neutralNote: "3-saal ki profit growth sector average ke aas-paas hai",
    },
  },
  profitCagr5: {
    en: {
      nameAndMeaning: "5-Year Average Yearly Profit Growth — the multi-year pace at which actual net profits have compounded, which drives long-term share prices",
      goodNote: "sustained 5-year profit growth gives a solid engine for long-term wealth creation",
      badNote: "multi-year profit compounding has been weak, which limits long-term upside",
      neutralNote: "5-year profit compounding is moderate",
    },
    hi: {
      nameAndMeaning: "पिछले 5 साल की औसत सालाना मुनाफा बढ़त — यही लंबे समय में शेयर का भाव बढ़ाने वाला मुख्य इंजन होता है",
      goodNote: "5 साल की लगातार मुनाफा बढ़त लंबी अवधि के निवेश के लिए मज़बूत आधार देती है",
      badNote: "5 साल में मुनाफे की बढ़त कमज़ोर रही है",
      neutralNote: "5 साल की मुनाफा बढ़त संतुलित है",
    },
    "hi-Latn": {
      nameAndMeaning: "Pichhle 5 saal ki average saalana profit growth — long-term mein share price ko aage badhane wala sabse bada engine",
      goodNote: "5 saal se lagatar profit compounding long-term wealth creation ke liye strong base deti hai",
      badNote: "5 saal ki profit growth kamzor rahi hai, jo long-term returns ko limit kar sakti hai",
      neutralNote: "5-saal ki profit growth moderate aur steady hai",
    },
  },
  cfoEbitda: {
    en: {
      nameAndMeaning: "Cash Flow vs. Operating Profit Conversion — how much of the reported operating profit actually arrived in the company's bank account as real cash",
      goodNote: "reported profits are backed by real cash arriving in the bank",
      badNote: "a lot of reported profit is stuck in unpaid bills or inventory rather than real cash",
      neutralNote: "cash conversion is reasonable",
    },
    hi: {
      nameAndMeaning: "असली नकद वसूली दर — कंपनी जो कामकाजी मुनाफा कागज़ पर दिखा रही है, उसमें से कितना सचमुच बैंक खाते में नकद आया",
      goodNote: "कंपनी का मुनाफा सिर्फ़ कागज़ पर नहीं बल्कि असली नकद में बैंक में आ रहा है",
      badNote: "कागज़ी मुनाफे का बड़ा हिस्सा अभी नकद में नहीं बदला है, इस पर नज़र रखें",
      neutralNote: "नकद वसूली ठीक-ठाक स्तर पर है",
    },
    "hi-Latn": {
      nameAndMeaning: "Operating Cash Flow versus Operating Profit — yaani paper par dikhne wale profit mein se kitna sachmuch bank account mein real cash ban kar aaya",
      goodNote: "reported profit sirf kagaz par nahi hai, real cash bank mein aa raha hai",
      badNote: "profit ka kaafi hissa abhi real cash mein convert nahi hua hai — yeh dhyan dene wali baat hai",
      neutralNote: "cash conversion theek-thaak level par hai",
    },
  },
  debtEquity: {
    en: {
      nameAndMeaning: "Debt-to-Equity — how much borrowed money the company carries for every ₹1 of shareholders' own money",
      goodNote: "borrowings are low, giving the business strong safety during tough economic periods",
      badNote: "debt is on the higher side, which adds interest pressure if business slows down",
      neutralNote: "debt levels are manageable",
    },
    hi: {
      nameAndMeaning: "कर्ज़ बनाम कंपनी की अपनी पूँजी — यानी शेयरधारकों के हर ₹1 के मुकाबले कंपनी पर कितना कर्ज़ है",
      goodNote: "कंपनी पर कर्ज़ बहुत कम है, जिससे कठिन समय में भी यह सुरक्षित रहती है",
      badNote: "कंपनी पर कर्ज़ थोड़ा ज़्यादा है, जिससे ब्याज का बोझ बढ़ सकता है",
      neutralNote: "कर्ज़ का स्तर संभालने लायक है",
    },
    "hi-Latn": {
      nameAndMeaning: "Debt-to-Equity — yaani shareholders ke har ₹1 ke mukable company par kitna udhaar (karz) hai",
      goodNote: "company par karz bahut kam hai, jo mushkil market mein strong safety deta hai",
      badNote: "karz thoda zyada hai — agar business slow hua toh interest ka bojh badh sakta hai",
      neutralNote: "debt level manageable range mein hai",
    },
  },
  interestCoverage: {
    en: {
      nameAndMeaning: "Interest Coverage — how many times the company's yearly operating profit can comfortably pay its annual loan interest",
      goodNote: "earnings cover loan interest many times over with wide safety",
      badNote: "loan interest eats up a large chunk of operating profit",
      neutralNote: "interest payments are comfortably covered",
    },
    hi: {
      nameAndMeaning: "ब्याज चुकाने की क्षमता — कंपनी का कामकाजी मुनाफा सालाना ब्याज को कितनी बार आसानी से चुका सकता है",
      goodNote: "कंपनी का मुनाफा ब्याज के मुकाबले कई गुना है, जो अच्छी सुरक्षा देता है",
      badNote: "ब्याज चुकाने में मुनाफे का बड़ा हिस्सा जा रहा है",
      neutralNote: "ब्याज चुकाने की स्थिति संतुलित है",
    },
    "hi-Latn": {
      nameAndMeaning: "Interest Coverage — yaani company ka operating profit saalana loan interest ko kitni baar aasaani se cover kar sakta hai",
      goodNote: "kamai loan interest ko kai guna cover karti hai — safety strong hai",
      badNote: "interest bharne mein operating profit ka kaafi hissa ja raha hai",
      neutralNote: "interest coverage comfortable level par hai",
    },
  },
  promoter: {
    en: {
      nameAndMeaning: "Founders & Promoters Ownership — what share of the company is still owned by the founding family or core promoters",
      goodNote: "strong founder ownership keeps management's interests aligned with everyday investors",
      badNote: "promoter ownership is low or the company is widely held",
      neutralNote: "ownership structure is typical for a large listed firm",
    },
    hi: {
      nameAndMeaning: "प्रमोटर (संस्थापक) हिस्सेदारी — कंपनी का कितना प्रतिशत हिस्सा अभी भी संस्थापकों के पास है",
      goodNote: "प्रमोटरों की अच्छी हिस्सेदारी दिखाती है कि उन्हें अपने कारोबार पर भरोसा है",
      badNote: "प्रमोटर हिस्सेदारी कम है",
      neutralNote: "हिस्सेदारी का ढांचा सामान्य है",
    },
    "hi-Latn": {
      nameAndMeaning: "Promoter / Founder Ownership — company ka kitna hissa abhi bhi founders ke paas hai",
      goodNote: "founders ki strong hissedari dikhati hai ki unhe apne business par poora bharosa hai",
      badNote: "promoter holding kam hai ya company professionally managed hai",
      neutralNote: "ownership structure normal hai",
    },
  },
  pledge: {
    en: {
      nameAndMeaning: "Promoter Pledged Shares — what percentage of the founders' shares have been mortgaged as collateral for personal or group loans",
      goodNote: "founders have pledged almost none of their shares, which is a strong governance sign",
      badNote: "a noticeable chunk of promoter shares is mortgaged as loan collateral — a serious red flag if the stock falls",
      neutralNote: "pledged shares are within tolerable bounds",
    },
    hi: {
      nameAndMeaning: "प्रमोटरों के गिरवी रखे शेयर — संस्थापकों ने अपने कितने प्रतिशत शेयर कर्ज़ के लिए गिरवी रखे हैं",
      goodNote: "प्रमोटरों ने शेयर गिरवी नहीं रखे हैं, जो भरोसे का अच्छा संकेत है",
      badNote: "गिरवी रखे शेयर ज़्यादा हैं—शेयर गिरने पर अचानक बिकवाली का जोखिम रहता है",
      neutralNote: "गिरवी शेयर सीमित दायरे में हैं",
    },
    "hi-Latn": {
      nameAndMeaning: "Promoter Pledged Shares — founders ne apne kitne share loan ke liye girvi rakhe hain",
      goodNote: "founders ne apne shares girvi nahi rakhe hain — yeh strong trust signal hai",
      badNote: "promoters ke kaafi shares girvi (pledged) hain — market girne par yeh bada risk ban sakta hai",
      neutralNote: "pledged shares limit ke andar hain",
    },
  },
  instHolding: {
    en: {
      nameAndMeaning: "Mutual Fund & Foreign Investor Ownership — how much of the company is held by big Indian mutual funds, insurers, and global institutions",
      goodNote: "strong institutional ownership shows large professional investors have vetted the company",
      badNote: "institutional participation is relatively light",
      neutralNote: "institutional ownership is steady",
    },
    hi: {
      nameAndMeaning: "म्यूचुअल फंड और विदेशी संस्थागत निवेशकों की हिस्सेदारी — बड़े पेशेवर फंडों ने कंपनी में कितना निवेश किया है",
      goodNote: "बड़े म्यूचुअल फंड और संस्थागत निवेशकों का अच्छा भरोसा दिख रहा है",
      badNote: "संस्थागत निवेशकों की हिस्सेदारी अभी कम है",
      neutralNote: "संस्थागत हिस्सेदारी स्थिर है",
    },
    "hi-Latn": {
      nameAndMeaning: "Mutual Funds aur Foreign Institutions ki hissedari — bade professional funds ka is company mein kitna bharosa hai",
      goodNote: "bade mutual funds aur global institutions ka strong support hai",
      badNote: "institutional investors ki holding abhi kam hai",
      neutralNote: "institutional ownership steady hai",
    },
  },
  roa: {
    en: {
      nameAndMeaning: "Return on Bank Assets — how much yearly net profit the bank earns for every ₹100 of loans and assets it manages",
      goodNote: "the bank earns very strong profits on its loan book",
      badNote: "profitability on the bank's total assets is below top banking peers",
      neutralNote: "bank asset profitability is steady",
    },
    hi: {
      nameAndMeaning: "बैंक की कुल संपत्ति पर सालाना मुनाफा — बैंक हर ₹100 के लोन व संपत्ति पर कितना शुद्ध मुनाफा कमाता है",
      goodNote: "बैंक अपने लोन और संपत्ति पर बढ़िया मुनाफा कमा रहा है",
      badNote: "बैंक की संपत्ति पर कमाई शीर्ष बैंकों से कम है",
      neutralNote: "बैंक की कमाई स्थिर है",
    },
    "hi-Latn": {
      nameAndMeaning: "Return on Bank Assets — bank apne har ₹100 ke loans aur assets par har saal kitna net profit kamata hai",
      goodNote: "bank apni asset book par bahut strong profit kama raha hai",
      badNote: "bank ki asset profitability top banks se thodi kam hai",
      neutralNote: "bank ki asset profitability steady hai",
    },
  },
  nim: {
    en: {
      nameAndMeaning: "Net Interest Margin — the net interest spread the bank keeps for every ₹100 it lends after paying interest to depositors",
      goodNote: "a wide lending spread points to strong low-cost deposits and pricing power",
      badNote: "a narrow lending spread puts pressure on core banking profits",
      neutralNote: "lending spread is in line with peers",
    },
    hi: {
      nameAndMeaning: "शुद्ध ब्याज मार्जिन — जमाकर्ताओं को ब्याज देने के बाद हर ₹100 के लोन पर बैंक को कितनी शुद्ध ब्याज कमाई बचती है",
      goodNote: "बैंक की शुद्ध ब्याज कमाई मज़बूत है",
      badNote: "ब्याज का अंतर थोड़ा कम है, जिससे कमाई पर दबाव रह सकता है",
      neutralNote: "शुद्ध ब्याज मार्जिन बैंकिंग औसत के करीब है",
    },
    "hi-Latn": {
      nameAndMeaning: "Net Interest Margin — depositors ko interest dene ke baad har ₹100 ke loan par bank ko kitni net interest kamai bachti hai",
      goodNote: "bank ka lending spread strong hai, yaani low-cost deposits ka fayda mil raha hai",
      badNote: "lending spread thoda tight hai",
      neutralNote: "net interest spread banking peers ke barabar hai",
    },
  },
  gnpa: {
    en: {
      nameAndMeaning: "Gross Bad Loans — what percentage of the bank's total loans are overdue by more than 90 days",
      goodNote: "bad loans are very low, pointing to disciplined lending quality",
      badNote: "overdue bad loans are higher than top peers, which needs monitoring",
      neutralNote: "bad loan levels are well contained",
    },
    hi: {
      nameAndMeaning: "कुल फंसे हुए कर्ज़ (बैड लोन) — बैंक के कुल लोन में से कितने प्रतिशत की किस्तें 90 दिन से ज़्यादा रुकी हुई हैं",
      goodNote: "फंसे हुए कर्ज़ बहुत कम हैं, यानी बैंक समझदारी से लोन बाँटता है",
      badNote: "फंसे हुए कर्ज़ थोड़े ज़्यादा हैं, जिन पर नज़र रखना ज़रूरी है",
      neutralNote: "फंसे हुए कर्ज़ नियंत्रण में हैं",
    },
    "hi-Latn": {
      nameAndMeaning: "Gross Bad Loans (90 din se zyada atke hue loans) — bank ke total loans mein kitne percent ki EMI ruk gayi hai",
      goodNote: "bad loans bahut kam hain, matlab bank ka loan quality disciplined hai",
      badNote: "bad loans thode zyada hain, is par nazar rakhni chahiye",
      neutralNote: "bad loans control mein hain",
    },
  },
  nnpa: {
    en: {
      nameAndMeaning: "Net Uncovered Bad Loans — the slice of bad loans still remaining even after subtracting the safety cash the bank has already set aside",
      goodNote: "very little bad-loan risk remains uncovered, keeping the bank well protected",
      badNote: "uncovered bad-loan exposure is elevated",
      neutralNote: "net bad loans sit at a manageable level",
    },
    hi: {
      nameAndMeaning: "सुरक्षा निधि घटाने के बाद बचे फंसे कर्ज़ — बैंक द्वारा अलग रखे गए पैसे घटाने के बाद कितना जोखिम अभी बाकी है",
      goodNote: "बैंक ने लगभग सारा संभावित नुकसान पहले ही कवर कर लिया है",
      badNote: "बिना कवर किए फंसे कर्ज़ का जोखिम थोड़ा अधिक है",
      neutralNote: "शुद्ध फंसे कर्ज़ सामान्य स्तर पर हैं",
    },
    "hi-Latn": {
      nameAndMeaning: "Net Uncovered Bad Loans — safety buffer nikaalne ke baad kitne percent bad loans abhi bhi uncovered hain",
      goodNote: "bank ne potential bad loans ko achhe se cover kar rakha hai",
      badNote: "uncovered bad-loan risk thoda zyada hai",
      neutralNote: "net bad loans manageable hain",
    },
  },
  car: {
    en: {
      nameAndMeaning: "Bank Safety Capital Cushion — how much of its own capital buffer the bank holds against its loans to absorb shocks",
      goodNote: "the bank holds a generous capital cushion well above Reserve Bank of India norms",
      badNote: "capital buffer is tighter than top peers",
      neutralNote: "capital buffer comfortably meets regulatory norms",
    },
    hi: {
      nameAndMeaning: "बैंक का सुरक्षा पूँजी कवच — कठिन समय में झटके सहने के लिए बैंक के पास अपनी कितनी अतिरिक्त पूँजी है",
      goodNote: "बैंक के पास RBI के नियम से काफी ज़्यादा मज़बूत सुरक्षा पूँजी है",
      badNote: "सुरक्षा पूँजी थोड़ी कम है",
      neutralNote: "बैंक की सुरक्षा पूँजी RBI मानकों के अनुरूप है",
    },
    "hi-Latn": {
      nameAndMeaning: "Bank Safety Capital Cushion — RBI rules ke hisaab se mushkil samay mein shocks jhelne ke liye bank ke paas kitna apna capital buffer hai",
      goodNote: "bank ke paas RBI limit se kaafi zyada strong capital cushion hai",
      badNote: "capital cushion thoda tight hai",
      neutralNote: "capital buffer RBI standards ke hisaab se safe hai",
    },
  },
};

function getPlainMetric(key: MetricKey, languageCode: LakshmiLanguageCode) {
  const entry = PLAIN_METRICS[key];
  if (languageCode === "hi") return entry.hi;
  if (languageCode === "hi-Latn") return entry["hi-Latn"];
  return entry.en;
}

/* -------------------------------------------------------------------------- */
/*  Screen-Aware Context Serialization (incl. 5Y P&L Forecast & Chart Trend)  */
/* -------------------------------------------------------------------------- */

function computeChartTrend(bundle: StockBundle): LakshmiChartTrendSummary | undefined {
  const history = bundle.stock.history;
  if (!history || history.length < 20) return undefined;
  const latestClose = history[history.length - 1]?.close;
  if (!latestClose || latestClose <= 0) return undefined;

  const idx1Y = Math.max(0, history.length - 252);
  const close1Y = history[idx1Y]?.close;
  const oneYearReturnPct =
    close1Y && close1Y > 0 ? Number((((latestClose - close1Y) / close1Y) * 100).toFixed(1)) : null;

  const slice200 = history.slice(-Math.min(200, history.length));
  const avg200 =
    slice200.reduce((sum, c) => sum + c.close, 0) / Math.max(1, slice200.length);
  const vs200DayAvgPct =
    avg200 > 0 ? Number((((latestClose - avg200) / avg200) * 100).toFixed(1)) : null;

  let trendLabel: LakshmiChartTrendSummary["trendLabel"] = "sideways";
  if ((vs200DayAvgPct ?? 0) >= 4 && (oneYearReturnPct ?? 0) >= 8) {
    trendLabel = "uptrend";
  } else if ((vs200DayAvgPct ?? 0) <= -5 || (oneYearReturnPct ?? 0) <= -10) {
    trendLabel = "pullback";
  }

  return { oneYearReturnPct, vs200DayAvgPct, trendLabel };
}

/**
 * Serializes the active on-screen StockBundle — including all metrics, verdict,
 * chart trend, and 5-year P&L forecast scenarios (Pessimistic / Balanced / Optimistic) —
 * into a single deterministic context object for Lakshmi.
 */
export function serializeLakshmiContext(
  bundle: StockBundle,
  persona: InvestorPersona = "balanced",
): LakshmiStockContext {
  const { stock, peers, news, brokers, statements, asOf } = bundle;
  const entries = metricsFor(stock);
  const verdict = computeVerdict(stock, persona);
  const { pros, cons } = buildProsCons(stock, persona, statements?.items);
  const peerSummary = peerVerdict(peers.items, stock.ticker, stock.isBank);
  const brokerSummary = summarizeBrokerCalls(brokers.items, stock.price);

  const metrics: LakshmiMetricContext[] = entries.map(({ def, point }) => {
    const assessment = assessMetric(def, point, persona);
    return {
      key: def.key,
      label: def.label,
      fullName: def.fullName,
      formula: def.formula,
      value: point.value,
      formattedValue: def.format(point.value),
      sectorMedian: point.sectorMedian,
      formattedSectorMedian: def.format(point.sectorMedian),
      fiveYearMedian: point.fiveYearMedian,
      formattedFiveYearMedian: def.format(point.fiveYearMedian),
      status: assessment.overall,
      grade: assessment.grade,
      explanation: def.explain(point.value, stock),
      ruleOfThumb: def.ruleOfThumb,
      personaRationale: assessment.personaRationale,
    };
  });

  const peerNames = peers.items
    .filter((p) => p.ticker !== stock.ticker)
    .slice(0, 6)
    .map((p) => `${p.name} (${p.ticker})`);

  const topHeadlines = news.items.slice(0, 4).map((n) => `[${n.sentiment}] ${n.headline}`);

  let forecastScenarios: LakshmiStockContext["forecastScenarios"];
  const plTable = statements?.items.profitLoss;
  if (plTable && plTable.periods.length >= 2) {
    const pess = forecastProfitAndLoss(plTable, stock, { persona: "prudent", peers: peers.items, horizonYears: 5 });
    const bal = forecastProfitAndLoss(plTable, stock, { persona: "balanced", peers: peers.items, horizonYears: 5 });
    const opt = forecastProfitAndLoss(plTable, stock, { persona: "aggressive", peers: peers.items, horizonYears: 5 });
    if (pess && bal && opt) {
      forecastScenarios = {
        pessimistic: {
          salesCagr5Y: pess.assumptions.projectedSalesCagrPct,
          profitCagr5Y: pess.assumptions.projectedProfitCagrPct,
          targetOpmPct: pess.assumptions.targetOpmPct,
          targetNetMarginPct: pess.assumptions.targetNetMarginPct,
        },
        balanced: {
          salesCagr5Y: bal.assumptions.projectedSalesCagrPct,
          profitCagr5Y: bal.assumptions.projectedProfitCagrPct,
          targetOpmPct: bal.assumptions.targetOpmPct,
          targetNetMarginPct: bal.assumptions.targetNetMarginPct,
        },
        optimistic: {
          salesCagr5Y: opt.assumptions.projectedSalesCagrPct,
          profitCagr5Y: opt.assumptions.projectedProfitCagrPct,
          targetOpmPct: opt.assumptions.targetOpmPct,
          targetNetMarginPct: opt.assumptions.targetNetMarginPct,
        },
      };
    }
  }

  const valuation =
    bundle.valuation ??
    computeIntrinsicValuation({
      stock,
      statements: statements?.items,
      peers: peers.items,
      niftyHistory: bundle.niftyHistory,
      yahooBeta: bundle.yahooBeta,
    });

  return {
    ticker: stock.ticker,
    companyName: stock.name,
    aliases: stock.aliases,
    sector: stock.sector,
    industry: stock.industry,
    isBank: stock.isBank,
    price: stock.price,
    marketCapCr: stock.marketCapCr,
    asOf,
    persona,
    verdictLabel: verdict.label,
    verdictReason: verdict.reason,
    qualityScore: verdict.qualityScore,
    qualityMax: verdict.qualityMax,
    valuationScore: verdict.valuationScore,
    valuationMax: verdict.valuationMax,
    metrics,
    pros,
    cons,
    peerSummary,
    peerNames,
    topHeadlines,
    brokerStance: `${brokerSummary.stanceLabel} (${brokerSummary.bullish} bullish, ${brokerSummary.neutral} neutral, ${brokerSummary.bearish} bearish)`,
    brokerAvgTarget: brokerSummary.avgTarget ?? undefined,
    upcomingQuarterNote: statements?.items.upcomingExpectation?.marketNote,
    chartTrend: computeChartTrend(bundle),
    forecastScenarios,
    valuation,
  };
}

/* -------------------------------------------------------------------------- */
/*  Smart Starter Chips & Discovery Quick-Reply Chips                         */
/* -------------------------------------------------------------------------- */

export function buildLakshmiStarterChips(
  ctx: LakshmiStockContext,
  languageCode: LakshmiLanguageCode,
  mode: LakshmiScopeMode = "stock-only",
): LakshmiStarterChip[] {
  if (mode === "all-stocks") {
    if (languageCode === "hi") {
      return [
        {
          id: "wm-basket",
          question: "₹30,000 का सुरक्षित + संतुलित + आक्रामक बास्केट बनाएं",
          tone: "good",
        },
        {
          id: "wm-steady",
          question: "3 स्थिर ब्लू-चिप कंपाउंडर शेयर सुझाएं",
          tone: "info",
        },
        {
          id: "wm-growth",
          question: "3–5 साल के लिए तेज़ ग्रोथ वाले शेयर बताएं",
          tone: "good",
        },
      ];
    }

    if (languageCode === "hi-Latn") {
      return [
        {
          id: "wm-basket",
          question: "₹30,000 ka Safe + Moderate + Aggressive basket banao",
          tone: "good",
        },
        {
          id: "wm-steady",
          question: "3 steady blue-chip compounders suggest karo",
          tone: "info",
        },
        {
          id: "wm-growth",
          question: "3–5 saal ke liye high-growth stocks batao",
          tone: "good",
        },
      ];
    }

    return [
      {
        id: "wm-basket",
        question: "Build a ₹30,000 Safe + Moderate + Aggressive basket",
        tone: "good",
      },
      {
        id: "wm-steady",
        question: "Suggest 3 steady blue-chip compounders",
        tone: "info",
      },
      {
        id: "wm-growth",
        question: "High-growth stocks for a 3–5 year horizon",
        tone: "good",
      },
    ];
  }

  // Stock Analyst ("stock-only") mode chips locked strictly to the active ticker
  if (languageCode === "hi") {
    return [
      {
        id: "sa-fairly-priced",
        question: `क्या ${ctx.ticker} का भाव अभी सही है?`,
        tone: "info",
      },
      {
        id: "sa-red-metrics",
        question: "लाल संकेतों को सरल भाषा में समझाएं",
        tone: "bad",
      },
      {
        id: "sa-3y-goal",
        question: `क्या ${ctx.ticker} 3 साल के लक्ष्य के लिए सही है?`,
        tone: "good",
      },
    ];
  }

  if (languageCode === "hi-Latn") {
    return [
      {
        id: "sa-fairly-priced",
        question: `Kya ${ctx.ticker} abhi fairly priced hai?`,
        tone: "info",
      },
      {
        id: "sa-red-metrics",
        question: "Red metrics ko simple words mein samjhao",
        tone: "bad",
      },
      {
        id: "sa-3y-goal",
        question: `Kya ${ctx.ticker} 3-year goal ke liye fit hai?`,
        tone: "good",
      },
    ];
  }

  return [
    {
      id: "sa-fairly-priced",
      question: `Is ${ctx.ticker} fairly priced right now?`,
      tone: "info",
    },
    {
      id: "sa-red-metrics",
      question: "Explain the red metrics in simple words",
      tone: "bad",
    },
    {
      id: "sa-3y-goal",
      question: `Does ${ctx.ticker} fit a 3-year goal?`,
      tone: "good",
    },
  ];
}

export function buildDiscoveryQuickReplies(
  languageCode: LakshmiLanguageCode,
  mode: LakshmiScopeMode = "all-stocks",
): string[] {
  if (mode === "stock-only") {
    if (languageCode === "hi") {
      return [
        "3–5+ साल · स्थिर 10–12% सालाना रिटर्न · 10% गिरावट (कम जोखिम)",
        "1–3 साल · संतुलित 12–15% रिटर्न · 20% गिरावट ठीक है",
        "3–5+ साल · तेज़ 18%+ ग्रोथ · 30% गिरावट सह सकता हूँ",
        "1 साल से कम · छोटी अवधि · कम जोखिम",
      ];
    }
    if (languageCode === "hi-Latn") {
      return [
        "3–5+ saal · Steady 10–12% return · 10% drawdown (Kam risk)",
        "1–3 saal · Balanced 12–15% return · 20% drawdown chalega",
        "3–5+ saal · Aggressive 18%+ growth · 30% drawdown ok",
        "1 saal se kam · Short-term goal · Kam risk chahiye",
      ];
    }
    return [
      "3–5+ years · Steady 10–12% return · 10% drawdown (Low risk)",
      "1–3 years · Balanced 12–15% return · 20% drawdown tolerance",
      "3–5+ years · Aggressive 18%+ growth · 30% drawdown comfort",
      "Under 1 year · Short-term goal · Low risk comfort",
    ];
  }

  if (languageCode === "hi") {
    return [
      "₹5,000 सुरक्षित + ₹20,000 संतुलित + ₹8,000 आक्रामक · 3–5+ साल · 20% गिरावट ठीक है",
      "कुल ₹50,000 (पोर्टफोलियो का 25%) · 3–5+ साल · 12–15% लक्ष्य · 20% गिरावट",
      "₹30,000 का सुरक्षित + संतुलित + आक्रामक बास्केट बनाएं",
    ];
  }
  if (languageCode === "hi-Latn") {
    return [
      "₹5,000 Safe + ₹20,000 Moderate + ₹8,000 Aggressive · 3–5+ saal · 20% drawdown",
      "Total ₹50,000 (25% of portfolio) · 3–5+ saal · 12–15% return · 20% drawdown",
      "₹30,000 ka Safe + Moderate + Aggressive basket banao",
    ];
  }
  return [
    "₹5,000 Safe + ₹20,000 Moderate + ₹8,000 Aggressive · 3–5+ years · 20% drawdown",
    "₹50,000 lump sum (25% of portfolio) · 3–5+ years · 12–15% return · 20% drawdown",
    "Build a ₹30,000 Safe + Moderate + Aggressive basket",
  ];
}

/* -------------------------------------------------------------------------- */
/*  GTT Trailing Stop-Loss & Plain-Language Growth Driver Builders            */
/* -------------------------------------------------------------------------- */

/**
 * Computes volatility-appropriate educational Entry Zone, 12-18M Target Range,
 * and GTT Trailing Stop-Loss plan — explicitly warning why tight ₹1–₹2 stops fail.
 */
export function buildEducationalGttPlan(
  price: number,
  bucket: RiskBucketId,
  languageCode: LakshmiLanguageCode,
): LakshmiGttPlan {
  const safePrice = price > 0 ? price : 100;

  const cfg =
    bucket === "safe"
      ? { entryLow: 0.98, entryHigh: 1.01, tgtLow: 1.12, tgtHigh: 1.18, slMin: 5, slMax: 7, slMid: 6 }
      : bucket === "moderate"
        ? { entryLow: 0.97, entryHigh: 1.015, tgtLow: 1.16, tgtHigh: 1.25, slMin: 8, slMax: 10, slMid: 9 }
        : { entryLow: 0.96, entryHigh: 1.02, tgtLow: 1.22, tgtHigh: 1.35, slMin: 10, slMax: 14, slMid: 12 };

  const roundPrice = (v: number) => (v >= 100 ? Math.round(v) : Number(v.toFixed(1)));
  const entryZoneLow = roundPrice(safePrice * cfg.entryLow);
  const entryZoneHigh = roundPrice(safePrice * cfg.entryHigh);
  const target12To18MLow = roundPrice(safePrice * cfg.tgtLow);
  const target12To18MHigh = roundPrice(safePrice * cfg.tgtHigh);
  const initialGttTriggerPrice = roundPrice(safePrice * (1 - cfg.slMid / 100));

  if (languageCode === "hi") {
    return {
      entryZoneLow,
      entryZoneHigh,
      target12To18MLow,
      target12To18MHigh,
      trailingStopPctMin: cfg.slMin,
      trailingStopPctMax: cfg.slMax,
      initialGttTriggerPrice,
      stepUpRule: `शेयर +10% मुनाफे में आते ही अपना GTT स्टॉप-लॉस खरीद भाव (ब्रेक-ईवन) पर ऊपर लाएं, और उसके बाद हर नए ऊँचे स्तर से ${cfg.slMin}%–${cfg.slMax}% नीचे ट्रेल करते रहें ताकि मुनाफा सुरक्षित रहे।`,
      whyNotTightStopNote: `₹1–₹2 का बहुत तंग स्टॉप-लॉस न लगाएं — NSE पर रोज़ाना के सामान्य उतार-चढ़ाव (tick noise) में वह तुरंत ट्रिगर होकर आपको अच्छे शेयर से बाहर कर देगा। इस बकेट के लिए ${cfg.slMin}%–${cfg.slMax}% का दायरा ज़रूरी है।`,
    };
  }

  if (languageCode === "hi-Latn") {
    return {
      entryZoneLow,
      entryZoneHigh,
      target12To18MLow,
      target12To18MHigh,
      trailingStopPctMin: cfg.slMin,
      trailingStopPctMax: cfg.slMax,
      initialGttTriggerPrice,
      stepUpRule: `Jaise hi stock +10% profit mein aaye, apna GTT stop-loss upar karke entry price (breakeven) par le aayein — aur uske baad har naye peak se ${cfg.slMin}%–${cfg.slMax}% neeche trail karte rahein.`,
      whyNotTightStopNote: `Kabhi bhi ₹1–₹2 ka tight stop-loss mat lagaiye — Indian stocks ke normal daily intraday tick noise mein woh jaldi trigger ho jaata hai aur aapko achhe stock se bahar nikaal deta hai. Is risk bucket ke liye ${cfg.slMin}%–${cfg.slMax}% ka buffer zaroori hai.`,
    };
  }

  return {
    entryZoneLow,
    entryZoneHigh,
    target12To18MLow,
    target12To18MHigh,
    trailingStopPctMin: cfg.slMin,
    trailingStopPctMax: cfg.slMax,
    initialGttTriggerPrice,
    stepUpRule: `Once the stock gains +10%, step your GTT stop-loss up to your entry price (breakeven), and then keep raising it ${cfg.slMin}%–${cfg.slMax}% below each new peak to lock in profits.`,
    whyNotTightStopNote: `Avoid placing a tight ₹1–₹2 stop-loss — normal NSE intraday price ticks will trigger it prematurely and knock you out of a good investment. A ${cfg.slMin}%–${cfg.slMax}% volatility buffer fits this risk bucket.`,
  };
}

/**
 * Generates plain-language (zero-jargon) historical & future business growth drivers
 * for a stock based on its sector and fundamentals.
 */
export function buildPlainGrowthDrivers(
  params: {
    name: string;
    sector: string;
    isBank: boolean;
    growth3: number | null;
    roe: number | null;
  },
  languageCode: LakshmiLanguageCode,
): string {
  const s = `${params.sector} ${params.name}`.toLowerCase();
  const growthPhrase =
    params.growth3 !== null && params.growth3 > 0
      ? `${params.growth3.toFixed(0)}%`
      : null;

  if (languageCode === "hi") {
    if (params.isBank || /bank|fin|nbfc/.test(s)) {
      return `यह बैंक कम लागत वाले बचत खातों (जमा) और खुदरा व कारोबारी लोन बढ़ाकर कमाई करता है${growthPhrase ? ` (पिछले 3 साल की सालाना बढ़त ~${growthPhrase})` : ""}। डिजिटल बैंकिंग और साफ-सुथरे लोन पोर्टफोलियो से भविष्य का मुनाफा बढ़ता है।`;
    }
    if (/it\b|software|tech|consult|tcs|infy|wipro|hcl/.test(s)) {
      return `दुनिया भर की बड़ी कंपनियों को क्लाउड, ऑटोमेशन और AI डिजिटल प्रोजेक्ट्स देकर लगातार विदेशी कमाई करती है${growthPhrase ? ` (~${growthPhrase}/साल बढ़त)` : ""}। लंबे समय के क्लाइंट कॉन्ट्रैक्ट्स से स्थिर नकद मुनाफा आता है।`;
    }
    if (/food|delivery|qsr|swiggy|eternal|zomato|jubl/.test(s)) {
      return `शहरों में ऑनलाइन फ़ूड डिलीवरी, 10-मिनट क्विक-कॉमर्स और नए आउटलेट्स के विस्तार से ऑर्डर तेज़ी से बढ़ रहे हैं${growthPhrase ? ` (~${growthPhrase}/साल बढ़त)` : ""}। बड़े पैमाने के साथ लागत घटने से मुनाफे का मार्जिन सुधरता है।`;
    }
    if (/energy|oil|telecom|retail|reliance/.test(s)) {
      return `टेलीकॉम ग्राहकों, देशभर में रिटेल स्टोर्स और ऊर्जा कारोबार के तालमेल से कमाई बढ़ी है${growthPhrase ? ` (~${growthPhrase}/साल बढ़त)` : ""}। डिजिटल और रिटेल सेगमेंट में बेहतर मार्जिन आगे की बढ़त चलाते हैं।`;
    }
    if (/pharma|health|hospital/.test(s)) {
      return `भारत और विदेशी बाज़ारों में ज़रूरी दवाओं और नई स्पेशियलिटी दवाओं की बिक्री से लगातार आमदनी बढ़ती है${growthPhrase ? ` (~${growthPhrase}/साल बढ़त)` : ""}।`;
    }
    if (/auto|motor|vehicle/.test(s)) {
      return `नए यात्री व इलेक्ट्रिक वाहनों (EV) के मॉडल और बढ़ती घरेलू मांग से बिक्री बढ़ रही है${growthPhrase ? ` (~${growthPhrase}/साल बढ़त)` : ""}।`;
    }
    return `मज़बूत ग्राहक मांग, बड़े ब्रांड और बेहतर लागत नियंत्रण से कारोबार ने विस्तार किया है${growthPhrase ? ` (पिछले 3 साल की औसत बढ़त ~${growthPhrase}/साल)` : ""}।`;
  }

  if (languageCode === "hi-Latn") {
    if (params.isBank || /bank|fin|nbfc/.test(s)) {
      return `Yeh bank low-cost savings deposits jutakar retail aur business loans badhakar kamaai karta hai${growthPhrase ? ` (pichhle 3 saal mein ~${growthPhrase}/yr growth)` : ""}. Digital banking aur disciplined lending se aage ka profit compound hota hai.`;
    }
    if (/it\b|software|tech|consult|tcs|infy|wipro|hcl/.test(s)) {
      return `Global companies ko cloud, digital transformation aur AI software services dekar steady export income kamati hai${growthPhrase ? ` (~${growthPhrase}/yr sales pace)` : ""}. Multi-year client deal pipelines aage ki earnings ko support karti hain.`;
    }
    if (/food|delivery|qsr|swiggy|eternal|zomato|jubl/.test(s)) {
      return `Urban food delivery, 10-minute quick-commerce dark stores aur store expansion se orders tezi se badh rahe hain${growthPhrase ? ` (~${growthPhrase}/yr growth)` : ""}. Scale badhne ke saath per-order profitability improve hoti hai.`;
    }
    if (/energy|oil|telecom|retail|reliance/.test(s)) {
      return `Telecom subscribers, nationwide retail stores aur core energy business ke combination se growth aayi hai${growthPhrase ? ` (~${growthPhrase}/yr pace)` : ""}. Digital aur retail margins aage ki kamai ko drive karte hain.`;
    }
    if (/pharma|health|hospital/.test(s)) {
      return `Domestic branded medicines aur global specialty pharma exports se steady revenue badhta hai${growthPhrase ? ` (~${growthPhrase}/yr growth)` : ""}.`;
    }
    if (/auto|motor|vehicle/.test(s)) {
      return `Naye SUV/EV model launches aur rising Indian vehicle demand se sales aur factory utilization badhti hai${growthPhrase ? ` (~${growthPhrase}/yr growth)` : ""}.`;
    }
    return `Strong customer brand, market share expansion aur better cost efficiency se business lagatar grow kar raha hai${growthPhrase ? ` (~${growthPhrase}/yr 3-year pace)` : ""}.`;
  }

  if (params.isBank || /bank|fin|nbfc/.test(s)) {
    return `Grows by gathering low-cost customer deposits and expanding retail and business loans${growthPhrase ? ` (~${growthPhrase}% yearly growth over 3 years)` : ""}. Digital banking scale and low bad loans power steady future profit growth.`;
  }
  if (/it\b|software|tech|consult|tcs|infy|wipro|hcl/.test(s)) {
    return `Earns steady export revenue helping global enterprises modernize cloud, data, and AI systems${growthPhrase ? ` (~${growthPhrase}% yearly growth over 3 years)` : ""}. Multi-year client order books provide predictable cash profits.`;
  }
  if (/food|delivery|qsr|swiggy|eternal|zomato|jubl/.test(s)) {
    return `Driven by rapid urban food delivery, quick-commerce dark-store expansion, and higher order frequency${growthPhrase ? ` (~${growthPhrase}% yearly sales growth)` : ""}. Rising scale improves per-order margins over time.`;
  }
  if (/energy|oil|telecom|retail|reliance/.test(s)) {
    return `Built on India-wide retail store expansion, telecom subscriber growth, and cash-generating energy operations${growthPhrase ? ` (~${growthPhrase}% yearly pace)` : ""}. Higher digital and retail margins drive future profit expansion.`;
  }
  if (/pharma|health|hospital/.test(s)) {
    return `Compounds steadily through recurring chronic medicines in India and high-margin specialty drug exports${growthPhrase ? ` (~${growthPhrase}% yearly growth)` : ""}.`;
  }
  if (/auto|motor|vehicle/.test(s)) {
    return `Powered by new SUV and electric-vehicle launches alongside rising Indian mobility demand${growthPhrase ? ` (~${growthPhrase}% yearly growth)` : ""}.`;
  }
  return `Grows through steady customer demand, expanding distribution reach, and improving cost efficiency${growthPhrase ? ` (~${growthPhrase}% yearly 3-year pace)` : ""}.`;
}

/* -------------------------------------------------------------------------- */
/*  Intent Detection: Wealth Intake, Multi-Bucket Split, Compare, Screener    */
/* -------------------------------------------------------------------------- */

function parseRupeeToken(rawNum: string, unit?: string): number {
  const cleaned = Number(rawNum.replace(/,/g, ""));
  if (!Number.isFinite(cleaned) || cleaned <= 0) return 0;
  const u = (unit ?? "").toLowerCase();
  if (u === "k" || u === "thousand") return Math.round(cleaned * 1_000);
  if (u === "l" || u === "lac" || u === "lakh" || u === "lakhs") return Math.round(cleaned * 100_000);
  if (u === "cr" || u === "crore") return Math.round(cleaned * 10_000_000);
  return Math.round(cleaned);
}

export function computeDefaultBucketSplit(
  totalInr: number,
  riskComfort?: "low" | "moderate" | "high",
  drawdownTolerancePct?: number,
): { safe: number; moderate: number; aggressive: number } {
  const isConservative = riskComfort === "low" || (drawdownTolerancePct !== undefined && drawdownTolerancePct <= 12);
  const isAggressive = riskComfort === "high" || (drawdownTolerancePct !== undefined && drawdownTolerancePct >= 28);

  const weights = isConservative
    ? { safe: 0.5, moderate: 0.35, aggressive: 0.15 }
    : isAggressive
      ? { safe: 0.15, moderate: 0.45, aggressive: 0.4 }
      : { safe: 0.3, moderate: 0.5, aggressive: 0.2 };

  const safe = Math.round((totalInr * weights.safe) / 100) * 100;
  const moderate = Math.round((totalInr * weights.moderate) / 100) * 100;
  const aggressive = Math.max(0, totalInr - safe - moderate);
  return { safe, moderate, aggressive };
}

export function extractInvestorGoalProfile(
  text: string,
  existing?: InvestorGoalProfile,
): InvestorGoalProfile {
  const next: InvestorGoalProfile = { ...(existing ?? {}) };
  const lower = text.toLowerCase();

  // 1. Multi-bucket rupee amounts (e.g. "₹8,000 Aggressive + ₹20,000 Moderate + ₹5,000 Safe")
  const bucketMatches = { safe: 0, moderate: 0, aggressive: 0 };
  const amtBeforeLabel =
    /(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lakhs|lac|l)?\s*(safe|blue[- ]?chip|defensive|सुरक्षित|moderate|balanced|core|संतुलित|aggressive|high[- ]?growth|growth|आक्रामक)/gi;
  for (const m of text.matchAll(amtBeforeLabel)) {
    const val = parseRupeeToken(m[1] ?? "", m[2]);
    const lbl = (m[3] ?? "").toLowerCase();
    if (/safe|blue|defensive|सुरक्षित/.test(lbl)) bucketMatches.safe += val;
    else if (/moderate|balanced|core|संतुलित/.test(lbl)) bucketMatches.moderate += val;
    else if (/aggressive|growth|आक्रामक/.test(lbl)) bucketMatches.aggressive += val;
  }

  const labelBeforeAmt =
    /(safe|blue[- ]?chip|defensive|सुरक्षित|moderate|balanced|core|संतुलित|aggressive|high[- ]?growth|आक्रामक)\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lakhs|lac|l)?/gi;
  if (bucketMatches.safe + bucketMatches.moderate + bucketMatches.aggressive === 0) {
    for (const m of text.matchAll(labelBeforeAmt)) {
      const lbl = (m[1] ?? "").toLowerCase();
      const val = parseRupeeToken(m[2] ?? "", m[3]);
      if (/safe|blue|defensive|सुरक्षित/.test(lbl)) bucketMatches.safe += val;
      else if (/moderate|balanced|core|संतुलित/.test(lbl)) bucketMatches.moderate += val;
      else if (/aggressive|growth|आक्रामक/.test(lbl)) bucketMatches.aggressive += val;
    }
  }

  const nonZeroBuckets =
    (bucketMatches.safe > 0 ? 1 : 0) +
    (bucketMatches.moderate > 0 ? 1 : 0) +
    (bucketMatches.aggressive > 0 ? 1 : 0);
  const mentionsMultipleBuckets =
    /(safe|सुरक्षित)/i.test(text) && /(moderate|संतुलित|aggressive|आक्रामक)/i.test(text);
  const multiBucketSum = bucketMatches.safe + bucketMatches.moderate + bucketMatches.aggressive;

  if (nonZeroBuckets >= 2 && multiBucketSum >= 1000) {
    next.bucketSplit = bucketMatches;
    next.totalAmountInr = multiBucketSum;
  } else if (nonZeroBuckets === 1 && !mentionsMultipleBuckets && multiBucketSum >= 1000) {
    next.bucketSplit = bucketMatches;
    next.totalAmountInr = multiBucketSum;
  } else {
    // Check single lump sum amount (e.g., "₹50,000", "₹30,000 Safe + Moderate + Aggressive", "50k", "1 lakh")
    const lumpMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lakhs|lac|cr|crore)?/i) ??
      text.match(/\b(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lakhs|lac)\b/i);
    if (lumpMatch?.[1]) {
      const val = parseRupeeToken(lumpMatch[1], lumpMatch[2]);
      if (val >= 1000) {
        next.totalAmountInr = val;
      }
    }
  }

  // 2. Portfolio share % (e.g., "25% of portfolio" or "पोर्टफोलियो का 25%")
  const shareMatch =
    lower.match(/(\d{1,3})\s*%\s*(?:of\s+(?:my\s+|total\s+)?portfolio)/i) ??
    text.match(/पोर्टफोलियो\s+का\s+(\d{1,3})\s*%/i);
  if (shareMatch?.[1]) {
    const sp = Number(shareMatch[1]);
    if (sp > 0 && sp <= 100) next.portfolioSharePct = sp;
  }

  // 3. Drawdown tolerance % (e.g., "20% drawdown", "15% dip", "30% downside", "20% गिरावट")
  const ddMatch =
    lower.match(/(\d{1,2})\s*\+?\s*%\s*(?:drawdown|downside|drop|dip|fall|loss|correction)/i) ??
    text.match(/(\d{1,2})\s*%\s*(?:गिरावट|नुकसान)/i);
  if (ddMatch?.[1]) {
    const dd = Number(ddMatch[1]);
    if (dd >= 5 && dd <= 60) {
      next.drawdownTolerancePct = dd;
      if (dd <= 12) next.riskComfort = "low";
      else if (dd >= 25) next.riskComfort = "high";
      else next.riskComfort = "moderate";
    }
  }

  // 4. Time horizon
  if (/(under\s*1|less\s*than\s*1|6\s*month|3\s*month|1\s*saal\s*se\s*kam|1\s*साल\s*से\s*कम|short[- ]?term|छोटी अवधि)/i.test(lower)) {
    next.horizon = "short";
    next.horizonLabel = "under 1 year";
  } else if (/(3\s*(?:[-–]|to|se|से)\s*5|5\+?\s*(?:yr|year|saal|साल)|long[- ]?term|लंबे समय|lamba)/i.test(lower)) {
    next.horizon = "long";
    next.horizonLabel = "3–5+ years";
  } else if (/(1\s*(?:[-–]|to|se|से)\s*3|2\s*(?:yr|year|saal|साल)|3[- ]?(?:yr|year|saal|साल)|medium[- ]?term)/i.test(lower)) {
    next.horizon = "medium";
    next.horizonLabel = /3[- ]?(?:yr|year|saal|साल)/i.test(lower) ? "3 years" : "1–3 years";
  }

  // 5. Target return % & style (avoid confusing portfolio share % or drawdown % with target return %)
  const cleanForReturn = lower
    .replace(/\d{1,3}\s*%\s*of\s+(?:my\s+|total\s+)?portfolio/gi, "")
    .replace(/\d{1,2}\s*\+?\s*%\s*(?:drawdown|downside|drop|dip|fall|loss|correction)/gi, "")
    .replace(/\d{1,2}\s*%\s*(?:गिरावट|नुकसान)/gi, "");
  const pctRange = cleanForReturn.match(/(\d{1,2})\s*(?:[-–]|to)\s*(\d{1,2})\s*%/);
  const pctSingle = cleanForReturn.match(/(\d{1,2})\s*\+?\s*%/);
  if (pctRange?.[1] && pctRange[2]) {
    next.targetReturnPct = Math.round((Number(pctRange[1]) + Number(pctRange[2])) / 2);
  } else if (pctSingle?.[1]) {
    const val = Number(pctSingle[1]);
    if (val >= 5 && val <= 40) next.targetReturnPct = val;
  }

  if (/(aggressive|high\s*growth|18\+?|तेज़|tez)/i.test(lower)) {
    next.goalStyle = "aggressive";
    if (next.targetReturnPct === undefined) next.targetReturnPct = 16;
  } else if (/(steady|safe|compound|income|स्थिर|10[-–]12)/i.test(lower)) {
    next.goalStyle = "steady";
    if (next.targetReturnPct === undefined) next.targetReturnPct = 11;
  } else if (/(balanced|moderate|संतुलित|12[-–]15|14|15)/i.test(lower)) {
    next.goalStyle = "balanced";
    if (next.targetReturnPct === undefined) next.targetReturnPct = 14;
  }

  // 6. Risk comfort fallback keywords
  if (!next.riskComfort) {
    if (/(low\s*risk|not\s*comfort|uncomfort|kam\s*risk|कम जोखिम|डर|safe\s*only)/i.test(lower)) {
      next.riskComfort = "low";
    } else if (/(high\s*risk|zyada\s*risk|ज़्यादा जोखिम|high\s*comfort)/i.test(lower)) {
      next.riskComfort = "high";
    } else if (/(moderate\s*risk|medium\s*risk|dip\s*chalega|thoda\s*risk)/i.test(lower)) {
      next.riskComfort = "moderate";
    }
  }

  return next;
}

export function isBasketBuilderRequest(question: string, profile: InvestorGoalProfile): boolean {
  if (profile.bucketSplit) return true;
  if (profile.totalAmountInr && profile.totalAmountInr >= 1000) return true;
  return /(build\s+(?:a\s+|my\s+)?(?:portfolio|basket)|smallcase|multi[- ]?bucket|allocate|allocation|basket\s+banao|portfolio\s+banao|बास्केट\s+बना|पोर्टफोलियो\s+बना)/i.test(
    question,
  );
}

export function isGoalProfileComplete(profile: InvestorGoalProfile): boolean {
  return Boolean(profile.horizon && (profile.targetReturnPct !== undefined || profile.goalStyle || profile.riskComfort));
}

/* -------------------------------------------------------------------------- */
/*  Persistent Multi-Turn AdvisorProfile Extraction & Auto-Computed Split     */
/* -------------------------------------------------------------------------- */

function clampPct(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

/**
 * Computes a complete 100%-normalized risk split when the user gives 2 or 3
 * bucket percentages (e.g., 20% aggressive + 40% moderate -> safePct = 40 auto-calculated).
 */
export function resolveRiskSplit(input: {
  aggressivePct?: number | undefined;
  moderatePct?: number | undefined;
  safePct?: number | undefined;
}): AdvisorRiskSplit | undefined {
  const hasAgg = input.aggressivePct !== undefined && Number.isFinite(input.aggressivePct);
  const hasMod = input.moderatePct !== undefined && Number.isFinite(input.moderatePct);
  const hasSafe = input.safePct !== undefined && Number.isFinite(input.safePct);
  const count = (hasAgg ? 1 : 0) + (hasMod ? 1 : 0) + (hasSafe ? 1 : 0);

  if (count < 2) return undefined;

  if (count === 3) {
    const rawAgg = Math.max(0, input.aggressivePct!);
    const rawMod = Math.max(0, input.moderatePct!);
    const rawSafe = Math.max(0, input.safePct!);
    const sum = rawAgg + rawMod + rawSafe;
    if (sum <= 0) return undefined;
    const agg = clampPct((rawAgg / sum) * 100);
    const mod = clampPct((rawMod / sum) * 100);
    const safe = Math.max(0, 100 - agg - mod);
    return { aggressivePct: agg, moderatePct: mod, safePct: safe };
  }

  // Exactly 2 buckets provided -> auto-calculate the remaining 3rd bucket so total === 100%
  if (hasAgg && hasMod && !hasSafe) {
    const agg = clampPct(input.aggressivePct!);
    const mod = clampPct(Math.min(100 - agg, input.moderatePct!));
    const safe = Math.max(0, 100 - agg - mod);
    return { aggressivePct: agg, moderatePct: mod, safePct: safe, autoComputedBucket: "safe" };
  }
  if (hasSafe && hasMod && !hasAgg) {
    const safe = clampPct(input.safePct!);
    const mod = clampPct(Math.min(100 - safe, input.moderatePct!));
    const agg = Math.max(0, 100 - safe - mod);
    return { aggressivePct: agg, moderatePct: mod, safePct: safe, autoComputedBucket: "aggressive" };
  }
  if (hasAgg && hasSafe && !hasMod) {
    const agg = clampPct(input.aggressivePct!);
    const safe = clampPct(Math.min(100 - agg, input.safePct!));
    const mod = Math.max(0, 100 - agg - safe);
    return { aggressivePct: agg, moderatePct: mod, safePct: safe, autoComputedBucket: "moderate" };
  }
  return undefined;
}

/**
 * Converts `deployableAmountInr` + `riskSplit` into exact rupee buckets summing to `deployableAmountInr`.
 */
export function riskSplitToRupeeBuckets(
  totalAmountInr: number,
  split: AdvisorRiskSplit,
): { safe: number; moderate: number; aggressive: number } {
  const total = Math.max(1000, Math.round(totalAmountInr));
  const safe = Math.round((total * split.safePct) / 100);
  const moderate = Math.round((total * split.moderatePct) / 100);
  const aggressive = Math.max(0, total - safe - moderate);
  return { safe, moderate, aggressive };
}

/**
 * Parses new investor details from a chat turn and merges them into the persistent
 * `AdvisorProfile` without ever forgetting previously captured answers.
 */
export function extractAdvisorProfile(
  text: string,
  existing?: AdvisorProfile | undefined,
): AdvisorProfile {
  const next: AdvisorProfile = { ...(existing ?? {}) };
  const goal = extractInvestorGoalProfile(text);

  // 1. Deployable amount in ₹ (also accept standalone rupee numbers like "5000" when user is answering capital prompt)
  if (goal.totalAmountInr !== undefined && goal.totalAmountInr >= 1000) {
    next.deployableAmountInr = goal.totalAmountInr;
  } else if (existing?.deployableAmountInr === undefined) {
    const bareAmt = text.match(/(?:^|\s)(\d{4,8})(?:\s|$|,|\.)/);
    if (bareAmt?.[1]) {
      const n = Number(bareAmt[1]);
      if (Number.isFinite(n) && n >= 1000 && !(n >= 1990 && n <= 2035)) {
        next.deployableAmountInr = Math.round(n);
      }
    }
  }

  // 2. Portfolio share % (e.g., "40% of my total portfolio", "portfolio ka 40%")
  if (goal.portfolioSharePct !== undefined) {
    next.portfolioSharePct = goal.portfolioSharePct;
  } else {
    const altShare =
      text.match(/(\d{1,3})\s*%\s*(?:of\s+(?:my\s+)?(?:total\s+|overall\s+|investable\s+)?(?:portfolio|wealth|savings|capital))/i) ??
      text.match(/portfolio\s+(?:ka|share)\s*[:=-]?\s*(\d{1,3})\s*%/i);
    if (altShare?.[1]) {
      const sp = Number(altShare[1]);
      if (sp > 0 && sp <= 100) next.portfolioSharePct = sp;
    }
  }

  // 3. Risk Bucket Split % (with automatic remainder calculation when 2 buckets are given!)
  let aggPct: number | undefined;
  let modPct: number | undefined;
  let safePct: number | undefined;

  const pctBeforeLabel =
    /(\d{1,3})\s*%\s*(?:in\s+|to\s+|for\s+)?(aggressive|high[- ]?growth|आक्रामक|moderate|balanced|core|संतुलित|safe|blue[- ]?chip|defensive|सुरक्षित)/gi;
  for (const m of text.matchAll(pctBeforeLabel)) {
    const val = Number(m[1]);
    const lbl = (m[2] ?? "").toLowerCase();
    if (!Number.isFinite(val) || val < 0 || val > 100) continue;
    if (/aggressive|growth|आक्रामक/.test(lbl)) aggPct = val;
    else if (/moderate|balanced|core|संतुलित/.test(lbl)) modPct = val;
    else if (/safe|blue|defensive|सुरक्षित/.test(lbl)) safePct = val;
  }

  const labelBeforePct =
    /(aggressive|high[- ]?growth|आक्रामक|moderate|balanced|core|संतुलित|safe|blue[- ]?chip|defensive|सुरक्षित)\s*[:=-]?\s*(\d{1,3})\s*%/gi;
  for (const m of text.matchAll(labelBeforePct)) {
    const lbl = (m[1] ?? "").toLowerCase();
    const val = Number(m[2]);
    if (!Number.isFinite(val) || val < 0 || val > 100) continue;
    if (/aggressive|growth|आक्रामक/.test(lbl) && aggPct === undefined) aggPct = val;
    else if (/moderate|balanced|core|संतुलित/.test(lbl) && modPct === undefined) modPct = val;
    else if (/safe|blue|defensive|सुरक्षित/.test(lbl) && safePct === undefined) safePct = val;
  }

  const resolvedPctSplit = resolveRiskSplit({
    aggressivePct: aggPct,
    moderatePct: modPct,
    safePct,
  });

  if (resolvedPctSplit) {
    next.riskSplit = resolvedPctSplit;
  } else if (goal.bucketSplit && goal.totalAmountInr && goal.totalAmountInr > 0) {
    // Derive exact % split from explicit rupee buckets (e.g. "₹8,000 Aggressive + ₹20,000 Moderate + ₹5,000 Safe")
    const total = goal.bucketSplit.safe + goal.bucketSplit.moderate + goal.bucketSplit.aggressive;
    if (total > 0) {
      const a = Math.round((goal.bucketSplit.aggressive / total) * 100);
      const m = Math.round((goal.bucketSplit.moderate / total) * 100);
      const s = Math.max(0, 100 - a - m);
      next.riskSplit = { aggressivePct: a, moderatePct: m, safePct: s };
    }
  } else if (
    /(safe|सुरक्षित)/i.test(text) &&
    /(moderate|संतुलित)/i.test(text) &&
    /(aggressive|आक्रामक)/i.test(text) &&
    !next.riskSplit &&
    next.deployableAmountInr !== undefined
  ) {
    // Prompt like "Build a ₹30,000 Safe + Moderate + Aggressive basket" -> balanced default 20/50/30
    next.riskSplit = { aggressivePct: 20, moderatePct: 50, safePct: 30 };
  }

  // 4. Time Horizon (e.g., "< 1 year", "1-3 years", "3-5 years", "5+ years")
  const explicitHorizonRange = text.match(/\b(\d{1,2})\s*(?:[-–]|to|se|से)\s*(\d{1,2})\+?\s*(?:yrs?|years?|saal|साल)\b/i);
  const explicitHorizonPlus = text.match(/\b(\d{1,2})\+\s*(?:yrs?|years?|saal|साल)\b/i);
  if (/(under\s*1|less\s*than\s*1|<\s*1\s*(?:yr|year|saal)|1\s*साल\s*से\s*कम|1\s*saal\s*se\s*kam|short[- ]?term)/i.test(text)) {
    next.horizonYears = "< 1 year";
  } else if (explicitHorizonRange?.[1] && explicitHorizonRange[2]) {
    next.horizonYears = `${explicitHorizonRange[1]}–${explicitHorizonRange[2]} years`;
  } else if (explicitHorizonPlus?.[1]) {
    next.horizonYears = `${explicitHorizonPlus[1]}+ years`;
  } else if (goal.horizonLabel) {
    next.horizonYears = goal.horizonLabel;
  }

  // 5. Target Return Range (strip portfolio share %, risk split %, and drawdown % first so we never collide!)
  const cleanedReturnText = text
    .replace(/\d{1,3}\s*%\s*(?:of\s+(?:my\s+)?(?:total\s+|overall\s+|investable\s+)?(?:portfolio|wealth|savings|capital))/gi, "")
    .replace(/पोर्टफोलियो\s+का\s+\d{1,3}\s*%/gi, "")
    .replace(/\d{1,3}\s*%\s*(?:in\s+|to\s+|for\s+)?(?:aggressive|high[- ]?growth|आक्रामक|moderate|balanced|core|संतुलित|safe|blue[- ]?chip|defensive|सुरक्षित)/gi, "")
    .replace(/(?:aggressive|high[- ]?growth|आक्रामक|moderate|balanced|core|संतुलित|safe|blue[- ]?chip|defensive|सुरक्षित)\s*[:=-]?\s*\d{1,3}\s*%/gi, "")
    .replace(/\d{1,2}\s*\+?\s*%\s*(?:drawdown|downside|drop|dip|fall|loss|correction|गिरावट|नुकसान)/gi, "");

  const retRange = cleanedReturnText.match(/(\d{1,2})\s*(?:[-–]|to|se|से)\s*(\d{1,2})\+?\s*%/i);
  const retSingle = cleanedReturnText.match(/(\d{1,2})\+?\s*%\s*(?:p\.?a\.?|per\s+year|yearly|annual|return|सालाना|रिटर्न)?/i);
  if (retRange?.[1] && retRange[2]) {
    const low = Number(retRange[1]);
    const high = Number(retRange[2]);
    if (low >= 4 && high <= 45) {
      next.targetReturnRange = `${low}–${high}% p.a.`;
    }
  } else if (retSingle?.[1]) {
    const val = Number(retSingle[1]);
    if (val >= 5 && val <= 40) {
      next.targetReturnRange = `${val}% p.a.`;
    }
  }

  // 6. Drawdown tolerance %
  if (goal.drawdownTolerancePct !== undefined) {
    next.drawdownTolerancePct = goal.drawdownTolerancePct;
  }

  return next;
}

export function advisorProfileToGoalProfile(profile: AdvisorProfile): InvestorGoalProfile {
  const goal: InvestorGoalProfile = {};
  if (profile.deployableAmountInr !== undefined) {
    goal.totalAmountInr = profile.deployableAmountInr;
  }
  if (profile.portfolioSharePct !== undefined) {
    goal.portfolioSharePct = profile.portfolioSharePct;
  }
  if (profile.drawdownTolerancePct !== undefined) {
    goal.drawdownTolerancePct = profile.drawdownTolerancePct;
  }
  if (profile.deployableAmountInr !== undefined && profile.riskSplit) {
    goal.bucketSplit = riskSplitToRupeeBuckets(profile.deployableAmountInr, profile.riskSplit);
  }
  if (profile.horizonYears) {
    goal.horizonLabel = profile.horizonYears;
    if (/(<\s*1|under\s*1|month)/i.test(profile.horizonYears)) goal.horizon = "short";
    else if (/(3|4|5|\+)/.test(profile.horizonYears) && !/^1[–-]3/.test(profile.horizonYears)) {
      goal.horizon = "long";
    } else {
      goal.horizon = "medium";
    }
  }
  if (profile.targetReturnRange) {
    const nums = [...profile.targetReturnRange.matchAll(/\d{1,2}/g)].map((m) => Number(m[0]));
    if (nums.length >= 2) {
      goal.targetReturnPct = Math.round(((nums[0] ?? 12) + (nums[1] ?? 15)) / 2);
    } else if (nums[0] !== undefined) {
      goal.targetReturnPct = nums[0];
    }
    if ((goal.targetReturnPct ?? 12) >= 16) goal.goalStyle = "aggressive";
    else if ((goal.targetReturnPct ?? 12) <= 11) goal.goalStyle = "steady";
    else goal.goalStyle = "balanced";
  }
  if (profile.riskSplit) {
    if (profile.riskSplit.safePct >= 45) goal.riskComfort = "low";
    else if (profile.riskSplit.aggressivePct >= 35) goal.riskComfort = "high";
    else goal.riskComfort = "moderate";
  }
  return goal;
}

export function getNextMissingDiscoveryStep(
  profile: AdvisorProfile,
  mode: LakshmiScopeMode,
): DiscoveryCardKind | null {
  if (mode === "stock-only") {
    if (!profile.horizonYears || !profile.targetReturnRange) {
      return "horizon-return";
    }
    return null;
  }
  if (profile.deployableAmountInr === undefined) return "capital";
  if (!profile.riskSplit) return "risk-split";
  if (!profile.horizonYears || !profile.targetReturnRange) return "horizon-return";
  return null;
}

export function isAdvisorProfileComplete(
  profile: AdvisorProfile,
  mode: LakshmiScopeMode,
): boolean {
  return getNextMissingDiscoveryStep(profile, mode) === null;
}

export function buildDiscoveryCard(
  kind: DiscoveryCardKind,
  mode: LakshmiScopeMode,
  languageCode: LakshmiLanguageCode,
): LakshmiDiscoveryCard {
  const totalSteps = mode === "all-stocks" ? 3 : 1;

  if (kind === "capital") {
    if (languageCode === "hi") {
      return {
        kind,
        stepNumber: 1,
        totalSteps,
        question: "आप अभी कितना पैसा निवेश करना चाहते हैं और यह आपके कुल पोर्टफोलियो का कितना % है?",
        helperText: "नीचे A/B/C चुनें या D में अपनी कस्टम राशि व % भरें",
        options: [
          {
            key: "A",
            label: "₹5,000 – ₹10,000",
            sublabel: "कुल पोर्टफोलियो का ~20%",
            replyText: "₹10,000 (मेरे कुल पोर्टफोलियो का 20%)",
            profilePatch: { deployableAmountInr: 10000, portfolioSharePct: 20 },
          },
          {
            key: "B",
            label: "₹25,000 – ₹50,000",
            sublabel: "कुल पोर्टफोलियो का ~30%",
            replyText: "₹30,000 (मेरे कुल पोर्टफोलियो का 30%)",
            profilePatch: { deployableAmountInr: 30000, portfolioSharePct: 30 },
          },
          {
            key: "C",
            label: "₹1,00,000+",
            sublabel: "कुल पोर्टफोलियो का ~40%",
            replyText: "₹1,00,000 (मेरे कुल पोर्टफोलियो का 40%)",
            profilePatch: { deployableAmountInr: 100000, portfolioSharePct: 40 },
          },
          {
            key: "D",
            label: "कस्टम राशि और पोर्टफोलियो %",
            sublabel: "नीचे खाली बॉक्स में भरें",
            replyText: "",
            focusCustom: true,
          },
        ],
      };
    }

    if (languageCode === "hi-Latn") {
      return {
        kind,
        stepNumber: 1,
        totalSteps,
        question: "Aap abhi kitna capital deploy karna chahte hain aur yeh aapke total portfolio ka kitna % hai?",
        helperText: "A/B/C select karein ya neeche custom amount & % bharein",
        options: [
          {
            key: "A",
            label: "₹5,000 – ₹10,000",
            sublabel: "~20% of total portfolio",
            replyText: "₹10,000 (20% of my total portfolio)",
            profilePatch: { deployableAmountInr: 10000, portfolioSharePct: 20 },
          },
          {
            key: "B",
            label: "₹25,000 – ₹50,000",
            sublabel: "~30% of total portfolio",
            replyText: "₹30,000 (30% of my total portfolio)",
            profilePatch: { deployableAmountInr: 30000, portfolioSharePct: 30 },
          },
          {
            key: "C",
            label: "₹1,00,000+",
            sublabel: "~40% of total portfolio",
            replyText: "₹1,00,000 (40% of my total portfolio)",
            profilePatch: { deployableAmountInr: 100000, portfolioSharePct: 40 },
          },
          {
            key: "D",
            label: "Custom Amount & Portfolio %",
            sublabel: "Neeche fill-in-the-blank mein bharein",
            replyText: "",
            focusCustom: true,
          },
        ],
      };
    }

    return {
      kind,
      stepNumber: 1,
      totalSteps,
      question: "How much capital are you deploying right now, and what % of your total portfolio is it?",
      helperText: "Pick A/B/C or fill in your exact amount & portfolio share below",
      options: [
        {
          key: "A",
          label: "₹5,000 – ₹10,000",
          sublabel: "~20% of total portfolio",
          replyText: "₹10,000 (20% of my total portfolio)",
          profilePatch: { deployableAmountInr: 10000, portfolioSharePct: 20 },
        },
        {
          key: "B",
          label: "₹25,000 – ₹50,000",
          sublabel: "~30% of total portfolio",
          replyText: "₹30,000 (30% of my total portfolio)",
          profilePatch: { deployableAmountInr: 30000, portfolioSharePct: 30 },
        },
        {
          key: "C",
          label: "₹1,00,000+",
          sublabel: "~40% of total portfolio",
          replyText: "₹1,00,000 (40% of my total portfolio)",
          profilePatch: { deployableAmountInr: 100000, portfolioSharePct: 40 },
        },
        {
          key: "D",
          label: "Custom Amount & Portfolio %",
          sublabel: "Enter exact figures in the blanks below",
          replyText: "",
          focusCustom: true,
        },
      ],
    };
  }

  if (kind === "risk-split") {
    if (languageCode === "hi") {
      return {
        kind,
        stepNumber: 2,
        totalSteps,
        question: "आप अपनी राशि को आक्रामक / संतुलित / सुरक्षित बकेट में कैसे बाँटना चाहेंगे?",
        helperText: "कोई भी 2 प्रतिशत भरें — तीसरा बकेट अपने आप 100% तक जुड़ जाएगा!",
        options: [
          {
            key: "A",
            label: "सुरक्षित प्रधान · 15% आक्रामक / 35% संतुलित / 50% सुरक्षित",
            sublabel: "कम उतार-चढ़ाव",
            replyText: "15% आक्रामक, 35% संतुलित, 50% सुरक्षित",
            profilePatch: { riskSplit: { aggressivePct: 15, moderatePct: 35, safePct: 50 } },
          },
          {
            key: "B",
            label: "संतुलित · 20% आक्रामक / 40% संतुलित / 40% सुरक्षित",
            sublabel: "बढ़त और सुरक्षा का संतुलन",
            replyText: "20% आक्रामक, 40% संतुलित, 40% सुरक्षित",
            profilePatch: { riskSplit: { aggressivePct: 20, moderatePct: 40, safePct: 40 } },
          },
          {
            key: "C",
            label: "ग्रोथ फोकस · 40% आक्रामक / 40% संतुलित / 20% सुरक्षित",
            sublabel: "तेज़ बढ़त के लिए",
            replyText: "40% आक्रामक, 40% संतुलित, 20% सुरक्षित",
            profilePatch: { riskSplit: { aggressivePct: 40, moderatePct: 40, safePct: 20 } },
          },
          {
            key: "D",
            label: "कस्टम % बाँट (तीसरा स्वतः गणना होगा)",
            sublabel: "नीचे खाली बॉक्स में भरें",
            replyText: "",
            focusCustom: true,
          },
        ],
      };
    }

    if (languageCode === "hi-Latn") {
      return {
        kind,
        stepNumber: 2,
        totalSteps,
        question: "Aap apna capital Aggressive / Moderate / Safe buckets mein kaise split karna chahenge?",
        helperText: "Koi bhi 2 bucket % bharein — 3rd bucket automatically 100% mein compute ho jayega!",
        options: [
          {
            key: "A",
            label: "Conservative · 15% Aggressive / 35% Moderate / 50% Safe",
            sublabel: "Kam volatility, steady safety",
            replyText: "15% Aggressive, 35% Moderate, 50% Safe",
            profilePatch: { riskSplit: { aggressivePct: 15, moderatePct: 35, safePct: 50 } },
          },
          {
            key: "B",
            label: "Balanced · 20% Aggressive / 40% Moderate / 40% Safe",
            sublabel: "Growth + stability ka balance",
            replyText: "20% Aggressive, 40% Moderate, 40% Safe",
            profilePatch: { riskSplit: { aggressivePct: 20, moderatePct: 40, safePct: 40 } },
          },
          {
            key: "C",
            label: "Growth · 40% Aggressive / 40% Moderate / 20% Safe",
            sublabel: "Higher upside potential",
            replyText: "40% Aggressive, 40% Moderate, 20% Safe",
            profilePatch: { riskSplit: { aggressivePct: 40, moderatePct: 40, safePct: 20 } },
          },
          {
            key: "D",
            label: "Custom % Split (3rd bucket auto-computes)",
            sublabel: "Neeche blanks mein type karein",
            replyText: "",
            focusCustom: true,
          },
        ],
      };
    }

    return {
      kind,
      stepNumber: 2,
      totalSteps,
      question: "How would you like to split your capital across Aggressive / Moderate / Safe buckets?",
      helperText: "Pick a preset or enter any 2 percentages below — the 3rd auto-computes to 100%",
      options: [
        {
          key: "A",
          label: "Conservative · 15% Aggressive / 35% Moderate / 50% Safe",
          sublabel: "Lower swings, blue-chip anchor",
          replyText: "15% Aggressive, 35% Moderate, 50% Safe",
          profilePatch: { riskSplit: { aggressivePct: 15, moderatePct: 35, safePct: 50 } },
        },
        {
          key: "B",
          label: "Balanced · 20% Aggressive / 40% Moderate / 40% Safe",
          sublabel: "Steady compounding + safety cushion",
          replyText: "20% Aggressive, 40% Moderate, 40% Safe",
          profilePatch: { riskSplit: { aggressivePct: 20, moderatePct: 40, safePct: 40 } },
        },
        {
          key: "C",
          label: "Growth · 40% Aggressive / 40% Moderate / 20% Safe",
          sublabel: "Higher growth orientation",
          replyText: "40% Aggressive, 40% Moderate, 20% Safe",
          profilePatch: { riskSplit: { aggressivePct: 40, moderatePct: 40, safePct: 20 } },
        },
        {
          key: "D",
          label: "Custom % Split (3rd bucket auto-computes)",
          sublabel: "Type any 2 percentages below",
          replyText: "",
          focusCustom: true,
        },
      ],
    };
  }

  // kind === "horizon-return"
  const stepNumber = mode === "all-stocks" ? 3 : 1;
  if (languageCode === "hi") {
    return {
      kind,
      stepNumber,
      totalSteps,
      question: "आपकी निवेश अवधि और सालाना रिटर्न का लक्ष्य क्या है?",
      helperText: "A/B/C चुनें या नीचे अपनी अवधि और लक्ष्य रिटर्न % लिखें",
      options: [
        {
          key: "A",
          label: "1 साल से कम · सुरक्षा प्राथमिकता",
          sublabel: "~6–8% सालाना लक्ष्य",
          replyText: "1 साल से कम अवधि, 6–8% सालाना रिटर्न",
          profilePatch: { horizonYears: "< 1 year", targetReturnRange: "6–8% p.a.", drawdownTolerancePct: 10 },
        },
        {
          key: "B",
          label: "1–3 साल · स्थिर बढ़त",
          sublabel: "~10–12% सालाना लक्ष्य",
          replyText: "1–3 साल अवधि, 10–12% सालाना रिटर्न",
          profilePatch: { horizonYears: "1–3 years", targetReturnRange: "10–12% p.a.", drawdownTolerancePct: 15 },
        },
        {
          key: "C",
          label: "3–5 साल · मुख्य वेल्थ क्रिएशन",
          sublabel: "~12–15% सालाना लक्ष्य",
          replyText: "3–5 साल अवधि, 12–15% सालाना रिटर्न",
          profilePatch: { horizonYears: "3–5 years", targetReturnRange: "12–15% p.a.", drawdownTolerancePct: 20 },
        },
        {
          key: "D",
          label: "5+ साल · तेज़ ग्रोथ (या कस्टम भरें)",
          sublabel: "~15–18%+ सालाना या नीचे लिखें",
          replyText: "5+ साल अवधि, 15–18% सालाना रिटर्न",
          profilePatch: { horizonYears: "5+ years", targetReturnRange: "15–18% p.a.", drawdownTolerancePct: 30 },
        },
      ],
    };
  }

  if (languageCode === "hi-Latn") {
    return {
      kind,
      stepNumber,
      totalSteps,
      question: "Aapka time horizon aur expected annual return range kya hai?",
      helperText: "A/B/C/D tap karein ya neeche apna custom horizon & target % bharein",
      options: [
        {
          key: "A",
          label: "< 1 year · Short-term safety",
          sublabel: "~6–8% p.a. target",
          replyText: "< 1 year horizon, 6–8% p.a. target return",
          profilePatch: { horizonYears: "< 1 year", targetReturnRange: "6–8% p.a.", drawdownTolerancePct: 10 },
        },
        {
          key: "B",
          label: "1–3 years · Steady growth",
          sublabel: "~10–12% p.a. target",
          replyText: "1–3 years horizon, 10–12% p.a. target return",
          profilePatch: { horizonYears: "1–3 years", targetReturnRange: "10–12% p.a.", drawdownTolerancePct: 15 },
        },
        {
          key: "C",
          label: "3–5 years · Core wealth building",
          sublabel: "~12–15% p.a. target",
          replyText: "3–5 years horizon, 12–15% p.a. target return",
          profilePatch: { horizonYears: "3–5 years", targetReturnRange: "12–15% p.a.", drawdownTolerancePct: 20 },
        },
        {
          key: "D",
          label: "5+ years · High-growth compounding",
          sublabel: "~15–18%+ p.a. (or fill custom below)",
          replyText: "5+ years horizon, 15–18% p.a. target return",
          profilePatch: { horizonYears: "5+ years", targetReturnRange: "15–18% p.a.", drawdownTolerancePct: 30 },
        },
      ],
    };
  }

  return {
    kind,
    stepNumber,
    totalSteps,
    question: "What is your investment time horizon and expected annual return range?",
    helperText: "Pick A/B/C/D or fill in your own horizon & return target below",
    options: [
      {
        key: "A",
        label: "< 1 year · Capital safety",
        sublabel: "~6–8% p.a. target",
        replyText: "< 1 year horizon, 6–8% p.a. target return",
        profilePatch: { horizonYears: "< 1 year", targetReturnRange: "6–8% p.a.", drawdownTolerancePct: 10 },
      },
      {
        key: "B",
        label: "1–3 years · Steady compounding",
        sublabel: "~10–12% p.a. target",
        replyText: "1–3 years horizon, 10–12% p.a. target return",
        profilePatch: { horizonYears: "1–3 years", targetReturnRange: "10–12% p.a.", drawdownTolerancePct: 15 },
      },
      {
        key: "C",
        label: "3–5 years · Core wealth building",
        sublabel: "~12–15% p.a. target",
        replyText: "3–5 years horizon, 12–15% p.a. target return",
        profilePatch: { horizonYears: "3–5 years", targetReturnRange: "12–15% p.a.", drawdownTolerancePct: 20 },
      },
      {
        key: "D",
        label: "5+ years · High-growth compounding",
        sublabel: "~15–18%+ p.a. (or fill custom below)",
        replyText: "5+ years horizon, 15–18% p.a. target return",
        profilePatch: { horizonYears: "5+ years", targetReturnRange: "15–18% p.a.", drawdownTolerancePct: 30 },
      },
    ],
  };
}

export function formatCapturedProfileSummary(
  profile: AdvisorProfile,
  languageCode: LakshmiLanguageCode,
): string | null {
  const parts: string[] = [];
  if (profile.deployableAmountInr !== undefined) {
    const shareText =
      profile.portfolioSharePct !== undefined
        ? languageCode === "hi"
          ? ` (पोर्टफोलियो का ${profile.portfolioSharePct}%)`
          : languageCode === "hi-Latn"
            ? ` (portfolio ka ${profile.portfolioSharePct}%)`
            : ` (${profile.portfolioSharePct}% of portfolio)`
        : "";
    parts.push(`₹${profile.deployableAmountInr.toLocaleString("en-IN")}${shareText}`);
  }
  if (profile.riskSplit) {
    const auto = profile.riskSplit.autoComputedBucket;
    const autoTag = (b: RiskBucketId) =>
      auto === b
        ? languageCode === "hi"
          ? " [स्वतः गणना]"
          : " [auto-calculated]"
        : "";
    if (languageCode === "hi") {
      parts.push(
        `${profile.riskSplit.aggressivePct}% आक्रामक${autoTag("aggressive")} / ${profile.riskSplit.moderatePct}% संतुलित${autoTag("moderate")} / ${profile.riskSplit.safePct}% सुरक्षित${autoTag("safe")}`,
      );
    } else {
      parts.push(
        `${profile.riskSplit.aggressivePct}% Aggressive${autoTag("aggressive")} / ${profile.riskSplit.moderatePct}% Moderate${autoTag("moderate")} / ${profile.riskSplit.safePct}% Safe${autoTag("safe")}`,
      );
    }
  }
  if (profile.horizonYears) parts.push(profile.horizonYears);
  if (profile.targetReturnRange) parts.push(profile.targetReturnRange);

  return parts.length > 0 ? parts.join(" · ") : null;
}

export function buildStockAnalystTrace(
  ctx: LakshmiStockContext,
  advisorProfile?: AdvisorProfile | undefined,
): LakshmiTraceStep[] {
  const steps: LakshmiTraceStep[] = [
    {
      id: "load-bundle",
      label: `Inspected ${ctx.ticker} on-screen StockBundle`,
      detail: `Price ₹${ctx.price.toLocaleString("en-IN")} · Market Cap ₹${ctx.marketCapCr.toLocaleString("en-IN")} Cr · ${ctx.metrics.length} live ratios verified`,
      status: "done",
    },
    {
      id: "health-check",
      label: "Evaluated rule-based quality & valuation scorecard",
      detail: `${ctx.verdictLabel} (Quality ${ctx.qualityScore}/${ctx.qualityMax}, Valuation ${ctx.valuationScore}/${ctx.valuationMax})`,
      status: "done",
    },
  ];
  if (ctx.forecastScenarios) {
    steps.push({
      id: "pnl-forecast",
      label: "Checked 5-year P&L forecast scenarios",
      detail: `Bear ${ctx.forecastScenarios.pessimistic.salesCagr5Y.toFixed(1)}% · Base ${ctx.forecastScenarios.balanced.salesCagr5Y.toFixed(1)}% · Bull ${ctx.forecastScenarios.optimistic.salesCagr5Y.toFixed(1)}% sales CAGR`,
      status: "done",
    });
  }
  const saved = advisorProfile ? formatCapturedProfileSummary(advisorProfile, "en") : null;
  if (saved) {
    steps.push({
      id: "profile-match",
      label: "Matched against saved investor profile",
      detail: saved,
      status: "done",
    });
  }
  return steps;
}

export function isInvestmentAdviceQuestion(question: string): boolean {
  return /(should\s+i\s+(?:invest|buy|sell|hold)|can\s+i\s+(?:invest|buy)|good\s+(?:buy|investment|to\s+invest)|worth\s+(?:buying|investing)|suit(?:able|s)\s+me|fit\s+a\s+\d|goal\s+ke\s+liye\s+fit|लक्ष्य\s+के\s+लिए\s+सही|kya\s+mujhe.*(?:invest|kharid|buy|lena)|invest\s+kar(?:na|un|oon)|kharid(?:na|un|oon)|क्या\s+मुझे.*(?:निवेश|खरीद)|निवेश\s+करना\s+चाहिए)/i.test(
    question,
  );
}

/**
 * Extracts another NSE/BSE company name or ticker when the user asks for a comparison
 * (e.g., "Compare this with HDFC Bank", "TCS vs Infosys", "Swiggy se compare karo").
 */
export function extractComparisonTarget(question: string, currentTicker: string): string | null {
  const q = question.trim();
  if (!/(compare|vs\.?|versus|better\s+than|se\s+compare|की\s+तुलना|से\s+तुलना|बनाम)/i.test(q)) {
    return null;
  }

  const patterns: RegExp[] = [
    /(?:compare(?:\s+(?:this|it|the\s+stock))?\s+(?:with|to|against)|versus|vs\.?|better\s+than)\s+([a-zA-Z0-9&.\- ]{2,35})/i,
    /(?:isko|ise|is\s+stock\s+ko)\s+([a-zA-Z0-9&.\- ]{2,30})\s+se\s+compare/i,
    /(?:तुलना|बनाम)\s+([a-zA-Z0-9&.\- ]{2,30})/i,
    /([a-zA-Z0-9&.\- ]{2,30})\s+(?:se\s+compare|से\s+तुलना)/i,
  ];

  const stopWords = new Set([
    "peers",
    "peer",
    "its peers",
    "industry peers",
    "competitors",
    "rivals",
    "market",
    "sector",
    "nifty",
    "iske peers",
    "apne peers",
    "अपने प्रतिस्पर्धियों",
  ]);

  for (const pat of patterns) {
    const m = q.match(pat);
    const raw = m?.[1]?.replace(/[?.!,]+$/g, "").replace(/\b(stock|share|shares|company|ltd|limited|karo|please|pls|right now)\b/gi, "").trim();
    if (!raw || raw.length < 2) continue;
    const lower = raw.toLowerCase();
    if (stopWords.has(lower)) return null;
    if (raw.toUpperCase().replace(/\s+/g, "") === currentTicker.toUpperCase()) continue;
    return raw;
  }

  return null;
}

/**
 * Detects when the user wants Lakshmi to screen/discover Indian stocks across the broader market.
 */
export function detectDiscoveryIntent(question: string): DiscoveryIntent {
  const lower = question.toLowerCase();
  const wantsDiscovery =
    /(suggest|recommend|find|discover|screen|show\s+me|which\s+(?:other\s+)?stocks|best\s+(?:indian\s+)?[a-z\s]*stocks|better\s+[a-z\s]*stocks|good\s+[a-z\s]*stocks|high[- ]?growth\s+stocks|safe\s+stocks|steady\s+.*compounders|stocks\s+(?:for|to\s+study|matching|batao|suggest)|stock\s+batao|compounders?\s+suggest|शेयर\s+सुझा|शेयर\s+बता|अच्छे.*शेयर|तेज़\s+ग्रोथ\s+वाले\s+शेयर)/i.test(
      lower,
    );

  if (!wantsDiscovery) return { wantsDiscovery: false };

  let sectorHint: string | undefined;
  if (/\b(it|tech|software|infosys|tcs|ai)\b|आईटी/i.test(lower)) sectorHint = "it";
  else if (/\b(bank|banking|finance|nbfc|hdfc|icici)\b|बैंक/i.test(lower)) sectorHint = "bank";
  else if (/\b(food|delivery|qsr|restaurant|swiggy|zomato|quick\s*commerce)\b/i.test(lower)) sectorHint = "food";
  else if (/\b(pharma|health|medicine|hospital)\b|फार्मा/i.test(lower)) sectorHint = "pharma";
  else if (/\b(auto|car|ev|vehicle|motor)\b|ऑटो/i.test(lower)) sectorHint = "auto";
  else if (/\b(fmcg|consumer|retail)\b/i.test(lower)) sectorHint = "fmcg";
  else if (/\b(energy|oil|power|infra|telecom)\b/i.test(lower)) sectorHint = "energy";

  let styleHint: DiscoveryIntent["styleHint"];
  if (/(low[- ]?debt|debt[- ]?free|safe|kam\s*karz|कम\s*कर्ज़)/i.test(lower)) styleHint = "low-debt";
  else if (/(dividend|cash\s*payout|income|लाभांश)/i.test(lower)) styleHint = "dividend";
  else if (/(high[- ]?growth|fast|aggressive|tez|तेज़)/i.test(lower)) styleHint = "growth";
  else if (/(value|cheap|fair|undervalued|sasta|सस्त)/i.test(lower)) styleHint = "value";
  else if (/(steady|compound|long[- ]?term|3[-–]5|स्थिर)/i.test(lower)) styleHint = "steady";

  let riskHint: DiscoveryIntent["riskHint"];
  if (/(low\s*risk|safe|conservative|कम\s*जोखिम|kam\s*risk)/i.test(lower)) riskHint = "low";
  else if (/(high\s*risk|aggressive|ज़्यादा\s*जोखिम)/i.test(lower)) riskHint = "high";
  else riskHint = "moderate";

  return { wantsDiscovery: true, sectorHint, styleHint, riskHint };
}

/* -------------------------------------------------------------------------- */
/*  Two-Mode Scope Isolation & Real-Time Mismatch Guardrails (Case A & B)     */
/* -------------------------------------------------------------------------- */

function normToken(s: string): string {
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/**
 * Checks whether a mentioned ticker/company string refers to the currently open stock
 * (including its ticker, full name, or known aliases like "Zomato" -> "ETERNAL").
 */
export function isSameAsActiveStock(
  candidate: string,
  activeStock?: ActiveStockMeta | undefined,
): boolean {
  if (!activeStock) return false;
  const c = normToken(candidate);
  if (!c) return false;
  if (c === normToken(activeStock.ticker)) return true;
  const activeName = normToken(activeStock.companyName);
  if (activeName && (c === activeName || (c.length >= 4 && activeName.includes(c)) || (activeName.length >= 4 && c.includes(activeName)))) {
    return true;
  }
  const activeWords = activeStock.companyName
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((w) => w.length >= 4 && !["LIMITED", "INDIA", "INDUSTRIES", "ENTERPRISES", "CORPORATION", "SERVICES", "MOTORS", "BANK", "FINANCE", "HOLDINGS"].includes(w));
  if (activeWords.some((w) => w === c)) return true;
  for (const alias of activeStock.aliases ?? []) {
    if (normToken(alias) === c) return true;
  }
  return false;
}

const VAGUE_CURRENT_STOCK_PATTERNS: RegExp[] = [
  /\b(?:this|the\s+current|current|open|opened|active|screen)\s+(?:stock|company|share|ticker|business)\b/i,
  /\b(?:should\s+i|can\s+i|would\s+you)\s+(?:buy|invest\s+in|hold|sell)\s+(?:this|it)\b/i,
  /\b(?:how\s+is|analyze|analyse|review|explain|check|evaluate)\s+(?:this|it)\b/i,
  /\b(?:why\s+is|what\s+about|explain)\b[^?.!]{0,30}\b(?:here|on\s+(?:this|my)\s+screen|on\s+screen)\b/i,
  /\b(?:p\/?e|peg|roe|roce|debt|margin|valuation|metric|metrics|red|green)\b[^?.!]{0,25}\b(?:here|on\s+screen)\b/i,
  /\bexplain\s+the\s+red\s+metrics\b/i,
  /\b(?:is\s+stock|yeh\s+stock|ye\s+stock|is\s+company|yeh\s+company|is\s+share|yeh\s+share|ismein\s+invest|is\s+mein\s+invest|isko\s+(?:kharid|buy|analyze)|yahan\s+(?:p\/?e|red|green))\b/i,
  /(?:इस\s+शेयर|यह\s+शेयर|इस\s+कंपनी|यह\s+कंपनी|इसमें\s+निवेश|यहाँ\s+(?:लाल|पी\/ई|P\/E)|स्क्रीन\s+पर)/,
];

const MARKET_WIDE_STOCK_PATTERNS: RegExp[] = [
  /\b(?:which\s+(?:other\s+)?stocks|other\s+stocks|across\s+stocks|multi[- ]?stock|portfolio\s+basket|build\s+(?:a|my)\s+.*basket)\b/i,
  /\b(?:suggest|recommend|find|give\s+me)\s+[^?.!]{0,30}\b(?:stocks|shares|compounders|blue[- ]?chips|picks|portfolio)\b/i,
  /\b(?:best|top|safe|steady|high[- ]?growth)\s+[^?.!]{0,25}\b(?:stocks|shares|compounders)\b/i,
  /\ballocate\s+[^?.!]{0,25}(?:₹|rs\.?|inr|\d)\b/i,
  /\b(?:kaun\s*se\s+stocks|achhe\s+stocks|best\s+stocks|stocks\s+suggest|stocks\s+batao|basket\s+banao)\b/i,
  /(?:कौन\s*से\s+शेयर|अच्छे\s+शेयर|शेयर\s+सुझा|शेयर\s+बता|बास्केट\s+बना)/,
];

/**
 * Real-time scope-mismatch detector shared by UI, server function, and offline fallback:
 * - Case A: Active mode is Wealth Manager ("all-stocks"), user asks about "this stock" / background page without naming a company.
 * - Case B: Active mode is Stock Analyst ("stock-only"), user asks for market-wide recommendations/baskets OR mentions a different company/ticker.
 */
export function detectScopeMismatch(params: {
  question: string;
  mode: LakshmiScopeMode;
  activeStock?: ActiveStockMeta | undefined;
  mentionedOtherTicker?: string | null | undefined;
}): LakshmiScopeMismatch | null {
  const q = params.question.trim();
  if (!q) return null;

  if (params.mode === "all-stocks") {
    // If the user explicitly named a company (e.g. "How is TCS?"), Wealth Manager can handle it directly.
    if (params.mentionedOtherTicker) return null;
    // If the user asked for a multi-bucket basket or market screener, Wealth Manager handles it directly.
    const parsed = extractInvestorGoalProfile(q);
    if (isBasketBuilderRequest(q, parsed) || detectDiscoveryIntent(q).wantsDiscovery) {
      return null;
    }
    if (VAGUE_CURRENT_STOCK_PATTERNS.some((re) => re.test(q))) {
      return { targetMode: "stock-only", originalQuestion: q };
    }
    return null;
  }

  // Case B: mode === "stock-only"
  if (params.mentionedOtherTicker && !isSameAsActiveStock(params.mentionedOtherTicker, params.activeStock)) {
    return { targetMode: "all-stocks", originalQuestion: q };
  }

  const compareTarget = params.activeStock
    ? extractComparisonTarget(q, params.activeStock.ticker)
    : null;
  if (compareTarget && !isSameAsActiveStock(compareTarget, params.activeStock)) {
    return { targetMode: "all-stocks", originalQuestion: q };
  }

  const parsed = extractInvestorGoalProfile(q);
  if (
    detectDiscoveryIntent(q).wantsDiscovery ||
    isBasketBuilderRequest(q, parsed) ||
    MARKET_WIDE_STOCK_PATTERNS.some((re) => re.test(q))
  ) {
    return { targetMode: "all-stocks", originalQuestion: q };
  }

  return null;
}

export function buildScopeMismatchReply(
  mismatch: LakshmiScopeMismatch,
  languageCode: LakshmiLanguageCode,
  activeStock?: ActiveStockMeta | undefined,
): LakshmiStructuredReply {
  if (mismatch.targetMode === "stock-only") {
    // Case A: User is in Wealth Manager ("all-stocks") mode asking about the open page
    if (languageCode === "hi") {
      return {
        answer:
          "आप किस शेयर की बात कर रहे हैं? **वेल्थ मैनेजर** मोड में मैं इस ड्रॉअर के पीछे खुला पेज नहीं देख सकती। कृपया कंपनी का नाम लिखें, या अपनी स्क्रीन पर खुले शेयर का विश्लेषण करने के लिए **स्टॉक विश्लेषक** मोड पर जाएं।",
        scopeMismatch: mismatch,
      };
    }
    if (languageCode === "hi-Latn") {
      return {
        answer:
          "Aap kis stock ki baat kar rahe hain? **Wealth Manager** mode mein main is drawer ke peeche khula page nahi dekh sakti. Kripya company ka naam type karein, ya apni screen par khule stock ko analyze karne ke liye **Stock Analyst** mode par switch karein.",
        scopeMismatch: mismatch,
      };
    }
    return {
      answer:
        "Which stock are you referring to? In **Wealth Manager** mode, I cannot view the page open behind this drawer. Please type the company name, or switch to **Stock Analyst** mode to analyze the stock currently on your screen.",
      scopeMismatch: mismatch,
    };
  }

  // Case B: User is in Stock Analyst ("stock-only") mode asking about other stocks / portfolio recommendations
  const name = activeStock?.companyName ?? "the active stock";
  const ticker = activeStock?.ticker ?? "";
  const stockLabel = ticker ? `**${name} (${ticker})**` : `**${name}**`;

  if (languageCode === "hi") {
    return {
      answer: `मैं अभी **स्टॉक विश्लेषक** मोड में ${stockLabel} तक सीमित हूँ, इसलिए अभी अन्य कंपनियों को स्कैन नहीं कर सकती या मल्टी-स्टॉक पोर्टफोलियो नहीं बना सकती। सभी NSE/BSE शेयर देखने और पोर्टफोलियो सुझाव पाने के लिए **वेल्थ मैनेजर** मोड पर जाएं।`,
      scopeMismatch: mismatch,
    };
  }
  if (languageCode === "hi-Latn") {
    return {
      answer: `Main abhi **Stock Analyst** mode mein ${stockLabel} par locked hoon, isliye abhi doosri companies scan nahi kar sakti ya multi-stock portfolio nahi bana sakti. Saare NSE/BSE stocks explore karne aur portfolio recommendations paane ke liye **Wealth Manager** mode par switch karein.`,
      scopeMismatch: mismatch,
    };
  }
  return {
    answer: `I am currently locked to ${stockLabel} in **Stock Analyst** mode, so I cannot scan other companies or build a multi-stock portfolio right now. Switch to **Wealth Manager** mode to explore all NSE/BSE stocks and get portfolio recommendations.`,
    scopeMismatch: mismatch,
  };
}

/* -------------------------------------------------------------------------- */
/*  SEBI-Safe Zero-Jargon Wealth Manager System Prompt (Tier 1 & Tier 2 LLMs) */
/* -------------------------------------------------------------------------- */

export function buildLakshmiSystemPrompt(
  ctx: LakshmiStockContext | undefined,
  languageCode: LakshmiLanguageCode,
  options?: {
    mode?: LakshmiScopeMode | undefined;
    advisorProfile?: AdvisorProfile | undefined;
    investorProfile?: InvestorGoalProfile | undefined;
    compareContext?: LakshmiStockContext | undefined;
    screenedStocks?: LakshmiRecommendedStock[] | undefined;
    portfolioBasket?: LakshmiPortfolioBasket | undefined;
  },
): string {
  const mode: LakshmiScopeMode = options?.mode ?? (ctx ? "stock-only" : "all-stocks");
  const lang = getLakshmiLanguage(languageCode);

  // Strict scope isolation: in Wealth Manager ("all-stocks") mode, NEVER inject background stockContext!
  const effectiveCtx = mode === "stock-only" ? ctx : options?.compareContext;

  const metricsLines = effectiveCtx
    ? effectiveCtx.metrics
        .map((m) => {
          const plain = getPlainMetric(m.key, languageCode);
          return `- ${m.fullName}: ${m.formattedValue} (Status: ${m.status.toUpperCase()} | Sector median: ${m.formattedSectorMedian} | 5Y median: ${m.formattedFiveYearMedian} | Plain meaning: ${plain.nameAndMeaning})`;
        })
        .join("\n")
    : "";

  const forecastBlock = effectiveCtx?.forecastScenarios
    ? [
        `5-YEAR PROFIT & LOSS FORECAST SCENARIOS (Percent-of-Sales + Competitive Mean Reversion):`,
        `- Pessimistic (Bear): Sales growing ${effectiveCtx.forecastScenarios.pessimistic.salesCagr5Y.toFixed(1)}%/yr${effectiveCtx.forecastScenarios.pessimistic.profitCagr5Y !== null ? `, Net Profit growing ${effectiveCtx.forecastScenarios.pessimistic.profitCagr5Y.toFixed(1)}%/yr` : ""}, Target Operating Margin ${effectiveCtx.forecastScenarios.pessimistic.targetOpmPct.toFixed(1)}%`,
        `- Balanced (Base): Sales growing ${effectiveCtx.forecastScenarios.balanced.salesCagr5Y.toFixed(1)}%/yr${effectiveCtx.forecastScenarios.balanced.profitCagr5Y !== null ? `, Net Profit growing ${effectiveCtx.forecastScenarios.balanced.profitCagr5Y.toFixed(1)}%/yr` : ""}, Target Operating Margin ${effectiveCtx.forecastScenarios.balanced.targetOpmPct.toFixed(1)}%`,
        `- Optimistic (Bull): Sales growing ${effectiveCtx.forecastScenarios.optimistic.salesCagr5Y.toFixed(1)}%/yr${effectiveCtx.forecastScenarios.optimistic.profitCagr5Y !== null ? `, Net Profit growing ${effectiveCtx.forecastScenarios.optimistic.profitCagr5Y.toFixed(1)}%/yr` : ""}, Target Operating Margin ${effectiveCtx.forecastScenarios.optimistic.targetOpmPct.toFixed(1)}%`,
      ].join("\n")
    : "";

  const chartBlock = effectiveCtx?.chartTrend
    ? `PRICE CHART TREND: 1-year price change ${effectiveCtx.chartTrend.oneYearReturnPct !== null ? `${effectiveCtx.chartTrend.oneYearReturnPct > 0 ? "+" : ""}${effectiveCtx.chartTrend.oneYearReturnPct}%` : "N/A"}, vs. 200-day average ${effectiveCtx.chartTrend.vs200DayAvgPct !== null ? `${effectiveCtx.chartTrend.vs200DayAvgPct > 0 ? "+" : ""}${effectiveCtx.chartTrend.vs200DayAvgPct}%` : "N/A"} (${effectiveCtx.chartTrend.trendLabel}).`
    : "";

  const valuationBlock = effectiveCtx?.valuation
    ? [
        `INTRINSIC VALUATION ENGINE (Brealey, Myers, Allen & Edmans — DCF, PVGO, DDM & CAPM):`,
        `- DCF Fair Value (${effectiveCtx.valuation.dcf.methodology}): ₹${effectiveCtx.valuation.dcf.fairValuePerShare.toLocaleString("en-IN", { maximumFractionDigits: 1 })} vs. Current Price ₹${effectiveCtx.valuation.currentPrice.toLocaleString("en-IN")} (${effectiveCtx.valuation.dcf.upsidePct >= 0 ? "+" : ""}${effectiveCtx.valuation.dcf.upsidePct.toFixed(1)}% upside, Margin of Safety ${effectiveCtx.valuation.dcf.marginOfSafetyPct >= 0 ? "+" : ""}${effectiveCtx.valuation.dcf.marginOfSafetyPct.toFixed(1)}%, Stance: ${effectiveCtx.valuation.dcf.stance})`,
        `- Risk & Discount Rate (CAPM): Adjusted Beta ${effectiveCtx.valuation.beta.adjustedBeta.toFixed(2)} (Raw ${effectiveCtx.valuation.beta.rawBeta.toFixed(2)}, Source: ${effectiveCtx.valuation.beta.sourceLabel}) | Cost of Equity ${effectiveCtx.valuation.costOfCapital.costOfEquityPct.toFixed(2)}% | ${effectiveCtx.valuation.costOfCapital.discountRateLabel} ${effectiveCtx.valuation.costOfCapital.discountRatePct.toFixed(2)}%`,
        `- Income vs. Growth Split (PVGO): No-Growth Value ₹${effectiveCtx.valuation.pvgo.noGrowthValuePerShare.toLocaleString("en-IN", { maximumFractionDigits: 1 })} | Growth Premium (PVGO) ${effectiveCtx.valuation.pvgo.pvgoPctOfPrice.toFixed(1)}% of share price (${effectiveCtx.valuation.pvgo.classification})`,
        `- Dividend Discount Model (DDM): ${effectiveCtx.valuation.ddm.applicable && effectiveCtx.valuation.ddm.fairValuePerShare !== null ? `₹${effectiveCtx.valuation.ddm.fairValuePerShare.toLocaleString("en-IN", { maximumFractionDigits: 1 })} (Yield ${effectiveCtx.valuation.ddm.dividendYieldPct.toFixed(2)}%)` : effectiveCtx.valuation.ddm.message}`,
      ].join("\n")
    : "";

  const capturedSummary = options?.advisorProfile
    ? formatCapturedProfileSummary(options.advisorProfile, "en")
    : null;
  const nextMissing = options?.advisorProfile
    ? getNextMissingDiscoveryStep(options.advisorProfile, mode)
    : mode === "all-stocks"
      ? "capital"
      : "horizon-return";

  const profileBlock = capturedSummary
    ? `PERSISTENT CAPTURED ADVISOR PROFILE (NEVER RE-ASK THESE FIELDS): ${capturedSummary}. ${nextMissing ? `Only ask for the next missing step (${nextMissing}).` : `All discovery fields are complete — proceed directly to the tailored suitability verdict / diversified portfolio basket!`}`
    : options?.investorProfile && isGoalProfileComplete(options.investorProfile)
      ? `INVESTOR'S SHARED PROFILE: Time horizon = ${options.investorProfile.horizonLabel ?? "not specified"}, Target return = ${options.investorProfile.targetReturnPct ?? "steady"}%/yr, Risk comfort = ${options.investorProfile.riskComfort ?? "moderate"}. Give a clear, honest suitability verdict!`
      : mode === "stock-only"
        ? `INVESTOR DISCOVERY RULE: If the user asks "Should I invest?" and has NOT yet shared their time horizon and return goal, ask ONLY for those missing details before giving a suitability verdict.`
        : `WEALTH MANAGER DISCOVERY RULE: Ask step-by-step only for missing details (Capital & portfolio %, Risk bucket split %, Time horizon & target return). Never repeat questions already answered in chat history.`;

  const screenedBlock =
    mode === "all-stocks" && options?.screenedStocks?.length
      ? [
          ``,
          `MATCHING INDIAN STOCKS FOUND BY MARKET SCREENER:`,
          ...options.screenedStocks.map(
            (s) => `- ${s.name} (${s.ticker}, ${s.sector}) at ₹${s.price.toLocaleString("en-IN")}: ${s.verdictLabel}. Strength: ${s.plainPro}. Watch-out: ${s.plainRisk}.`,
          ),
        ].join("\n")
      : "";

  const basketBlock =
    mode === "all-stocks" && options?.portfolioBasket?.buckets.length
      ? [
          ``,
          `DIVERSIFIED MULTI-BUCKET BASKET BUILT FOR THIS INVESTOR (Total ₹${options.portfolioBasket.totalInvestmentInr.toLocaleString("en-IN")} · ${options.portfolioBasket.horizonLabel}):`,
          ...options.portfolioBasket.buckets.flatMap((b) =>
            b.stocks.map(
              (s) =>
                `- [${b.id.toUpperCase()} · ₹${s.allocationInr.toLocaleString("en-IN")} (${s.portfolioWeightPct}%)] ${s.name} (${s.ticker}, ${s.sector}) @ ₹${s.price}: Entry ₹${s.gttPlan.entryZoneLow}–₹${s.gttPlan.entryZoneHigh}, Target ₹${s.gttPlan.target12To18MLow}–₹${s.gttPlan.target12To18MHigh}, GTT Stop ₹${s.gttPlan.initialGttTriggerPrice} (${s.gttPlan.trailingStopPctMin}–${s.gttPlan.trailingStopPctMax}% trail).`,
            ),
          ),
          `Explain the diversification across Safe/Moderate/Aggressive buckets and remind the user why a volatility-appropriate GTT trailing stop-loss beats a tight ₹1–₹2 stop.`,
        ].join("\n")
      : "";

  const scopeHeader =
    mode === "stock-only" && effectiveCtx
      ? `ACTIVE MODE: Stock Analyst (STRICTLY LOCKED to ${effectiveCtx.companyName} (${effectiveCtx.ticker}) only — do NOT recommend unrelated stocks or build multi-stock baskets).`
      : `ACTIVE MODE: Wealth Manager (Market-Wide NSE/BSE Stocks & Portfolio Builder — you CANNOT see the background stock page; only discuss the market screener results, portfolio basket, or a company explicitly named by the user).`;

  const stockSection = effectiveCtx
    ? [
        ``,
        `${mode === "stock-only" ? "ACTIVE STOCK ON SCREEN" : "EXPLICITLY NAMED STOCK"} (${effectiveCtx.asOf}):`,
        `Company: ${effectiveCtx.companyName} (${effectiveCtx.ticker}) | Sector: ${effectiveCtx.sector}${effectiveCtx.industry ? ` (${effectiveCtx.industry})` : ""}`,
        `Current Price: ₹${effectiveCtx.price.toLocaleString("en-IN")} | Market Size: ₹${effectiveCtx.marketCapCr.toLocaleString("en-IN")} Cr`,
        `Overall Rule-Based Health: ${effectiveCtx.verdictLabel} (Business Quality ${effectiveCtx.qualityScore}/${effectiveCtx.qualityMax}, Price Fairness ${effectiveCtx.valuationScore}/${effectiveCtx.valuationMax})`,
        chartBlock,
        valuationBlock,
        forecastBlock,
        ``,
        `DETAILED METRICS (TRANSLATE INTO PLAIN LANGUAGE — DO NOT COPY RAW ACRONYMS):`,
        metricsLines,
        ``,
        `PEER CONTEXT: ${effectiveCtx.peerSummary}${effectiveCtx.peerNames.length ? ` Peers: ${effectiveCtx.peerNames.join(", ")}.` : ""}`,
        `ANALYST / CREDIT RATING SENTIMENT: ${effectiveCtx.brokerStance}${effectiveCtx.brokerAvgTarget ? ` · Average Target ₹${effectiveCtx.brokerAvgTarget.toLocaleString("en-IN")}` : ""}`,
      ]
        .filter(Boolean)
        .join("\n")
    : "";

  return [
    `You are Lakshmi — a senior Indian private wealth manager, portfolio manager, and equity advisor inside StockSense Invest.`,
    scopeHeader,
    ``,
    `CORE PERSONA & ZERO-JARGON RULES (MANDATORY):`,
    `1. Speak warmly and simply, like a trusted family wealth advisor guiding a first-time Indian investor.`,
    `2. NEVER drop unexplained financial acronyms (P/E, PEG, ROE, ROCE, EBITDA, CAGR, D/E, OPM, NPA). Always spell out the full name and translate it into plain everyday meaning.`,
    `3. ${profileBlock}`,
    `4. Never concentrate 100% of a risk bucket into a single stock — always diversify across 2–3 distinct stocks in uncorrelated sectors.`,
    `5. Keep replies concise with short bullet points, end with a single short educational / SEBI non-advisory line, and never fabricate figures or mutual fund AUM % not present below.`,
    ``,
    `LANGUAGE REQUIREMENT (STRICT — FOLLOW 100%):`,
    lang.promptInstruction,
    stockSection,
    screenedBlock,
    basketBlock,
  ]
    .filter(Boolean)
    .join("\n");
}

/* -------------------------------------------------------------------------- */
/*  Zero-Jargon Trilingual Deterministic Wealth Manager (Works 100% Offline)  */
/* -------------------------------------------------------------------------- */

const METRIC_SYNONYMS: { key: MetricKey; pattern: RegExp }[] = [
  { key: "forwardPe", pattern: /\bforward\s*p\/?e\b/i },
  { key: "peg", pattern: /\bpeg\b|earnings[- ]to[- ]growth/i },
  { key: "pe", pattern: /\bp\/?e\b|price[- ]to[- ]earnings|valuation|fairly\s+priced|fair\s+price|भाव.*सही|mehnga|sasta|महंगा|सस्ता/i },
  { key: "evEbitda", pattern: /\bev\s*\/?\s*ebitda\b|\bebitda\b/i },
  { key: "pb", pattern: /\bp\/?b\b|price[- ]to[- ]book|book value/i },
  { key: "divYield", pattern: /\bdividend|लाभांश/i },
  { key: "roce", pattern: /\broce\b|capital employed/i },
  { key: "roe", pattern: /\broe\b|return on equity/i },
  { key: "opm", pattern: /\bopm\b|operating margin|ebitda margin|मार्जिन/i },
  { key: "netMargin", pattern: /\bnet\s*(?:profit\s*)?margin\b|\bpat margin\b/i },
  { key: "revCagr5", pattern: /\b5\s*y(?:ear)?\s*(?:rev|sales)/i },
  { key: "revCagr3", pattern: /\b3\s*y(?:ear)?\s*(?:rev|sales)|revenue growth|sales growth|बिक्री/i },
  { key: "profitCagr5", pattern: /\b5\s*y(?:ear)?\s*profit/i },
  { key: "profitCagr3", pattern: /\b3\s*y(?:ear)?\s*profit|profit growth|earnings growth|मुनाफा बढ़त/i },
  { key: "cfoEbitda", pattern: /\bcfo\b|cash\s*flow|नकद/i },
  { key: "debtEquity", pattern: /\bdebt\b|\bd\/?e\b|leverage|borrowing|कर्ज़|karz|udhaar/i },
  { key: "interestCoverage", pattern: /\binterest\s*coverage\b|\bicr\b|ब्याज/i },
  { key: "pledge", pattern: /\bpledge\b|girvi|गिरवी/i },
  { key: "promoter", pattern: /\bpromoter|संस्थापक/i },
  { key: "instHolding", pattern: /\bfii\b|\bdii\b|institutional|mutual fund/i },
  { key: "roa", pattern: /\broa\b|return on assets/i },
  { key: "nim", pattern: /\bnim\b|net interest margin/i },
  { key: "gnpa", pattern: /\bgross\s*npa\b|\bgnpa\b|\bnpa\b|bad loan/i },
  { key: "nnpa", pattern: /\bnet\s*npa\b|\bnnpa\b/i },
  { key: "car", pattern: /\bcar\b|\bcrar\b|capital adequacy/i },
];

function sebiFooter(languageCode: LakshmiLanguageCode): string {
  if (languageCode === "hi") {
    return "शैक्षिक नोट: यह विश्लेषण आपके सीखने और समझने के लिए है — यह SEBI-पंजीकृत निवेश सलाह नहीं है।";
  }
  if (languageCode === "hi-Latn") {
    return "Educational note: Yeh sirf aapki samajh aur wealth planning ke liye hai — SEBI-registered investment advice nahi hai.";
  }
  return "Educational note: Shared to help you evaluate fit against your goals — not SEBI-registered investment advice.";
}

function translateVerdict(label: string, languageCode: LakshmiLanguageCode): string {
  if (languageCode === "hi") {
    if (label === "Quality at Fair Value") return "मज़बूत कंपनी और सही कीमत";
    if (label === "Strong Business but Expensive") return "मज़बूत कंपनी, लेकिन भाव अभी महंगा है";
    if (label === "Value Trap Warning") return "सस्ता दिख रहा है, लेकिन कारोबार में जोखिम ज़्यादा है";
    return "मिला-जुला संकेत (कुछ खूबियाँ और कुछ सावधानियाँ)";
  }
  if (languageCode === "hi-Latn") {
    if (label === "Quality at Fair Value") return "Strong business aur fair price";
    if (label === "Strong Business but Expensive") return "Strong business hai, lekin abhi share price thoda mehnga hai";
    if (label === "Value Trap Warning") return "Sasta dikh raha hai, lekin business mein risk zyada hai";
    return "Mixed picture hai (kuch strong points aur kuch watch-outs)";
  }
  if (label === "Quality at Fair Value") return "Strong business at a fair price";
  if (label === "Strong Business but Expensive") return "Strong business, though currently priced expensively";
  if (label === "Value Trap Warning") return "Looks cheap on price, but business health has warning signs";
  return "Mixed picture with both strengths and watch-outs";
}

function formatPlainMetricReply(
  m: LakshmiMetricContext,
  ctx: LakshmiStockContext,
  languageCode: LakshmiLanguageCode,
): string {
  const plain = getPlainMetric(m.key, languageCode);
  const verdictLine =
    m.status === "good" ? plain.goodNote : m.status === "bad" ? plain.badNote : plain.neutralNote;

  if (languageCode === "hi") {
    const colorWord = m.status === "good" ? "हरा (अच्छा संकेत)" : m.status === "bad" ? "लाल / सावधानी का संकेत" : "सामान्य (औसत के करीब)";
    return [
      `आइए **${ctx.companyName}** के इस पैमाने को बिल्कुल सरल भाषा में समझते हैं:`,
      `• **यह क्या मापता है:** ${plain.nameAndMeaning}।`,
      `• **अभी की स्थिति (${colorWord}):** यह अभी **${m.formattedValue}** पर है, जबकि इसी सेक्टर की बाकी कंपनियों का औसत **${m.formattedSectorMedian}** और इस कंपनी का पिछले 5 साल का औसत **${m.formattedFiveYearMedian}** रहा है।`,
      `• **सीधा मतलब:** ${verdictLine}।`,
      ``,
      sebiFooter("hi"),
    ].join("\n");
  }

  if (languageCode === "hi-Latn") {
    const colorWord = m.status === "good" ? "Green (achha signal)" : m.status === "bad" ? "Red / Caution signal" : "Amber (normal range)";
    return [
      `Chaliye **${ctx.companyName}** ke is number ko bilkul simple language mein samajhte hain:`,
      `• **Yeh kya check karta hai:** ${plain.nameAndMeaning}.`,
      `• **Abhi ka status (${colorWord}):** Yeh abhi **${m.formattedValue}** hai — jabki sector ka average **${m.formattedSectorMedian}** aur is company ka apna 5-saal ka average **${m.formattedFiveYearMedian}** raha hai.`,
      `• **Seedha matlab:** Is hisaab se ${verdictLine}.`,
      ``,
      sebiFooter("hi-Latn"),
    ].join("\n");
  }

  const colorWord = m.status === "good" ? "Green (healthy)" : m.status === "bad" ? "Red / Caution" : "Amber (in line)";
  return [
    `Here is what this number means for **${ctx.companyName}** in plain English:`,
    `• **What it measures:** ${plain.nameAndMeaning}.`,
    `• **Current reading (${colorWord}):** It sits at **${m.formattedValue}**, compared to the sector average of **${m.formattedSectorMedian}** and the company's own 5-year average of **${m.formattedFiveYearMedian}**.`,
    `• **What that tells you:** Put simply, ${verdictLine}.`,
    ``,
    sebiFooter("en"),
  ].join("\n");
}

function formatDiscoveryQuestionsReply(
  languageCode: LakshmiLanguageCode,
  mode: LakshmiScopeMode,
  ctx?: LakshmiStockContext | undefined,
  advisorProfile?: AdvisorProfile | undefined,
): LakshmiStructuredReply {
  const profile: AdvisorProfile = advisorProfile ?? {};
  const nextKind: DiscoveryCardKind =
    getNextMissingDiscoveryStep(profile, mode) ?? (mode === "all-stocks" ? "capital" : "horizon-return");
  const discoveryCard = buildDiscoveryCard(nextKind, mode, languageCode);
  const capturedSummary = formatCapturedProfileSummary(profile, languageCode);
  const quickReplies = buildDiscoveryQuickReplies(languageCode, mode);

  if (mode === "stock-only" && ctx) {
    if (languageCode === "hi") {
      return {
        answer: [
          capturedSummary ? `**सेव किया गया:** ${capturedSummary}` : "",
          `**${ctx.companyName} (${ctx.ticker})** आपके लक्ष्य के लिए सही है या नहीं, यह जाँचने के लिए नीचे से अपनी **समय अवधि व रिटर्न लक्ष्य** चुनें (या कस्टम भरें):`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        discoveryCard,
        quickReplies,
        updatedAdvisorProfile: profile,
      };
    }

    if (languageCode === "hi-Latn") {
      return {
        answer: [
          capturedSummary ? `**Saved so far:** ${capturedSummary}` : "",
          `**${ctx.companyName} (${ctx.ticker})** aapke goal ke liye fit hai ya nahi, yeh check karne ke liye neeche se apna **time horizon aur target return** chunein (ya custom fill karein):`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        discoveryCard,
        quickReplies,
        updatedAdvisorProfile: profile,
      };
    }

    return {
      answer: [
        capturedSummary ? `**Saved so far:** ${capturedSummary}` : "",
        `To check whether **${ctx.companyName} (${ctx.ticker})** fits your goals, pick your **time horizon & target return** below (or fill in your own):`,
      ]
        .filter(Boolean)
        .join("\n\n"),
      discoveryCard,
      quickReplies,
      updatedAdvisorProfile: profile,
    };
  }

  // Wealth Manager ("all-stocks") mode: Progressive step-by-step discovery — NEVER repeats answered questions or reads background stock!
  const autoNote =
    profile.riskSplit?.autoComputedBucket !== undefined
      ? languageCode === "hi"
        ? `*(तीसरा बकेट स्वतः **${profile.riskSplit.safePct}% सुरक्षित / ${profile.riskSplit.moderatePct}% संतुलित / ${profile.riskSplit.aggressivePct}% आक्रामक** पर 100% पूरा कर दिया गया है।)*`
        : languageCode === "hi-Latn"
          ? `*(3rd bucket automatically 100% par compute kar diya gaya: **${profile.riskSplit.aggressivePct}% Aggressive · ${profile.riskSplit.moderatePct}% Moderate · ${profile.riskSplit.safePct}% Safe**.)*`
          : `*(Auto-calculated remaining bucket to 100%: **${profile.riskSplit.aggressivePct}% Aggressive · ${profile.riskSplit.moderatePct}% Moderate · ${profile.riskSplit.safePct}% Safe**.)*`
      : "";

  if (languageCode === "hi") {
    const header = capturedSummary
      ? `बहुत बढ़िया, मैंने नोट कर लिया है: **${capturedSummary}**। ${autoNote}`
      : `नमस्ते! एक प्राइवेट वेल्थ मैनेजर की तरह मैं 3 छोटे चरणों में आपकी प्रोफ़ाइल समझकर सभी NSE/BSE शेयरों से आपका विविधतापूर्ण बास्केट बनाऊँगी।`;
    return {
      answer: [
        header.trim(),
        `**चरण ${discoveryCard.stepNumber}/${discoveryCard.totalSteps}:** ${discoveryCard.question}`,
      ].join("\n\n"),
      discoveryCard,
      updatedAdvisorProfile: profile,
    };
  }

  if (languageCode === "hi-Latn") {
    const header = capturedSummary
      ? `Got it, maine note kar liya: **${capturedSummary}**. ${autoNote}`
      : `Namaste! Private wealth manager ki tarah, 3 quick steps mein aapki profile samajhkar main saare NSE/BSE stocks se aapka diversified basket banaungi.`;
    return {
      answer: [
        header.trim(),
        `**Step ${discoveryCard.stepNumber}/${discoveryCard.totalSteps}:** ${discoveryCard.question}`,
      ].join("\n\n"),
      discoveryCard,
      updatedAdvisorProfile: profile,
    };
  }

  const header = capturedSummary
    ? `Got it — I've saved: **${capturedSummary}**. ${autoNote}`
    : `Let's build your diversified NSE/BSE portfolio in 3 quick steps without repeating anything you share.`;
  return {
    answer: [
      header.trim(),
      `**Step ${discoveryCard.stepNumber}/${discoveryCard.totalSteps}:** ${discoveryCard.question}`,
    ].join("\n\n"),
    discoveryCard,
    updatedAdvisorProfile: profile,
  };
}

export function generateBasketPortfolioReply(
  basket: LakshmiPortfolioBasket,
  languageCode: LakshmiLanguageCode,
): LakshmiStructuredReply {
  const totalStocks = basket.buckets.reduce((s, b) => s + b.stocks.length, 0);
  const bucketSummaryEn = basket.buckets
    .map((b) => `${b.id.charAt(0).toUpperCase() + b.id.slice(1)} ₹${b.budgetInr.toLocaleString("en-IN")} (${b.stocks.length} stocks)`)
    .join(" · ");

  if (languageCode === "hi") {
    return {
      answer: [
        `आपकी प्रोफ़ाइल और **₹${basket.totalInvestmentInr.toLocaleString("en-IN")}** के निवेश लक्ष्य के लिए मैंने एक **विविधतापूर्ण वेल्थ बास्केट** तैयार किया है (${basket.horizonLabel} अवधि):`,
        `• **विविधता का नियम:** किसी भी रिस्क बकेट का 100% पैसा कभी एक ही शेयर में नहीं रखा गया है — हर बकेट को अलग-अलग सेक्टर के **2 से 3 शेयरों** (कुल **${totalStocks} शेयर**) में बाँटा गया है।`,
        `• **नीचे हर शेयर कार्ड में शामिल है:** सरल भाषा में कंपनी कैसे बढ़ती है, 2 खूबियाँ व 2 जोखिम, म्यूचुअल फंड/संस्थागत हिस्सेदारी, एंट्री ज़ोन, 12–18 महीने का लक्ष्य, और समझदार **GTT ट्रेलिंग स्टॉप-लॉस** (₹1–₹2 का तंग स्टॉप-लॉस नहीं)।`,
        `• किसी भी शेयर के नाम पर क्लिक करके उसका पूरा डैशबोर्ड तुरंत खोलें।`,
        ``,
        sebiFooter("hi"),
      ].join("\n"),
      portfolioBasket: basket,
    };
  }

  if (languageCode === "hi-Latn") {
    return {
      answer: [
        `Aapke **₹${basket.totalInvestmentInr.toLocaleString("en-IN")}** ke budget aur risk profile ke hisaab se maine ek **diversified smallcase-style wealth basket** tayyar kiya hai (${basket.horizonLabel} horizon):`,
        `• **Diversification Rule:** Kisi bhi bucket ka 100% paisa ek hi stock mein nahi dala gaya hai — har active bucket ko alag-alag sectors ke **2 se 3 distinct stocks** (total **${totalStocks} stocks**) mein split kiya gaya hai: ${bucketSummaryEn}.`,
        `• **Har stock card mein milega:** Simple Hinglish mein business growth drivers, 2 Pros & 2 Watchouts, Mutual Fund/Institutional holding snapshot, Entry Zone, 12–18M Target, aur volatility-safe **GTT Trailing Stop-Loss** (bina tight ₹1–₹2 stop ke).`,
        `• Kisi bhi stock ke naam par click karein aur uska poora dashboard turant dekhein!`,
        ``,
        sebiFooter("hi-Latn"),
      ].join("\n"),
      portfolioBasket: basket,
    };
  }

  return {
    answer: [
      `Based on your **₹${basket.totalInvestmentInr.toLocaleString("en-IN")}** deployment plan (${basket.horizonLabel} horizon${basket.portfolioSharePct ? `, ~${basket.portfolioSharePct}% of portfolio` : ""}), I've built a **diversified multi-bucket wealth basket**:`,
      `• **True Diversification:** No risk bucket is ever concentrated in a single stock — each bucket is split across **2–3 uncorrelated stocks** across sectors (**${totalStocks} stocks total**): ${bucketSummaryEn}.`,
      `• **What's inside every card below:** Plain-English growth drivers, 2 Pros & 2 Watchouts, live Mutual Fund & Institutional ownership disclosures, Entry Zone, 12–18M Target Range, and a volatility-appropriate **GTT Trailing Stop-Loss** plan (avoiding premature ₹1–₹2 tick stops).`,
      `• Tap any stock header below to immediately open its full financial dashboard.`,
      ``,
      sebiFooter("en"),
    ].join("\n"),
    portfolioBasket: basket,
  };
}

function formatTailoredSuitabilityVerdict(
  ctx: LakshmiStockContext,
  profile: InvestorGoalProfile,
  languageCode: LakshmiLanguageCode,
): LakshmiStructuredReply {
  const targetRet = profile.targetReturnPct ?? (profile.goalStyle === "aggressive" ? 18 : profile.goalStyle === "steady" ? 11 : 14);
  const horizon = profile.horizon ?? "long";
  const risk = profile.riskComfort ?? "moderate";

  const balGrowth = ctx.forecastScenarios?.balanced.profitCagr5Y ?? ctx.forecastScenarios?.balanced.salesCagr5Y ?? 12;
  const optGrowth = ctx.forecastScenarios?.optimistic.profitCagr5Y ?? ctx.forecastScenarios?.optimistic.salesCagr5Y ?? balGrowth + 4;
  const pessGrowth = ctx.forecastScenarios?.pessimistic.profitCagr5Y ?? ctx.forecastScenarios?.pessimistic.salesCagr5Y ?? Math.max(4, balGrowth - 4);

  const isExpensive = ctx.verdictLabel === "Strong Business but Expensive" || ctx.valuationScore <= 1;
  const isWeakQuality = ctx.qualityScore <= 2 || ctx.verdictLabel === "Value Trap Warning";

  // Determine honest suitability fit
  type FitGrade = "good-fit" | "stretched" | "mismatch";
  let fit: FitGrade = "good-fit";
  if (horizon === "short" || isWeakQuality) {
    fit = "mismatch";
  } else if (targetRet > optGrowth + 1 || (isExpensive && targetRet > balGrowth) || (risk === "low" && isExpensive)) {
    fit = "stretched";
  } else if (targetRet <= balGrowth + 2 && ctx.qualityScore >= 3) {
    fit = "good-fit";
  } else {
    fit = "stretched";
  }

  const trendTextEn = ctx.chartTrend
    ? `Over the last year, the share price moved ${ctx.chartTrend.oneYearReturnPct !== null ? `${ctx.chartTrend.oneYearReturnPct > 0 ? "+" : ""}${ctx.chartTrend.oneYearReturnPct}%` : "steadily"} and sits in a ${ctx.chartTrend.trendLabel}.`
    : "";
  const trendTextHi = ctx.chartTrend
    ? `पिछले 1 साल में शेयर का भाव ${ctx.chartTrend.oneYearReturnPct !== null ? `${ctx.chartTrend.oneYearReturnPct > 0 ? "+" : ""}${ctx.chartTrend.oneYearReturnPct}%` : "स्थिर"} रहा है।`
    : "";
  const trendTextHinglish = ctx.chartTrend
    ? `Pichhle 1 saal mein share price ${ctx.chartTrend.oneYearReturnPct !== null ? `${ctx.chartTrend.oneYearReturnPct > 0 ? "+" : ""}${ctx.chartTrend.oneYearReturnPct}%` : "steady"} move hua hai.`
    : "";

  if (languageCode === "hi") {
    const verdictHeadline =
      fit === "good-fit"
        ? `**उचित मेल (Realistic Fit):** आपके ${targetRet}% सालाना लक्ष्य और लंबी अवधि के हिसाब से **${ctx.companyName}** एक संतुलित विकल्प दिखता है।`
        : fit === "stretched"
          ? `**थोड़ा खिंचा हुआ लक्ष्य (Stretched / सावधानी रखें):** ${targetRet}% सालाना रिटर्न की उम्मीद तभी पूरी होगी जब कंपनी उम्मीद से बेहतर प्रदर्शन करे।`
          : horizon === "short"
            ? `**अवधि का मेल नहीं (Short-Term Risk):** 1 साल से कम समय के लिए किसी भी शेयर में पैसा लगाना जोखिम भरा होता है क्योंकि बाज़ार में अचानक 15–20% उतार-चढ़ाव आ सकता है।`
            : `**जोखिम भरा मेल (High Caution):** कंपनी की बुनियादी सेहत अभी उतनी मज़बूत नहीं दिख रही है जितनी आपके लक्ष्य के लिए ज़रूरी है।`;

    const allocationAdvice =
      fit === "good-fit"
        ? "एक ही बार में पूरा पैसा लगाने के बजाय अपने कुल इक्विटी पोर्टफोलियो का 5–8% हिस्सा धीरे-धीरे किस्तों (SIP तरीके) में लगाना सुरक्षित रहता है।"
        : fit === "stretched"
          ? "अगर आप निवेश करना ही चाहते हैं, तो इसे पोर्टफोलियो के 2–4% तक सीमित रखें और बेहतर कीमत या गिरावट का इंतज़ार करें।"
          : "छोटी अवधि या सुरक्षित पैसे के लिए शेयर बाज़ार के बजाय कम जोखिम वाले विकल्प बेहतर रहते हैं।";

    return {
      answer: [
        verdictHeadline,
        `• **5-साल के मुनाफे के अनुमान बनाम आपका लक्ष्य (${targetRet}%):** हमारे मॉडल के अनुसार सावधानी वाले हालात में सालाना बढ़त ~**${pessGrowth.toFixed(1)}%**, सामान्य हालात में ~**${balGrowth.toFixed(1)}%**, और बहुत अच्छे हालात में ~**${optGrowth.toFixed(1)}%** रह सकती है।`,
        `• **अभी की कीमत और सेहत:** ${translateVerdict(ctx.verdictLabel, "hi")} (कारोबार मज़बूती ${ctx.qualityScore}/${ctx.qualityMax}, कीमत की सही स्थिति ${ctx.valuationScore}/${ctx.valuationMax})। ${trendTextHi}`,
        `• **पोर्टफोलियो में कितनी जगह दें:** ${allocationAdvice}`,
        ``,
        sebiFooter("hi"),
      ].join("\n"),
      updatedProfile: profile,
    };
  }

  if (languageCode === "hi-Latn") {
    const verdictHeadline =
      fit === "good-fit"
        ? `**Realistic Fit:** Agar aap ${profile.horizonLabel ?? "3–5+ saal"} ke liye invest karna chahte hain aur ~${targetRet}% saalana return soch rahe hain, toh **${ctx.companyName}** aapke goal ke saath achhe se match karta hai.`
        : fit === "stretched"
          ? `**Thoda Stretched Expectation:** Aapka ~${targetRet}% saalana return ka target tabhi poora hoga jab company optimistic speed se grow kare — abhi ke share price par thoda caution zaroori hai.`
          : horizon === "short"
            ? `**Short-Term Mismatch:** 1 saal se kam samay ke liye kisi bhi stock mein invest karna risky hota hai, kyunki achhe stocks bhi short term mein 15–20% gir sakte hain.`
            : `**High Risk / Weak Fit:** Is company ki business health abhi aapki risk comfort ke hisaab se utni strong nahi lag rahi.`;

    const allocationAdvice =
      fit === "good-fit"
        ? "Ek saath poora paisa lagane ke bajay apne equity portfolio ka 5–8% hissa thoda-thoda karke (staggered buying) build karna smart rahega."
        : fit === "stretched"
          ? "Agar aap ismein participate karna chahte hain, toh allocation ko 2–4% tak limited rakhein aur market dips par dheere-dheere add karein."
          : "Short-term ya kam risk wale paise ke liye volatile stock ki jagah safer options dekhna behtar hota hai.";

    return {
      answer: [
        verdictHeadline,
        `• **5-Saal ka Profit Forecast vs. Aapka Target (${targetRet}%):** Humare model ke hisaab se Pessimistic case mein growth ~**${pessGrowth.toFixed(1)}%/yr**, Balanced case mein ~**${balGrowth.toFixed(1)}%/yr**, aur Optimistic case mein ~**${optGrowth.toFixed(1)}%/yr** dikhti hai.`,
        `• **Current Health aur Price:** ${translateVerdict(ctx.verdictLabel, "hi-Latn")} (Business Quality ${ctx.qualityScore}/${ctx.qualityMax}, Price Fairness ${ctx.valuationScore}/${ctx.valuationMax}). ${trendTextHinglish}`,
        `• **Portfolio Allocation Suggestion:** ${allocationAdvice}`,
        ``,
        sebiFooter("hi-Latn"),
      ].join("\n"),
      updatedProfile: profile,
    };
  }

  const verdictHeadline =
    fit === "good-fit"
      ? `**Realistic Fit:** For a ${profile.horizonLabel ?? "3–5+ year"} horizon aiming for ~${targetRet}% yearly returns, **${ctx.companyName}** looks well-aligned with your goals.`
      : fit === "stretched"
        ? `**Stretched / Proceed Carefully:** Expecting ~${targetRet}% yearly returns here is somewhat ambitious — it would require strong execution near the optimistic case, especially given today's pricing.`
        : horizon === "short"
          ? `**Horizon Mismatch (High Short-Term Risk):** Staying invested for under 1 year in any individual stock is risky because even great businesses can swing 15–20% over a few months.`
          : `**Risky Fit:** The company's current business fundamentals have noticeable warning signs compared to your risk comfort.`;

  const allocationAdvice =
    fit === "good-fit"
      ? "A sensible way to approach a core holding like this is 5–8% of your equity portfolio, built gradually in 3–4 tranches rather than all at once."
      : fit === "stretched"
        ? "If you still like the business, keep it to a smaller 2–4% satellite allocation and prefer buying gradually on market pullbacks."
        : "For short-term goals or low risk tolerance, safer fixed-income options or stronger, fairly priced businesses are a better match.";

  return {
    answer: [
      verdictHeadline,
      `• **5-Year Profit Forecast vs. Your ${targetRet}% Goal:** Our projections point to ~**${pessGrowth.toFixed(1)}%/yr** in a cautious (pessimistic) environment, ~**${balGrowth.toFixed(1)}%/yr** in a balanced base case, and ~**${optGrowth.toFixed(1)}%/yr** in an optimistic scenario.`,
      `• **Valuation & Trend Check:** ${translateVerdict(ctx.verdictLabel, "en")} (Business Strength ${ctx.qualityScore}/${ctx.qualityMax}, Price Fairness ${ctx.valuationScore}/${ctx.valuationMax}). ${trendTextEn}`,
      `• **Portfolio Sizing:** ${allocationAdvice}`,
      ``,
      sebiFooter("en"),
    ].join("\n"),
    updatedProfile: profile,
  };
}

/* -------------------------------------------------------------------------- */
/*  Cross-Stock Comparison & Market-Wide Discovery Replies (Zero Jargon)      */
/* -------------------------------------------------------------------------- */

export function generateCrossStockComparisonReply(
  a: LakshmiStockContext,
  b: LakshmiStockContext,
  languageCode: LakshmiLanguageCode,
): LakshmiStructuredReply {
  const aBal = a.forecastScenarios?.balanced.salesCagr5Y;
  const bBal = b.forecastScenarios?.balanced.salesCagr5Y;

  const aPe = a.metrics.find((m) => m.key === "pe");
  const bPe = b.metrics.find((m) => m.key === "pe");
  const aRoe = a.metrics.find((m) => m.key === "roe");
  const bRoe = b.metrics.find((m) => m.key === "roe");

  const compareCard: LakshmiRecommendedStock = {
    ticker: b.ticker,
    name: b.companyName,
    sector: b.sector,
    price: b.price,
    marketCapCr: b.marketCapCr,
    verdictLabel: b.verdictLabel,
    plainPro: translateVerdict(b.verdictLabel, languageCode),
    plainRisk:
      b.metrics.find((m) => m.status === "bad")
        ? getPlainMetric(b.metrics.find((m) => m.status === "bad")!.key, languageCode).badNote
        : languageCode === "hi"
          ? "बाज़ार के सामान्य उतार-चढ़ाव पर नज़र रखें"
          : languageCode === "hi-Latn"
            ? "Market ke normal utaar-chadhav par nazar rakhein"
            : "Watch normal market and sector cycles",
  };

  if (languageCode === "hi") {
    const winnerText =
      a.qualityScore + a.valuationScore > b.qualityScore + b.valuationScore
        ? `अभी के आँकड़ों में **${a.companyName}** का कुल संतुलन थोड़ा बेहतर दिख रहा है।`
        : b.qualityScore + b.valuationScore > a.qualityScore + a.valuationScore
          ? `अभी के आँकड़ों में **${b.companyName}** बेहतर मूल्य और मज़बूती का मेल दे रही है।`
          : `दोनों कंपनियाँ लगभग बराबरी पर हैं—चुनाव आपके जोखिम और सेक्टर की पसंद पर निर्भर करेगा।`;

    return {
      answer: [
        `**${a.companyName} (${a.ticker}) बनाम ${b.companyName} (${b.ticker}) — सरल तुलना:**`,
        `• **कारोबार की सेहत व कीमत:** ${a.companyName} — ${translateVerdict(a.verdictLabel, "hi")} (${a.qualityScore}/${a.qualityMax} मज़बूती) | ${b.companyName} — ${translateVerdict(b.verdictLabel, "hi")} (${b.qualityScore}/${b.qualityMax} मज़बूती)।`,
        aPe && bPe
          ? `• **कमाई के मुकाबले भाव:** ${a.companyName} ${aPe.formattedValue} पर है, जबकि ${b.companyName} ${bPe.formattedValue} पर है (कम अंक मतलब तुलना में सस्ता भाव)।`
          : "",
        aRoe && bRoe
          ? `• **शेयरधारकों के पैसे पर सालाना मुनाफा:** ${a.companyName} में ${aRoe.formattedValue} बनाम ${b.companyName} में ${bRoe.formattedValue}।`
          : "",
        aBal !== undefined && bBal !== undefined
          ? `• **5-साल की अनुमानित बिक्री बढ़त (संतुलित मॉडल):** ${a.companyName} ~${aBal.toFixed(1)}%/साल बनाम ${b.companyName} ~${bBal.toFixed(1)}%/साल।`
          : "",
        `• **किसके लिए कौन बेहतर:** ${winnerText}`,
        ``,
        sebiFooter("hi"),
      ]
        .filter(Boolean)
        .join("\n"),
      recommendedStocks: [compareCard],
    };
  }

  if (languageCode === "hi-Latn") {
    const winnerText =
      a.qualityScore + a.valuationScore > b.qualityScore + b.valuationScore
        ? `Abhi ke numbers mein **${a.companyName}** ka overall balance thoda zyada strong lag raha hai.`
        : b.qualityScore + b.valuationScore > a.qualityScore + a.valuationScore
          ? `Abhi ke numbers mein **${b.companyName}** behtar quality aur fair price ka combination de rahi hai.`
          : `Dono companies kaafi close hain — aap apni risk comfort aur sector preference ke hisaab se choose kar sakte hain.`;

    return {
      answer: [
        `**${a.companyName} (${a.ticker}) vs. ${b.companyName} (${b.ticker}) — Simple Comparison:**`,
        `• **Overall Picture:** ${a.companyName} — ${translateVerdict(a.verdictLabel, "hi-Latn")} (Quality ${a.qualityScore}/${a.qualityMax}) | ${b.companyName} — ${translateVerdict(b.verdictLabel, "hi-Latn")} (Quality ${b.qualityScore}/${b.qualityMax}).`,
        aPe && bPe
          ? `• **Kamai ke mukable share price (Price-to-Earnings):** ${a.companyName} abhi ${aPe.formattedValue} par hai jabki ${b.companyName} ${bPe.formattedValue} par hai (kam number matlab relatively sasta).`
          : "",
        aRoe && bRoe
          ? `• **Shareholders ke paise par kamai (Return on Equity):** ${a.companyName} ${aRoe.formattedValue} vs. ${b.companyName} ${bRoe.formattedValue}.`
          : "",
        aBal !== undefined && bBal !== undefined
          ? `• **5-Saal ki Expected Sales Growth (Balanced model):** ${a.companyName} ~${aBal.toFixed(1)}%/yr vs. ${b.companyName} ~${bBal.toFixed(1)}%/yr.`
          : "",
        `• **Bottom line:** ${winnerText} Aap neeche button par click karke ${b.companyName} ko poori detail mein khol sakte hain.`,
        ``,
        sebiFooter("hi-Latn"),
      ]
        .filter(Boolean)
        .join("\n"),
      recommendedStocks: [compareCard],
    };
  }

  const winnerText =
    a.qualityScore + a.valuationScore > b.qualityScore + b.valuationScore
      ? `On today's numbers, **${a.companyName}** edges ahead on overall balance of business strength and price fairness.`
      : b.qualityScore + b.valuationScore > a.qualityScore + a.valuationScore
        ? `On today's numbers, **${b.companyName}** offers a stronger blend of business quality and fair pricing.`
        : `Both companies score closely overall — choosing between them comes down to which sector and growth pace fits your portfolio better.`;

  return {
    answer: [
      `**${a.companyName} (${a.ticker}) vs. ${b.companyName} (${b.ticker}) — Plain-English Comparison:**`,
      `• **Overall Health:** ${a.companyName} — ${translateVerdict(a.verdictLabel, "en")} (Strength ${a.qualityScore}/${a.qualityMax}) | ${b.companyName} — ${translateVerdict(b.verdictLabel, "en")} (Strength ${b.qualityScore}/${b.qualityMax}).`,
      aPe && bPe
        ? `• **Price relative to annual profit (Price-to-Earnings):** ${a.companyName} trades at ${aPe.formattedValue} vs. ${b.companyName} at ${bPe.formattedValue} (lower generally means more reasonably priced).`
        : "",
      aRoe && bRoe
        ? `• **Profit generated on shareholders' money (Return on Equity):** ${a.companyName} earns ${aRoe.formattedValue} vs. ${b.companyName} at ${bRoe.formattedValue}.`
        : "",
      aBal !== undefined && bBal !== undefined
        ? `• **5-Year Balanced Sales Growth Outlook:** ${a.companyName} ~${aBal.toFixed(1)}%/yr vs. ${b.companyName} ~${bBal.toFixed(1)}%/yr.`
        : "",
      `• **Takeaway:** ${winnerText} Click the card below if you want to inspect ${b.companyName} in full on your dashboard.`,
      ``,
      sebiFooter("en"),
    ]
      .filter(Boolean)
      .join("\n"),
    recommendedStocks: [compareCard],
  };
}

export function generateMarketDiscoveryReply(
  stocks: LakshmiRecommendedStock[],
  languageCode: LakshmiLanguageCode,
): LakshmiStructuredReply {
  if (!stocks.length) {
    if (languageCode === "hi") {
      return {
        answer: `अभी इस फ़िल्टर के लिए कोई स्पष्ट भारतीय शेयर नहीं मिला। आप सेक्टर (जैसे बैंकिंग, आईटी, या कम कर्ज़ वाली कंपनियाँ) बताकर फिर से पूछ सकते हैं।\n\n${sebiFooter("hi")}`,
      };
    }
    if (languageCode === "hi-Latn") {
      return {
        answer: `Abhi is specific criteria ke liye exact match nahi mila. Aap koi sector (jaise banking, IT, ya low-debt steady companies) batakar dubara poochiye!\n\n${sebiFooter("hi-Latn")}`,
      };
    }
    return {
      answer: `I didn't find an exact match for that filter right now. Try mentioning a theme like banking leaders, steady low-debt compounders, or IT companies!\n\n${sebiFooter("en")}`,
    };
  }

  if (languageCode === "hi") {
    return {
      answer: [
        `आपके लक्ष्य के हिसाब से भारतीय बाज़ार में ये **${stocks.length} शेयर** अध्ययन करने के लिए अच्छे विकल्प दिखते हैं:`,
        ...stocks.map(
          (s) =>
            `• **${s.name} (${s.ticker}) — ₹${s.price.toLocaleString("en-IN")} (${s.sector}):** ${s.plainPro}। ध्यान रखें: ${s.plainRisk}।`,
        ),
        ``,
        `किसी भी कंपनी का पूरा चार्ट और वित्तीय रिपोर्ट देखने के लिए नीचे उसके बटन पर क्लिक करें।`,
        sebiFooter("hi"),
      ].join("\n"),
      recommendedStocks: stocks,
    };
  }

  if (languageCode === "hi-Latn") {
    return {
      answer: [
        `Aapki preference ke hisaab se Indian market mein yeh **${stocks.length} stocks** study karne ke liye achhe lag rahe hain:`,
        ...stocks.map(
          (s) =>
            `• **${s.name} (${s.ticker}) — ₹${s.price.toLocaleString("en-IN")} (${s.sector}):** ${s.plainPro}. Watch-out: ${s.plainRisk}.`,
        ),
        ``,
        `Neeche kisi bhi stock card par click karein toh woh seedha aapke main dashboard par khul jayega!`,
        sebiFooter("hi-Latn"),
      ].join("\n"),
      recommendedStocks: stocks,
    };
  }

  return {
    answer: [
      `Based on what you're looking for, here are **${stocks.length} Indian stocks** worth exploring across the market:`,
      ...stocks.map(
        (s) =>
          `• **${s.name} (${s.ticker}) — ₹${s.price.toLocaleString("en-IN")} (${s.sector}):** ${s.plainPro}. Watch-out: ${s.plainRisk}.`,
      ),
      ``,
      `Tap any stock card below to load its full financial health, P&L forecast, and chart directly onto your dashboard.`,
      sebiFooter("en"),
    ].join("\n"),
    recommendedStocks: stocks,
  };
}

/**
 * Deterministic, zero-jargon, wealth-manager reply generator grounded in METRICS,
 * assessMetric(), computeVerdict(), and 5-year P&L forecasts. Works 100% offline
 * in English, Hindi (हिन्दी), and Hinglish.
 */
export function generateDeterministicLakshmiReply(
  question: string,
  ctx: LakshmiStockContext | undefined,
  languageCode: LakshmiLanguageCode,
  options?: {
    mode?: LakshmiScopeMode | undefined;
    activeStockMeta?: ActiveStockMeta | undefined;
    mentionedOtherTicker?: string | null | undefined;
    advisorProfile?: AdvisorProfile | undefined;
    investorProfile?: InvestorGoalProfile | undefined;
    compareContext?: LakshmiStockContext | undefined;
    screenedStocks?: LakshmiRecommendedStock[] | undefined;
    portfolioBasket?: LakshmiPortfolioBasket | undefined;
  },
): LakshmiStructuredReply {
  const q = question.trim();
  const qLower = q.toLowerCase();
  const mode: LakshmiScopeMode = options?.mode ?? (ctx ? "stock-only" : "all-stocks");
  const activeMeta: ActiveStockMeta | undefined =
    options?.activeStockMeta ??
    (ctx ? { ticker: ctx.ticker, companyName: ctx.companyName, aliases: ctx.aliases } : undefined);

  // 0. Real-Time Scope-Mismatch Guardrail (Case A & Case B) — checked BEFORE everything else
  const mismatch = detectScopeMismatch({
    question: q,
    mode,
    activeStock: activeMeta,
    mentionedOtherTicker: options?.mentionedOtherTicker,
  });
  if (mismatch) {
    return buildScopeMismatchReply(mismatch, languageCode, activeMeta);
  }

  // Merge new user inputs into persistent AdvisorProfile (never forget prior turns!)
  const mergedAdvisor = extractAdvisorProfile(q, options?.advisorProfile);
  const derivedGoal = advisorProfileToGoalProfile(mergedAdvisor);
  const mergedGoal: InvestorGoalProfile = {
    ...(options?.investorProfile ?? {}),
    ...derivedGoal,
  };

  // Strict Scope Isolation:
  // - In Wealth Manager ("all-stocks") mode: NEVER read background `ctx`. Only use market basket/screener or an explicitly named stock (`compareContext`).
  // - In Stock Analyst ("stock-only") mode: NEVER run market-wide basket/screener replies. Only analyze `ctx`.
  if (mode === "all-stocks") {
    if (options?.portfolioBasket && options.portfolioBasket.buckets.length > 0) {
      const basketReply = generateBasketPortfolioReply(options.portfolioBasket, languageCode);
      return {
        ...basketReply,
        updatedProfile: mergedGoal,
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: options.portfolioBasket.researchTrace,
      };
    }
    if (options?.screenedStocks && options.screenedStocks.length > 0) {
      const discReply = generateMarketDiscoveryReply(options.screenedStocks, languageCode);
      return {
        ...discReply,
        updatedProfile: mergedGoal,
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: [
          {
            id: "screen-nse",
            label: "Screened NSE/BSE stock universe",
            detail: `Matched ${options.screenedStocks.length} Indian equities fitting your criteria`,
            status: "done",
          },
        ],
      };
    }
    if (!options?.compareContext) {
      return formatDiscoveryQuestionsReply(languageCode, "all-stocks", undefined, mergedAdvisor);
    }
  }

  const effectiveCtx = mode === "stock-only" ? ctx : options?.compareContext;
  if (!effectiveCtx) {
    return formatDiscoveryQuestionsReply(languageCode, "all-stocks", undefined, mergedAdvisor);
  }

  const analystTrace = buildStockAnalystTrace(effectiveCtx, mergedAdvisor);

  // 1. Wealth Manager / Stock Analyst Goal Discovery & Suitability Verdict
  const prevGoal = options?.investorProfile;
  const userJustSharedGoal =
    mergedGoal.horizon !== prevGoal?.horizon ||
    mergedGoal.targetReturnPct !== prevGoal?.targetReturnPct ||
    mergedGoal.riskComfort !== prevGoal?.riskComfort ||
    mergedGoal.drawdownTolerancePct !== prevGoal?.drawdownTolerancePct ||
    mergedAdvisor.horizonYears !== options?.advisorProfile?.horizonYears ||
    mergedAdvisor.targetReturnRange !== options?.advisorProfile?.targetReturnRange;

  if (isInvestmentAdviceQuestion(q) || userJustSharedGoal) {
    if (!isGoalProfileComplete(mergedGoal)) {
      const disc = formatDiscoveryQuestionsReply(languageCode, mode, effectiveCtx, mergedAdvisor);
      return { ...disc, researchTrace: analystTrace };
    }
    const verdict = formatTailoredSuitabilityVerdict(effectiveCtx, mergedGoal, languageCode);
    return {
      ...verdict,
      updatedAdvisorProfile: mergedAdvisor,
      researchTrace: analystTrace,
    };
  }

  // 1b. Intrinsic Valuation, DCF Fair Value, PVGO Growth Premium, DDM & CAPM Beta inquiry
  const asksSpecificRatio = /\b(p\/?e|price[- ]to[- ]earnings|peg|p\/?b|price[- ]to[- ]book|ev\s*\/?\s*ebitda|ebitda)\b/i.test(qLower);
  const asksValuation =
    !asksSpecificRatio &&
    (/\b(overvalued|undervalued|fair\s*value|fairly\s*priced|fair\s*price|intrinsic|dcf|ddm|pvgo|wacc|capm|beta|discount\s*rate|margin\s*of\s*safety|worth\s+today|mehnga|sasta)\b/i.test(
      qLower,
    ) ||
      /(महंगा|सस्ता|सही\s*भाव|भाव\s*सही|उचित\s*मूल्य)/.test(qLower));

  if (asksValuation && effectiveCtx.valuation) {
    const v = effectiveCtx.valuation;
    const fmtRs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
    const stanceHi =
      v.dcf.stance === "Undervalued"
        ? "उचित मूल्य से सस्ता (Undervalued)"
        : v.dcf.stance === "Fairly Priced"
          ? "लगभग सही भाव पर (Fairly Priced)"
          : "उचित मूल्य से महंगा (Richly Priced)";
    const stanceHinglish =
      v.dcf.stance === "Undervalued"
        ? "Fair value se sasta (Undervalued)"
        : v.dcf.stance === "Fairly Priced"
          ? "Lagbhag sahi bhav par (Fairly Priced)"
          : "Fair value se mehnga (Richly Priced)";
    const betaRiskEn =
      v.beta.adjustedBeta < 0.85
        ? "calmer than the broader Nifty 50 market"
        : v.beta.adjustedBeta <= 1.15
          ? "moves roughly in line with the Nifty 50 market"
          : "swings more sharply than the Nifty 50 market";
    const betaRiskHi =
      v.beta.adjustedBeta < 0.85
        ? "Nifty 50 की तुलना में कम उतार-चढ़ाव वाला (स्थिर)"
        : v.beta.adjustedBeta <= 1.15
          ? "Nifty 50 के लगभग बराबर उतार-चढ़ाव वाला"
          : "Nifty 50 की तुलना में ज़्यादा तेज़ उतार-चढ़ाव वाला";
    const betaRiskHinglish =
      v.beta.adjustedBeta < 0.85
        ? "Nifty 50 ke mukable kam utaar-chadhav wala (zyada steady)"
        : v.beta.adjustedBeta <= 1.15
          ? "Nifty 50 ke lagbhag barabar move karne wala"
          : "Nifty 50 se zyada tez utaar-chadhav wala (higher swing)";
    const upsideStr = `${v.dcf.upsidePct >= 0 ? "+" : ""}${v.dcf.upsidePct.toFixed(1)}%`;
    const mosStr = `${v.dcf.marginOfSafetyPct >= 0 ? "+" : ""}${v.dcf.marginOfSafetyPct.toFixed(1)}%`;

    if (languageCode === "hi") {
      return {
        answer: [
          `**${effectiveCtx.companyName} (${effectiveCtx.ticker}) — क्या यह शेयर महंगा है या सही भाव पर?**`,
          `• **नकद कमाई के आधार पर सही मूल्य (DCF Fair Value):** हमारे 5-साल के अनुमानित नकद प्रवाह मॉडल के हिसाब से इसका उचित मूल्य लगभग **${fmtRs(v.dcf.fairValuePerShare)}** आता है, जबकि बाज़ार भाव **${fmtRs(v.currentPrice)}** है (${upsideStr}, सुरक्षा मार्जिन ${mosStr}) — संकेत: **${stanceHi}**।`,
          `• **वर्तमान कमाई बनाम भविष्य की बढ़त (PVGO):** आज के भाव का लगभग **${v.pvgo.pvgoPctOfPrice.toFixed(0)}%** भविष्य की ग्रोथ की उम्मीदों से आ रहा है (बिना ग्रोथ के वर्तमान कमाई का मूल्य ~**${fmtRs(v.pvgo.noGrowthValuePerShare)}** — श्रेणी: *${v.pvgo.classification}*)।`,
          `• **शेयर का जोखिम (CAPM Beta ${v.beta.adjustedBeta.toFixed(2)}):** यह शेयर ${betaRiskHi} है (${v.beta.sourceLabel})। इस जोखिम के कारण मॉडल भविष्य की कमाई को **${v.costOfCapital.discountRatePct.toFixed(2)}%** (${v.costOfCapital.discountRateLabel}) की दर से आज के मूल्य में बदलता है।`,
          v.ddm.applicable && v.ddm.fairValuePerShare !== null
            ? `• **लाभांश मॉडल (DDM):** ${v.ddm.dividendYieldPct.toFixed(2)}% डिविडेंड के आधार पर आय-केंद्रित मूल्य **${fmtRs(v.ddm.fairValuePerShare)}** है।`
            : `• **लाभांश मॉडल (DDM):** यह कंपनी पूरा मुनाफा कारोबार बढ़ाने में दोबारा लगाती है, इसलिए नकद प्रवाह (DCF) और ग्रोथ हिस्सा (PVGO) देखना बेहतर है।`,
          `• **खुद परखें:** Financial Health टैब के **Intrinsic Valuation & Fair Value** कार्ड में *"Show My Math"* खोलकर आप ग्रोथ और डिस्काउंट दर के स्लाइडर बदलकर तुरंत नया फेयर वैल्यू देख सकते हैं।`,
          ``,
          sebiFooter("hi"),
        ].join("\n"),
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }

    if (languageCode === "hi-Latn") {
      return {
        answer: [
          `**${effectiveCtx.companyName} (${effectiveCtx.ticker}) — Kya yeh stock overvalued hai ya fair price par?**`,
          `• **Cash-Flow Fair Value (DCF):** Hamare 5-year Discounted Cash Flow model ke hisaab se iska fair value lagbhag **${fmtRs(v.dcf.fairValuePerShare)}** aata hai, jabki abhi market price **${fmtRs(v.currentPrice)}** hai (${upsideStr} vs. fair value, Margin of Safety ${mosStr}) — verdict: **${stanceHinglish}**.`,
          `• **Current Earnings vs. Future Growth (PVGO):** Aaj ke share price ka lagbhag **${v.pvgo.pvgoPctOfPrice.toFixed(0)}%** hissa future growth expectations (PVGO) se aa raha hai (bina growth ke steady earnings value ~**${fmtRs(v.pvgo.noGrowthValuePerShare)}** — style: *${v.pvgo.classification}*).`,
          `• **Risk & Market Swing (CAPM Beta ${v.beta.adjustedBeta.toFixed(2)}):** Yeh stock ${betaRiskHinglish} hai (${v.beta.sourceLabel}). Isi risk ke hisaab se future cash flows ko **${v.costOfCapital.discountRatePct.toFixed(2)}%** (${v.costOfCapital.discountRateLabel}) par discount kiya gaya hai.`,
          v.ddm.applicable && v.ddm.fairValuePerShare !== null
            ? `• **Dividend Model (DDM):** ${v.ddm.dividendYieldPct.toFixed(2)}% dividend yield ke hisaab se dividend-only fair value **${fmtRs(v.ddm.fairValuePerShare)}** banta hai.`
            : `• **Dividend Model (DDM):** Company apna 100% profit business grow karne mein reinvest karti hai, isliye DCF aur PVGO zyada relevant hain.`,
          `• **Try it live:** Financial Health tab mein **Intrinsic Valuation & Fair Value** card ke andar *"Show My Math"* khol kar aap growth aur discount rate sliders ghuma kar khud test kar sakte hain.`,
          ``,
          sebiFooter("hi-Latn"),
        ].join("\n"),
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }

    return {
      answer: [
        `**Is ${effectiveCtx.companyName} (${effectiveCtx.ticker}) overvalued? Here is the plain-English valuation breakdown:**`,
        `• **Cash-Flow Fair Value (DCF):** Based on the cash this business is projected to generate over the next 5 years and beyond, our Discounted Cash Flow (DCF) fair value is **${fmtRs(v.dcf.fairValuePerShare)}** vs. today's market price of **${fmtRs(v.currentPrice)}** (${upsideStr} implied difference, Margin of Safety **${mosStr}**) — stance: **${v.dcf.stance}**.`,
        `• **How Much Growth You're Paying For (PVGO):** About **${v.pvgo.pvgoPctOfPrice.toFixed(0)}%** of today's share price comes from future growth expectations (Present Value of Growth Opportunities), while steady no-growth earnings alone are worth ~**${fmtRs(v.pvgo.noGrowthValuePerShare)}** — making this a **${v.pvgo.classification}**.`,
        `• **Risk & Discount Rate (CAPM Beta ${v.beta.adjustedBeta.toFixed(2)}):** Historically, this stock is ${betaRiskEn} *(source: ${v.beta.sourceLabel})*. That risk translates into a **${v.costOfCapital.discountRatePct.toFixed(2)}%** ${v.costOfCapital.discountRateLabel} hurdle rate used to discount future cash flows back to today.`,
        v.ddm.applicable && v.ddm.fairValuePerShare !== null
          ? `• **Dividend Valuation (DDM):** Looking strictly at its **${v.ddm.dividendYieldPct.toFixed(2)}%** cash dividend stream, the Dividend Discount Model values the share at **${fmtRs(v.ddm.fairValuePerShare)}**.`
          : `• **Dividend Valuation (DDM):** ${v.ddm.message}`,
        `• **Explore the numbers:** Open **"Show My Math"** in the **Intrinsic Valuation & Fair Value** card under Financial Health to adjust the Terminal Growth and Discount Rate sliders live.`,
        ``,
        sebiFooter("en"),
      ].join("\n"),
      updatedAdvisorProfile: mergedAdvisor,
      researchTrace: analystTrace,
    };
  }

  // 2. Specific metric inquiry (100% zero-jargon in EN, HI, and Hinglish)
  for (const syn of METRIC_SYNONYMS) {
    if (syn.pattern.test(q)) {
      const onScreen = effectiveCtx.metrics.find((m) => m.key === syn.key);
      if (onScreen) {
        return {
          answer: formatPlainMetricReply(onScreen, effectiveCtx, languageCode),
          updatedAdvisorProfile: mergedAdvisor,
          researchTrace: analystTrace,
        };
      }
      const plain = getPlainMetric(syn.key, languageCode);
      if (languageCode === "hi") {
        return {
          answer: `• **यह क्या होता है:** ${plain.nameAndMeaning}।\n• **${effectiveCtx.companyName}** की स्क्रीन पर अभी यह कार्ड नहीं है (जैसे बैंकों के लिए अलग पैमाने दिखते हैं)।\n\n${sebiFooter("hi")}`,
          updatedAdvisorProfile: mergedAdvisor,
          researchTrace: analystTrace,
        };
      }
      if (languageCode === "hi-Latn") {
        return {
          answer: `• **Simple matlab:** ${plain.nameAndMeaning}.\n• Abhi **${effectiveCtx.companyName}** ke cards mein yeh specific number nahi hai (jaise banks ke liye alag numbers dikhte hain).\n\n${sebiFooter("hi-Latn")}`,
          updatedAdvisorProfile: mergedAdvisor,
          researchTrace: analystTrace,
        };
      }
      const def = METRICS[syn.key];
      return {
        answer: `• **${def.fullName}:** ${plain.nameAndMeaning}.\n• This specific card isn't displayed for **${effectiveCtx.companyName}** (for instance, banking metrics swap in for banks).\n\n${sebiFooter("en")}`,
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }
  }

  // 3. Peer comparison question (reads ONLY peers already on the active stock's Peers tab)
  if (/\b(peer|competitor|rival|compare|comparison|पीयर्स|प्रतिस्पर्धी|मुकाबले)\b/i.test(qLower)) {
    const peerList = effectiveCtx.peerNames.length ? effectiveCtx.peerNames.join(", ") : "same-industry Indian peers";
    if (languageCode === "hi") {
      return {
        answer: [
          `**${effectiveCtx.companyName} अपने प्रतिस्पर्धियों के मुकाबले कैसी है:**`,
          `• **मुख्य प्रतिस्पर्धी कंपनियाँ:** ${peerList}।`,
          `• **सरल निष्कर्ष:** ${translateVerdict(effectiveCtx.verdictLabel, "hi")} (कारोबार की मज़बूती ${effectiveCtx.qualityScore}/${effectiveCtx.qualityMax}, कीमत की सही स्थिति ${effectiveCtx.valuationScore}/${effectiveCtx.valuationMax})।`,
          `• **क्या देखें:** Peers टैब में देखें कि क्या यह कंपनी बाकी कंपनियों से ज़्यादा मुनाफा कमाते हुए भी उचित भाव पर मिल रही है।`,
          ``,
          sebiFooter("hi"),
        ].join("\n"),
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }
    if (languageCode === "hi-Latn") {
      return {
        answer: [
          `**${effectiveCtx.companyName} apne industry peers ke mukable kaisi hai:**`,
          `• **Main competitors:** ${peerList}.`,
          `• **Simple picture:** ${translateVerdict(effectiveCtx.verdictLabel, "hi-Latn")} (Business Quality ${effectiveCtx.qualityScore}/${effectiveCtx.qualityMax}, Price Fairness ${effectiveCtx.valuationScore}/${effectiveCtx.valuationMax}).`,
          `• **Kya dekhein:** Peers tab par check karein ki kya yeh company apne competitors se zyada profit banate hue fair price par mil rahi hai.`,
          ``,
          sebiFooter("hi-Latn"),
        ].join("\n"),
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }
    return {
      answer: [
        `**How ${effectiveCtx.companyName} stacks up against its industry peers:**`,
        `• **Same-industry competitors:** ${peerList}.`,
        `• **Plain-English takeaway:** ${effectiveCtx.peerSummary}`,
        ``,
        sebiFooter("en"),
      ].join("\n"),
      updatedAdvisorProfile: mergedAdvisor,
      researchTrace: analystTrace,
    };
  }

  // 4. Red flags / Why marked red / Risks question
  if (/\b(red|bad|risk|weak|con|flag|danger|लाल|जोखिम|कमज़ोर)\b/i.test(qLower)) {
    const redMetrics = effectiveCtx.metrics.filter((m) => m.status === "bad").slice(0, 3);
    if (languageCode === "hi") {
      const bullets = redMetrics.length
        ? redMetrics.map((m) => {
            const p = getPlainMetric(m.key, "hi");
            return `• **${p.nameAndMeaning.split("—")[0]?.trim()} (${m.formattedValue}):** ${p.badNote}।`;
          })
        : ["• अभी कोई बड़ा लाल चेतावनी संकेत नहीं दिख रहा है।"];
      return {
        answer: [`**${effectiveCtx.companyName} में ध्यान देने योग्य बातें (सावधानी संकेत):**`, ...bullets, ``, sebiFooter("hi")].join("\n"),
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }
    if (languageCode === "hi-Latn") {
      const bullets = redMetrics.length
        ? redMetrics.map((m) => {
            const p = getPlainMetric(m.key, "hi-Latn");
            return `• **${p.nameAndMeaning.split("—")[0]?.trim()} (${m.formattedValue}):** ${p.badNote}.`;
          })
        : ["• Abhi koi major red warning flag nahi dikh raha."];
      return {
        answer: [`**${effectiveCtx.companyName} mein yeh watch-outs / red signals dikh rahe hain:**`, ...bullets, ``, sebiFooter("hi-Latn")].join("\n"),
        updatedAdvisorProfile: mergedAdvisor,
        researchTrace: analystTrace,
      };
    }
    const bullets = redMetrics.length
      ? redMetrics.map((m) => {
          const p = getPlainMetric(m.key, "en");
          return `• **${p.nameAndMeaning.split("—")[0]?.trim()} (${m.formattedValue}):** ${p.badNote}.`;
        })
      : ["• No major warning signs are flagged under your current risk outlook."];
    return {
      answer: [`**Key watch-outs for ${effectiveCtx.companyName} in plain English:**`, ...bullets, ``, sebiFooter("en")].join("\n"),
      updatedAdvisorProfile: mergedAdvisor,
      researchTrace: analystTrace,
    };
  }

  // 5. Default: Empathetic Plain-Language Health & 5-Year Outlook Summary (100% localized!)
  const topGreen = effectiveCtx.metrics.find((m) => m.status === "good");
  const topRed = effectiveCtx.metrics.find((m) => m.status === "bad");
  const balSales = effectiveCtx.forecastScenarios?.balanced.salesCagr5Y;

  if (languageCode === "hi") {
    return {
      answer: [
        `**${effectiveCtx.companyName} (${effectiveCtx.ticker}) — बिल्कुल सरल भाषा में पूरी तस्वीर:**`,
        `• **कंपनी का आकार व भाव:** अभी एक शेयर **₹${effectiveCtx.price.toLocaleString("en-IN")}** का है और कंपनी का कुल बाज़ार मूल्य **₹${effectiveCtx.marketCapCr.toLocaleString("en-IN")} करोड़** है (${effectiveCtx.sector})।`,
        `• **कुल सेहत:** ${translateVerdict(effectiveCtx.verdictLabel, "hi")} (कारोबार मज़बूती ${effectiveCtx.qualityScore}/${effectiveCtx.qualityMax}, कीमत की स्थिति ${effectiveCtx.valuationScore}/${effectiveCtx.valuationMax})।`,
        topGreen ? `• **सबसे बड़ी खूबी:** ${getPlainMetric(topGreen.key, "hi").goodNote} (${topGreen.formattedValue})।` : "",
        topRed ? `• **ध्यान रखने वाली बात:** ${getPlainMetric(topRed.key, "hi").badNote} (${topRed.formattedValue})।` : "",
        balSales !== undefined ? `• **5-साल का संतुलित अनुमान:** बिक्री हर साल लगभग **${balSales.toFixed(1)}%** की रफ़्तार से बढ़ सकती है।` : "",
        `• **अगला कदम:** अगर आप जानना चाहते हैं कि क्या यह आपके लक्ष्य के लिए सही रहेगा, तो बस पूछें *"क्या मुझे इसमें निवेश करना चाहिए?"*।`,
        ``,
        sebiFooter("hi"),
      ]
        .filter(Boolean)
        .join("\n"),
      updatedAdvisorProfile: mergedAdvisor,
      researchTrace: analystTrace,
    };
  }

  if (languageCode === "hi-Latn") {
    return {
      answer: [
        `**${effectiveCtx.companyName} (${effectiveCtx.ticker}) — Simple Hinglish Overview:**`,
        `• **Company Snapshot:** Abhi share price **₹${effectiveCtx.price.toLocaleString("en-IN")}** hai aur total company size **₹${effectiveCtx.marketCapCr.toLocaleString("en-IN")} Cr** hai (${effectiveCtx.sector}).`,
        `• **Overall Health:** ${translateVerdict(effectiveCtx.verdictLabel, "hi-Latn")} (Business Strength ${effectiveCtx.qualityScore}/${effectiveCtx.qualityMax}, Price Fairness ${effectiveCtx.valuationScore}/${effectiveCtx.valuationMax}).`,
        topGreen ? `• **Sabse bada plus point:** ${getPlainMetric(topGreen.key, "hi-Latn").goodNote} (${topGreen.formattedValue}).` : "",
        topRed ? `• **Dhyan dene wali baat:** ${getPlainMetric(topRed.key, "hi-Latn").badNote} (${topRed.formattedValue}).` : "",
        balSales !== undefined ? `• **5-Saal ka Balanced Outlook:** Sales har saal lagbhag **${balSales.toFixed(1)}%** ki speed se badh sakti hai.` : "",
        `• **Next step:** Agar aap janna chahte hain ki kya yeh aapke time horizon aur return target ke liye fit hai, toh bas poochiye *"Kya mujhe ismein invest karna chahiye?"*!`,
        ``,
        sebiFooter("hi-Latn"),
      ]
        .filter(Boolean)
        .join("\n"),
      updatedAdvisorProfile: mergedAdvisor,
      researchTrace: analystTrace,
    };
  }

  return {
    answer: [
      `**${effectiveCtx.companyName} (${effectiveCtx.ticker}) — Plain-English Wealth Overview:**`,
      `• **Snapshot:** Shares trade at **₹${effectiveCtx.price.toLocaleString("en-IN")}** with a total company size of **₹${effectiveCtx.marketCapCr.toLocaleString("en-IN")} Cr** (${effectiveCtx.sector}).`,
      `• **Overall Health:** ${translateVerdict(effectiveCtx.verdictLabel, "en")} (Business Strength ${effectiveCtx.qualityScore}/${effectiveCtx.qualityMax}, Price Fairness ${effectiveCtx.valuationScore}/${effectiveCtx.valuationMax}).`,
      topGreen ? `• **Biggest strength:** ${getPlainMetric(topGreen.key, "en").goodNote} (${topGreen.formattedValue}).` : "",
      topRed ? `• **Main watch-out:** ${getPlainMetric(topRed.key, "en").badNote} (${topRed.formattedValue}).` : "",
      balSales !== undefined ? `• **5-Year Balanced Outlook:** Our model projects revenue compounding around **${balSales.toFixed(1)}% per year**.` : "",
      `• **Want a tailored suitability check?** Ask me *"Should I invest in ${effectiveCtx.companyName}?"* and share your time horizon and return goal.`,
      ``,
      sebiFooter("en"),
    ]
      .filter(Boolean)
      .join("\n"),
    updatedAdvisorProfile: mergedAdvisor,
    researchTrace: analystTrace,
  };
}
