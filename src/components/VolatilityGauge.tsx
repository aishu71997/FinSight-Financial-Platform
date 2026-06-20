import React, { useState, useMemo } from "react";
import { Info, ShieldAlert, ShieldCheck, Activity } from "lucide-react";

interface VolatilityGaugeProps {
  vixData?: {
    value: number;
    change: number;
    changePercent: number;
  };
}

export const VolatilityGauge: React.FC<VolatilityGaugeProps> = ({ vixData }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  // default / fallback value if stream is loading
  const vixValue = vixData?.value ?? 15.35;
  const vixChange = vixData?.change ?? -0.42;
  const vixChangePct = vixData?.changePercent ?? -2.66;

  // Gauge min-max scale definition (CBOE VIX usually moves between 10 and 50)
  const minVix = 9;
  const maxVix = 45;

  // Compute percentage for needle positioning
  const percentage = useMemo(() => {
    const clamped = Math.min(maxVix, Math.max(minVix, vixValue));
    return ((clamped - minVix) / (maxVix - minVix)) * 100;
  }, [vixValue]);

  // Convert percentage (0-100) to gauge angle (degrees from -90 to +90)
  const angle = useMemo(() => {
    // 0% maps to -90 degrees (pointing left)
    // 100% maps to +90 degrees (pointing right)
    return -90 + (percentage / 100) * 180;
  }, [percentage]);

  // Get status level definitions
  const riskStatus = useMemo(() => {
    if (vixValue < 13) {
      return {
        label: "Extreme Complacency",
        desc: "Unusually quiet regime. Markets are highly confident, often preceding tight range consolidations.",
        colorClass: "text-emerald-500",
        bgClass: "bg-emerald-500/10",
        indicatorColor: "#10b981", // Emerald
        icon: <ShieldCheck className="w-4 h-4 text-emerald-500" />
      };
    } else if (vixValue < 20) {
      return {
        label: "Healthy / Orderly",
        desc: "Standard investment environment. Balanced transactional flow and organic price actions.",
        colorClass: "text-indigo-500 dark:text-indigo-400",
        bgClass: "bg-indigo-500/10",
        indicatorColor: "#6366f1", // Indigo
        icon: <Activity className="w-4 h-4 text-indigo-500" />
      };
    } else if (vixValue < 30) {
      return {
        label: "Elevated Sentiment",
        desc: "Sustained risk awareness. Option flows indicate protective hedging buyouts. Expect wider stock swings.",
        colorClass: "text-amber-500",
        bgClass: "bg-amber-500/10",
        indicatorColor: "#f59e0b", // Amber
        icon: <ShieldAlert className="w-4 h-4 text-amber-500" />
      };
    } else {
      return {
        label: "Extreme Distressed Risk",
        desc: "Severe market turbulence. Option premiums spiked over panic liquidated sells. High structural risk.",
        colorClass: "text-rose-500",
        bgClass: "bg-rose-500/10",
        indicatorColor: "#f43f5e", // Rose
        icon: <ShieldAlert className="w-4 h-4 text-rose-500" />
      };
    }
  }, [vixValue]);

  const changeIsNegative = vixChange < 0;

  return (
    <div className="bg-white dark:bg-[#12141c] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between relative overflow-visible h-full select-none">
      
      {/* Header Info */}
      <div>
        <div className="flex items-center justify-between text-slate-400 font-medium mb-3">
          <span className="text-xs uppercase tracking-wider font-semibold font-mono">Real-Time Risk Clock</span>
          <button
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            onClick={() => setShowTooltip(!showTooltip)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-help focus:outline-none"
            aria-label="VIX Info"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Context Tooltip */}
        {showTooltip && (
          <div className="absolute right-5 top-12 z-50 w-72 bg-slate-950/95 border border-slate-800 rounded-lg p-3 text-[10px] text-slate-350 font-sans shadow-2xl leading-relaxed backdrop-blur-xs transition">
            <span className="font-extrabold text-white block mb-1 uppercase font-mono text-[11px] tracking-wider text-indigo-400">
              CBOE Volatility Index (VIX)
            </span>
            Measures the market's expected 30-day volatility implied by real-time S&P 500 index options. Known as the Wall Street "fear index", it maps investor concerns:
            <ul className="mt-1.5 space-y-1 list-disc list-inside text-[9px] text-slate-400">
              <li><strong className="text-emerald-400 font-mono">&lt; 13:</strong> High complacency (bull runs)</li>
              <li><strong className="text-indigo-400 font-mono">13 - 20:</strong> Calm asset consolidation</li>
              <li><strong className="text-amber-400 font-mono">20 - 30:</strong> Elevated hedging & correction</li>
              <li><strong className="text-rose-400 font-mono">&gt; 30:</strong> Severe panic & forced liquidation</li>
            </ul>
          </div>
        )}

        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
          Market Volatility Index
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          CBOE Implied Volatility (VIX) hedge indicator.
        </p>
      </div>

      {/* Semicircular SVG Gauge */}
      <div className="my-6 flex flex-col items-center justify-center relative">
        <svg
          width="180"
          height="110"
          viewBox="0 0 180 110"
          className="overflow-visible"
        >
          <defs>
            {/* Multicolour gauge radial track arc gradient */}
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" />       {/* Emerald-500 */}
              <stop offset="35%" stopColor="#6366f1" />      {/* Indigo-500 */}
              <stop offset="70%" stopColor="#f59e0b" />      {/* Amber-500 */}
              <stop offset="100%" stopColor="#f43f5e" />     {/* Rose-500 */}
            </linearGradient>
            
            {/* Hub glow filter */}
            <filter id="hubGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Semicircular background arc */}
          <path
            d="M 15 95 A 75 75 0 0 1 165 95"
            fill="none"
            stroke="none"
            id="track-path"
          />
          
          {/* Real track border */}
          <path
            d="M 20 95 A 70 70 0 0 1 160 95"
            fill="none"
            stroke="#e2e8f0"
            className="dark:stroke-slate-800/80"
            strokeWidth="10"
            strokeLinecap="round"
          />

          {/* Color filled track showing gradient range */}
          <path
            d="M 20 95 A 70 70 0 0 1 160 95"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray="220"
            /* Clamping trace percentage match length */
            strokeDashoffset={220 - (percentage / 100) * 220}
            className="transition-all duration-700 ease-out"
          />

          {/* Tick indices markings */}
          <g className="opacity-40 text-[8px] font-mono font-bold fill-slate-400 dark:fill-slate-600">
            {/* Min 9 Index */}
            <text x="14" y="110" textAnchor="middle">9</text>
            {/* Midway indices */}
            <text x="32" y="48" textAnchor="middle">18</text>
            <text x="90" y="16" textAnchor="middle">27</text>
            <text x="148" y="48" textAnchor="middle">36</text>
            {/* Max 45 Index */}
            <text x="166" y="110" textAnchor="middle">45</text>
          </g>

          {/* Central Rotating Needle */}
          <g
            transform={`translate(90, 95)`}
          >
            {/* Spinning Needle Pin with CSS transition animation */}
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-68"
              stroke="#4338ca"
              className="dark:stroke-indigo-400 transition-transform duration-700 ease-out"
              strokeWidth="3.5"
              strokeLinecap="round"
              style={{
                transform: `rotate(${angle}deg)`,
                transformOrigin: "center center",
              }}
            />
            
            {/* Needle inner center bullet cap */}
            <circle
              cx="0"
              cy="0"
              r="7"
              fill={riskStatus.indicatorColor}
              stroke="#ffffff"
              strokeWidth="2.5"
              className="dark:stroke-slate-950 transition-colors duration-500 shadow-sm"
              filter="url(#hubGlow)"
            />
          </g>
        </svg>

        {/* Floating live digital score centered */}
        <div className="-mt-3 flex flex-col items-center">
          <span className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight leading-none">
            {vixValue.toFixed(2)}
          </span>
          
          <div className="flex items-center space-x-1.5 mt-1">
            <span className={`text-[10px] font-bold font-mono px-1.5 py-0.2 rounded-sm ${
              changeIsNegative 
                ? "bg-emerald-500/10 text-emerald-500" 
                : "bg-rose-500/10 text-rose-500"
            }`}>
              {changeIsNegative ? "" : "+"}{vixChange.toFixed(2)} ({changeIsNegative ? "" : "+"}{vixChangePct.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>

      {/* Quality Context Indicator Label */}
      <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3.5 mt-2 flex flex-col space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Risk Environment:</span>
          <div className={`flex items-center space-x-1 font-extrabold uppercase text-[10px] tracking-wider px-2 py-0.5 rounded-full ${riskStatus.colorClass} ${riskStatus.bgClass}`}>
            {riskStatus.icon}
            <span className="font-mono">{riskStatus.label}</span>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 leading-normal italic text-center">
          "{riskStatus.desc}"
        </p>
      </div>

    </div>
  );
};
