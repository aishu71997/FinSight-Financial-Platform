import React, { useEffect, useRef, useState, useMemo } from "react";
import { useFinSight } from "../context/FinSightContext";
import * as d3 from "d3";
import { 
  BarChart4, 
  HelpCircle, 
  RefreshCw, 
  Info,
  Calendar,
  Layers,
  Sparkles,
  Zap
} from "lucide-react";
import { CompanyLogo } from "./CompanyLogo";

interface CorrelationCell {
  x: string;
  y: string;
  val: number;
}

export const CorrelationHeatmap: React.FC = () => {
  const { 
    watchlist, 
    stocks, 
    theme, 
    addToast,
    setSelectedSymbol
  } = useFinSight();

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // States
  const [range, setRange] = useState<"1W" | "1M" | "3M">("1M");
  const [loading, setLoading] = useState(false);
  const [symbols, setSymbols] = useState<string[]>([]);
  const [matrix, setMatrix] = useState<CorrelationCell[]>([]);
  const [dimensions, setDimensions] = useState({ width: 600, height: 450 });
  const [hoveredCell, setHoveredCell] = useState<CorrelationCell | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Fallback preset symbols if the user's watchlist contains fewer than 2 items
  const activeSymbols = useMemo(() => {
    // If watchlist has at least 2 valid symbols, use them. Otherwise fallback to top stocks:
    const validSymbols = watchlist.filter(sym => stocks.some(s => s.symbol === sym));
    if (validSymbols.length >= 2) {
      return validSymbols.slice(0, 10); // cap to 10 for readability
    }
    // Fallback benchmark tickers
    return ["AAPL", "MSFT", "NVDA", "TSLA", "GOOGL", "BTCUSD"].slice(0, 10);
  }, [watchlist, stocks]);

  const isUsingFallback = useMemo(() => {
    const validSymbols = watchlist.filter(sym => stocks.some(s => s.symbol === sym));
    return validSymbols.length < 2;
  }, [watchlist, stocks]);

  // Handle auto-responsive dimensions
  useEffect(() => {
    if (!containerRef.current) return;
    
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        const height = Math.max(380, Math.floor(width * 0.72));
        setDimensions({ width: Math.max(280, width), height });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Pearson Correlation calculation logic
  const fetchAndCalculateCorrelations = async () => {
    setLoading(true);
    try {
      let days = 30;
      if (range === "1W") days = 7;
      else if (range === "3M") days = 90;

      // 1. Fetch history for all active symbols concurrently
      const fetchPromises = activeSymbols.map(async (symbol) => {
        try {
          const res = await fetch(`/api/market/history?symbol=${symbol}&range=${range === "1W" ? "1W" : range === "1M" ? "1M" : "3M"}`);
          if (!res.ok) return { symbol, data: [] };
          const data = await res.json();
          return { symbol, data };
        } catch (e) {
          return { symbol, data: [] };
        }
      });

      const results = await Promise.all(fetchPromises);
      
      // 2. Map history closes into daily return percentiles
      const returnsMap: Record<string, number[]> = {};
      results.forEach((r) => {
        if (!r.data || r.data.length < 2) return;
        
        // Calculate daily returns: (close_t - close_t-1) / close_t-1
        const pctReturns: number[] = [];
        for (let i = 1; i < r.data.length; i++) {
          const prev = r.data[i - 1].close;
          const curr = r.data[i].close;
          if (prev > 0) {
            pctReturns.push((curr - prev) / prev);
          }
        }
        if (pctReturns.length > 0) {
          returnsMap[r.symbol] = pctReturns;
        }
      });

      // 3. Keep symbols that have valid returns arrays and match length
      const validSymbols = Object.keys(returnsMap);
      if (validSymbols.length === 0) {
        setSymbols([]);
        setMatrix([]);
        return;
      }

      // Sync returns arrays to the same minimum length to prevent indices shifts
      const minLength = Math.min(...validSymbols.map(s => returnsMap[s].length));
      
      // Calculate matrices
      const correlationCells: CorrelationCell[] = [];
      
      for (let i = 0; i < validSymbols.length; i++) {
        const sX = validSymbols[i];
        const rX = returnsMap[sX].slice(-minLength);

        for (let j = 0; j < validSymbols.length; j++) {
          const sY = validSymbols[j];
          const rY = returnsMap[sY].slice(-minLength);

          // Fast inline Pearson correlation
          const meanX = rX.reduce((a, b) => a + b, 0) / rX.length;
          const meanY = rY.reduce((a, b) => a + b, 0) / rY.length;

          let cov = 0;
          let varX = 0;
          let varY = 0;

          for (let k = 0; k < rX.length; k++) {
            const diffX = rX[k] - meanX;
            const diffY = rY[k] - meanY;
            cov += diffX * diffY;
            varX += diffX * diffX;
            varY += diffY * diffY;
          }

          let rVal = 1.0;
          if (sX !== sY) {
            if (varX === 0 || varY === 0) {
              rVal = 0;
            } else {
              rVal = cov / Math.sqrt(varX * varY);
            }
          }

          correlationCells.push({
            x: sX,
            y: sY,
            val: parseFloat(rVal.toFixed(3))
          });
        }
      }

      setSymbols(validSymbols);
      setMatrix(correlationCells);
    } catch (err) {
      console.error("Correlation mapping calculation error:", err);
      addToast("Analytics Failure", "Failed to compile the real-time watchlist correlation matrices.", "error");
    } finally {
      setLoading(false);
    }
  };

  // Run on mount, range change, or when watchlist symbols change
  useEffect(() => {
    fetchAndCalculateCorrelations();
  }, [activeSymbols, range]);

  // Main D3 svg render loop
  useEffect(() => {
    if (!svgRef.current || symbols.length === 0 || matrix.length === 0) return;

    // Flush older canvas tags
    d3.select(svgRef.current).selectAll("*").remove();

    const isDark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

    // Padding parameters
    const margin = { top: 60, right: 25, bottom: 45, left: 65 };
    const chartWidth = dimensions.width - margin.left - margin.right;
    const chartHeight = dimensions.height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current)
      .attr("width", dimensions.width)
      .attr("height", dimensions.height)
      .attr("viewBox", `0 0 ${dimensions.width} ${dimensions.height}`)
      .attr("style", "max-width: 100%; height: auto;");

    // Main drawing grid grouping
    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Scale bands
    const xScale = d3.scaleBand()
      .domain(symbols)
      .range([0, chartWidth])
      .padding(0.04);

    const yScale = d3.scaleBand()
      .domain(symbols)
      .range([0, chartHeight])
      .padding(0.04);

    // Elegant correlation color scales:
    // - Positive: strong deep Royal Indigo
    // - Neutral: soft gray/slate
    // - Negative: brick red-orange copper
    const colorScale = d3.scaleLinear<string>()
      .domain([-1, 0, 1])
      .range(isDark ? ["#f43f5e", "#1b1e2c", "#6366f1"] : ["#ef4444", "#f1f5f9", "#3b82f6"]);

    // Render X Axis Tick Labels
    g.append("g")
      .attr("transform", `translate(0,-5)`)
      .call(d3.axisTop(xScale).tickSize(0))
      .select(".domain").remove();

    g.selectAll("text")
      .style("text-anchor", "middle")
      .attr("font-family", "JetBrains Mono, ui-monospace, monospace")
      .attr("font-weight", "800")
      .attr("font-size", "11px")
      .attr("fill", isDark ? "#94a3b8" : "#475569");

    // Render Y Axis Tick Labels
    g.append("g")
      .attr("transform", `translate(-5,0)`)
      .call(d3.axisLeft(yScale).tickSize(0))
      .select(".domain").remove();

    g.selectAll(".tick text")
      .attr("font-family", "JetBrains Mono, ui-monospace, monospace")
      .attr("font-weight", "800")
      .attr("font-size", "11px")
      .attr("fill", isDark ? "#94a3b8" : "#475569");

    // Render grid cells
    const cells = g.selectAll(".corr-cell")
      .data(matrix)
      .enter()
      .append("rect")
      .attr("class", "corr-cell")
      .attr("x", (d: any) => xScale(d.x) || 0)
      .attr("y", (d: any) => yScale(d.y) || 0)
      .attr("rx", 5)
      .attr("ry", 5)
      .attr("width", xScale.bandwidth())
      .attr("height", yScale.bandwidth())
      .attr("fill", (d: any) => colorScale(d.val))
      .attr("stroke", isDark ? "#090a0f" : "#ffffff")
      .attr("stroke-width", 1.5)
      .style("cursor", "pointer")
      .style("transition", "filter 0.2s ease");

    // Interactivity: hover and click
    cells
      .on("mouseover", function (event, d: any) {
        d3.select(this)
          .attr("stroke", isDark ? "#ffffff" : "#4f46e5")
          .attr("stroke-width", 2)
          .style("filter", "brightness(1.15)");

        const [mX, mY] = d3.pointer(event, svgRef.current);
        setHoveredCell(d);
        setTooltipPos({ x: mX + 15, y: mY - 35 });
      })
      .on("mousemove", function (event) {
        const [mX, mY] = d3.pointer(event, svgRef.current);
        setTooltipPos({ x: mX + 15, y: mY - 35 });
      })
      .on("mouseout", function () {
        d3.select(this)
          .attr("stroke", isDark ? "#090a0f" : "#ffffff")
          .attr("stroke-width", 1.5)
          .style("filter", "none");

        setHoveredCell(null);
      })
      .on("click", function (event, d: any) {
        setSelectedSymbol(d.x);
        addToast("Ticker Selected", `Focused chart stream to ${d.x} through correlation cluster node.`, "success");
      });

    // Add overlay correlation value text inside cells if tiles are large enough
    if (symbols.length <= 8) {
      g.selectAll(".cell-text")
        .data(matrix)
        .enter()
        .append("text")
        .attr("class", "cell-text")
        .attr("x", (d: any) => (xScale(d.x) || 0) + xScale.bandwidth() / 2)
        .attr("y", (d: any) => (yScale(d.y) || 0) + yScale.bandwidth() / 2 + 3.5)
        .attr("text-anchor", "middle")
        .attr("font-family", "JetBrains Mono, ui-monospace, monospace")
        .attr("font-size", symbols.length > 5 ? "9px" : "11px")
        .attr("font-weight", "bold")
        .attr("fill", (d: any) => {
          // Choose legibility text color based on matrix coefficient value
          if (isDark) {
            return Math.abs(d.val) > 0.4 ? "#ffffff" : "#94a3b8";
          } else {
            return Math.abs(d.val) > 0.35 ? "#ffffff" : "#1e293b";
          }
        })
        .style("pointer-events", "none")
        .text((d: any) => {
          const sign = d.val > 0 ? "+" : "";
          return d.val === 1 ? "1.00" : `${sign}${d.val.toFixed(2)}`;
        });
    }

  }, [symbols, matrix, theme, dimensions]);

  // Qualitative description helper
  const getRelationDesc = (val: number) => {
    if (val === 1.0) return "Identical Perfect Co-movement (Self Node)";
    if (val >= 0.7) return "Very Strong Positive Linkage";
    if (val >= 0.4) return "Moderate Positive Coupling";
    if (val >= 0.1) return "Weak Positive Co-movement";
    if (val > -0.1 && val < 0.1) return "Uncorrelated / Distinct Price Trajectories";
    if (val <= -0.7) return "Highly Divergent / Strong Opposite Cushion";
    if (val <= -0.4) return "Moderate Negative Correlation";
    return "Weak Negative Divergence";
  };

  return (
    <div className="bg-slate-50 dark:bg-[#0c0d15]/50 border border-slate-100 dark:border-slate-850 rounded-xl p-4 sm:p-5 select-none relative overflow-hidden">
      
      {/* Segment Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/55 dark:border-slate-800/60 pb-3 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="bg-indigo-500/10 p-2 rounded-lg text-indigo-500">
            <BarChart4 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider font-sans flex items-center space-x-1.5">
              <span>Statistical Correlation Heatmap</span>
              {isUsingFallback && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold ml-2">Benchmark Mode</span>
              )}
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
              {isUsingFallback 
                ? "Simulating Pearson Co-deviation coefficients for baseline global indices."
                : "Interactive, real-time matrix calculating Pearson co-movements of watchlist items."
              }
            </p>
          </div>
        </div>

        {/* Dynamic Range Switcher */}
        <div className="flex items-center space-x-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-0.5 rounded-lg text-xs font-mono font-bold col-span-3 sm:col-span-1 self-start sm:self-center">
          {(["1W", "1M", "3M"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 rounded-md text-[10px] transition cursor-pointer ${
                range === r
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              }`}
            >
              {r === "1W" ? "7 Days" : r === "1M" ? "30 Days" : "90 Days"}
            </button>
          ))}
        </div>
      </div>

      {/* Watchlist notice fallback alert */}
      {isUsingFallback && (
        <div className="bg-amber-500/5 border border-amber-500/15 text-amber-500/90 rounded-lg p-3 text-[11px] mb-4 flex items-start space-x-2.5 leading-relaxed">
          <Info className="w-4 h-4 mt-0.5 text-amber-500 flex-shrink-0" />
          <div>
            <span className="font-bold">Portfolio Advisory:</span> Watchlist has fewer than 2 active assets. We've compiled our baseline tech/crypto benchmarks (**AAPL**, **MSFT**, **NVDA**, **TSLA**, **GOOGL**, **BTCUSD**) to illustrate the D3 quantitative dashboard metrics. Pin stars to more assets to map custom portfolios!
          </div>
        </div>
      )}

      {/* Heatmap Area */}
      <div 
        ref={containerRef} 
        className="relative w-full rounded-lg bg-white dark:bg-[#07080d]/60 border border-slate-100 dark:border-slate-850 p-2 min-h-[350px] flex flex-col justify-between"
      >
        {/* Loading overlay panel */}
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80 dark:bg-[#07080d]/90 backdrop-blur-xs text-slate-400 font-mono transition-all">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
            <p className="text-xs">Processing historical dev returns...</p>
          </div>
        )}

        {/* Real D3 rendered canvas */}
        <div className="flex-1 flex items-center justify-center">
          <svg ref={svgRef} className="block w-full h-full" />
        </div>

        {/* Elegant horizontal gradient intensity visual legend bar */}
        <div className="border-t border-slate-150/45 dark:border-slate-800/40 p-2.5 bg-slate-50/50 dark:bg-slate-900/15 flex flex-col sm:flex-row sm:items-center justify-between text-[10px] font-mono font-semibold gap-3 text-slate-400">
          <div className="flex items-center space-x-1">
            <span className="font-bold text-slate-500 dark:text-slate-350">Scale Intensity:</span>
            <span>Describes the direction of rolling returns.</span>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-rose-500">-1.0 (Opposite)</span>
            <div className="w-32 h-2 rounded bg-gradient-to-r from-rose-500 via-slate-200 to-indigo-500 dark:from-rose-500 dark:via-[#1e293b] dark:to-indigo-500" />
            <span className="text-indigo-500">+1.0 (Synced)</span>
          </div>
        </div>

        {/* High-Fidelity Floating interactive tooltip */}
        {hoveredCell && (
          <div 
            style={{ 
              position: "absolute", 
              left: `${tooltipPos.x}px`, 
              top: `${tooltipPos.y}px`,
              pointerEvents: "none"
            }}
            className="z-50 bg-slate-950/95 border border-slate-800 p-2.5 rounded-lg shadow-xl text-white font-mono text-[10px] space-y-1 w-64 backdrop-blur-xs transition-colors"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-1 mb-1">
              <span className="font-bold text-slate-400">Node Pair Mapping</span>
              <span className="text-indigo-400 font-extrabold font-sans">CO-VARIANCE</span>
            </div>
            
            <div className="flex items-center justify-between font-bold">
              <div className="flex items-center space-x-1">
                <span className="text-white text-xs">{hoveredCell.x}</span>
                <span className="text-slate-500">⇄</span>
                <span className="text-white text-xs">{hoveredCell.y}</span>
              </div>
              <span className={`text-xs px-1 py-0.2 rounded ${
                hoveredCell.val >= 0.7 
                  ? "bg-indigo-500/15 text-indigo-400"
                  : hoveredCell.val >= 0.2
                    ? "bg-emerald-500/15 text-emerald-400"
                    : hoveredCell.val >= -0.1
                      ? "bg-slate-500/15 text-slate-400"
                      : "bg-rose-500/15 text-rose-450"
              }`}>
                r = {hoveredCell.val > 0 ? "+" : ""}{hoveredCell.val.toFixed(2)}
              </span>
            </div>

            <p className="text-[9px] text-slate-400 whitespace-normal leading-relaxed pt-1.5 font-sans">
              <span className="text-slate-300 font-semibold block uppercase tracking-wide font-mono text-[8px] mb-0.5">Strength Profile:</span>
              {getRelationDesc(hoveredCell.val)}
            </p>

            {hoveredCell.x === hoveredCell.y ? (
              <p className="text-[8px] text-slate-500 italic font-sans border-t border-slate-900/50 pt-1 mt-1 block">
                * Comparing identical indices always maps to 100% correlation.
              </p>
            ) : (
              <p className="text-[8px] text-indigo-400/80 italic font-sans border-t border-slate-900/50 pt-1 mt-1 block">
                ▲ Click block to inspect {hoveredCell.x}'s live trendlines.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
