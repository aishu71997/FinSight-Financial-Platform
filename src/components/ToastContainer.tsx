import React from "react";
import { useFinSight } from "../context/FinSightContext";
import { X, CheckCircle2, AlertCircle, Info, Bell, TrendingUp, TrendingDown } from "lucide-react";

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useFinSight();

  if (toasts.length === 0) return null;

  return (
    <div id="toast-overlay" className="fixed bottom-6 right-6 z-50 flex flex-col space-y-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        // Find best style matching type
        let bgStyle = "bg-white dark:bg-[#131722] border-slate-200 dark:border-slate-800";
        let iconColor = "text-indigo-500";
        let IconComponent = Info;

        if (toast.type === "success") {
          bgStyle = "bg-emerald-50/95 dark:bg-[#0c1c14]/95 border-emerald-200/50 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-150";
          iconColor = "text-emerald-500";
          IconComponent = CheckCircle2;
        } else if (toast.type === "alert") {
          bgStyle = "bg-amber-50/95 dark:bg-[#201509]/95 border-amber-200/50 dark:border-amber-80 * 20 text-amber-900 dark:text-amber-150";
          // fix a quick syntax issue in the raw class:
          bgStyle = "bg-amber-50/95 dark:bg-[#241a0e]/95 border-amber-300/40 dark:border-amber-700/30 text-amber-900 dark:text-amber-200";
          iconColor = "text-amber-500";
          IconComponent = Bell;
        } else if (toast.type === "warning") {
          bgStyle = "bg-rose-50/95 dark:bg-[#241212]/95 border-rose-200/50 dark:border-rose-800/40 text-rose-900 dark:text-rose-150";
          iconColor = "text-rose-500";
          IconComponent = AlertCircle;
        }

        return (
          <div
            key={toast.id}
            id={`toast-${toast.id}`}
            className={`shadow-xl rounded-xl p-4 border flex items-start space-x-3 transition-all duration-300 pointer-events-auto backdrop-blur-md relative transform hover:scale-[1.01]`}
          >
            <div className={`p-1.5 rounded-lg bg-white/60 dark:bg-black/20 ${iconColor} flex-shrink-0`}>
              <IconComponent className="w-5 h-5 animate-pulse" />
            </div>
            
            <div className="flex-1 min-w-0 pr-3">
              <h4 className="text-xs font-bold font-mono tracking-tight text-slate-900 dark:text-white flex items-center justify-between">
                <span>{toast.title}</span>
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                {toast.message}
              </p>
              <span className="text-[9px] text-slate-400 font-mono block mt-1.5">
                {new Date(toast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition p-0.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Dismiss Notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
