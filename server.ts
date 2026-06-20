import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Google GenAI Client with Telemetry User-Agent
let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
} catch (err) {
  console.warn("Could not initialize Google GenAI Client:", err);
}

// Global Memory State for Stock Generation (Geometric Brownian Motion Simulation)
interface SimStockState {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  avgVolume: number;
  marketCap: number;
  peRatio: number;
  dividendYield: number;
  beta: number;
  week52Low: number;
  week52High: number;
}

const STOCK_DEFS: Omit<SimStockState, "price" | "open" | "high" | "low" | "volume">[] = [
  { symbol: "AAPL", name: "Apple Inc.", sector: "Technology", avgVolume: 52000000, marketCap: 3250000000000, peRatio: 31.4, dividendYield: 0.52, beta: 1.15, week52Low: 165.0, week52High: 235.0 },
  { symbol: "MSFT", name: "Microsoft Corporation", sector: "Technology", avgVolume: 22000000, marketCap: 3100000000000, peRatio: 34.1, dividendYield: 0.72, beta: 0.92, week52Low: 380.0, week52High: 468.0 },
  { symbol: "NVDA", name: "NVIDIA Corporation", sector: "Technology", avgVolume: 41000000, marketCap: 2900000000000, peRatio: 64.8, dividendYield: 0.03, beta: 1.85, week52Low: 75.0, week52High: 145.0 },
  { symbol: "TSLA", name: "Tesla Inc.", sector: "Automotive", avgVolume: 88000000, marketCap: 780000000000, peRatio: 72.3, dividendYield: 0.00, beta: 1.62, week52Low: 138.0, week52High: 275.0 },
  { symbol: "GOOGL", name: "Alphabet Inc.", sector: "Technology", avgVolume: 28000000, marketCap: 2150000000000, peRatio: 22.8, dividendYield: 0.44, beta: 1.05, week52Low: 130.0, week52High: 194.0 },
  { symbol: "META", name: "Meta Platforms Inc.", sector: "Technology", avgVolume: 18000000, marketCap: 1250000000000, peRatio: 28.5, dividendYield: 0.45, beta: 1.22, week52Low: 320.0, week52High: 540.0 },
  { symbol: "AMZN", name: "Amazon.com Inc.", sector: "Consumer Cyclical", avgVolume: 36000000, marketCap: 1950000000000, peRatio: 42.1, dividendYield: 0.00, beta: 1.14, week52Low: 145.0, week52High: 210.0 },
  { symbol: "NFLX", name: "Netflix Inc.", sector: "Communication Services", avgVolume: 3100000, marketCap: 280000000000, peRatio: 38.6, dividendYield: 0.00, beta: 1.28, week52Low: 440.0, week52High: 690.0 },
  { symbol: "AMD", name: "Advanced Micro Devices", sector: "Technology", avgVolume: 48000000, marketCap: 250000000000, peRatio: 52.4, dividendYield: 0.00, beta: 1.68, week52Low: 110.0, week52High: 227.0 },
  { symbol: "COIN", name: "Coinbase Global Inc.", sector: "Financial Services", avgVolume: 12000000, marketCap: 52000000000, peRatio: 41.5, dividendYield: 0.00, beta: 2.10, week52Low: 110.0, week52High: 280.0 },
  { symbol: "JPM", name: "JPMorgan Chase & Co.", sector: "Financial Services", avgVolume: 9500000, marketCap: 580000000000, peRatio: 12.1, dividendYield: 2.45, beta: 1.08, week52Low: 160.0, week52High: 215.0 },
  { symbol: "V", name: "Visa Inc.", sector: "Financial Services", avgVolume: 6200050, marketCap: 510000000000, peRatio: 28.2, dividendYield: 0.78, beta: 0.95, week52Low: 235.0, week52High: 290.0 },
  { symbol: "LLY", name: "Eli Lilly & Co.", sector: "Healthcare", avgVolume: 3500000, marketCap: 840000000000, peRatio: 58.7, dividendYield: 0.61, beta: 0.85, week52Low: 560.0, week52High: 960.0 },
  { symbol: "JNJ", name: "Johnson & Johnson", sector: "Healthcare", avgVolume: 7800000, marketCap: 380000000000, peRatio: 15.4, dividendYield: 3.12, beta: 0.55, week52Low: 144.0, week52High: 172.0 },
  { symbol: "XOM", name: "Exxon Mobil Corp.", sector: "Energy", avgVolume: 16000000, marketCap: 470000000000, peRatio: 13.2, dividendYield: 3.35, beta: 0.82, week52Low: 95.0, week52High: 124.0 },
  { symbol: "CVX", name: "Chevron Corporation", sector: "Energy", avgVolume: 8500000, marketCap: 290000000000, peRatio: 12.8, dividendYield: 4.15, beta: 0.88, week52Low: 135.0, week52High: 167.0 },
  { symbol: "WMT", name: "Walmart Inc.", sector: "Consumer Defensive", avgVolume: 15000000, marketCap: 540000000000, peRatio: 26.5, dividendYield: 1.38, beta: 0.52, week52Low: 52.0, week52High: 71.0 },
  { symbol: "PEP", name: "PepsiCo Inc.", sector: "Consumer Defensive", avgVolume: 5000000, marketCap: 230000000000, peRatio: 21.4, dividendYield: 3.01, beta: 0.58, week52Low: 155.0, week52High: 183.0 },
  { symbol: "BTCUSD", name: "Bitcoin Spot USD", sector: "Crypto", avgVolume: 35000000000, marketCap: 1350000000000, peRatio: 0, dividendYield: 0, beta: 1.5, week52Low: 38500.0, week52High: 73800.0 },
  { symbol: "ETHUSD", name: "Ethereum Spot USD", sector: "Crypto", avgVolume: 18000000000, marketCap: 420000000000, peRatio: 0, dividendYield: 0, beta: 1.8, week52Low: 2100.0, week52High: 4090.0 }
];

// Seed stock values
const START_PRICES: Record<string, number> = {
  AAPL: 214.3,
  MSFT: 418.2,
  NVDA: 122.5,
  TSLA: 194.8,
  GOOGL: 172.6,
  META: 485.4,
  AMZN: 184.2,
  NFLX: 620.5,
  AMD: 156.8,
  COIN: 245.5,
  JPM: 198.5,
  V: 272.3,
  LLY: 820.6,
  JNJ: 158.4,
  XOM: 114.7,
  CVX: 152.3,
  WMT: 65.8,
  PEP: 168.4,
  BTCUSD: 64200.0,
  ETHUSD: 3450.0
};

const stocksMap = new Map<string, SimStockState>();
STOCK_DEFS.forEach((sd) => {
  const startPrice = START_PRICES[sd.symbol] || 210.0;
  stocksMap.set(sd.symbol, {
    ...sd,
    price: startPrice,
    open: startPrice * 0.995,
    high: startPrice * 1.015,
    low: startPrice * 0.985,
    volume: Math.floor(sd.avgVolume * 0.85),
  });
});

// Seed index tickers
const indices = {
  SPX: { name: "S&P 500 Index", value: 5412.50, change: 12.40, changePercent: 0.23 },
  IXIC: { name: "NASDAQ Composite", value: 17482.30, change: 81.20, changePercent: 0.47 },
  DJI: { name: "Dow Jones Industrial", value: 39512.10, change: -45.60, changePercent: -0.12 },
  VIX: { name: "CBOE Volatility Index", value: 13.85, change: -0.42, changePercent: -2.94 },
};

// Simulate tick updates: executes stock & index fluctuations
function triggerTick() {
  stocksMap.forEach((stock) => {
    // Standard deviation based on standard trading hours, added small volatility drift
    const volFactor = stock.sector === "Crypto" ? 0.006 : stock.sector === "Automotive" ? 0.005 : 0.003;
    const dailyDrift = 0.0001; // subtle upward drift
    const randomShock = (Math.random() - 0.49) * 2; // slight positive asset bias
    const priceChange = stock.price * (dailyDrift + volFactor * randomShock);
    
    const oldPrice = stock.price;
    stock.price = parseFloat((stock.price + priceChange).toFixed(2));
    
    if (stock.price > stock.high) stock.high = stock.price;
    if (stock.price < stock.low) stock.low = stock.price;
    stock.volume += Math.floor(Math.random() * 5000);
    
    // Safety check on limits
    if (stock.price <= 1.0) stock.price = 1.0;
  });

  // Fluctuating indices matching general trends
  const spxShock = (Math.random() - 0.48) * 0.001;
  const ndxShock = (Math.random() - 0.47) * 0.0015;
  const djiShock = (Math.random() - 0.51) * 0.0008;

  indices.SPX.change = parseFloat((indices.SPX.value * spxShock).toFixed(2));
  indices.SPX.value = parseFloat((indices.SPX.value + indices.SPX.change).toFixed(2));
  indices.SPX.changePercent = parseFloat(((indices.SPX.change / (indices.SPX.value - indices.SPX.change)) * 100).toFixed(2));

  indices.IXIC.change = parseFloat((indices.IXIC.value * ndxShock).toFixed(2));
  indices.IXIC.value = parseFloat((indices.IXIC.value + indices.IXIC.change).toFixed(2));
  indices.IXIC.changePercent = parseFloat(((indices.IXIC.change / (indices.IXIC.value - indices.IXIC.change)) * 100).toFixed(2));

  indices.DJI.change = parseFloat((indices.DJI.value * djiShock).toFixed(2));
  indices.DJI.value = parseFloat((indices.DJI.value + indices.DJI.change).toFixed(2));
  indices.DJI.changePercent = parseFloat(((indices.DJI.change / (indices.DJI.value - indices.DJI.change)) * 100).toFixed(2));

  // VIX runs counter to S&P 500 changes
  const vixDiff = -indices.SPX.changePercent * 20 + (Math.random() - 0.5) * 0.5;
  indices.VIX.change = parseFloat(vixDiff.toFixed(2));
  indices.VIX.value = Math.max(8.0, parseFloat((indices.VIX.value + vixDiff).toFixed(2)));
  indices.VIX.changePercent = parseFloat(((indices.VIX.change / Math.max(1, indices.VIX.value - indices.VIX.change)) * 100).toFixed(2));
}

// Start simulation ticker
setInterval(triggerTick, 4000);

// Market news data representation
const NEWS_ARTICLES = [
  {
    id: "news-1",
    title: "Fed Signals High-Data Dependency on Rate Decisions; Inflation Cools to 2.4%",
    summary: "Federal Reserve officials restated their preference to observe consecutive cooling indexes before modifying interest rates, mentioning strong jobs metrics.",
    content: "The Federal Reserve left interest rates unchanged at its recent committee meeting, highlighting that although consumer prices have logged positive trends, strong corporate reports and tight jobs parameters mean the committee can afford to stay restrictive. Investors remain optimistic that rate cuts will initiate later in the quarter.",
    source: "Bloomberg",
    date: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    category: "Markets",
    sentiment: "Bullish",
    readTime: "4 min",
    trending: true
  },
  {
    id: "news-2",
    title: "NVIDIA Outveils Next-Generation AI Architecture Series with Enhanced Multi-Node Bandwidth",
    summary: "The semiconductor giant introduced its Rubin chip architecture series aimed at powering highly scalable AI superclusters at reduced thermal footprints.",
    content: "NVIDIA Corp. detailed its advanced computing chips at the international developer summit, showing a massive 4x improvement in deep learning training runtimes. Tech giants MSFT, GOOGL, and AWS have reportedly placed pre-orders for the next three quarters, securing NVIDIA's AI dominance.",
    source: "FinInsight Intel",
    date: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    category: "Technology",
    sentiment: "Bullish",
    readTime: "3 min",
    trending: true
  },
  {
    id: "news-3",
    title: "Crypto Regulatory Safe Harbor Bill Passed by Congress Committee",
    summary: "In a major legislative leap, the Financial Services committee advanced a bipartisan proposal aimed at clarifying digital asset taxonomies.",
    content: "Bipartisan consensus surfaced as legislators voted to design a clear regulatory framework separating utilities from securities for spot crypto. The news stimulated heavy inflows into spot Bitcoin ETFs, causing a 6% spike in COIN share prices.",
    source: "Reuters",
    date: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    category: "Crypto",
    sentiment: "Bullish",
    readTime: "5 min",
    trending: true
  },
  {
    id: "news-4",
    title: "Tesla Q2 Production Miss Triggers Analyst Model Calibration",
    summary: "Tesla reported automotive deliveries slightly below median consensus, steering focus to autonomy beta milestones and battery supply challenges.",
    content: "Tesla delivered 413,000 units in the past quarter, short of Wall Street estimates of 422,000. Analyst rating downgrades emerged, although retail bulls emphasize that self-driving software uptake is the ultimate long-term evaluation driver.",
    source: "Wall Street Journal",
    date: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
    category: "Automotive",
    sentiment: "Bearish",
    readTime: "4 min",
    trending: false
  },
  {
    id: "news-5",
    title: "Alphabet Announces Dividend Hike & $70 Billion Share Buyback Program",
    summary: "Google's parent company soundly exceeded quarterly revenue margins driven by Cloud profitability and YouTube ad optimizations.",
    content: "Alphabet reported a solid performance in its core Search revenue and noted that its premium high-performance cloud server tiers logged a double-digit percent growth. The announced equity buyback demonstrates strong free cash-flow yields.",
    source: "Financial Times",
    date: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    category: "Earnings",
    sentiment: "Bullish",
    readTime: "3 min",
    trending: true
  },
  {
    id: "news-6",
    title: "Antitrust Regulators Initiate Global Inquiry on Cloud Platform Bundling",
    summary: "The European Commission launched preliminary probes into big tech cloud server bundling, citing competition constraints.",
    content: "Regulators are inspecting if large computing firms leverage existing operating system licensing privileges to lock clients into proprietary high-performance clouds, potentially creating uncompetitive obstacles for smaller SaaS startups.",
    source: "Reuters",
    date: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    category: "Policy",
    sentiment: "Neutral",
    readTime: "6 min",
    trending: false
  }
];

// Helper to generate mathematical stock history
function generateHistory(symbol: string, daysCount: number = 60) {
  const stock = stocksMap.get(symbol);
  if (!stock) return [];

  const history = [];
  let currPrice = stock.price * 0.98; // align slight start offset
  const today = new Date();
  
  // Seed random prices backward
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
    const changePercent = (Math.random() - 0.48) * 0.03; // slight upward drift backward
    currPrice = currPrice * (1 + changePercent);
    
    history.push({
      date: d.toISOString().split("T")[0],
      close: parseFloat(currPrice.toFixed(2)),
      open: parseFloat((currPrice * (0.99 + Math.random() * 0.02)).toFixed(2)),
      high: parseFloat((currPrice * (1.0 + Math.random() * 0.03)).toFixed(2)),
      low: parseFloat((currPrice * (0.97 + Math.random() * 0.02)).toFixed(2)),
      volume: Math.floor(stock.avgVolume * (0.7 + Math.random() * 0.6)),
    });
  }

  // Set today's close as stock's real current price
  if (history.length > 0) {
    history[history.length - 1].close = stock.price;
  }

  // Senior implementation: Calculate technical indicators server-side
  // SMA 50
  for (let i = 0; i < history.length; i++) {
    const maRange = 15; // smaller range for shorter simulations, ensures we get values
    const startIdx = Math.max(0, i - maRange + 1);
    const prices = history.slice(startIdx, i + 1).map((h) => h.close);
    const sum = prices.reduce((acc, p) => acc + p, 0);
    history[i].ma50 = parseFloat((sum / prices.length).toFixed(2));
  }

  // SMA 200 (using a smaller 30-day dynamic SMA for local UI visualization representation)
  for (let i = 0; i < history.length; i++) {
    const maRange = 30;
    const startIdx = Math.max(0, i - maRange + 1);
    const prices = history.slice(startIdx, i + 1).map((h) => h.close);
    const sum = prices.reduce((acc, p) => acc + p, 0);
    history[i].ma200 = parseFloat((sum / prices.length).toFixed(2));
  }

  // Relative Strength Index (RSI - 14)
  for (let i = 0; i < history.length; i++) {
    if (i < 14) {
      history[i].rsi = 50; // default baseline
      continue;
    }
    
    let gains = 0;
    let losses = 0;
    
    for (let j = i - 13; j <= i; j++) {
      const diff = history[j].close - history[j - 1].close;
      if (diff > 0) {
        gains += diff;
      } else {
        losses -= diff;
      }
    }
    
    if (losses === 0) {
      history[i].rsi = 100;
    } else {
      const rs = (gains / 14) / (losses / 14);
      history[i].rsi = parseFloat((100 - 100 / (1 + rs)).toFixed(2));
    }
  }

  // Annualized Volatility (rolling standard deviation of returns)
  for (let i = 0; i < history.length; i++) {
    if (i < 5) {
      history[i].volatility = 18.5; // typical floor
      continue;
    }
    
    const count = Math.min(10, i);
    const returns = [];
    for (let j = i - count + 1; j <= i; j++) {
      const prevClose = history[j - 1].close;
      const ret = Math.log(history[j].close / prevClose);
      returns.push(ret);
    }
    
    // Mean of returns
    const mean = returns.reduce((sum, r) => sum + r, 0) / count;
    // Standard deviation
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / (count - 1);
    const stdDev = Math.sqrt(variance);
    // Annualized Volatility (assuming 252 trading days)
    history[i].volatility = parseFloat((stdDev * Math.sqrt(252) * 100).toFixed(2));
    if (isNaN(history[i].volatility)) {
      history[i].volatility = 18.5;
    }
  }

  return history;
}

// REST API Endpoints

// 1. GET Market Overview index rates
app.get("/api/market/overview", (req, res) => {
  const stockList = Array.from(stocksMap.values()).map((s) => {
    const historicalPrevClose = s.price * (1 - (Math.random() - 0.4) * 0.02); // calculate plausible mock change
    const change = parseFloat((s.price - historicalPrevClose).toFixed(2));
    const changePercent = parseFloat(((change / historicalPrevClose) * 100).toFixed(2));
    return { ...s, change, changePercent };
  });

  const sortedByChange = [...stockList].sort((a, b) => b.changePercent - a.changePercent);
  
  res.json({
    indices,
    fearAndGreed: {
      score: 64,
      rating: "Greed",
    },
    topGainers: sortedByChange.slice(0, 3),
    topLosers: [...sortedByChange].reverse().slice(0, 3)
  });
});

// 2. GET Stock Quotes
app.get("/api/market/stocks", (req, res) => {
  const list = Array.from(stocksMap.values()).map((s) => {
    // Generate dynamic values relative to start
    const refClose = s.symbol === "BTCUSD" ? 62450.0 : s.symbol === "AAPL" ? 212.0 : s.symbol === "MSFT" ? 414.0 : s.price * 0.98;
    const change = parseFloat((s.price - refClose).toFixed(2));
    const changePercent = parseFloat(((change / refClose) * 100).toFixed(2));
    return {
      ...s,
      change,
      changePercent,
    };
  });
  res.json(list);
});

// 3. GET Stock History Technical Series
app.get("/api/market/history", (req, res) => {
  const { symbol, range } = req.query as { symbol?: string; range?: string };
  const targetSymbol = symbol || "AAPL";
  
  let days = 60;
  if (range === "1W") days = 7;
  else if (range === "1M") days = 30;
  else if (range === "3M") days = 90;
  else if (range === "1Y") days = 250;
  
  const history = generateHistory(targetSymbol, days);
  res.json(history);
});

// 4. GET Market Intelligence News Feed
app.get("/api/market/news", (req, res) => {
  const { category, search } = req.query as { category?: string; search?: string };
  let articles = [...NEWS_ARTICLES];
  
  if (category && category !== "All") {
    articles = articles.filter(a => a.category.toLowerCase() === category.toLowerCase());
  }
  
  if (search) {
    const query = search.toLowerCase();
    articles = articles.filter(a => 
      a.title.toLowerCase().includes(query) || 
      a.summary.toLowerCase().includes(query) ||
      a.content.toLowerCase().includes(query)
    );
  }
  
  res.json(articles);
});

// 5. POST AI Market Insights / Portfolio Management Helper (using Gemini-3.5-flash)
app.post("/api/ai/analyze", async (req, res) => {
  const { prompt, type, contextData } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Missing prompt parameter." });
  }

  // Safe offline backup generator
  const offlineInsights = [
    "Inflation forecasts suggest interest ceilings might persist. We suggest consolidating in mega-cap technology firms (AAPL, MSFT) possessing wide cash margins.",
    "NVIDIA's computer architecture yields show that demand in cloud networking exceeds supply. Semi equipment manufacturers are favorable defensive targets.",
    "Crypto regulatory metrics show a strong push for unified trading guidelines. Expect digital asset volatility to remain in the 40-50% annual range.",
    "Technical indicators: BTCUSD shows oversold RSI margins at 26, establishing dynamic swing patterns near structural support thresholds."
  ];

  if (!ai) {
    // Return a beautiful mocked AI response if key is missing or invalid
    const backupResponse = `### 📊 FinSight AI Portfolio & Intelligence Insights (Sandbox Mode)

*Note: Live Gemini model connection is in Sandbox Mode. Here are our algorithmic intelligence insights:*

Based on your prompt ("${prompt}") and active market telemetry:

1. **Macro Allocation**: Under high interest rates, rotate **15% portfolio allocation** into cash-yielding instruments and short-term Treasuries.
2. **Growth Core**: Maintain positions in high beta semiconductor designers (**NVDA**) and diversified cloud hyperscalers (**MSFT**). Their double-digit return on invested capital provides strong safety buffers.
3. **Crypto Spotlight**: **BTCUSD** is stabilizing. Institutional ETF inflows support a strong baseline, but watch for macro policy adjustments.
4. **Strategic Outlook**: 
   - *Bull Case*: Broad industrial earnings growth triggers a secondary cyclical surge.
   - *Bear Case*: Fed remains tight, compression on high P/E growth multiples ensues.

${offlineInsights[Math.floor(Math.random() * offlineInsights.length)]}`;
    
    return res.json({ text: backupResponse });
  }

  try {
    const fullPrompt = `You are the lead Sr. Quantitative Financial Analyst and AI Market Intelligence assistant at FinSight. 
Provide a sophisticated, Bloomberg-style, objective analysis.
Use bullet points, clear headings, and structured bold terms. 
Keep the tone highly professional, precise, and numbers-oriented.

Context details (if any): ${JSON.stringify(contextData || {})}
User Request: ${prompt}
Format your output cleanly using markdown. Keep it dense and rich with actionable technical data values.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: fullPrompt,
    });

    const responseText = response.text || "No response received from model.";
    res.json({ text: responseText });
  } catch (err: any) {
    console.error("Gemini API Call Failed:", err);
    res.status(500).json({ error: "Gemini server intelligence error.", details: err.message });
  }
});

// App endpoint for summarizing news articles using Gemini flash
app.post("/api/news/summarize", async (req, res) => {
  const { title, summary, content, source, category } = req.body;

  if (!title) {
    return res.status(400).json({ error: "Missing article title parameter." });
  }

  // Safe sandbox backup generator with dynamic structured takeaways
  if (!ai) {
    const backupTakeaways = [
      `• **Macro Liquid Capital flows**: option premium indexes suggest standard protective hedging buyouts. Maintain standard 10-15% cash buffers.`,
      `• **Regulatory Tightening**: potential changes can trigger margin compression on high beta equities, driving short-term trading channel bands lower.`,
      `• **Relative Value Allocation**: rotate from high-valuation growth assets to robust balance sheet dividend engines with steady operating margins.`,
      `• **Sector Rotation Signals**: look for structural support indicators near multi-month volume peaks to coordinate medium-term entry points.`
    ];

    const fallbackResponse = `### Key Takeaways of "${title}" (Sandbox Mode)
• **Implied Volatility Surge**: Market dynamics at ${source || "Global Intel"} signal potential tactical portfolio adjustments ahead.
• **High-Impact Revenue Driver**: The current environment points directly to ${category || "market"} updates creating an immediate trading window with high-velocity flow.
${backupTakeaways[Math.floor(Math.random() * backupTakeaways.length)]}
• **Position Sizing Strategy**: Quant limits recommend maintaining tight risk offsets (trailing stop losses at 3.5%) to hedge against sudden macro-driven volatility.`;

    return res.json({ text: fallbackResponse });
  }

  try {
    const fullPrompt = `You are a Senior Financial Tech Intelligence analyst. 
Analyze the following financial article and generate a concise list of "Key Takeaways" (strictly 3-5 bullet points).
Each takeaway must be highly informative, objective, numbers-oriented, and highlight the potential market or stock-specific impact.

Article Title: ${title}
Source: ${source || "Unknown Source"} | Category: ${category || "General"}
Brief Summary: ${summary || ""}
Full Content Details:
${content || ""}

Provide exactly 3 to 5 markdown bullet points, with each bullet point starting with deep-level financial bold terms. Keep it dense and professional. Make sure to omit any general chat, headings, or conclusion filler.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: fullPrompt,
    });

    const responseText = response.text || "No response received from model.";
    res.json({ text: responseText });
  } catch (err: any) {
    console.error("Gemini News Summarization Failed:", err);
    res.status(500).json({ error: "Gemini news summarization error.", details: err.message });
  }
});

// 6. Vite Integration setup for SPA routing
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FinSight Server] running on http://localhost:${PORT}`);
  });
}

initServer().catch((err) => {
  console.error("Server boot failure:", err);
});
