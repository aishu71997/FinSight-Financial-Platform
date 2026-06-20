import React, { useState, useMemo } from "react";
import { useFinSight } from "../context/FinSightContext";
import { Star, TrendingUp, TrendingDown, Trash2, Plus, Search } from "lucide-react";
import { CompanyLogo } from "./CompanyLogo";

export const Watchlist: React.FC = () => {
  const { 
    stocks, 
    selectedSymbol, 
    setSelectedSymbol, 
    watchlist, 
    toggleWatchlist,
    addToast 
  } = useFinSight();

  const [searchVal, setSearchVal] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  // Map watchlist symbols to actual quote data from context
  const watchlistQuotes = useMemo(() => {
    return watchlist.map(sym => {
      const liveQuote = stocks.find(s => s.symbol.toUpperCase() === sym.toUpperCase());
      if (liveQuote) return liveQuote;
      // Fallback placeholder quote if not fully loaded yet
      return {
        symbol: sym.toUpperCase(),
        name: `${sym.toUpperCase()} Corp`,
        price: 0,
        change: 0,
        changePercent: 0,
        volume: 0,
        timestamp: new Date().toISOString()
      };
    });
  }, [watchlist, stocks]);

  // Filter stocks that can be added (not currently in watchlist)
  const addableStocks = useMemo(() => {
    if (!searchVal.trim()) {
      return stocks.filter(s => !watchlist.includes(s.symbol)).slice(0, 5);
    }
    return stocks.filter(s => 
      !watchlist.includes(s.symbol) && 
      (s.symbol.toLowerCase().includes(searchVal.toLowerCase()) || 
       s.name.toLowerCase().includes(searchVal.toLowerCase()))
    );
  }, [stocks, watchlist, searchVal]);

  const handleAddTicker = (symbol: string) => {
    if (!watchlist.includes(symbol)) {
      toggleWatchlist(symbol);
      addToast(
        "Watchlist Updated", 
        `Successfully added ${symbol} tracker to your primary monitoring panel.`, 
        "success"
      );
    }
    setSearchVal("");
    setShowDropdown(false);
  };

  const handleRemoveTicker = (e: React.MouseEvent, symbol: string) => {
    e.stopPropagation();
    toggleWatchlist(symbol);
    addToast(
      "Asset Unlinked", 
      `Removed ${symbol} tracker from your active monitoring list.`, 
      "info"
    );
  };

  return (
    <div 
      id="watchlist-sidebar-panel" 
      className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col transition-all duration-200"
    >
      {/* Title */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800/80 mb-4">
        <div className="flex items-center space-x-2">
          <Star className="w-5 h-5 text-amber-500 fill-amber-500 animate-pulse" />
          <div>
            <h3 id="watchlist-header-title" className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">
              Watchlist Monitors
            </h3>
            <p className="text-[10px] text-slate-400 font-mono mt-0.5">
              TARGET INVESTING TICKERS
            </p>
          </div>
        </div>
        <span className="text-[10px] bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 px-2 py-0.5 rounded text-amber-500 font-bold font-mono">
          {watchlist.length} Active
        </span>
      </div>

      {/* Manual Add Input Search Box Component */}
      <div className="relative mb-4" id="watchlist-add-form">
        <div className="flex items-center bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/85 rounded-lg px-2.5 py-1.5 focus:border-indigo-500 transition">
          <Search className="w-3.5 h-3.5 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            placeholder="Quick search & add (e.g. NVDA)..."
            value={searchVal}
            onChange={(e) => {
              setSearchVal(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            className="w-full text-xs bg-transparent border-none text-slate-805 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-0 p-0"
          />
          {searchVal && (
            <button
              onClick={() => setSearchVal("")}
              className="text-[10px] text-slate-400 hover:text-slate-600 font-mono focus:outline-none px-1"
            >
              CLEAR
            </button>
          )}
        </div>

        {/* Suggestion Dropdown Panel */}
        {showDropdown && addableStocks.length > 0 && (
          <div 
            id="watchlist-autocomplete-dropdown"
            className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl divide-y divide-slate-100 dark:divide-slate-850 max-h-48 overflow-y-auto"
          >
            <div className="p-1.5 text-[9px] text-slate-400 font-mono uppercase bg-slate-50 dark:bg-[#181b26]/50">
              Select ticker to add
            </div>
            {addableStocks.map((stock) => (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => handleAddTicker(stock.symbol)}
                className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900 transition focus:outline-none cursor-pointer group"
              >
                <div>
                  <span className="font-bold text-xs text-slate-900 dark:text-white group-hover:text-indigo-500 font-mono">{stock.symbol}</span>
                  <span className="text-[10px] text-slate-400 font-sans block truncate max-w-[170px]">{stock.name}</span>
                </div>
                <div className="flex items-center space-x-1.5 font-mono text-xs text-slate-500">
                  <span>${stock.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  <div className="bg-slate-100 dark:bg-slate-800 group-hover:bg-indigo-600 group-hover:text-white p-1 rounded-md transition duration-150">
                    <Plus className="w-3 h-3" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Backdrop for auto-closing suggestions click off block */}
        {showDropdown && (
          <div 
            className="fixed inset-0 z-30 bg-transparent"
            onClick={() => setShowDropdown(false)}
          />
        )}
      </div>

      {/* List items block */}
      <div 
        id="watchlist-items-list" 
        className="space-y-1 max-h-[380px] overflow-y-auto pr-1"
      >
        {watchlistQuotes.length === 0 ? (
          <div className="py-8 text-center px-4 border border-dashed border-slate-150 dark:border-slate-800/80 rounded-xl bg-slate-50/50 dark:bg-slate-900/10">
            <Star className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2 stroke-1" />
            <p className="text-xs text-slate-400 font-medium">No tracked assets yet.</p>
            <p className="text-[10px] text-slate-400/80 mt-1 leading-normal">
              Click the star <Star className="w-3 h-3 inline fill-amber-400/20 text-slate-400 mx-0.5" /> next to gainers/losers in the Market Overview to customize your list.
            </p>
          </div>
        ) : (
          watchlistQuotes.map((stock) => {
            const isSelected = selectedSymbol === stock.symbol;
            const isUp = stock.changePercent >= 0;
            return (
              <div
                key={stock.symbol}
                id={`watchlist-select-${stock.symbol}`}
                onClick={() => setSelectedSymbol(stock.symbol)}
                className={`flex items-center justify-between p-2.5 rounded-lg border transition duration-150 cursor-pointer select-none group relative ${
                  isSelected 
                    ? "bg-indigo-50/40 dark:bg-indigo-950/15 border-indigo-220 dark:border-indigo-900/60" 
                    : "bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-[#181b26]"
                }`}
              >
                {/* Logo and info wrapper */}
                <div className="flex items-center space-x-2.5 min-w-0 flex-1 pr-2">
                  <CompanyLogo symbol={stock.symbol} size="sm" />
                  
                  {/* Symbol & Name info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white font-mono group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {stock.symbol}
                      </span>
                      <span className={`text-[9px] px-1 rounded font-mono font-bold leading-none ${
                        isUp 
                          ? "bg-emerald-500/10 text-emerald-500" 
                          : "bg-rose-500/10 text-rose-500"
                      }`}>
                        {isUp ? "+" : ""}{stock.changePercent.toFixed(2)}%
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate mt-0.5 block">{stock.name}</p>
                  </div>
                </div>

                {/* Right columns: price and remove button */}
                <div className="flex items-center space-x-3 text-right">
                  <div className="font-mono">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block">
                      ${stock.price > 0 ? stock.price.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "---"}
                    </span>
                    {/* Tiny raw change value */}
                    <span className={`text-[9px] block font-medium ${isUp ? "text-emerald-500" : "text-rose-500"}`}>
                      {isUp ? "▲" : "▼"} {Math.abs(stock.change).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  {/* Detach button */}
                  <button
                    type="button"
                    id={`watchlist-remove-${stock.symbol}`}
                    onClick={(e) => handleRemoveTicker(e, stock.symbol)}
                    className="p-1 text-slate-350 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-rose-500/5 rounded transition focus:outline-none cursor-pointer shrink-0 opacity-40 group-hover:opacity-100"
                    title="Remove from Watchlist"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 hover:fill-none hover:text-rose-500" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Helper text footer info */}
      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400 font-sans">
        <span>Click row to inspect details</span>
        <button
          onClick={() => {
            // Set first item in watchlist as selected
            if (watchlist.length > 0) {
              setSelectedSymbol(watchlist[0]);
              addToast("Inspecting First Watchlist", `Switched chart symbol to ${watchlist[0]}.`, "info");
            }
          }}
          className="text-xs text-indigo-505 dark:text-indigo-400 font-semibold font-mono hover:underline focus:outline-none max-w-[120px] truncate"
        >
          Inspect Top Check
        </button>
      </div>
    </div>
  );
};
