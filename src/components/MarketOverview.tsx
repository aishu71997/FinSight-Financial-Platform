import React from "react";
import { useFinSight } from "../context/FinSightContext";
import { ArrowUpRight, ArrowDownRight, Flame, BarChart3, TrendingUp, TrendingDown, Star } from "lucide-react";
import { CompanyLogo } from "./CompanyLogo";
import { VolatilityGauge } from "./VolatilityGauge";

export const MarketOverview: React.FC = () => {
  const { marketOverview, setSelectedSymbol, watchlist, toggleWatchlist } = useFinSight();

  if (!marketOverview) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse mb-6">
        <div className="h-32 bg-slate-100 dark:bg-slate-900 rounded-xl"></div>
        <div className="h-32 bg-slate-100 dark:bg-slate-900 rounded-xl"></div>
        <div className="h-32 bg-slate-100 dark:bg-slate-900 rounded-xl"></div>
      </div>
    );
  }

  const { fearAndGreed, topGainers, topLosers, indices } = marketOverview;

  return (
    <div className="space-y-6 pt-4 mb-6">
      {/* Upper Grid: Fear & Greed, Volatility, Movers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Fear & Greed Gauge */}
        <div className="lg:col-span-3 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-400 font-medium mb-3">
              <span className="text-xs uppercase tracking-wider font-semibold font-mono">Market Mood Dial</span>
              <Flame className="w-5.5 h-5.5 text-orange-500 animate-pulse" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Fear & Greed Index</h3>
            <p className="text-xs text-slate-400 mt-1">Multi-factor retail sentiment scoring aggregate.</p>
          </div>

          <div className="my-5 relative flex flex-col items-center justify-center">
            {/* Meter Display */}
            <div className="text-5xl font-extrabold font-mono text-slate-800 dark:text-white tracking-tight">
              {fearAndGreed.score}
            </div>
            <div className="text-xs font-semibold uppercase tracking-widest mt-1 text-orange-500 font-mono">
              {fearAndGreed.rating}
            </div>

            {/* Slider bar visualizing position */}
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-4 overflow-hidden flex">
              <div className="h-full bg-rose-500" style={{ width: "33%" }}></div>
              <div className="h-full bg-amber-400" style={{ width: "34%" }}></div>
              <div className="h-full bg-emerald-500" style={{ width: "33%" }}></div>
            </div>
            <div className="w-full flex justify-between text-[10px] text-slate-400 font-mono mt-1 px-1">
              <span>Fear</span>
              <span>Neutral</span>
              <span>Greed</span>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>Aggregated 24h</span>
            <span className="font-semibold text-emerald-500 font-mono">Stable Velocity</span>
          </div>
        </div>

        {/* Market Volatility Index Gauge (New component) */}
        <div className="lg:col-span-3">
          <VolatilityGauge vixData={indices?.VIX} />
        </div>

        {/* Top Volatility Movers - Gainers & Losers */}
        <div className="lg:col-span-6 bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center space-x-1">
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                <span>Active Moover Spikes</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Automated momentum scanning on selected symbols.</p>
            </div>
            <span className="text-[10px] bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded text-slate-500 font-mono">Quotes Real-Time</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Gainers */}
            <div>
              <h4 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-emerald-500 flex items-center space-x-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/40">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Top Gainers</span>
              </h4>
              <div className="mt-2 divide-y divide-slate-50 dark:divide-slate-850/30">
                {topGainers.map((stock) => {
                  const isFavorited = watchlist.includes(stock.symbol);
                  return (
                    <div 
                      key={stock.symbol} 
                      className="w-full flex items-center hover:bg-slate-55/60 dark:hover:bg-slate-900/60 rounded px-1 transition duration-150 group"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWatchlist(stock.symbol);
                        }}
                        id={`toggle-watchlist-gainer-${stock.symbol}`}
                        className="py-2.5 px-2 hover:scale-115 transition focus:outline-none cursor-pointer"
                        title={isFavorited ? "Remove from Watchlist" : "Add to Watchlist"}
                      >
                        <Star className={`w-3.5 h-3.5 ${
                          isFavorited 
                            ? "fill-amber-400 text-amber-400" 
                            : "text-slate-350 dark:text-slate-650 group-hover:text-amber-400/75"
                        }`} />
                      </button>

                      <button
                        onClick={() => setSelectedSymbol(stock.symbol)}
                        className="flex-1 flex items-center justify-between py-2 text-left cursor-pointer pl-1 min-w-0"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <CompanyLogo symbol={stock.symbol} size="sm" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">{stock.symbol}</span>
                            <p className="text-[10px] text-slate-400 truncate max-w-[120px]">{stock.name}</p>
                          </div>
                        </div>
                        <div className="text-right font-mono ml-2 flex-shrink-0">
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">${stock.price.toLocaleString()}</span>
                          <div className="text-xs text-emerald-500 font-bold flex items-center justify-end">
                            <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                            <span>+{stock.changePercent}%</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Losers */}
            <div>
              <h4 className="text-[11px] font-mono font-semibold uppercase tracking-wider text-rose-500 flex items-center space-x-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/40">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Top Losers</span>
              </h4>
              <div className="mt-2 divide-y divide-slate-50 dark:divide-slate-850/30">
                {topLosers.map((stock) => {
                  const isFavorited = watchlist.includes(stock.symbol);
                  return (
                    <div 
                      key={stock.symbol} 
                      className="w-full flex items-center hover:bg-slate-55/60 dark:hover:bg-slate-900/60 rounded px-1 transition duration-150 group"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWatchlist(stock.symbol);
                        }}
                        id={`toggle-watchlist-loser-${stock.symbol}`}
                        className="py-2.5 px-2 hover:scale-115 transition focus:outline-none cursor-pointer"
                        title={isFavorited ? "Remove from Watchlist" : "Add to Watchlist"}
                      >
                        <Star className={`w-3.5 h-3.5 ${
                          isFavorited 
                            ? "fill-amber-400 text-amber-400" 
                            : "text-slate-350 dark:text-slate-650 group-hover:text-amber-400/75"
                        }`} />
                      </button>

                      <button
                        onClick={() => setSelectedSymbol(stock.symbol)}
                        className="flex-1 flex items-center justify-between py-2 text-left cursor-pointer pl-1 min-w-0"
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <CompanyLogo symbol={stock.symbol} size="sm" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">{stock.symbol}</span>
                            <p className="text-[10px] text-slate-400 truncate max-w-[120px]">{stock.name}</p>
                          </div>
                        </div>
                        <div className="text-right font-mono ml-2 flex-shrink-0">
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">${stock.price.toLocaleString()}</span>
                          <div className="text-xs text-rose-500 font-bold flex items-center justify-end">
                            <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                            <span>{stock.changePercent}%</span>
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
