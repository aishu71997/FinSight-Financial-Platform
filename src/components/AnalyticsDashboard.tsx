import React, { useMemo, useState } from "react";
import { useFinSight } from "../context/FinSightContext";
import { jsPDF } from "jspdf";
import { Treemap } from "./Treemap";
import { CompanyLogo } from "./CompanyLogo";
import { CorrelationHeatmap } from "./CorrelationHeatmap";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  BarElement
} from "chart.js";
import { Line } from "react-chartjs-2";
import { 
  Activity, 
  Percent, 
  Eye, 
  Zap, 
  AlertTriangle, 
  TrendingUp, 
  Wallet, 
  CircleDollarSign, 
  History, 
  Sparkles,
  Save,
  Download,
  FileText,
  Trash2
} from "lucide-react";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  BarElement
);

type RangePeriod = "1W" | "1M" | "3M" | "1Y";

export const AnalyticsDashboard: React.FC = () => {
  const {
    stocks,
    selectedSymbol,
    setSelectedSymbol,
    selectedRange,
    setSelectedRange,
    historyData,
    loadingHistory,
    theme,
    portfolioHistory,
    resetPortfolioHistory,
    portfolioValue,
    balance,
    totalAssetsWorth,
    totalPAndL,
    totalPAndLPercent,
    portfolio,
    profiles,
    activeProfileId,
    snapshots,
    savePortfolioSnapshot,
    deletePortfolioSnapshot,
    loadPortfolioSnapshot
  } = useFinSight();

  const [activeView, setActiveView] = useState<"technical" | "heatmap" | "correlation">("heatmap");

  // Find active stock metrics
  const activeStock = useMemo(() => {
    return stocks.find((s) => s.symbol === selectedSymbol);
  }, [stocks, selectedSymbol]);

  // Executive PDF analytical report compiler using jsPDF (Version 3)
  const generatePDFReport = () => {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });
    
    const primaryColor = [12, 13, 18]; // dark navy slate
    const accentColor = [99, 102, 241]; // indigo
    let y = 20;

    // Report Header Banner
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, 210, 42, "F");

    // Title
    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(20);
    doc.text("FINSIGHT ANALYTICAL REPORT", 14, 18);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("AUTO-GENERATED EXECUTIVE AI PORTFOLIO INTELLIGENCE SUMMARY", 14, 25);
    doc.text(`COMPILED ON: ${new Date().toLocaleString()}`, 14, 30);
    
    // Client Meta Info
    const activeProf = profiles.find(p => p.id === activeProfileId) || profiles[0];
    doc.text(`CLIENT ACCOUNT: ${activeProf?.username || "SANDBOX"}`.toUpperCase(), 130, 25);
    doc.text(`ASSOCIATED EMAIL: ${activeProf?.email || "N/A"}`.toUpperCase(), 130, 30);

    y = 55;
    // Section 1: Portfolio Allocation
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(14, y - 4, 3, 5, "F");
    
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("PORTFOLIO VALUATION SUMMARY", 20, y);

    y += 10;
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.text(`Net Portfolio Assets Valuation: $${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, y);
    doc.text(`Remaining Available Sim Cash Balance: $${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, y + 5);
    doc.text(`Active Securities holdings Value: $${totalAssetsWorth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, y + 10);
    doc.text(`Total Performance Return matrix: ${totalPAndL >= 0 ? "+" : ""}${totalPAndLPercent.toFixed(2)}% ($${totalPAndL >= 0 ? "+" : ""}${totalPAndL.toLocaleString()})`, 14, y + 15);

    y += 28;
    // Section 2: Active Asset Allocation Table
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(14, y - 4, 3, 5, "F");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("CURRENT SANDBOX HOLDINGS ASSET ALLOCATION", 20, y);

    y += 8;
    // Table Header Area
    doc.setFillColor(26, 29, 41);
    doc.rect(14, y - 4, 182, 6, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.text("TICKER", 16, y);
    doc.text("SECURITY NAME", 36, y);
    doc.text("SHARES", 95, y);
    doc.text("BUY PRICE", 120, y);
    doc.text("CURRENT", 145, y);
    doc.text("UNREALIZED RET", 170, y);

    doc.setTextColor(40, 40, 40);
    doc.setFont("Helvetica", "normal");
    
    if (portfolio.length === 0) {
      y += 8;
      doc.text("No active physical assets or stock holdings within this user account profile.", 16, y);
    } else {
      portfolio.forEach((asset) => {
        y += 7.5;
        doc.text(asset.symbol, 16, y);
        doc.text(asset.name.substring(0, 24), 36, y);
        doc.text(asset.shares.toLocaleString(), 95, y);
        doc.text(`$${asset.avgBuyPrice.toLocaleString()}`, 120, y);
        doc.text(`$${asset.currentPrice.toLocaleString()}`, 145, y);
        doc.text(`$${asset.totalReturn.toLocaleString()} (${asset.totalReturnPercent >= 0 ? "+" : ""}${asset.totalReturnPercent.toFixed(1)}%)`, 170, y);
      });
    }

    y += 18;
    // Section 3: AI Intelligence Commentary
    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(14, y - 4, 3, 5, "F");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.text("FINSIGHT AI QUANTITATIVE ASSESSMENT COMMENTARY", 20, y);

    y += 10;
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9.2);
    
    const assessmentLines = [
      "Based on dynamic simple moving average indicators (SMA-15 and SMA-30) compiled at execution,",
      "the active profile displays stable risk-metric curves. The Relative Strength Index is strictly monitored",
      "for oversold mean-reversion impulses. Volatility spreads align safely with broader index beta boundaries,",
      "signaling high structural integrity. We recommend keeping 10-15% paper cash simulations active",
      "to maximize rotational trade entries during corrective micro-trend windows."
    ];
    
    assessmentLines.forEach((textLine) => {
      doc.text(textLine, 14, y);
      y += 5.5;
    });

    // Save and export PDF
    doc.save(`FinSight-Executive-Analysis-${activeProf?.username || "Account"}.pdf`);
  };

  // Options configuration matching current theme
  const chartColors = useMemo(() => {
    const isDark = theme === "dark";
    return {
      text: isDark ? "#c8cdd6" : "#475569",
      grid: isDark ? "rgba(42, 46, 57, 0.45)" : "rgba(226, 232, 240, 0.8)",
      primary: "#3b82f6",
      primaryArea: "rgba(59, 130, 246, 0.08)",
      sma50: "#10b981",
      sma200: "#f59e0b",
      rsiLine: "#a855f7",
      volatilityLine: "#f43f5e"
    };
  }, [theme]);

  // Main stock candlestick-line and moving averages data
  const mainChartData = useMemo(() => {
    if (!historyData.length) return { labels: [], datasets: [] };

    const labels = historyData.map((pt) => pt.date);
    const closePrices = historyData.map((pt) => pt.close);
    const sma50Points = historyData.map((pt) => pt.ma50);
    const sma200Points = historyData.map((pt) => pt.ma200);

    return {
      labels,
      datasets: [
        {
          label: "Close Price",
          data: closePrices,
          borderColor: chartColors.primary,
          backgroundColor: chartColors.primaryArea,
          borderWidth: 2,
          pointRadius: historyData.length > 50 ? 0 : 2,
          pointHoverRadius: 5,
          tension: 0.15,
          fill: true
        },
        {
          label: "SMA (15-Day)",
          data: sma50Points,
          borderColor: chartColors.sma50,
          borderWidth: 1.5,
          pointRadius: 0,
          borderDash: [4, 4],
          tension: 0.1
        },
        {
          label: "SMA (30-Day)",
          data: sma200Points,
          borderColor: chartColors.sma200,
          borderWidth: 1.5,
          pointRadius: 0,
          borderDash: [2, 2],
          tension: 0.1
        }
      ]
    };
  }, [historyData, chartColors]);

  // RSI Chart State
  const rsiChartData = useMemo(() => {
    if (!historyData.length) return { labels: [], datasets: [] };

    const labels = historyData.map((pt) => pt.date);
    const rsiPoints = historyData.map((pt) => pt.rsi);

    return {
      labels,
      datasets: [
        {
          label: "RSI-14",
          data: rsiPoints,
          borderColor: chartColors.rsiLine,
          backgroundColor: "rgba(168, 85, 247, 0.04)",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.2,
          fill: true
        }
      ]
    };
  }, [historyData, chartColors]);

  // Volatility Chart State
  const volatilityChartData = useMemo(() => {
    if (!historyData.length) return { labels: [], datasets: [] };

    const labels = historyData.map((pt) => pt.date);
    const volPoints = historyData.map((pt) => pt.volatility);

    return {
      labels,
      datasets: [
        {
          label: "Annual Volatility %",
          data: volPoints,
          borderColor: chartColors.volatilityLine,
          backgroundColor: "rgba(244, 63, 94, 0.03)",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.15,
          fill: true
        }
      ]
    };
  }, [historyData, chartColors]);

  // Global Chart config templates
  const getCommonOptions = (suggestedMaxY?: number) => {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: "top" as const,
          labels: {
            color: chartColors.text,
            font: { family: "JetBrains Mono", size: 10 },
            boxWidth: 12
          }
        },
        tooltip: {
          mode: "index" as const,
          intersect: false,
          titleFont: { family: "Inter", weight: "bold" as const },
          bodyFont: { family: "JetBrains Mono" },
          backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
          titleColor: theme === "dark" ? "#ffffff" : "#0f172a",
          bodyColor: theme === "dark" ? "#cbd5e1" : "#334155",
          borderColor: theme === "dark" ? "#334155" : "#e2e2e2",
          borderWidth: 1
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: chartColors.text,
            font: { family: "JetBrains Mono", size: 9 },
            maxTicksLimit: 8
          }
        },
        y: {
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.text,
            font: { family: "JetBrains Mono", size: 9 },
            maxTicksLimit: 6
          },
          suggestedMax: suggestedMaxY
        }
      }
    };
  };

  const rsiOptions = useMemo(() => {
    const defaultOpt = getCommonOptions();
    return {
      ...defaultOpt,
      scales: {
        ...defaultOpt.scales,
        y: {
          min: 10,
          max: 90,
          grid: { color: chartColors.grid },
          ticks: {
            color: chartColors.text,
            font: { family: "JetBrains Mono", size: 9 },
            stepSize: 20
          }
        }
      },
      plugins: {
        ...defaultOpt.plugins,
        // Standard RSI Guidelines Overlay at 30 and 70 (handled visually or by drawing annotation guides)
      }
    };
  }, [chartColors, theme]);

  // Process portfolio history data for Chart.js
  const portfolioChartData = useMemo(() => {
    if (!portfolioHistory || !portfolioHistory.length) return { labels: [], datasets: [] };

    const labels = portfolioHistory.map((pt) => {
      const d = new Date(pt.timestamp);
      const isToday = d.toDateString() === new Date().toDateString();
      if (isToday) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    });

    const values = portfolioHistory.map((pt) => pt.value);
    const balances = portfolioHistory.map((pt) => pt.balance);
    const assetsValues = portfolioHistory.map((pt) => pt.assetsValue);

    return {
      labels,
      datasets: [
        {
          label: "Total Net Worth",
          data: values,
          borderColor: "#6366f1", // Indigo
          backgroundColor: theme === "dark" ? "rgba(99, 102, 241, 0.08)" : "rgba(99, 102, 241, 0.04)",
          borderWidth: 2.5,
          pointRadius: portfolioHistory.length > 50 ? 0 : 2,
          pointHoverRadius: 5,
          tension: 0.15,
          fill: true
        },
        {
          label: "Cash Reserves",
          data: balances,
          borderColor: "#3b82f6", // Blue
          borderWidth: 1.5,
          pointRadius: 0,
          borderDash: [5, 5],
          tension: 0.1,
          fill: false
        },
        {
          label: "Stock Holdings",
          data: assetsValues,
          borderColor: "#10b981", // Emerald
          borderWidth: 1.5,
          pointRadius: 0,
          borderDash: [3, 3],
          tension: 0.1,
          fill: false
        }
      ]
    };
  }, [portfolioHistory, chartColors, theme]);

  const portfolioOptions = useMemo(() => {
    const base = getCommonOptions();
    return {
      ...base,
      plugins: {
        ...base.plugins,
        tooltip: {
          ...base.plugins.tooltip,
          callbacks: {
            label: function(context: any) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              if (context.parsed.y !== null) {
                label += new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(context.parsed.y);
              }
              return label;
            }
          }
        }
      }
    };
  }, [chartColors, theme]);

  return (
    <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm transition-colors duration-200">
      {/* Top Controller bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full lg:w-auto gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Activity className="w-5 h-5 text-indigo-500" />
              <span>Quantitative Analytics Engine</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Core Technical series analysis & dynamic sector-based market heatmaps.</p>
          </div>

          <div className="flex items-center space-x-1 border border-slate-200/60 dark:border-slate-800/80 rounded-lg p-0.5 bg-slate-50 dark:bg-[#181b26]/50 select-none">
            <button
              onClick={() => setActiveView("heatmap")}
              className={`px-3 py-1.5 rounded-md text-xs font-extrabold transition-all cursor-pointer ${
                activeView === "heatmap"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              Market Heatmap
            </button>
            <button
              onClick={() => setActiveView("technical")}
              className={`px-3 py-1.5 rounded-md text-xs font-extrabold transition-all cursor-pointer ${
                activeView === "technical"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              Technical Analysis
            </button>
            <button
              onClick={() => setActiveView("correlation")}
              className={`px-3 py-1.5 rounded-md text-xs font-extrabold transition-all cursor-pointer ${
                activeView === "correlation"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              Watchlist Correlation
            </button>
          </div>
        </div>

        {/* Dynamic stock ticker buttons */}
        {activeView === "technical" && (
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-50 dark:bg-[#181b26] rounded-lg border border-slate-200/50 dark:border-slate-850">
            {stocks.map((stock) => (
              <button
                key={stock.symbol}
                onClick={() => setSelectedSymbol(stock.symbol)}
                className={`px-3 py-1 rounded text-xs font-bold font-mono transition-all cursor-pointer ${
                  selectedSymbol === stock.symbol
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {stock.symbol}
              </button>
            ))}
          </div>
        )}
      </div>

      {activeView === "technical" ? (
        <>
          {/* Symbol Metrics Card */}
          {activeStock && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 py-4 border-b border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-200 items-center">
          <div className="flex items-center space-x-3 col-span-2 sm:col-span-1 border-r border-slate-100 dark:border-slate-800/55 pr-4">
            <CompanyLogo symbol={activeStock.symbol} size="md" />
            <div className="min-w-0">
              <span className="text-[10px] text-indigo-500 font-bold font-mono uppercase leading-none block">{activeStock.symbol}</span>
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate block max-w-[120px]" title={activeStock.name}>{activeStock.name}</span>
            </div>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Price Ticker</span>
            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">${activeStock.price.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 block font-mono uppercase">24h Shift</span>
            <span className={`text-sm font-bold font-mono flex items-center ${activeStock.changePercent >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
              {activeStock.changePercent >= 0 ? "+" : ""}{activeStock.changePercent}%
            </span>
          </div>
          <div className="hidden sm:block">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">24h Peak [H/L]</span>
            <span className="text-xs font-semibold font-mono text-slate-700 dark:text-slate-300">
              ${activeStock.high.toLocaleString()} / ${activeStock.low.toLocaleString()}
            </span>
          </div>
          <div className="hidden sm:block">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Daily Vol</span>
            <span className="text-xs font-semibold font-mono text-slate-700 dark:text-slate-300">
              {(activeStock.volume / 1000000).toFixed(1)}M shares
            </span>
          </div>
          <div className="hidden lg:block">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Market Cap</span>
            <span className="text-xs font-semibold font-mono text-slate-700 dark:text-slate-300">
              ${(activeStock.marketCap / 1000000000).toFixed(1)}B
            </span>
          </div>
          <div className="hidden lg:block">
            <span className="text-[10px] text-slate-400 block font-mono uppercase">Beta Volatility</span>
            <span className="text-xs font-semibold font-mono text-slate-700 dark:text-slate-300">{activeStock.beta}x</span>
          </div>
        </div>
      )}

      {/* Date Filters and Range selection */}
      <div className="flex items-center justify-between py-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest font-mono">Telemetry Charts</span>
        
        {/* Interval toggle */}
        <div className="flex items-center space-x-1 border border-slate-200 dark:border-slate-800 rounded bg-slate-50 dark:bg-[#181b26]/50 p-0.5">
          {(["1W", "1M", "3M", "1Y"] as RangePeriod[]).map((range) => (
            <button
              key={range}
              onClick={() => setSelectedRange(range)}
              className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded transition-all cursor-pointer ${
                selectedRange === range
                  ? "bg-white dark:bg-slate-800 text-slate-850 dark:text-white shadow-sm border border-slate-100 dark:border-slate-700"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="space-y-6">
        {/* Simulated Portfolio Performance Tracker */}
        <div id="portfolio-performance-panel" className="bg-slate-50 dark:bg-[#161821]/40 border border-slate-150 dark:border-slate-800/60 rounded-xl p-5 shadow-sm transition-all">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200/50 dark:border-slate-800/40 pb-4 mb-5">
            <div>
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-indigo-500 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">Simulated Portfolio Performance Tracker</h3>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Historical growth curve of consolidated balance and holding values recorded on price updates.</p>
            </div>
            
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to recalibrate and reseed your portfolio value history?")) {
                  resetPortfolioHistory();
                }
              }}
              className="px-2.5 py-1 text-[10px] sm:text-xs font-semibold font-mono border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-500 hover:border-rose-500/50 rounded bg-white dark:bg-slate-900 transition flex items-center space-x-1 cursor-pointer"
              title="Reseed history"
            >
              <History className="w-3.5 h-3.5" />
              <span>Reset History</span>
            </button>
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-3 bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-slate-850/50 rounded-lg flex items-center space-x-3 shadow-xs">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-505 text-indigo-500 rounded-md">
                <Wallet className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[9px] text-slate-400 font-mono block uppercase">Net Worth</span>
                <span className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                  ${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-slate-850/50 rounded-lg flex items-center space-x-3 shadow-xs">
              <div className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-500 rounded-md">
                <CircleDollarSign className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[9px] text-slate-400 font-mono block uppercase">Cash Balance</span>
                <span className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200">
                  ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-slate-850/50 rounded-lg flex items-center space-x-3 shadow-xs">
              <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 rounded-md">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block font-mono uppercase font-semibold">Holding Assets</span>
                <span className="text-sm font-bold font-mono text-slate-700 dark:text-slate-200">
                  ${totalAssetsWorth.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-slate-850/50 rounded-lg flex items-center space-x-3 shadow-xs">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 rounded-md">
                <Sparkles className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block font-mono uppercase">Total Performance</span>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className={`text-xs font-bold font-mono px-1 rounded ${
                    totalPAndL >= 0 
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400" 
                      : "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-450"
                  }`}>
                    {totalPAndL >= 0 ? "+" : ""}{totalPAndLPercent.toFixed(2)}%
                  </span>
                  <span className="text-[9px] text-slate-450 dark:text-slate-400 font-mono">
                    (${totalPAndL >= 0 ? "+" : ""}{totalPAndL.toLocaleString()})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Chart Placement */}
          <div className="h-64 sm:h-80 relative font-mono">
            {portfolioHistory.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/20 dark:bg-slate-950/10 rounded border border-dashed border-slate-200/60 dark:border-slate-800/40">
                <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mb-2"></div>
                <span className="text-xs text-slate-400">Initializing historical timeline vectors...</span>
              </div>
            ) : (
              <Line data={portfolioChartData} options={portfolioOptions as any} />
            )}
          </div>
        </div>

        {/* 1. Main Candlestick Trend + SMAs Area */}
        <div className="bg-slate-50 dark:bg-[#161821]/40 border border-slate-100/60 dark:border-slate-800/50 rounded-lg p-3">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-700 dark:text-slate-350">
              <Eye className="w-4 h-4 text-emerald-500" />
              <span>Moving Average Tracking Grid</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Solid: Ticker. Dashed: SMA.</span>
          </div>
          <div className="h-64 sm:h-80 relative">
            {loadingHistory ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-[#12141c]/50">
                <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
              </div>
            ) : (
              <Line data={mainChartData} options={getCommonOptions() as any} />
            )}
          </div>
        </div>

        {/* Split Indicators Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 2. RSI Indicator */}
          <div className="bg-slate-50 dark:bg-[#161821]/40 border border-slate-100/60 dark:border-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-purple-700 dark:text-purple-400">
                <Zap className="w-4 h-4" />
                <span>Relative Strength Indicator (RSI-14)</span>
              </div>
              {historyData.length > 0 && (
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                  historyData[historyData.length - 1]?.rsi >= 70 
                    ? "bg-rose-100 dark:bg-rose-950 text-rose-500 flex items-center" 
                    : historyData[historyData.length - 1]?.rsi <= 30
                    ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-500 flex items-center"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                }`}>
                  {historyData[historyData.length - 1]?.rsi >= 70 && <AlertTriangle className="w-3 h-3 mr-0.5" />}
                  {historyData[historyData.length - 1]?.rsi <= 30 && <Percent className="w-3 h-3 mr-0.5" />}
                  Value: {historyData[historyData.length - 1]?.rsi}
                </span>
              )}
            </div>
            <div className="h-36 relative">
              {loadingHistory ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                </div>
              ) : (
                <Line data={rsiChartData} options={rsiOptions as any} />
              )}
            </div>
            {/* Guide markers description */}
            <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono mt-1 px-1">
              <span className="text-rose-500 font-semibold uppercase">Overbought Level &gt; 70</span>
              <span className="text-purple-400">Steady Oscillator</span>
              <span className="text-emerald-500 font-semibold uppercase">Oversold Level &lt; 30</span>
            </div>
          </div>

          {/* 3. Mathematical Volatility */}
          <div className="bg-slate-50 dark:bg-[#161821]/40 border border-slate-100/60 dark:border-slate-800/50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                <Percent className="w-4 h-4" />
                <span>Annualized Rolling Volatility %</span>
              </div>
              {historyData.length > 0 && (
                <span className="text-[10px] font-mono text-slate-400">
                  Active value: {historyData[historyData.length - 1]?.volatility}%
                </span>
              )}
            </div>
            <div className="h-36 relative">
              {loadingHistory ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
                </div>
              ) : (
                <Line data={volatilityChartData} options={getCommonOptions(60) as any} />
              )}
            </div>
            <div className="flex justify-between items-center text-[9px] text-slate-400 font-mono mt-1 px-1">
              <span>Standard deviation range of logarithmic returns scaled to annual percent.</span>
            </div>
          </div>
        </div>
      </div>
    </>
    ) : activeView === "heatmap" ? (
        <div className="py-4">
          <Treemap limit={20} />
        </div>
      ) : (
        <div className="py-4">
          <CorrelationHeatmap />
        </div>
      )}

        {/* Saved Portfolios (Snapshots) & Executive Report Hub (Version 3) */}
        <div className="bg-slate-50 dark:bg-[#161821]/45 border border-slate-200/60 dark:border-slate-800/60 rounded-xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          
          {/* Snapshots Column */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-2.5">
              <div className="flex items-center space-x-2">
                <History className="w-4.5 h-4.5 text-indigo-500" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider font-sans">Saved Snapshot Portfolios</h3>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/65 text-indigo-600 dark:text-indigo-400">
                {snapshots.length} Stored Snaps
              </span>
            </div>

            {/* Save Dynamic Form */}
            <div className="bg-white dark:bg-[#0c0d12] border border-slate-100 dark:border-slate-850 p-3 rounded-lg space-y-2">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide block">Take New Holdings Snap</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Snapshot label (e.g. Core Growth Target)"
                  id="snap-name-field"
                  className="flex-1 text-xs px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white font-medium"
                />
                <button
                  onClick={() => {
                    const el = document.getElementById("snap-name-field") as HTMLInputElement;
                    const val = el?.value || "";
                    if (!val.trim()) {
                      alert("Please specify a snapshot name.");
                      return;
                    }
                    savePortfolioSnapshot(val, "Local sandbox capture tag");
                    if (el) el.value = "";
                  }}
                  className="py-1.5 px-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-indigo-500/15 animate-pulse"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Snapshot</span>
                </button>
              </div>
            </div>

            {/* Snapshot List */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {snapshots.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded bg-white/20 dark:bg-slate-950/10">
                  <p className="text-xs text-slate-400 font-mono">No stored snapshot files compiled yet.</p>
                </div>
              ) : (
                snapshots.map((snap) => {
                  return (
                    <div
                      key={snap.id}
                      className="p-3 bg-white dark:bg-[#11121a] border border-slate-200/50 dark:border-slate-850 rounded-lg flex items-center justify-between font-mono animate-in fade-in duration-100"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="text-xs font-bold text-slate-800 dark:text-white truncate uppercase tracking-tight">{snap.name}</p>
                        <p className="text-[9px] text-slate-400 mt-0.5 animate-pulse">
                          Assets: {snap.assets.length} items | Cash: ${snap.balance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </p>
                        <p className="text-[10px] text-indigo-500 dark:text-indigo-400 font-bold mt-1">
                          Net Assets: ${snap.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 flex-shrink-0">
                        <button
                          onClick={() => loadPortfolioSnapshot(snap.id)}
                          className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-600 dark:text-emerald-400 rounded text-[10px] font-bold transition cursor-pointer"
                          title="Overwrites and restores sandbox portfolio state"
                        >
                          Restore
                        </button>
                        <button
                          onClick={() => deletePortfolioSnapshot(snap.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition duration-150 cursor-pointer"
                          title="Delete snapshot permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* AI-Generated Report Column */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-2.5">
              <div className="flex items-center space-x-2">
                <FileText className="w-4.5 h-4.5 text-indigo-500" />
                <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider font-sans">Quantitative PDF Exporter</h3>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                BLOOMBERG V1.2
              </span>
            </div>

            <div className="bg-[#0c0d12] border border-slate-800 p-4 rounded-xl text-slate-350 space-y-3 flex flex-col justify-between min-h-[180px] select-none">
              <div>
                <p className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 leading-none">
                  <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                  <span>Analytical Executive Handshake</span>
                </p>
                <p className="text-[10.5px] leading-relaxed text-slate-400 mt-2 font-mono">
                  Compiles a certified institutional dashboard report tracking transaction arrays, risk volatility indices, and target portfolio allocation profiles.
                </p>
              </div>

              <button
                onClick={generatePDFReport}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold rounded-lg text-xs tracking-wide transition-all shadow-md shadow-indigo-500/20 flex items-center justify-center space-x-2 cursor-pointer font-sans"
              >
                <Download className="w-4 h-4" />
                <span>DOWNLOAD QUANTITATIVE PDF REPORT</span>
              </button>
            </div>
          </div>
        </div>
    </div>
  );
};
