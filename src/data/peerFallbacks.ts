/**
 * Tier 3 — Curated Niche & Monopoly Leader Peer Fallback Map.
 *
 * Used strictly by `src/lib/stock-data.ts` whenever Tier 1 (sub-industry + parent sector
 * widening) and Tier 2 (server-side Screener.in `#peers` parser) return fewer than 3 peers
 * (e.g., due to hyper-specific sub-industry codes, monopolies, or upstream rate limits).
 */

export interface CuratedPeerEntry {
  /** Broader parent sector / industry label shown in the Peers tab header. */
  sectorLabel: string;
  /** Broad parent sector key used for market-cap-ranked sector widening. */
  parentSector: string;
  /** Ordered NSE tickers of comparable Indian sector leaders. */
  peers: readonly string[];
}

export interface FallbackPeerSeed {
  ticker: string;
  name: string;
  marketCapCr: number;
  price: number;
  pe?: number | null;
  pb?: number | null;
  roe?: number | null;
  roce?: number | null;
  debtEquity?: number | null;
  growth3?: number | null;
  opm?: number | null;
}

/**
 * Indian market monopolies, duopolies, and niche leaders where strict sub-industry
 * filters routinely return 0–2 peers.
 */
export const CURATED_PEER_FALLBACKS: Readonly<Record<string, CuratedPeerEntry>> = {
  HINDZINC: {
    sectorLabel: "Non-Ferrous Metals & Mining",
    parentSector: "Metals & Mining",
    peers: ["JSWSTEEL", "HINDALCO", "VEDL", "NATIONALUM", "HINDCOPPER", "TATASTEEL"],
  },
  NATIONALUM: {
    sectorLabel: "Non-Ferrous Metals & Mining",
    parentSector: "Metals & Mining",
    peers: ["HINDALCO", "HINDZINC", "VEDL", "HINDCOPPER", "JSWSTEEL", "TATASTEEL"],
  },
  HINDCOPPER: {
    sectorLabel: "Non-Ferrous Metals & Mining",
    parentSector: "Metals & Mining",
    peers: ["HINDZINC", "HINDALCO", "VEDL", "NATIONALUM", "JSWSTEEL", "TATASTEEL"],
  },
  IRCTC: {
    sectorLabel: "Travel, Ticketing & Hospitality",
    parentSector: "Travel & Hospitality",
    peers: ["IXIGO", "EASEMYTRIP", "YATRA", "THOMASCOOK", "INDHOTEL"],
  },
  IEX: {
    sectorLabel: "Exchanges & Market Infrastructure",
    parentSector: "Financial Services",
    peers: ["MCX", "BSE", "CDSL", "CAMS", "KFINTECH"],
  },
  CDSL: {
    sectorLabel: "Capital Market Platforms",
    parentSector: "Financial Services",
    peers: ["BSE", "CAMS", "KFINTECH", "MCX", "ANGELONE", "MOTILALOFS"],
  },
  BSE: {
    sectorLabel: "Capital Market Platforms",
    parentSector: "Financial Services",
    peers: ["MCX", "CDSL", "CAMS", "KFINTECH", "ANGELONE", "NUVAMA"],
  },
  MCX: {
    sectorLabel: "Capital Market Platforms",
    parentSector: "Financial Services",
    peers: ["BSE", "CDSL", "IEX", "CAMS", "KFINTECH", "ANGELONE"],
  },
  PIDILITIND: {
    sectorLabel: "Specialty Chemicals & Adhesives",
    parentSector: "Materials",
    peers: ["ASIANPAINT", "SRF", "AARTIIND", "DEEPAKNTR", "BERGEPAINT", "TATACHEM"],
  },
  DMART: {
    sectorLabel: "Organized Retail & Supermarkets",
    parentSector: "Consumer Discretionary",
    peers: ["TRENT", "VMART", "V2RETAIL", "SPENCERS", "SHOPERSTOP"],
  },
  COALINDIA: {
    sectorLabel: "Mining & Energy Resources",
    parentSector: "Metals & Mining",
    peers: ["NMDC", "HINDZINC", "VEDL", "NTPC", "TATASTEEL", "JSWSTEEL"],
  },
  NMDC: {
    sectorLabel: "Mining & Industrial Minerals",
    parentSector: "Metals & Mining",
    peers: ["COALINDIA", "HINDZINC", "VEDL", "TATASTEEL", "JSWSTEEL", "SAIL"],
  },
  INDIGO: {
    sectorLabel: "Aviation & Travel Infrastructure",
    parentSector: "Travel & Transport",
    peers: ["SPICEJET", "IRCTC", "INDHOTEL", "CONCOR", "BLUEDART"],
  },
};

/**
 * Baseline valuation/profitability seeds for newly covered niche leaders and metals/chemical
 * peers so fallback rows stay populated if upstream APIs are offline or rate-limited.
 * Live Yahoo/Screener hydration always overrides these when upstream is reachable.
 */
export const FALLBACK_PEER_SEEDS: Readonly<Record<string, FallbackPeerSeed>> = {
  HINDZINC: {
    ticker: "HINDZINC",
    name: "Hindustan Zinc Ltd",
    marketCapCr: 215000,
    price: 509.0,
    pe: 23.4,
    pb: 14.8,
    roe: 58.6,
    roce: 52.4,
    debtEquity: 0.56,
    growth3: 9.8,
    opm: 51.2,
  },
  VEDL: {
    ticker: "VEDL",
    name: "Vedanta Ltd",
    marketCapCr: 176000,
    price: 450.0,
    pe: 16.8,
    pb: 5.2,
    roe: 24.8,
    roce: 21.4,
    debtEquity: 1.85,
    growth3: 8.4,
    opm: 26.8,
  },
  NATIONALUM: {
    ticker: "NATIONALUM",
    name: "National Aluminium Co (NALCO)",
    marketCapCr: 42500,
    price: 231.0,
    pe: 12.6,
    pb: 2.8,
    roe: 21.4,
    roce: 27.6,
    debtEquity: 0.01,
    growth3: 11.6,
    opm: 28.4,
  },
  HINDCOPPER: {
    ticker: "HINDCOPPER",
    name: "Hindustan Copper Ltd",
    marketCapCr: 28400,
    price: 294.0,
    pe: 68.4,
    pb: 11.6,
    roe: 16.4,
    roce: 20.8,
    debtEquity: 0.08,
    growth3: 12.4,
    opm: 34.2,
  },
  IEX: {
    ticker: "IEX",
    name: "Indian Energy Exchange",
    marketCapCr: 16200,
    price: 182.0,
    pe: 41.2,
    pb: 16.8,
    roe: 40.6,
    roce: 53.2,
    debtEquity: 0.01,
    growth3: 11.8,
    opm: 84.6,
  },
  MCX: {
    ticker: "MCX",
    name: "Multi Commodity Exchange of India",
    marketCapCr: 31800,
    price: 6235.0,
    pe: 54.8,
    pb: 21.2,
    roe: 34.6,
    roce: 42.4,
    debtEquity: 0.0,
    growth3: 24.6,
    opm: 58.2,
  },
  CAMS: {
    ticker: "CAMS",
    name: "Computer Age Management Services",
    marketCapCr: 21800,
    price: 4430.0,
    pe: 48.6,
    pb: 22.4,
    roe: 44.2,
    roce: 54.8,
    debtEquity: 0.08,
    growth3: 16.4,
    opm: 46.2,
  },
  KFINTECH: {
    ticker: "KFINTECH",
    name: "KFin Technologies",
    marketCapCr: 19600,
    price: 1140.0,
    pe: 58.4,
    pb: 16.2,
    roe: 26.8,
    roce: 33.4,
    debtEquity: 0.04,
    growth3: 19.2,
    opm: 43.8,
  },
  PIDILITIND: {
    ticker: "PIDILITIND",
    name: "Pidilite Industries",
    marketCapCr: 152000,
    price: 2990.0,
    pe: 76.4,
    pb: 17.8,
    roe: 23.8,
    roce: 30.4,
    debtEquity: 0.05,
    growth3: 13.8,
    opm: 22.4,
  },
  SRF: {
    ticker: "SRF",
    name: "SRF Ltd",
    marketCapCr: 74500,
    price: 2515.0,
    pe: 56.2,
    pb: 6.4,
    roe: 12.6,
    roce: 13.8,
    debtEquity: 0.42,
    growth3: 11.4,
    opm: 20.6,
  },
  DEEPAKNTR: {
    ticker: "DEEPAKNTR",
    name: "Deepak Nitrite",
    marketCapCr: 34200,
    price: 2510.0,
    pe: 42.8,
    pb: 7.1,
    roe: 17.4,
    roce: 22.6,
    debtEquity: 0.08,
    growth3: 12.8,
    opm: 15.8,
  },
  AARTIIND: {
    ticker: "AARTIIND",
    name: "Aarti Industries",
    marketCapCr: 16400,
    price: 452.0,
    pe: 38.4,
    pb: 3.1,
    roe: 8.6,
    roce: 9.4,
    debtEquity: 0.62,
    growth3: 9.4,
    opm: 15.2,
  },
  TATACHEM: {
    ticker: "TATACHEM",
    name: "Tata Chemicals",
    marketCapCr: 26800,
    price: 1052.0,
    pe: 34.2,
    pb: 1.2,
    roe: 4.8,
    roce: 6.9,
    debtEquity: 0.28,
    growth3: 8.2,
    opm: 18.4,
  },
  COALINDIA: {
    ticker: "COALINDIA",
    name: "Coal India Ltd",
    marketCapCr: 242000,
    price: 393.0,
    pe: 6.8,
    pb: 2.9,
    roe: 44.8,
    roce: 58.2,
    debtEquity: 0.08,
    growth3: 14.8,
    opm: 33.6,
  },
  NMDC: {
    ticker: "NMDC",
    name: "NMDC Ltd",
    marketCapCr: 62500,
    price: 213.0,
    pe: 10.4,
    pb: 2.4,
    roe: 24.6,
    roce: 31.8,
    debtEquity: 0.06,
    growth3: 11.2,
    opm: 34.8,
  },
  SAIL: {
    ticker: "SAIL",
    name: "Steel Authority of India",
    marketCapCr: 48200,
    price: 117.0,
    pe: 18.6,
    pb: 0.85,
    roe: 5.2,
    roce: 7.4,
    debtEquity: 0.68,
    growth3: 8.6,
    opm: 10.8,
  },
};

/**
 * Normalizes upstream Yahoo/Screener sector & sub-industry names into a shared
 * parent sector bucket so narrow monopolies (e.g. "Zinc", "Other Industrial Metals & Mining")
 * automatically widen to their true parent sector ("Metals & Mining").
 */
export function normalizeParentSector(sectorOrIndustry?: string | null): string | null {
  const s = (sectorOrIndustry ?? "").toLowerCase().trim();
  if (!s) return null;

  if (/(zinc|copper|alumin|non[\s-]*ferrous|steel|metal|mining|coal|iron|mineral|basic materials)/i.test(s)) {
    return "Metals & Mining";
  }
  if (/(chemical|adhesive|cement|building material|paint|coating|material)/i.test(s)) {
    return "Materials";
  }
  if (/(bank|nbfc|finan|exchange|depositor|broker|insur|fintech|capital market|lending)/i.test(s)) {
    return "Financial Services";
  }
  if (/(travel|hotel|hospitality|aviation|airline|ticketing|railway|tourism)/i.test(s)) {
    return "Travel & Hospitality";
  }
  if (/(software|it services|technology|consulting|tech)/i.test(s)) {
    return "IT Services";
  }
  if (/(pharma|health|hospital|diagnostic|biotech)/i.test(s)) {
    return "Healthcare";
  }
  if (/(auto|vehicle|two[\s-]*wheeler|tyre|motor)/i.test(s)) {
    return "Automobiles";
  }
  if (/(fmcg|consumer defensive|staple|beverage|food|personal care)/i.test(s)) {
    return "FMCG";
  }
  if (/(retail|supermarket|apparel|fashion|jewel|consumer cyclical|consumer discretionary)/i.test(s)) {
    return "Consumer Discretionary";
  }
  if (/(oil|gas|refin|energy|petro)/i.test(s)) {
    return "Energy & Conglomerates";
  }
  if (/(power|utilit|electric|renewable)/i.test(s)) {
    return "Power & Utilities";
  }
  if (/(telecom|communication)/i.test(s)) {
    return "Telecom";
  }
  if (/(real estate|realty|property)/i.test(s)) {
    return "Real Estate";
  }
  if (/(industrial|engineering|capital goods|defence|defense|aerospace|logistic|cable|pipe)/i.test(s)) {
    return "Industrials";
  }

  return sectorOrIndustry?.trim() || null;
}
