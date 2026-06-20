import React, { useState } from "react";
import { FinSightProvider } from "./context/FinSightContext";
import { Header } from "./components/Header";
import { MarketOverview } from "./components/MarketOverview";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { TradingSimulator } from "./components/TradingSimulator";
import { NewsIntelligence } from "./components/NewsIntelligence";
import { AIPortfolioAnalyst } from "./components/AIPortfolioAnalyst";
import { Watchlist } from "./components/Watchlist";
import { ToastContainer } from "./components/ToastContainer";
import { 
  Terminal, 
  Layers, 
  HelpCircle, 
  BookOpen, 
  Sparkles, 
  Share2, 
  ShieldAlert,
  Cpu
} from "lucide-react";

export default function App() {
  // Navigation active tab (supports desktop seamless bento flow and mobile focused tabs)
  const [activeTab, setActiveTab] = useState<"dashboard" | "trading" | "news" | "analyst">("dashboard");

  return (
    <FinSightProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-[#07080b] text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
        
        {/* Real-time Tickers & Navigation Header */}
        <Header />

        {/* Floating Toast Notification Center */}
        <ToastContainer />

        {/* Mobile View Switcher Tab Ribbon (Highly Responsive) */}
        <div className="sm:hidden border-b bg-white dark:bg-[#0c0d12] border-slate-200 dark:border-slate-800 px-4 py-2 sticky top-[108px] z-40">
          <div className="flex justify-between text-xs font-mono font-bold">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`pb-1 border-b-2 px-2 cursor-pointer ${
                activeTab === "dashboard" ? "border-indigo-500 text-indigo-500" : "border-transparent text-slate-400"
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab("trading")}
              className={`pb-1 border-b-2 px-2 cursor-pointer ${
                activeTab === "trading" ? "border-indigo-500 text-indigo-500" : "border-transparent text-slate-400"
              }`}
            >
              Trading Sim
            </button>
            <button
              onClick={() => setActiveTab("news")}
              className={`pb-1 border-b-2 px-2 cursor-pointer ${
                activeTab === "news" ? "border-indigo-500 text-indigo-500" : "border-transparent text-slate-400"
              }`}
            >
              News Feed
            </button>
            <button
              onClick={() => setActiveTab("analyst")}
              className={`pb-1 border-b-2 px-2 cursor-pointer ${
                activeTab === "analyst" ? "border-indigo-500 text-indigo-500" : "border-transparent text-slate-400"
              }`}
            >
              Ask AI
            </button>
          </div>
        </div>

        {/* Global Dashboard Layout Stage */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          
          {/* S&P 500 Fear/Greed and Movers Row (Persistent on Desktop) */}
          <MarketOverview />

          {/* Tab Content Display */}
          <div className="space-y-6">
            
            {/* 1. Technical Analytics and AI Analyst split view */}
            <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 ${activeTab !== "dashboard" ? "hidden sm:grid" : "grid"}`}>
              {/* Technical Chart Engine (Span 8 out of 12) */}
              <div className="lg:col-span-8">
                <AnalyticsDashboard />
              </div>
              
              {/* Sidebars Panel: Watchlist & AI co-pilot stacked blocks (Span 4 out of 12) */}
              <div className="lg:col-span-4 space-y-6 flex flex-col">
                <Watchlist />
                <AIPortfolioAnalyst />
              </div>
            </div>

            {/* 2. Portfolio Simulation ledger row (Responsive tabs) */}
            <div className={`${activeTab !== "trading" ? "hidden sm:block" : "block"}`}>
              <TradingSimulator />
            </div>

            {/* 3. Market Intelligence and news stream */}
            <div className={`${activeTab !== "news" ? "hidden sm:block" : "block"}`}>
              <NewsIntelligence />
            </div>

            {/* 4. AI Analyst isolated mobile view (Only shows on mobile focused tab) */}
            <div className={`sm:hidden ${activeTab !== "analyst" ? "hidden" : "block"}`}>
              <AIPortfolioAnalyst />
            </div>

          </div>
        </main>

        {/* Professional clean footer */}
        <footer className="bg-white dark:bg-[#090a0d] border-t border-slate-200 dark:border-slate-850 py-6 mt-12 transition-colors duration-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-[10px] text-slate-400">
            <span>© 2026 FinSight Enterprise. Simulated paper trading model.</span>
            <span>All rights reserved.</span>
          </div>
        </footer>

      </div>
    </FinSightProvider>
  );
}
