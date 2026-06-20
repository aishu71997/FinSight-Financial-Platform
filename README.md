# FinSight – Advanced Financial Analytics, Portfolio Management & Market Intelligence Platform

Welcome to **FinSight**, a terminal-style premium financial analytics platform modeled after professional market research consoles (Bloomberg, TradingView). This application combines advanced quantitative data analytics, real-time simulated order ticket routing, live sentiment indicators, custom watching systems, and AI-enabled financial forecasts.

---

## 🚀 Key Architectural Modules

### 1. Unified State Context & Portfolio Sim Engine
All balances, stock quotes, orders, and charts coordinates are synced through a robust central state in `src/context/FinSightContext.tsx`. Order execution includes safety parameter limits verifying cash sufficiency for buyers and holding volumes for liquidations.

### 2. High-Performance Chart Visualizers (Chart.js + D3 Treemap)
- **Trend Overlay Chart**: Renders ticker closings paired with dynamically calculated Moving Averages (15-Day and 30-Day SMAs).
- **RSI Oscillator (RSI-14)**: Features visual boundaries at 30 and 70 showing momentum oversold / overbought indicators.
- **Rolling Volatility**: Evaluates annual deviation returns.
- **Hierarchical Market Heatmap (D3.js)**: Displays top tickers structured by simulated market cap size, scales colors to reflect active positive/negative percent changes, and triggers active chart streams synchronously when clicking any heat block.

### 3. Interactive Watchlist Sidebar Monitor
Allows real-time bookmarking and active tracking of asset tickers. Users can instantly star assets in the **Market Overview** list to bind them to the watch stream, use the smart autocomplete input box to search and append new targets, review live fractional price delta indicators, and click rows to instantly inspect corresponding charting data.

### 4. Reliable Trade Confirmation Guard Modals
Brings professional trading discipline by presenting a mock confirmation ticket summarizing order quantity, live pricing, and estimated debit costs/proceed limits before final submission to the client database ledger. Generates interactive warning feedback cards for low balances or insufficient share counts.

### 5. Server-Generated Mathematical Tickers
Our Express backend (`server.ts`) generates realistic asset ticks (AAPL, MSFT, NVDA, TSLA, BTCUSD, COIN) using Brownian Random Walk drift curves and serves them via high-speed REST APIs.

### 6. Intel News Stream & Bookmarks
Provides instantaneous category filters, text query filters, an automated 30s polling visual timer, a full-text dynamic typographic modal reader, and client-side infinite scroll pagination.

### 7. Gemini AI Quant co-pilot (Gemini 3.5)
Enables quantitative stock forecast reviews, portfolio weight audits, and hedging designs. Serves requests securely on the backend while maintaining local simulation fallbacks for offline development sandboxes.

### 8. Real-Time Market Volatility Gauge (VIX Clock)
Monitors the CBOE Volatility Index (VIX) to map market fear levels. Features a responsive needle arc gauge with color stops indicating complacency (< 13), normal consolidation (13 - 20), risk elevation (20 - 30), and distressed panic (> 30).

### 9. Intel News AI Summarizer Takeaways
Integrates a dedicated "AI Summarize" button directly on intelligence items and within detail views. Leverages the server-side Gemini 3.5 API to parse complex text, filter noise, and instantly construct structured, deep-level bold markdown bullet summaries mapping immediate trading windows.

---

## 📁 System Folder Structure

```
FinSight/
├── .env.example             # Template for API keys and Environment bindings
├── index.html               # Main Mount Point and Browser Title metadata
├── metadata.json            # AI Studio app permissions & capabilities 
├── package.json             # Build system, dependencies, and Custom Fullstack scripts
├── server.ts                # Express backend (Geometric Brownian updates, News indices, Gemini proxy)
├── tsconfig.json            # Type system bounds
├── vite.config.ts           # Bundler rules and HMR configurations
└── src/
    ├── App.tsx              # Primary stage grid template and dashboard layout
    ├── index.css            # Inter and Mono Google Fonts definitions & Tailwind directives
    ├── main.tsx             # React Mount bootstrap
    ├── types.ts             # Strong type declarations (StockQuote, Transaction, etc.)
    ├── context/
    │   └── FinSightContext.tsx # Simulated brokerage context, watchlist handlers, ledger sync
    └── components/
        ├── Header.tsx       # Live Index ribbons, cash balances, refreshers, theme triggers
        ├── MarketOverview.tsx # Speedometers, Fear & Greed indices, Momentum leaders, Watchlist toggles
        ├── VolatilityGauge.tsx # Circular physics-derived real-time VIX risk clock indicator
        ├── Watchlist.tsx    # Live target asset monitors, autocomplete input search, detach buttons
        ├── AnalyticsDashboard.tsx # ChartJS trend overlays, RSI lines, Volatility charts
        ├── Treemap.tsx      # D3 Heatmap showing cap scales with on-click stream sync
        ├── TradingSimulator.tsx   # Transaction logs, limit order panels, safety confirmation modals
        ├── NewsIntelligence.tsx   # Interactive reader feeds with Bookmarks options and Gemini summaries
        └── AIPortfolioAnalyst.tsx # Markdown-parsed Gemini quant co-pilot chat window
```

---

## 🛠️ Technology Stack
- **Framework**: React 19 (Functional Hooks, Context state propagation, Callbacks)
- **Visual Mapping**: D3.js (Treemap layout algorithms, SVG nodes, text clipping, drag/hover tracking)
- **Styles**: Tailwind CSS (Fully responsive bento-grid, native layout togglers)
- **Charts**: Chart.js / `react-chartjs-2`
- **Backend & Simulation**: Express.js
- **Model Engine**: Google `@google/genai` (utilizing **Gemini-3.5-flash**)
- **Icons**: Lucide React

---

## ⚡ Local Development Setup

Follow these steps to run the complete full-stack platform:

1. **Verify Packages Configuration**:
   ```bash
   npm install
   ```

2. **Establish Local Secrets**:
   Create a `.env` file in the root directory (matching `.env.example` configurations):
   ```env
   GEMINI_API_KEY="YOUR_API_KEY"
   APP_URL="http://localhost:3000"
   ```

3. **Launch Dev Ticker Server**:
   This runs our Express backend which bootstraps Vite's development middleware simultaneously:
   ```bash
   npm run dev
   ```
   Open your browser at `http://localhost:3000` to interact with the console terminal.

---

## 📦 Production Builds

```bash
npm run build
```
This produces a compiled static client directory inside `dist/` and compiles our custom Express server into a single bundled CommonJS file `dist/server.cjs` via `esbuild`.

To spin up the production container:
```bash
npm run start
```

---

## 🌍 Deployment Guidelines (Vercel Integration)

To deploy **FinSight** to Vercel as a production-grade fullstack application:

Since the application uses an Express.js backend for simulating ticks, delivering moving averages, and proxying Gemini queries securely, you can configure Vercel to route backend calls to **Vercel Serverless Functions**.

### 1. Create a `vercel.json` in the root:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.ts",
      "use": "@vercel/node"
    },
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": { "distDir": "dist" }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "server.ts"
    },
    {
      "src": "/assets/(.*)",
      "dest": "/assets/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

### 2. Configure Environment Variables in the Vercel Dashboard:
- `GEMINI_API_KEY`: Provide your private Google GenAI credential.
- `NODE_ENV`: Set to `production`.

### 3. Deploy via Vercel CLI:
```bash
vercel --prod
```
Vercel will build the frontend assets, compile `server.ts` into a Node.js Serverless Function, and provision a globally accessible URL for your platform portfolio!
