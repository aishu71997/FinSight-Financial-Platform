import React, { useState } from "react";
import { useFinSight } from "../context/FinSightContext";
import { 
  TrendingUp, 
  TrendingDown, 
  Sun, 
  Moon, 
  RefreshCw, 
  BarChart2, 
  ShieldAlert,
  Users,
  UserPlus,
  Trash2,
  Globe
} from "lucide-react";

export const Header: React.FC = () => {
  const { 
    marketOverview, 
    portfolioValue, 
    balance, 
    theme, 
    toggleTheme, 
    refreshAllData, 
    loadingStocks,
    errorMassage,
    profiles,
    activeProfileId,
    setActiveProfileId,
    createProfile,
    deleteProfile,
    useRealMarketApi,
    setUseRealMarketApi,
    addToast
  } = useFinSight();

  const [showAccountsDropdown, setShowAccountsDropdown] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newStartingBalance, setNewStartingBalance] = useState("100000");

  const currentProf = profiles.find(p => p.id === activeProfileId) || profiles[0];

  const formattedBalance = balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formattedNetWorth = portfolioValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <header className="border-b bg-white dark:bg-[#0c0d12] border-slate-200 dark:border-slate-800 transition-colors duration-200 sticky top-0 z-50">
      {/* Index Ticker Ribbon */}
      <div className="bg-slate-50 dark:bg-[#12141c] border-b border-slate-100 dark:border-slate-800/60 py-1.5 px-4 overflow-x-auto select-none dynamic-scrollbar">
        <div className="flex items-center space-x-6 min-w-max text-xs font-mono">
          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Indexes:</span>
          {marketOverview ? (
            Object.entries(marketOverview.indices).map(([key, idx]: any) => {
              const isUp = idx.change >= 0;
              return (
                <div key={key} className="flex items-center space-x-1.5 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200/50 dark:border-slate-800">
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">{key}</span>
                  <span className="dark:text-white font-medium">{idx.value.toLocaleString()}</span>
                  <span className={`flex items-center space-x-0.5 font-bold ${isUp ? "text-emerald-500" : "text-rose-500"}`}>
                    {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    <span>{isUp ? "+" : ""}{idx.changePercent}%</span>
                  </span>
                </div>
              );
            })
          ) : (
            <div className="flex space-x-4 animate-pulse">
              <div className="h-4 w-24 bg-slate-200 dark:bg-slate-850 rounded"></div>
              <div className="h-4 w-24 bg-slate-200 dark:bg-slate-850 rounded"></div>
              <div className="h-4 w-24 bg-slate-200 dark:bg-slate-850 rounded"></div>
            </div>
          )}
        </div>
      </div>

      {/* Main Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Brand Logo and Title */}
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 dark:bg-indigo-500 p-2 rounded-lg text-white shadow-indigo-500/25 shadow-md">
            <BarChart2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white flex items-center space-x-1">
              <span>FINSIGHT</span>
              <span className="text-indigo-600 dark:text-indigo-400 text-xs px-1.5 py-0.2 ml-1 rounded font-mono bg-indigo-50 dark:bg-indigo-950 font-normal">PRO</span>
            </h1>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none mt-0.5">Advanced Terminal</p>
          </div>
        </div>

        {/* Dynamic Warning Alert banner */}
        {errorMassage && (
          <div className="hidden lg:flex items-center space-x-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/50 dark:border-amber-900/35 px-3 py-1 rounded text-xs text-amber-700 dark:text-amber-400 font-medium">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span className="truncate max-w-sm">{errorMassage}</span>
          </div>
        )}

        {/* Global Account Info & UI actions */}
        <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
          
          {/* User Account Profiles Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setShowAccountsDropdown(!showAccountsDropdown);
                setShowCreateModal(false);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-905 bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center space-x-2 text-xs font-semibold cursor-pointer select-none"
              title="Active User Account"
            >
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              <span className="max-w-[120px] truncate">{currentProf?.username}</span>
              <span className="text-[9px] text-slate-400">▼</span>
            </button>

            {showAccountsDropdown && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-[#12141d] border border-slate-200 dark:border-slate-805 border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 p-4 animate-in fade-in duration-150">
                <div className="flex items-center justify-between border-b border-slate-105 border-b border-slate-200/50 dark:border-slate-800 pb-2 mb-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider font-sans">User Accounts & Profiles</span>
                  <span className="text-[10px] px-1.5 py-0.5 font-mono rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-semibold">{profiles.length} Active</span>
                </div>

                {/* Profiles List */}
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {profiles.map((p) => {
                    const isActive = p.id === activeProfileId;
                    return (
                      <div
                        key={p.id}
                        className={`group p-2 rounded-lg border flex items-center justify-between text-left transition-all ${
                          isActive
                            ? "border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/20"
                            : "border-slate-100 dark:border-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-900"
                        }`}
                      >
                        <button
                          onClick={() => {
                            setActiveProfileId(p.id);
                            setShowAccountsDropdown(false);
                          }}
                          className="flex-1 text-left min-w-0 pr-2 cursor-pointer"
                        >
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{p.username}</p>
                          <p className="text-[10px] font-mono text-slate-400 truncate">{p.email}</p>
                          <p className="text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-350 mt-0.5">
                            Bal: ${p.balance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                          </p>
                        </button>

                        {profiles.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Are you sure you want to delete profile "${p.username}"?`)) {
                                deleteProfile(p.id);
                              }
                            }}
                            className="p-1 rounded text-slate-450 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 focus:opacity-100 transition duration-150 cursor-pointer"
                            title="Delete Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-slate-200/50 dark:border-slate-800 mt-3 pt-3 space-y-2.5">
                  {/* Create Account Toggle */}
                  {!showCreateModal ? (
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="w-full py-1.5 px-3 rounded-lg border border-slate-205 border-slate-200/60 dark:border-slate-800 text-slate-750 dark:text-slate-350 hover:text-indigo-500 hover:border-indigo-500/40 bg-slate-50 dark:bg-slate-900 transition flex items-center justify-center space-x-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Create New Account</span>
                    </button>
                  ) : (
                    <div className="space-y-2 p-2 bg-slate-50 dark:bg-slate-900/60 rounded-lg animate-in slide-in-from-top-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">NEW USER ACCOUNT</span>
                        <button
                          onClick={() => setShowCreateModal(false)}
                          className="text-[10px] text-slate-400 hover:text-slate-600"
                        >
                          ✕
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Account Username"
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full text-xs p-1.5 rounded border border-slate-205 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-white"
                      />
                      <input
                        type="email"
                        placeholder="Client Email (optional)"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="w-full text-xs p-1.5 rounded border border-slate-205 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-805 dark:text-white"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          placeholder="Deposit Bal"
                          value={newStartingBalance}
                          onChange={(e) => setNewStartingBalance(e.target.value)}
                          className="text-xs p-1.5 rounded border border-slate-205 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-white font-mono"
                        />
                        <button
                          onClick={() => {
                            if (!newUsername.trim()) return;
                            createProfile(newUsername, newEmail, parseFloat(newStartingBalance) || 100000);
                            setNewUsername("");
                            setNewEmail("");
                            setNewStartingBalance("100000");
                            setShowCreateModal(false);
                            setShowAccountsDropdown(false);
                          }}
                          className="py-1.5 bg-indigo-650 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded text-xs transition cursor-pointer"
                        >
                          Submit
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Real-Market REST API simulation Toggle Switch */}
                  <div className="flex items-center justify-between border-t border-slate-200/50 dark:border-slate-800 pt-2.5">
                    <div className="flex items-center space-x-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-450 uppercase font-sans">Live market APIs</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useRealMarketApi}
                        onChange={(e) => {
                          setUseRealMarketApi(e.target.checked);
                          addToast(
                            e.target.checked ? "Real Market API Enabled" : "Simulated Local Feed Active",
                            e.target.checked 
                              ? "Now resolving quotes via public Open Market REST parameters proxy." 
                              : "Returned to high-performance local simulation seed engine.",
                            "info"
                          );
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-7 h-4 bg-slate-300 dark:bg-slate-850 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all dark:after:bg-slate-950 peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Account Snapshot */}
          <div className="flex items-center space-x-4 border-l border-slate-200 dark:border-slate-800 pl-4 font-mono text-right">
            <div>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">NET ASSETS</p>
              <p className="text-sm font-semibold text-slate-800 dark:text-indigo-300">${formattedNetWorth}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">CASH SIM</p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">${formattedBalance}</p>
            </div>
          </div>

          {/* Quick Refresh, Theme & Settings */}
          <div className="flex items-center space-x-2 border-l border-slate-200 dark:border-slate-855 border-slate-200 dark:border-slate-800 pl-4">
            <button
              onClick={refreshAllData}
              disabled={loadingStocks}
              className="p-2 rounded-lg border text-slate-500 border-slate-202 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-50 transition-all flex items-center justify-center cursor-pointer"
              title="Refresh Feeds"
            >
              <RefreshCw className={`w-4.5 h-4.5 ${loadingStocks ? "animate-spin text-indigo-500" : ""}`} />
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border text-slate-500 border-slate-202 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 transition-all flex items-center justify-center cursor-pointer"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? <Sun className="w-4.5 h-4.5 text-amber-400" /> : <Moon className="w-4.5 h-4.5 text-slate-700" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
