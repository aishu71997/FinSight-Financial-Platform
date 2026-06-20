import React, { useEffect, useRef, useState, useMemo } from "react";
import { useFinSight } from "../context/FinSightContext";
import { StockQuote } from "../types";
import * as d3 from "d3";
import { Sparkles, TrendingUp, RefreshCw, BarChart2, BookOpen } from "lucide-react";

interface TreemapProps {
  limit?: number;
}

export const Treemap: React.FC<TreemapProps> = ({ limit = 20 }) => {
  const { stocks, theme, refreshAllData, loadingStocks, setSelectedSymbol, addToast } = useFinSight();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 480 });
  const [hoveredNode, setHoveredNode] = useState<StockQuote | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Get the top 20 stocks ordered by market capitalization, or just the top limit stocks
  const topStocks = useMemo(() => {
    return [...stocks]
      .sort((a, b) => b.marketCap - a.marketCap)
      .slice(0, limit);
  }, [stocks, limit]);

  // Track size response using ResizeObserver for fluid grid scaling
  useEffect(() => {
    if (!containerRef.current) return;
    
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width } = entry.contentRect;
        // Keep a high-fidelity 5:3 visual aspect ratio
        const height = Math.max(320, Math.floor(width * 0.55));
        setDimensions({ width: Math.max(280, width), height });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Compute Hierarchy and Treemap geometry via D3
  useEffect(() => {
    if (!svgRef.current || topStocks.length === 0) return;

    const { width, height } = dimensions;

    // Clear previous vector nodes
    d3.select(svgRef.current).selectAll("*").remove();

    // Grouping stocks by sector to create nested nested layouts
    const sectors = Array.from(new Set(topStocks.map((s) => s.sector)));
    
    // Construct D3 hierarchy data nodes
    const rootData = {
      name: "Market",
      children: sectors.map((sectorName) => ({
        name: sectorName,
        children: topStocks
          .filter((s) => s.sector === sectorName)
          .map((s) => ({
            name: s.symbol,
            symbol: s.symbol,
            value: s.marketCap, // Size maps to actual Market Capitalization
            changePercent: s.changePercent,
            stock: s,
          })),
      })),
    };

    const root = d3.hierarchy(rootData)
      .sum((d: any) => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    // Initialize layout engine with custom padding parameters matching TradingView aesthetics
    const treemapLayout = d3.treemap()
      .size([width, height])
      .paddingOuter(4)
      .paddingTop(18)
      .paddingInner(2)
      .round(true);

    treemapLayout(root);

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("overflow", "hidden");

    // Color interpolation function
    // Deep Red (-3% or lower) -> Charcoal Slate (0% Flat) -> Emerald Green (+3% or higher)
    const isDark = theme === "dark";
    const neutralColor = isDark ? "#1e293b" : "#e2e8f0";
    
    const colorScale = d3.scaleLinear<string>()
      .domain([-3, -1.5, 0, 1.5, 3])
      .range(["#be123c", "#f43f5e", neutralColor, "#4ade80", "#15803d"])
      .clamp(true);

    // Build Sector Group Layers
    const cellGroups = svg.selectAll("g")
      .data(root.descendants())
      .enter()
      .append("g");

    // Filter descendants for only Sector parent nodes to render titles
    const sectorNodes = root.descendants().filter(d => d.depth === 1);
    
    sectorNodes.forEach((node: any) => {
      svg.append("text")
        .attr("x", node.x0 + 6)
        .attr("y", node.y0 + 13)
        .attr("font-family", "system-ui, sans-serif")
        .attr("font-size", "9px")
        .attr("font-weight", "800")
        .attr("fill", isDark ? "#94a3b8" : "#475569")
        .attr("letter-spacing", "0.05em")
        .text(node.data.name.toUpperCase());
    });

    // Drawing Leaf Nodes (Stock Boxes)
    const leaves = root.leaves();

    const leafGroups = svg.selectAll(".leaf-node")
      .data(leaves)
      .enter()
      .append("g")
      .attr("class", "leaf-node")
      .attr("transform", (d: any) => `translate(${d.x0}, ${d.y0})`);

    // Rectangles represent stock weight
    leafGroups.append("rect")
      .attr("id", (d: any) => `rect-${d.data.symbol}`)
      .attr("width", (d: any) => Math.max(0, d.x1 - d.x0))
      .attr("height", (d: any) => Math.max(0, d.y1 - d.y0))
      .attr("fill", (d: any) => colorScale(d.data.changePercent || 0))
      .attr("rx", 3)
      .attr("stroke", isDark ? "#0f172a" : "#f1f5f9")
      .attr("stroke-width", 1.5)
      .style("transition", "fill 0.3s ease")
      .style("cursor", "pointer")
      .on("click", function (event, d: any) {
        if (d && d.data && d.data.symbol) {
          setSelectedSymbol(d.data.symbol);
          addToast(
            "Ticker Selected",
            `Switched focus and active charting stream to ${d.data.symbol}.`,
            "success"
          );
        }
      })
      .on("mouseenter", function (event, d: any) {
        d3.select(this)
          .attr("stroke", "#6366f1")
          .attr("stroke-width", 2.5);
        
        setHoveredNode(d.data.stock);
      })
      .on("mousemove", function (event) {
        if (!containerRef.current) return;
        const containerRect = containerRef.current.getBoundingClientRect();
        setTooltipPos({
          x: event.clientX - containerRect.left + 15,
          y: event.clientY - containerRect.top + 15,
        });
      })
      .on("mouseleave", function (event, d: any) {
        d3.select(this)
          .attr("stroke", isDark ? "#0f172a" : "#f1f5f9")
          .attr("stroke-width", 1.5);
        
        setHoveredNode(null);
      });

    // Inside Ticker Labels (Only display text if block width and height permit legibility)
    leafGroups.each(function (d: any) {
      const nodeW = d.x1 - d.x0;
      const nodeH = d.y1 - d.y0;

      // Symbol text size based on node scale
      if (nodeW > 35 && nodeH > 28) {
        const group = d3.select(this);

        // Symbol (e.g. AAPL)
        group.append("text")
          .attr("x", nodeW / 2)
          .attr("y", nodeH / 2 - 2)
          .attr("text-anchor", "middle")
          .attr("font-family", "monospace")
          .attr("font-size", nodeW > 60 ? "11.5px" : "10px")
          .attr("font-weight", "800")
          .attr("fill", "#ffffff")
          .style("pointer-events", "none")
          .text(d.data.symbol);

        // Percentage text (e.g. +1.5%)
        group.append("text")
          .attr("x", nodeW / 2)
          .attr("y", nodeH / 2 + 10)
          .attr("text-anchor", "middle")
          .attr("font-family", "monospace")
          .attr("font-size", nodeW > 60 ? "9.5px" : "8px")
          .attr("font-weight", "600")
          .attr("fill", "rgba(255, 255, 255, 0.9)")
          .style("pointer-events", "none")
          .text(`${d.data.changePercent >= 0 ? "+" : ""}${d.data.changePercent.toFixed(1)}%`);
      } else if (nodeW > 18 && nodeH > 14) {
        // Render symbol only in micro boxes
        d3.select(this)
          .append("text")
          .attr("x", nodeW / 2)
          .attr("y", nodeH / 2 + 3)
          .attr("text-anchor", "middle")
          .attr("font-family", "monospace")
          .attr("font-size", "8.5px")
          .attr("font-weight", "bold")
          .attr("fill", "#ffffff")
          .style("pointer-events", "none")
          .text(d.data.symbol);
      }
    });

  }, [topStocks, dimensions, theme]);

  return (
    <div id="market-treemap-card" className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm transition-colors duration-200 relative">
      {/* Treemap Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
        <div>
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight font-sans">
              Dynamic S&amp;P 500 Market Cap Treemap
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            D3 hierarchical structure rendering the top 20 tickers. Heatmap colors scale with active % changes, sized by Simulated Equity Market Cap.
          </p>
        </div>

        <button
          onClick={refreshAllData}
          disabled={loadingStocks}
          className="px-2.5 py-1 text-xs font-semibold font-mono border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-indigo-500 hover:border-indigo-500/50 rounded bg-white dark:bg-slate-900 transition flex items-center space-x-1 cursor-pointer disabled:opacity-50"
          title="Refresh stocks prices to see treemap shift"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingStocks ? "animate-spin text-indigo-500" : ""}`} />
          <span>{loadingStocks ? "Updating..." : "Refresh Feeds"}</span>
        </button>
      </div>

      {/* Sector Guides */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4 text-[10px] text-slate-400 font-mono">
        <span className="font-semibold text-slate-600 dark:text-slate-350">PROPORTIONS:</span>
        <span>Sized by Market Cap ($B / $T)</span>
        <span className="font-semibold text-slate-600 dark:text-slate-350">HEATMAP SECTOR SPREAD:</span>
        <div className="flex items-center space-x-1">
          <span className="w-2.5 h-2.5 rounded bg-rose-700"></span>
          <span>&lt; -2%</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-2.5 h-2.5 rounded bg-rose-400"></span>
          <span>Down</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className={`w-2.5 h-2.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800`}></span>
          <span>Flat</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-2.5 h-2.5 rounded bg-green-400"></span>
          <span>Up</span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-2.5 h-2.5 rounded bg-emerald-700"></span>
          <span>&gt; +2%</span>
        </div>
      </div>

      {/* Treemap SVG wrapper */}
      <div ref={containerRef} className="relative w-full rounded-lg bg-slate-50 dark:bg-[#090a10]/50 border border-slate-100 dark:border-slate-850 p-1 select-none overflow-hidden min-h-[320px]">
        {topStocks.length === 0 && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-slate-400 font-mono bg-slate-50/90 dark:bg-[#090a10]/95 backdrop-blur-xs">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-500 mb-2" />
            <p className="text-xs">Securing real-time institutional feeds...</p>
          </div>
        )}
        <svg ref={svgRef} className="block w-full h-full" />

        {/* High-Fidelity Floating Tooltip */}
        {hoveredNode && (
          <div
            className="absolute z-30 bg-slate-900/95 dark:bg-[#0c0e16]/95 border border-slate-700/80 rounded-xl px-4 py-3 shadow-2xl backdrop-blur-md pointer-events-none text-left w-64 text-xs font-mono transition-all duration-75"
            style={{
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y}px`,
            }}
          >
            <div className="flex items-start justify-between border-b border-slate-700/65 pb-1.5 mb-2">
              <div>
                <h4 className="text-sm font-bold text-white tracking-wide">{hoveredNode.symbol}</h4>
                <p className="text-[10px] text-slate-400 truncate max-w-[140px]">{hoveredNode.name}</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                hoveredNode.changePercent >= 0 
                  ? "bg-emerald-500/20 text-emerald-400" 
                  : "bg-rose-500/20 text-rose-400"
              }`}>
                {hoveredNode.changePercent >= 0 ? "+" : ""}{hoveredNode.changePercent.toFixed(2)}%
              </span>
            </div>

            <div className="space-y-1.5 text-slate-300">
              <div className="flex justify-between items-center text-[10.5px]">
                <span className="text-slate-500">Live Quote:</span>
                <span className="font-bold text-white">${hoveredNode.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center text-[10.5px]">
                <span className="text-slate-500">Market Cap:</span>
                <span className="font-bold text-indigo-400">
                  ${(hoveredNode.marketCap / 1000000000) >= 1000 
                    ? `${(hoveredNode.marketCap / 1000000000000).toFixed(2)}T` 
                    : `${(hoveredNode.marketCap / 1000000000).toFixed(1)}B`}
                </span>
              </div>
              <div className="flex justify-between items-center text-[10.5px]">
                <span className="text-slate-500">Vol (24h):</span>
                <span className="font-semibold text-slate-205">{(hoveredNode.volume / 1000000).toFixed(2)}M</span>
              </div>
              <div className="flex justify-between items-center text-[10.5px]">
                <span className="text-slate-500">Industry Sector:</span>
                <span className="font-semibold text-amber-500/90 text-[10px] bg-amber-500/10 px-1.5 py-0.2 rounded truncate max-w-[105px]">
                  {hoveredNode.sector}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
