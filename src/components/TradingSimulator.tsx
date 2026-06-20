import React, { useState, useMemo } from "react";
import { useFinSight } from "../context/FinSightContext";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { jsPDF } from "jspdf";
import { CompanyLogo } from "./CompanyLogo";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  DollarSign, 
  Briefcase, 
  Clock, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  Download,
  FileText,
  Bell,
  Trash2
} from "lucide-react";
import { TransactionType } from "../types";

// Register elements needed for Doughnut chart
ChartJS.register(ArcElement, Tooltip, Legend);

export const TradingSimulator: React.FC = () => {
  const {
    stocks,
    portfolio,
    balance,
    portfolioValue,
    totalPAndL,
    totalPAndLPercent,
    transactions,
    buyStock,
    sellStock,
    alerts,
    addAlert,
    removeAlert,
    clearTriggeredAlerts
  } = useFinSight();

  // Selected Order ticket fields
  const [orderSymbol, setOrderSymbol] = useState("AAPL");
  const [orderType, setOrderType] = useState<TransactionType>(TransactionType.BUY);
  const [sharesAmount, setSharesAmount] = useState<number | "">("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Price Threshold Alerts local form states
  const [alertSymbol, setAlertSymbol] = useState("AAPL");
  const [alertPrice, setAlertPrice] = useState<number | "">("");
  const [alertCondition, setAlertCondition] = useState<"ABOVE" | "BELOW">("ABOVE");

  const handleCreateAlertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alertPrice || alertPrice <= 0) return;
    addAlert(alertSymbol, Number(alertPrice), alertCondition);
    setAlertPrice("");
  };
  
  // Transaction Feedback Alerts
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Active stock price details
  const activeStock = useMemo(() => {
    return stocks.find((s) => s.symbol === orderSymbol);
  }, [stocks, orderSymbol]);

  // Computed values for confirmation modal
  const estCost = useMemo(() => {
    return activeStock && sharesAmount ? activeStock.price * Number(sharesAmount) : 0;
  }, [activeStock, sharesAmount]);

  const isBuy = orderType === TransactionType.BUY;

  const hasEnufFunds = useMemo(() => {
    return !isBuy || balance >= estCost;
  }, [isBuy, balance, estCost]);

  const ownedAsset = useMemo(() => {
    return portfolio.find((p) => p.symbol === orderSymbol);
  }, [portfolio, orderSymbol]);

  const sharesOwned = ownedAsset ? ownedAsset.shares : 0;

  const hasEnufShares = useMemo(() => {
    return isBuy || sharesOwned >= Number(sharesAmount);
  }, [isBuy, sharesOwned, sharesAmount]);

  // Download Current Holdings as CSV
  const downloadHoldingsCSV = () => {
    const headers = [
      "Symbol",
      "Asset Name",
      "Shares Owned",
      "Avg Buy Price ($)",
      "Current Price ($)",
      "Cost Basis ($)",
      "Current Value ($)",
      "Total Gain/Loss ($)",
      "Total Gain/Loss (%)"
    ];
    
    const rows = portfolio.map(asset => [
      asset.symbol,
      `"${asset.name.replace(/"/g, '""')}"`,
      asset.shares,
      asset.avgBuyPrice,
      asset.currentPrice,
      asset.costBasis,
      asset.currentValue,
      asset.totalReturn,
      asset.totalReturnPercent
    ]);

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `finsight_current_holdings_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download Transaction History Ledger as CSV
  const downloadTransactionsCSV = () => {
    const headers = [
      "Transaction ID",
      "Timestamp",
      "Type",
      "Symbol",
      "Shares",
      "Price per Share ($)",
      "Total Cost ($)"
    ];
    
    const rows = transactions.map(tx => [
      tx.id,
      `"${new Date(tx.timestamp).toLocaleString()}"`,
      tx.type,
      tx.symbol,
      tx.shares,
      tx.price,
      tx.totalAmount
    ]);

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `finsight_transaction_history_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download Current Portfolio Performance & Historical Audit as a Formatted PDF Document
  const downloadPortfolioPDF = () => {
    const doc = new jsPDF();
    
    // Header block
    doc.setFillColor(19, 23, 34); // matches #131722 / dark background
    doc.rect(0, 0, 210, 42, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.text("FINSIGHT PRO", 15, 20);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(156, 163, 175);
    doc.text("CONSOLIDATED ACCOUNT PORTFOLIO VALUATION REPORT", 15, 30);
    doc.text(`DATE GENERATED: ${new Date().toLocaleString()}`, 115, 30);
    
    // Overview metrics
    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Account Performance Summary", 15, 55);
    
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 58, 195, 58);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(75, 85, 99);
    doc.text(`Cash Balance Available:`, 15, 68);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(`$${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 70, 68);
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(75, 85, 99);
    doc.text(`Invested Assets Value:`, 110, 68);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(`$${(portfolioValue - balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 165, 68);
    
    doc.setFont("helvetica", "normal");
    doc.setTextColor(75, 85, 99);
    doc.text(`Portfolio Net Worth:`, 15, 76);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(`$${portfolioValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 70, 76);
    
    const isGain = totalPAndL >= 0;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(75, 85, 99);
    doc.text(`Net Portfolio Returns (P/L):`, 110, 76);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(isGain ? 16 : 225, isGain ? 122 : 29, isGain ? 129 : 72); // emerald vs rose
    doc.text(`${isGain ? "+" : ""}$${totalPAndL.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${isGain ? "+" : ""}${totalPAndLPercent.toFixed(2)}%)`, 165, 76);
    
    // Current Holdings header
    doc.setTextColor(17, 24, 39);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Active Holdings & Open Positions", 15, 95);
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 98, 195, 98);
    
    if (portfolio.length === 0) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128);
      doc.text("No active investment assets currently established in the sandbox portfolio.", 15, 108);
    } else {
      // Draw Table Header
      doc.setFillColor(30, 34, 45); // #1e222d
      doc.rect(15, 104, 180, 8, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("TICKER", 18, 109);
      doc.text("SHARES OWNED", 48, 109);
      doc.text("AVG COST ($)", 80, 109);
      doc.text("LIVE PRICE ($)", 110, 109);
      doc.text("INVESTED VAL ($)", 140, 109);
      doc.text("GAIN / LOSS ($)", 170, 109);
      
      let currentY = 118;
      portfolio.forEach((asset) => {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(37, 99, 235); // Blue
        doc.text(asset.symbol, 18, currentY);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(31, 41, 55);
        doc.text(asset.shares.toString(), 48, currentY);
        doc.text(asset.avgBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 80, currentY);
        doc.text(asset.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 110, currentY);
        doc.text(asset.costBasis.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 140, currentY);
        
        const assetIsGain = asset.totalReturn >= 0;
        doc.setFont("helvetica", "bold");
        doc.setTextColor(assetIsGain ? 16 : 225, assetIsGain ? 122 : 29, assetIsGain ? 129 : 72);
        doc.text(`${assetIsGain ? "+" : ""}${asset.totalReturnPercent.toFixed(1)}%`, 170, currentY);
        
        doc.setDrawColor(241, 245, 249);
        doc.line(15, currentY + 3, 195, currentY + 3);
        currentY += 10;
        
        // Overflow safety bounds checking
        if (currentY > 270) {
          doc.addPage();
          currentY = 20;
        }
      });
    }
    
    // Add transaction list if items exist
    if (transactions.length > 0) {
      let currentY = 175;
      if (portfolio.length > 4 || currentY > 170) {
        doc.addPage();
        currentY = 25;
      }
      
      doc.setTextColor(17, 24, 39);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Order History Logs & Ledgers", 15, currentY);
      doc.setDrawColor(226, 232, 240);
      doc.line(15, currentY + 3, 195, currentY + 3);
      
      currentY += 10;
      
      // Draw Transactions Table Header
      doc.setFillColor(30, 34, 45); // #1e222d
      doc.rect(15, currentY, 180, 8, "F");
      
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text("TIMESTAMP", 18, currentY + 5.5);
      doc.text("TYPE", 65, currentY + 5.5);
      doc.text("SYMBOL", 85, currentY + 5.5);
      doc.text("SHARES", 112, currentY + 5.5);
      doc.text("TRADE PRICE ($)", 135, currentY + 5.5);
      doc.text("TOTAL ($)", 168, currentY + 5.5);
      
      currentY += 14;
      
      const limitedTxs = transactions.slice(0, 10); // Show up to last 10 elements to keep layout clean
      limitedTxs.forEach((tx) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(75, 85, 99);
        doc.text(new Date(tx.timestamp).toLocaleString(), 18, currentY);
        
        doc.setFont("helvetica", "bold");
        const isTxBuy = tx.type === "BUY";
        doc.setTextColor(isTxBuy ? 16 : 220, isTxBuy ? 122 : 38, isTxBuy ? 129 : 38);
        doc.text(tx.type, 65, currentY);
        
        doc.setTextColor(17, 24, 39);
        doc.text(tx.symbol, 85, currentY);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(75, 85, 99);
        doc.text(tx.shares.toString(), 112, currentY);
        doc.text(tx.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 135, currentY);
        
        doc.setFont("helvetica", "bold");
        doc.setTextColor(17, 24, 39);
        doc.text(tx.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 168, currentY);
        
        doc.setDrawColor(241, 245, 249);
        doc.line(15, currentY + 3, 195, currentY + 3);
        currentY += 9;
        
        // Overflow safety bounds checking
        if (currentY > 275) {
          doc.addPage();
          currentY = 20;
        }
      });
    }
    
    // Info disclaimer at the final line of report
    const finalPage = doc.getNumberOfPages();
    doc.setPage(finalPage);
    doc.setFillColor(248, 250, 252);
    doc.rect(15, 260, 180, 12, "F");
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, 260, 180, 12, "S");
    
    doc.setFont("helvetica", "italic");
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text("Disclaimer: FinSight Pro outputs are simulation-based metrics. Financial trades are executed inside local sandboxes.", 18, 265);
    doc.text("No real fiat or asset ownership transfers occur during activities. Underpinned by simulated random walk models.", 18, 269);
    
    doc.save(`finsight_performance_report_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // Handle Order submit
  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharesAmount || sharesAmount <= 0) {
      setFeedback({ success: false, message: "Order error. Share size must exceed zero." });
      return;
    }
    setShowConfirmModal(true);
  };

  // Execute once the user confirms order parameters in modal dialog
  const executeConfirmedOrder = () => {
    if (!sharesAmount || sharesAmount <= 0) {
      setShowConfirmModal(false);
      return;
    }

    let result;
    if (orderType === TransactionType.BUY) {
      result = buyStock(orderSymbol, Number(sharesAmount));
    } else {
      result = sellStock(orderSymbol, Number(sharesAmount));
    }

    setFeedback(result);
    if (result.success) {
      setSharesAmount("");
    }
    setShowConfirmModal(false);

    // Auto-clear alert feedback after 4.5 seconds
    setTimeout(() => {
      setFeedback(null);
    }, 4500);
  };

  // Portfolio Allocation values
  const allocationChartData = useMemo(() => {
    const labels = ["Cash Margin", ...portfolio.map((p) => p.symbol)];
    const dataValues = [balance, ...portfolio.map((p) => p.currentValue)];
    
    // Aesthetic color scheme for charting
    const bgColors = [
      "rgba(100, 116, 139, 0.5)", // Cash
      "rgba(99, 102, 241, 0.7)",  // AAPL etc
      "rgba(16, 185, 129, 0.7)", 
      "rgba(245, 158, 11, 0.7)", 
      "rgba(244, 63, 94, 0.7)", 
      "rgba(168, 85, 247, 0.7)",
      "rgba(6, 182, 212, 0.7)",
      "rgba(236, 72, 153, 0.7)"
    ];

    const borderColors = [
      "#64748b",
      "#6366f1",
      "#10b981",
      "#f59e0b",
      "#f43f5e",
      "#a855f7",
      "#06b6d4",
      "#ec4899"
    ];

    return {
      labels,
      datasets: [
        {
          data: dataValues,
          backgroundColor: bgColors.slice(0, labels.length),
          borderColor: borderColors.slice(0, labels.length),
          borderWidth: 1.5,
          hoverOffset: 4
        }
      ]
    };
  }, [balance, portfolio]);

  const allocationOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: "#94a3b8",
          font: { family: "JetBrains Mono", size: 9 },
          boxWidth: 10
        }
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const val = context.raw || 0;
            const pct = ((val / portfolioValue) * 100).toFixed(1);
            return ` ${context.label}: $${val.toLocaleString()} (${pct}%)`;
          }
        }
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      {/* 1. Account Wealth, Balance, and Allocation Doughnut graph */}
      <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center mb-1">
            <Briefcase className="w-4 h-4 mr-1.5 text-indigo-500" />
            <span>Asset Diversification & Weighting</span>
          </h3>
          <p className="text-[11px] text-slate-400">Relative allocation of account holdings plus liquid cash reserves.</p>
        </div>

        {/* Portfolio Value Summary */}
        <div className="my-4 p-4 rounded-lg bg-slate-50 dark:bg-[#181b26]/50 border border-slate-100 dark:border-slate-800/40">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Cash Reserve</span>
              <span className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-mono block">Securities Value</span>
              <span className="text-base font-bold font-mono text-slate-800 dark:text-slate-100">
                ${portfolio.reduce((acc, p) => acc + p.currentValue, 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
          
          <div className="border-t border-slate-200/50 dark:border-slate-800/40 mt-3 pt-2.5 flex items-center justify-between">
            <span className="text-[10px] text-slate-400 uppercase font-mono">Net Trading P&L</span>
            <span className={`text-xs font-bold font-mono flex items-center ${totalPAndL >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
              {totalPAndL >= 0 ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
              <span>{totalPAndL >= 0 ? "+" : ""}{totalPAndL.toLocaleString()} ({totalPAndLPercent}%)</span>
            </span>
          </div>
        </div>

        {/* Doughnut graph */}
        <div className="h-56 relative w-full flex items-center justify-center my-2">
          {portfolio.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center font-mono text-xs text-slate-400">
              <span>All liquidity currently in CASH.</span>
              <span className="text-[10px] mt-0.5 text-slate-500">Dispatch an order to see diversification allocation.</span>
            </div>
          ) : (
            <Doughnut data={allocationChartData} options={allocationOptions as any} />
          )}
        </div>
      </div>

      {/* 2. Order Ticket Form Panel */}
      <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center mb-1">
            <DollarSign className="w-4 h-4 mr-1 text-emerald-500" />
            <span>Order Entry Ticket</span>
          </h3>
          <p className="text-[11px] text-slate-400">Enter purchase or liquidation tickets for sandbox mock execution.</p>
        </div>

        {/* Form Container */}
        <form onSubmit={handleOrderSubmit} className="space-y-4 my-4 flex-grow flex flex-col justify-center">
          {/* Action toggle */}
          <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900/60 p-1 rounded-lg border border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setOrderType(TransactionType.BUY)}
              className={`py-1.5 rounded font-mono text-xs font-bold transition-all cursor-pointer ${
                orderType === TransactionType.BUY
                  ? "bg-emerald-500 text-white shadow"
                  : "text-slate-400"
              }`}
            >
              BUY LIMIT
            </button>
            <button
              type="button"
              onClick={() => setOrderType(TransactionType.SELL)}
              className={`py-1.5 rounded font-mono text-xs font-bold transition-all cursor-pointer ${
                orderType === TransactionType.SELL
                  ? "bg-rose-500 text-white shadow"
                  : "text-slate-400"
              }`}
            >
              SELL LIMIT
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 font-mono">
            {/* Stock Choice */}
            <div>
              <label className="text-[9px] text-slate-400 uppercase block mb-1">Select Ticker</label>
              <select
                value={orderSymbol}
                onChange={(e) => setOrderSymbol(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-1.5 px-2 rounded font-semibold text-xs focus:ring-1 focus:ring-indigo-500 outline-none select-none text-slate-800 dark:text-slate-100"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol}
                  </option>
                ))}
              </select>
            </div>

            {/* Current Quote Reference */}
            <div>
              <label className="text-[9px] text-slate-400 block mb-1 uppercase">Quote Reference</label>
              <div className="text-sm font-bold text-slate-800 dark:text-white px-2 py-1.5 bg-slate-100 dark:bg-slate-850 border border-slate-200/50 dark:border-slate-800 rounded">
                ${activeStock ? activeStock.price.toLocaleString() : "--"}
              </div>
            </div>
          </div>

          {/* Amount parameter */}
          <div className="font-mono">
            <label className="text-[9px] text-slate-400 block mb-1 uppercase">Share Quantity</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={sharesAmount}
              onChange={(e) => setSharesAmount(e.target.value === "" ? "" : Number(e.target.value))}
              placeholder="e.g. 10 shares"
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-1.5 px-3 rounded text-xs focus:ring-1 focus:ring-indigo-500 outline-none text-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Value Computation */}
          {activeStock && sharesAmount && sharesAmount > 0 && (
            <div className="bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/30 rounded p-2.5 text-xs text-indigo-700 dark:text-indigo-400 font-mono">
              <div className="flex justify-between">
                <span>EST TOTAL:</span>
                <span className="font-bold">${(activeStock.price * Number(sharesAmount)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          )}

          {/* Trigger */}
          <button
            type="submit"
            className={`w-full py-2 rounded text-xs font-bold font-mono transition-all text-white cursor-pointer select-none ${
              orderType === TransactionType.BUY
                ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/10"
                : "bg-rose-600 hover:bg-rose-500 shadow-rose-500/10"
            } shadow`}
          >
            EXECUTE {orderType} ORDER
          </button>
        </form>

        {/* Order execution alerts */}
        {feedback && (
          <div className={`flex items-start space-x-2 border rounded-lg p-2.5 text-xs ${
            feedback.success
              ? "bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-850/60 text-emerald-800 dark:text-emerald-400"
              : "bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-850/60 text-rose-800 dark:text-rose-400"
          }`}>
            {feedback.success ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            )}
            <span className="leading-tight">{feedback.message}</span>
          </div>
        )}
      </div>

      {/* 3. Transaction History Log Ledger */}
      <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800/40 pb-2.5 mb-2.5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center mb-1">
              <Clock className="w-4 h-4 mr-1 text-indigo-500" />
              <span>Order History Ledger</span>
            </h3>
            <p className="text-[11px] text-slate-400">Sandbox audit trail logs of executed trades.</p>
          </div>
          {transactions.length > 0 && (
            <button
              type="button"
              onClick={downloadTransactionsCSV}
              className="text-[10px] font-mono font-bold text-indigo-500 hover:text-indigo-400 flex items-center space-x-1 border border-slate-250 dark:border-slate-800 rounded px-2 py-1 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 transition cursor-pointer"
              title="Download Transactions CSV"
            >
              <Download className="w-3 h-3" />
              <span>Export CSV</span>
            </button>
          )}
        </div>

        {/* Scrolling table list */}
        <div className="my-4 flex-grow overflow-y-auto max-h-56 pr-1 divide-y divide-slate-100 dark:divide-slate-800/50 dynamic-scrollbar">
          {transactions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center font-mono text-slate-400 text-xs py-8">
              <span>No transactions.</span>
              <span className="text-[10px] text-slate-500 mt-1">Simulated logs show here on success.</span>
            </div>
          ) : (
            transactions.map((tx) => {
              const isBuy = tx.type === TransactionType.BUY;
              return (
                <div key={tx.id} className="flex justify-between items-center py-2.5 text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <CompanyLogo symbol={tx.symbol} size="xs" />
                      <div className="flex items-center space-x-1.5">
                        <span className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold ${
                          isBuy ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-500" : "bg-rose-50 dark:bg-rose-950 text-rose-500"
                        }`}>
                          {tx.type}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-white font-mono">{tx.symbol}</span>
                      </div>
                    </div>
                    <span className="text-[9px] text-slate-400 font-mono italic">
                      {new Date(tx.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {tx.shares} shares @ ${tx.price.toLocaleString()}
                    </span>
                    <p className="text-[10px] text-slate-400 font-medium">
                      Est Total: ${tx.totalAmount.toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 4. Portfolio Holdings Grid (Span 2/3 column layout on desktop) */}
      <div className="lg:col-span-2 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
              <TrendingUp className="w-4.5 h-4.5 mr-1.5 text-indigo-500" />
              <span>Personal Portfolio Snapshot</span>
            </h3>
            <p className="text-[11px] text-slate-400">Current holdings consolidated against open market price feeds.</p>
          </div>
          <div className="flex items-center space-x-2">
            {portfolio.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={downloadHoldingsCSV}
                  className="text-[10px] font-mono font-bold text-emerald-500 hover:text-emerald-400 flex items-center space-x-1 border border-slate-250 dark:border-slate-800 rounded px-2 py-1 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 transition cursor-pointer"
                  title="Download Holdings CSV"
                >
                  <Download className="w-3 h-3" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={downloadPortfolioPDF}
                  className="text-[10px] font-mono font-bold text-sky-500 hover:text-sky-400 flex items-center space-x-1 border border-slate-250 dark:border-slate-800 rounded px-2 py-1 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-850 transition cursor-pointer"
                  title="Download Performance PDF"
                >
                  <FileText className="w-3 h-3" />
                  <span>Export PDF</span>
                </button>
              </>
            )}
            <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-900 text-slate-500 px-2 py-0.5 rounded">Asset Records</span>
          </div>
        </div>

        {portfolio.length === 0 ? (
          <div className="py-12 text-center text-slate-400 font-mono text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-lg h-full flex flex-col items-center justify-center">
            <span>Portfolio is currently empty.</span>
            <p className="text-[10px] text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
              Unlock trading simulation tools! Use the limit ticket panel above to purchase assets in AAPL, NVDA, or Bitcoin.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs select-none">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 text-[10px] uppercase">
                  <th className="pb-2.5 font-bold font-mono">Symbol</th>
                  <th className="pb-2.5 font-bold font-mono">Qty Owned</th>
                  <th className="pb-2.5 font-bold font-mono">Avg Cost</th>
                  <th className="pb-2.5 font-bold font-mono">Live Price</th>
                  <th className="pb-2.5 font-bold font-mono">Invested</th>
                  <th className="pb-2.5 font-bold font-mono">Current Val</th>
                  <th className="pb-2.5 text-right font-bold font-mono">Total Gain / Loss</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850/40 text-slate-700 dark:text-slate-300">
                {portfolio.map((asset) => {
                  const isUp = asset.totalReturn >= 0;
                  return (
                    <tr key={asset.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-100 dark:border-slate-850/30">
                      <td className="py-3.5">
                        <div className="flex items-center space-x-2.5">
                          <CompanyLogo symbol={asset.symbol} size="sm" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white text-sm block leading-tight">{asset.symbol}</span>
                            <span className="text-[10px] text-slate-400 truncate block max-w-[150px] leading-tight">{asset.name}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 font-semibold">{asset.shares}</td>
                      <td className="py-3.5">${asset.avgBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="py-3.5 font-semibold text-slate-800 dark:text-white">${asset.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="py-3.5">${asset.costBasis.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="py-3.5 font-semibold">${asset.currentValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className={`py-3.5 text-right font-bold flex items-center justify-end ${isUp ? "text-emerald-500" : "text-rose-500"}`}>
                        {isUp ? "+" : ""}{asset.totalReturn.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        <span className="ml-1.5 inline-block text-[10px] p-0.5 rounded leading-none bg-slate-50 dark:bg-slate-900 font-bold border border-slate-100 dark:border-slate-850">
                          {isUp ? "+" : ""}{asset.totalReturnPercent}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Price Alerts Threshold Service (Span 1/3 layout) */}
      <div className="lg:col-span-1 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center">
                <Bell className="w-4.5 h-4.5 mr-1.5 text-indigo-500 animate-pulse" />
                <span>Price Alert Service</span>
              </h3>
              <p className="text-[11px] text-slate-400">Set price threshold triggers on live tickers.</p>
            </div>
            {alerts.some(a => a.triggered) && (
              <button
                type="button"
                onClick={clearTriggeredAlerts}
                className="text-[9px] font-mono font-bold text-rose-500 hover:text-rose-450 border border-rose-200/50 dark:border-rose-950/40 rounded px-1.5 py-0.5 bg-rose-50/50 dark:bg-rose-950/20 transition cursor-pointer font-sans"
              >
                Clear Raised
              </button>
            )}
          </div>

          {/* Form Creator */}
          <form onSubmit={handleCreateAlertSubmit} className="space-y-3 mb-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-850/60">
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div>
                <label className="text-[9px] text-slate-400 block mb-1 uppercase">Ticker</label>
                <select
                  value={alertSymbol}
                  onChange={(e) => setAlertSymbol(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-1 px-1.5 rounded font-bold text-[11px] outline-none text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  {stocks.map((s) => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[9px] text-slate-400 block mb-1 uppercase">Direction</label>
                <select
                  value={alertCondition}
                  onChange={(e) => setAlertCondition(e.target.value as "ABOVE" | "BELOW")}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-1 px-1.5 rounded font-bold text-[11px] outline-none text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  <option value="ABOVE">&gt;= (Above or At)</option>
                  <option value="BELOW">&lt;= (Below or At)</option>
                </select>
              </div>
            </div>

            <div className="font-mono">
              <label className="text-[9px] text-slate-400 block mb-1 uppercase">Target Price Threshold ($)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400 text-xs">$</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={alertPrice}
                  onChange={(e) => setAlertPrice(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder={`${stocks.find(s => s.symbol === alertSymbol)?.price.toFixed(2) || "0.00"}`}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-1 pl-6 pr-3 rounded text-[11px] font-bold outline-none text-slate-800 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 py-1.5 rounded text-[11px] font-bold font-mono transition-all text-white cursor-pointer"
            >
              Set Threshold Alert
            </button>
          </form>
        </div>

        {/* Alerts Display Panel */}
        <div className="flex-grow overflow-y-auto max-h-56 pr-1 dynamic-scrollbar space-y-2 mt-1">
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center font-mono text-slate-400 text-[10px] py-12 text-center border border-dashed border-slate-200 dark:border-slate-850 rounded-lg">
              <span>No alerts set.</span>
              <span className="text-[9px] text-slate-500 mt-1">Define thresholds above.</span>
            </div>
          ) : (
            alerts.map((alert) => {
              const liveStock = stocks.find(s => s.symbol === alert.symbol);
              const livePriceStr = liveStock ? `$${liveStock.price.toFixed(2)}` : "--";
              
              return (
                <div
                  key={alert.id}
                  className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-start justify-between relative transition-colors ${
                    alert.triggered
                      ? "bg-slate-50/50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-850 opacity-60"
                      : "bg-indigo-50/15 dark:bg-indigo-950/10 border-indigo-150/40 dark:border-indigo-950/30"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">{alert.symbol}</span>
                      <span className={`px-1 py-0.2 rounded text-[8px] font-bold font-mono ${
                        alert.condition === "ABOVE"
                          ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-500"
                          : "bg-rose-50 dark:bg-rose-950 text-rose-500"
                      }`}>
                        {alert.condition === "ABOVE" ? ">= ABOVE" : "<= BELOW"}
                      </span>
                    </div>
                    
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 space-y-0.5">
                      <p>Trigger: <span className="font-bold text-slate-800 dark:text-slate-350">${alert.targetPrice.toFixed(2)}</span></p>
                      <p>Live ticker: <span className="font-semibold text-slate-700 dark:text-slate-200">{livePriceStr}</span></p>
                    </div>

                    {alert.triggered && alert.triggeredAt && (
                      <span className="text-[8px] font-medium text-emerald-600 dark:text-emerald-400 block mt-1">
                        Met at {new Date(alert.triggeredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => removeAlert(alert.id)}
                    className="text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition p-1.2 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg cursor-pointer flex-shrink-0"
                    title="Delete Alert"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Trade Confirmation Dialog Modal */}
      {showConfirmModal && activeStock && (
        <div 
          id="trade-confirmation-modal" 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs transition-opacity duration-300"
          onClick={() => setShowConfirmModal(false)}
        >
          <div 
            id="trade-confirmation-dialog"
            className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-2xl max-w-md w-full scale-100 transition-transform duration-350 relative text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center space-x-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div id="modal-type-indicator-icon" className={`p-2 rounded-lg ${isBuy ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}>
                <DollarSign className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <h3 id="trade-confirmation-title" className="text-md font-bold text-slate-900 dark:text-white uppercase font-sans tracking-tight">
                  Confirm Trade Order
                </h3>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  SANDBOX TRANSACTION REFERENCE TICKET
                </p>
              </div>
            </div>

            {/* Summary Details Grid */}
            <div className="py-4 space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-100 dark:border-slate-850">
                <span className="text-slate-400">Order Action</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  isBuy ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
                }`}>
                  {orderType} LIMIT
                </span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-100 dark:border-slate-850">
                <span className="text-slate-400">Underlying Asset</span>
                <div className="flex items-center space-x-2 text-right">
                  <CompanyLogo symbol={activeStock.symbol} size="xs" />
                  <div className="text-right">
                    <span className="font-bold text-slate-800 dark:text-white block leading-tight">{activeStock.symbol}</span>
                    <span className="text-[10px] text-slate-400 truncate max-w-[150px] block leading-tight">{activeStock.name}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-100 dark:border-slate-850">
                <span className="text-slate-400">Order Quantity</span>
                <span className="font-bold text-slate-800 dark:text-white">{sharesAmount} Share{Number(sharesAmount) > 1 ? "s" : ""}</span>
              </div>

              <div className="flex justify-between items-center py-2 border-b border-dashed border-slate-100 dark:border-slate-850">
                <span className="text-slate-400">Live Quote Price</span>
                <span className="font-bold text-slate-800 dark:text-white">${activeStock.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>

              <div className="flex justify-between items-center py-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-150 dark:border-slate-800/80 px-3 rounded-lg mt-2">
                <span className="font-bold text-slate-500 dark:text-slate-350">{isBuy ? "EST. DEBIT COST" : "EST. PROCEEDS CREDIT"}</span>
                <span className={`text-sm font-extrabold ${isBuy ? "text-rose-500" : "text-emerald-500"}`}>
                  ${estCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Warning Cards (if insufficient balance or positions) */}
            {!hasEnufFunds && (
              <div id="insufficient-funds-alert-card" className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-lg p-3 text-[11px] mb-4 space-y-1">
                <div className="flex items-center space-x-1 font-bold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 animate-pulse" />
                  <span>Insufficient Liquid Cash Position</span>
                </div>
                <p className="text-slate-400 font-medium">
                  Trade cost of <span className="font-bold text-rose-450">${estCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span> exceeds current available balance of <span className="font-bold text-slate-300">${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>.
                </p>
              </div>
            )}

            {!hasEnufShares && (
              <div id="insufficient-shares-alert-card" className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-lg p-3 text-[11px] mb-4 space-y-1">
                <div className="flex items-center space-x-1 font-bold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 animate-pulse" />
                  <span>Insufficient Inventory Asset Shares</span>
                </div>
                <p className="text-slate-400 font-medium font-mono">
                  You are trying to liquidate <span className="font-bold text-rose-450">{sharesAmount}</span> shares of <span className="font-bold text-white">{orderSymbol}</span>, but you currently own <span className="font-bold text-slate-300">{sharesOwned}</span>.
                </p>
              </div>
            )}

            {/* Note on sandbox simulated trade execution */}
            <div className="p-2.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-850/60 text-[10px] text-slate-400 dark:text-slate-450 mb-5 leading-normal font-sans">
              * Simulated Execution Warning: This transaction will be recorded on the local client database ledger. No real financial capital transfers take place.
            </div>

            {/* Buttons */}
            <div className="flex space-x-3">
              <button
                id="btn-cancel-trade"
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-850 text-slate-650 dark:text-slate-300 text-xs font-bold font-mono rounded-lg transition-colors cursor-pointer text-center"
              >
                DISCARD ORDER
              </button>
              <button
                id="btn-confirm-trade"
                type="button"
                onClick={executeConfirmedOrder}
                disabled={!hasEnufFunds || !hasEnufShares}
                className={`flex-1 py-1.5 text-xs font-bold font-mono rounded-lg text-white transition-all cursor-pointer text-center select-none shadow ${
                  !hasEnufFunds || !hasEnufShares
                    ? "bg-slate-200 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 cursor-not-allowed border-none shadow-none"
                    : isBuy
                    ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/10"
                    : "bg-rose-600 hover:bg-rose-500 shadow-rose-500/10"
                }`}
              >
                SUBMIT &amp; EXECUTE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
