/**
 * Multilingual registry for "Ask Lakshmi" — designed to scale cleanly to all
 * 22 Eighth Schedule Indian languages by appending entries to `LAKSHMI_LANGUAGES`.
 */

export type ActiveLakshmiLanguageCode = "en" | "hi" | "hi-Latn";
export type LakshmiLanguageCode = ActiveLakshmiLanguageCode | (string & {});

export interface LakshmiUiStrings {
  triggerLabel: string;
  title: string;
  subtitle: string;
  placeholder: string;
  sendLabel: string;
  clearLabel: string;
  cloudModeLabel: string;
  localModeLabel: string;
  thinkingLabel: string;
  starterHeading: string;
  sebiBadge: string;
  disclaimer: string;
  webgpuUnsupported: string;
  localDownloadHeading: string;
  localReadyLabel: string;
  openStockLabel: string;
  quickRepliesHeading: string;
  basketTitle: string;
  bucketLabels: { safe: string; moderate: string; aggressive: string };
  growthDriversHeading: string;
  prosHeading: string;
  consHeading: string;
  mfHoldingsHeading: string;
  gttPlanHeading: string;
  entryZoneLabel: string;
  targetRangeLabel: string;
  gttStopLabel: string;
  stockAnalystModeLabel: string;
  wealthManagerModeLabel: string;
  analyzingStockBadge: (ticker: string) => string;
  wealthManagerScopeBadge: string;
  stockAnalystPlaceholder: (ticker: string) => string;
  wealthManagerPlaceholder: string;
  stockAnalystWelcome: (companyName: string, ticker: string) => string;
  wealthManagerWelcome: string;
  switchToStockAnalystLabel: (ticker: string) => string;
  switchToWealthManagerLabel: string;
  capturedProfileHeading: string;
  traceHeading: string;
  traceRunningLabel: string;
  traceDoneLabel: string;
  customSubmitLabel: string;
  autoComputedLabel: string;
  amountPlaceholder: string;
  portfolioSharePlaceholder: string;
  horizonPlaceholder: string;
  targetReturnPlaceholder: string;
  welcomeMessage: (companyName: string, ticker: string) => string;
}

export interface LakshmiLanguage {
  code: LakshmiLanguageCode;
  name: string;
  nativeLabel: string;
  script: string;
  enabled: boolean;
  /** Explicit language, wealth-advisor tone, and zero-jargon instruction passed to LLMs. */
  promptInstruction: string;
  ui: LakshmiUiStrings;
}

export const DEFAULT_LAKSHMI_LANGUAGE: ActiveLakshmiLanguageCode = "en";

export const LAKSHMI_LANGUAGES: readonly LakshmiLanguage[] = [
  {
    code: "en",
    name: "English",
    nativeLabel: "English",
    script: "Latin",
    enabled: true,
    promptInstruction:
      "Speak in warm, empathetic, plain everyday English like a trusted Indian personal wealth manager talking to a first-time investor. STRICT ZERO-JARGON RULE: Never drop unexplained acronyms (P/E, PEG, ROE, ROCE, EBITDA, CAGR, D/E). Whenever you mention a financial idea, spell out its full name and immediately explain what it means in everyday words (for example: 'Price-to-Earnings Growth — which checks whether the share price is fair compared to how fast profits are growing'). Use ₹ and Crores, short scannable bullet points, and zero Wall Street jargon.",
    ui: {
      triggerLabel: "Ask Lakshmi",
      title: "Ask Lakshmi",
      subtitle: "Your personal wealth & equity guide",
      placeholder: "Ask 'Should I invest?', compare with another stock, or discover stocks...",
      sendLabel: "Send",
      clearLabel: "Reset chat",
      cloudModeLabel: "Fast Cloud",
      localModeLabel: "Offline Local (~2 GB WebGPU)",
      thinkingLabel: "Lakshmi is reviewing the numbers and outlook...",
      starterHeading: "Try asking Lakshmi",
      sebiBadge: "Personal wealth guide · Plain-English educational insights",
      disclaimer:
        "Educational wealth-planning analysis based on on-screen market data and projections — not SEBI-registered investment advice.",
      webgpuUnsupported:
        "WebGPU is not available in this browser/device. Staying on Fast Cloud mode so Ask Lakshmi works smoothly.",
      localDownloadHeading: "Downloading & caching local WebGPU model (~2 GB, one-time)...",
      localReadyLabel: "Offline WebGPU model ready (100% private in browser)",
      openStockLabel: "View on dashboard",
      quickRepliesHeading: "Quick reply options",
      basketTitle: "Diversified Wealth Basket",
      bucketLabels: {
        safe: "Safe · Blue-Chip Core",
        moderate: "Moderate · Core Compounders",
        aggressive: "Aggressive · High Growth",
      },
      growthDriversHeading: "How it grows (Plain English)",
      prosHeading: "What works (Pros)",
      consHeading: "Watchouts (Key risks)",
      mfHoldingsHeading: "Mutual Fund & Institutional Ownership",
      gttPlanHeading: "Educational Entry, Target & GTT Trailing Stop-Loss",
      entryZoneLabel: "Suggested Entry Zone",
      targetRangeLabel: "12–18M Target Range",
      gttStopLabel: "GTT Trailing Stop-Loss",
      stockAnalystModeLabel: "Stock Analyst",
      wealthManagerModeLabel: "Wealth Manager",
      analyzingStockBadge: (ticker) => `Analyzing: ${ticker}`,
      wealthManagerScopeBadge: "Scope: All NSE/BSE Stocks • Portfolio Builder",
      stockAnalystPlaceholder: (ticker) =>
        `Ask about ${ticker}'s valuation, red metrics, P&L forecast, or return goal...`,
      wealthManagerPlaceholder:
        "Share your budget, risk split (Safe/Moderate/Aggressive), or ask for NSE/BSE stocks...",
      stockAnalystWelcome: (companyName, ticker) =>
        `I'm analyzing **${companyName} (${ticker})** on your screen. Ask me about its valuation, red/green metrics, P&L forecast, or whether it fits your return goal.`,
      wealthManagerWelcome:
        "I'm in **Wealth Manager** mode across NSE/BSE stocks. Tell me your budget, risk split (Safe / Moderate / Aggressive), and time horizon—I'll build a diversified stock basket.",
      switchToStockAnalystLabel: (ticker) => `Switch to Stock Analyst (${ticker})`,
      switchToWealthManagerLabel: "Switch to Wealth Manager Mode",
      capturedProfileHeading: "Saved Profile",
      traceHeading: "Backend Research & Screening Trace",
      traceRunningLabel: "Researching live market data...",
      traceDoneLabel: "steps completed",
      customSubmitLabel: "Apply & Continue",
      autoComputedLabel: "auto-calculated",
      amountPlaceholder: "Amount in ₹ (e.g. 5000)",
      portfolioSharePlaceholder: "% of portfolio (e.g. 40)",
      horizonPlaceholder: "e.g. 3–5 years",
      targetReturnPlaceholder: "e.g. 12–15% p.a.",
      welcomeMessage: (companyName, ticker) =>
        `I'm analyzing **${companyName} (${ticker})** on your screen. Ask me about its valuation, red/green metrics, P&L forecast, or whether it fits your return goal.`,
    },
  },
  {
    code: "hi",
    name: "Hindi",
    nativeLabel: "हिन्दी",
    script: "Devanagari",
    enabled: true,
    promptInstruction:
      "हमेशा सरल, आत्मीय और रोज़मर्रा की बोलचाल वाली हिन्दी (देवनागरी लिपि) में जवाब दें—जैसे एक भरोसेमंद भारतीय वेल्थ मैनेजर किसी नए निवेशक को आराम से समझा रहा हो। भारी संस्कृतनिष्ठ शब्दों या बिना समझाए अंग्रेज़ी शॉर्ट-फ़ॉर्म (P/E, PEG, ROE, ROCE, EBITDA, CAGR, D/E) का इस्तेमाल बिल्कुल न करें। जब भी किसी वित्तीय पैमाने की बात करें, उसका पूरा नाम लिखकर सरल रोज़मर्रा के शब्दों में मतलब समझाएं (जैसे: 'कमाई के मुकाबले शेयर का भाव, यानी हर ₹1 के सालाना मुनाफे के लिए आप कितना चुका रहे हैं')। छोटे बुलेट पॉइंट्स और ₹ व करोड़ का उपयोग करें। कभी भी पूरा जवाब अंग्रेज़ी में न लिखें।",
    ui: {
      triggerLabel: "लक्ष्मी से पूछें",
      title: "लक्ष्मी से पूछें (Ask Lakshmi)",
      subtitle: "आपकी पर्सनल वेल्थ और इक्विटी गाइड",
      placeholder: "'क्या मुझे इसमें निवेश करना चाहिए?' पूछें, या किसी और शेयर से तुलना करें...",
      sendLabel: "भेजें",
      clearLabel: "चैट रीसेट करें",
      cloudModeLabel: "फ़ास्ट क्लाउड",
      localModeLabel: "ऑफ़लाइन लोकल (~2 GB WebGPU)",
      thinkingLabel: "लक्ष्मी आँकड़े और भविष्य का अनुमान देख रही हैं...",
      starterHeading: "लक्ष्मी से ये सवाल पूछकर देखें",
      sebiBadge: "पर्सनल वेल्थ गाइड · सरल हिन्दी में शैक्षिक विश्लेषण",
      disclaimer:
        "यह स्क्रीन पर मौजूद आँकड़ों और अनुमानों पर आधारित शैक्षिक विश्लेषण है — यह SEBI-पंजीकृत निवेश सलाह नहीं है।",
      webgpuUnsupported:
        "इस ब्राउज़र/डिवाइस में WebGPU उपलब्ध नहीं है। बिना रुकावट उत्तर के लिए फ़ास्ट क्लाउड मोड चालू रहेगा।",
      localDownloadHeading: "ऑफ़लाइन WebGPU मॉडल डाउनलोड और कैश हो रहा है (~2 GB, एक बार)...",
      localReadyLabel: "ऑफ़लाइन WebGPU मॉडल तैयार है (पूरी तरह ब्राउज़र में)",
      openStockLabel: "डैशबोर्ड पर खोलें",
      quickRepliesHeading: "झटपट उत्तर चुनें",
      basketTitle: "विविधतापूर्ण वेल्थ बास्केट",
      bucketLabels: {
        safe: "सुरक्षित · बड़ी ब्लू-चिप कंपनियाँ",
        moderate: "संतुलित · लगातार बढ़ने वाली कंपनियाँ",
        aggressive: "आक्रामक · तेज़ ग्रोथ कंपनियाँ",
      },
      growthDriversHeading: "यह कंपनी कैसे बढ़ती है (सरल भाषा में)",
      prosHeading: "क्या अच्छा है (खूबियाँ)",
      consHeading: "ध्यान रखने योग्य जोखिम",
      mfHoldingsHeading: "म्यूचुअल फंड और संस्थागत हिस्सेदारी",
      gttPlanHeading: "शैक्षिक एंट्री ज़ोन, लक्ष्य और GTT ट्रेलिंग स्टॉप-लॉस",
      entryZoneLabel: "सुझाया गया एंट्री दायरा",
      targetRangeLabel: "12–18 महीने का लक्ष्य",
      gttStopLabel: "GTT ट्रेलिंग स्टॉप-लॉस",
      stockAnalystModeLabel: "स्टॉक विश्लेषक",
      wealthManagerModeLabel: "वेल्थ मैनेजर",
      analyzingStockBadge: (ticker) => `विश्लेषण: ${ticker}`,
      wealthManagerScopeBadge: "दायरा: सभी NSE/BSE शेयर • पोर्टफोलियो बिल्डर",
      stockAnalystPlaceholder: (ticker) =>
        `${ticker} के भाव, लाल संकेतों, 5-साल अनुमान या अपने लक्ष्य के बारे में पूछें...`,
      wealthManagerPlaceholder:
        "अपना बजट, रिस्क बकेट (सुरक्षित/संतुलित/आक्रामक) या अच्छे NSE/BSE शेयर पूछें...",
      stockAnalystWelcome: (companyName, ticker) =>
        `मैं आपकी स्क्रीन पर खुले **${companyName} (${ticker})** का विश्लेषण कर रही हूँ। इसके मूल्यांकन, लाल/हरे संकेतों, लाभ-हानि अनुमान या अपने रिटर्न लक्ष्य के बारे में पूछें।`,
      wealthManagerWelcome:
        "मैं अभी सभी NSE/BSE शेयरों के लिए **वेल्थ मैनेजर** मोड में हूँ। अपना बजट, रिस्क बकेट (सुरक्षित / संतुलित / आक्रामक) और समय अवधि बताएं—मैं आपके लिए विविधतापूर्ण शेयर बास्केट तैयार करूँगी।",
      switchToStockAnalystLabel: (ticker) => `स्टॉक विश्लेषक पर जाएं (${ticker})`,
      switchToWealthManagerLabel: "वेल्थ मैनेजर मोड पर जाएं",
      capturedProfileHeading: "सेव की गई प्रोफ़ाइल",
      traceHeading: "बैकएंड रिसर्च और स्क्रीनिंग ट्रेस",
      traceRunningLabel: "लाइव मार्केट डेटा जाँचा जा रहा है...",
      traceDoneLabel: "चरण पूरे हुए",
      customSubmitLabel: "लागू करें और आगे बढ़ें",
      autoComputedLabel: "स्वतः गणना",
      amountPlaceholder: "राशि ₹ में (जैसे 5000)",
      portfolioSharePlaceholder: "पोर्टफोलियो का % (जैसे 40)",
      horizonPlaceholder: "जैसे 3–5 साल",
      targetReturnPlaceholder: "जैसे 12–15% सालाना",
      welcomeMessage: (companyName, ticker) =>
        `मैं आपकी स्क्रीन पर खुले **${companyName} (${ticker})** का विश्लेषण कर रही हूँ। इसके मूल्यांकन, लाल/हरे संकेतों, लाभ-हानि अनुमान या अपने रिटर्न लक्ष्य के बारे में पूछें।`,
    },
  },
  {
    code: "hi-Latn",
    name: "Hinglish",
    nativeLabel: "Hinglish",
    script: "Latin",
    enabled: true,
    promptInstruction:
      "Hamesha natural, friendly, everyday conversational Hinglish (Hindi written in Roman/English alphabet) mein jawab dein — bilkul aise jaise ek bharosemand Indian wealth manager kisi beginner investor se baat kar raha ho. Example style: 'Agar aap 3 se 5 saal ke liye invest karna chahte hain, toh is company ki profit growth achhi hai, lekin abhi share price thoda mehnga chal raha hai.' STRICT RULE: Kabhi bhi pure English mein reply mat karo, aur kabhi bhi bina samjhaye financial acronyms (P/E, PEG, ROE, ROCE, EBITDA, CAGR, D/E) mat chhodo — hamesha unka poora naam aur simple rozmarra ka matlab batao. Short bullet points use karo.",
    ui: {
      triggerLabel: "Ask Lakshmi",
      title: "Ask Lakshmi · Hinglish",
      subtitle: "Aapki personal wealth aur equity guide",
      placeholder: "'Kya mujhe invest karna chahiye?' poochiye, ya doosre stock se compare karein...",
      sendLabel: "Send",
      clearLabel: "Reset chat",
      cloudModeLabel: "Fast Cloud",
      localModeLabel: "Offline Local (~2 GB WebGPU)",
      thinkingLabel: "Lakshmi numbers aur 5-saal ka outlook check kar rahi hai...",
      starterHeading: "Lakshmi se yeh pooch kar dekhein",
      sebiBadge: "Personal wealth guide · Simple Hinglish educational analysis",
      disclaimer:
        "Yeh sirf on-screen data aur model projections par based educational wealth analysis hai — SEBI-registered investment advice nahi hai.",
      webgpuUnsupported:
        "Aapke browser/device mein WebGPU support nahi mila. Isliye Fast Cloud mode active rakha gaya hai taaki chat smoothly chale.",
      localDownloadHeading: "Offline WebGPU model download aur cache ho raha hai (~2 GB, one-time)...",
      localReadyLabel: "Offline WebGPU model ready hai (100% browser mein)",
      openStockLabel: "Dashboard par kholein",
      quickRepliesHeading: "Quick reply chunein",
      basketTitle: "Diversified Wealth Basket",
      bucketLabels: {
        safe: "Safe · Blue-Chip Leaders",
        moderate: "Moderate · Steady Compounders",
        aggressive: "Aggressive · High Growth",
      },
      growthDriversHeading: "Yeh company kaise grow karti hai (Simple Hinglish)",
      prosHeading: "Kya achha hai (Pros)",
      consHeading: "Watchouts (Key risks)",
      mfHoldingsHeading: "Mutual Fund aur Institutional Ownership",
      gttPlanHeading: "Educational Entry Zone, Target & GTT Trailing Stop-Loss",
      entryZoneLabel: "Suggested Entry Zone",
      targetRangeLabel: "12–18M Target Range",
      gttStopLabel: "GTT Trailing Stop-Loss",
      stockAnalystModeLabel: "Stock Analyst",
      wealthManagerModeLabel: "Wealth Manager",
      analyzingStockBadge: (ticker) => `Analyzing: ${ticker}`,
      wealthManagerScopeBadge: "Scope: All NSE/BSE Stocks • Portfolio Builder",
      stockAnalystPlaceholder: (ticker) =>
        `${ticker} ke price, red metrics, P&L forecast ya apne return goal ke baare mein poochiye...`,
      wealthManagerPlaceholder:
        "Apna budget, Safe/Moderate/Aggressive split ya NSE/BSE stock ideas poochiye...",
      stockAnalystWelcome: (companyName, ticker) =>
        `Main aapki screen par khule **${companyName} (${ticker})** ko analyze kar rahi hoon. Mujhse iski valuation, red/green metrics, P&L forecast, ya kya yeh aapke return goal ke liye fit hai, pooch sakte hain.`,
      wealthManagerWelcome:
        "Main abhi **Wealth Manager** mode mein hoon (saare NSE/BSE stocks ke liye). Apna budget, risk split (Safe / Moderate / Aggressive), aur time horizon batayein—main aapke liye diversified stock basket bana dungi.",
      switchToStockAnalystLabel: (ticker) => `Stock Analyst par switch karein (${ticker})`,
      switchToWealthManagerLabel: "Wealth Manager Mode par switch karein",
      capturedProfileHeading: "Saved Profile",
      traceHeading: "Backend Research & Screening Trace",
      traceRunningLabel: "Live market data screen ho raha hai...",
      traceDoneLabel: "steps completed",
      customSubmitLabel: "Apply karein & aage badhein",
      autoComputedLabel: "auto-calculated",
      amountPlaceholder: "Amount ₹ mein (jaise 5000)",
      portfolioSharePlaceholder: "Portfolio ka % (jaise 40)",
      horizonPlaceholder: "jaise 3–5 saal",
      targetReturnPlaceholder: "jaise 12–15% p.a.",
      welcomeMessage: (companyName, ticker) =>
        `Main aapki screen par khule **${companyName} (${ticker})** ko analyze kar rahi hoon. Mujhse iski valuation, red/green metrics, P&L forecast, ya kya yeh aapke return goal ke liye fit hai, pooch sakte hain.`,
    },
  },
] as const;

/**
 * Planned Eighth Schedule Indian languages on the roadmap — each can be enabled by adding
 * its localized `LakshmiLanguage` entry to `LAKSHMI_LANGUAGES` above.
 */
export const PLANNED_INDIAN_LANGUAGES: readonly { code: string; name: string; nativeLabel: string }[] = [
  { code: "bn", name: "Bengali", nativeLabel: "বাংলা" },
  { code: "te", name: "Telugu", nativeLabel: "తెలుగు" },
  { code: "mr", name: "Marathi", nativeLabel: "मराठी" },
  { code: "ta", name: "Tamil", nativeLabel: "தமிழ்" },
  { code: "gu", name: "Gujarati", nativeLabel: "ગુજરાતી" },
  { code: "kn", name: "Kannada", nativeLabel: "ಕನ್ನಡ" },
  { code: "ml", name: "Malayalam", nativeLabel: "മലയാളം" },
  { code: "pa", name: "Punjabi", nativeLabel: "ਪੰਜਾਬੀ" },
  { code: "or", name: "Odia", nativeLabel: "ଓଡ଼ିଆ" },
  { code: "as", name: "Assamese", nativeLabel: "অসমীয়া" },
  { code: "ur", name: "Urdu", nativeLabel: "اردو" },
] as const;

export function getActiveLakshmiLanguages(): LakshmiLanguage[] {
  return LAKSHMI_LANGUAGES.filter((lang) => lang.enabled);
}

export function getLakshmiLanguage(code: string | undefined): LakshmiLanguage {
  const found = LAKSHMI_LANGUAGES.find((l) => l.enabled && l.code === code);
  return found ?? LAKSHMI_LANGUAGES[0]!;
}
