import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { 
  StockQuote, 
  StockHistoryPoint, 
  PortfolioAsset, 
  Transaction, 
  TransactionType, 
  NewsArticle, 
  MarketOverviewData,
  PriceAlert,
  ToastNotification,
  PortfolioHistoryPoint,
  UserProfile,
  PortfolioSnapshot
} from "../types";

interface FinSightContextType {
  stocks: StockQuote[];
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  selectedRange: string;
  setSelectedRange: (range: string) => void;
  historyData: StockHistoryPoint[];
  marketOverview: MarketOverviewData | null;
  portfolio: PortfolioAsset[];
  balance: number;
  portfolioValue: number;
  totalAssetsWorth: number;
  totalPAndL: number;
  totalPAndLPercent: number;
  transactions: Transaction[];
  news: NewsArticle[];
  loadingStocks: boolean;
  loadingHistory: boolean;
  loadingNews: boolean;
  errorMassage: string | null;
  buyStock: (symbol: string, shares: number) => { success: boolean; message: string };
  sellStock: (symbol: string, shares: number) => { success: boolean; message: string };
  bookmarkArticle: (id: string) => void;
  refreshAllData: () => Promise<void>;
  theme: "dark" | "light";
  toggleTheme: () => void;
  getAIAnalysis: (prompt: string) => Promise<string>;
  // Price Alerts & Toasts
  alerts: PriceAlert[];
  addAlert: (symbol: string, targetPrice: number, condition: "ABOVE" | "BELOW") => void;
  removeAlert: (id: string) => void;
  clearTriggeredAlerts: () => void;
  toasts: ToastNotification[];
  addToast: (title: string, message: string, type: "success" | "warning" | "info" | "alert") => void;
  removeToast: (id: string) => void;
  // Portfolio History
  portfolioHistory: PortfolioHistoryPoint[];
  resetPortfolioHistory: () => void;
  // User Accounts & Profiles (Version 3)
  profiles: UserProfile[];
  activeProfileId: string;
  setActiveProfileId: (id: string) => void;
  createProfile: (username: string, email: string, initialBalance: number) => void;
  deleteProfile: (id: string) => void;
  // Saved Portfolios (Version 3 Snapshots)
  snapshots: PortfolioSnapshot[];
  savePortfolioSnapshot: (name: string, note?: string) => void;
  deletePortfolioSnapshot: (id: string) => void;
  loadPortfolioSnapshot: (id: string) => void;
  // Real Market API config (Version 3)
  useRealMarketApi: boolean;
  setUseRealMarketApi: (val: boolean) => void;
  // Watchlist (Sidebar)
  watchlist: string[];
  toggleWatchlist: (symbol: string) => void;
}

const FinSightContext = createContext<FinSightContextType | undefined>(undefined);

export const useFinSight = () => {
  const context = useContext(FinSightContext);
  if (!context) {
    throw new Error("useFinSight must be used within a FinSightProvider");
  }
  return context;
};

export const FinSightProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme state: default to dark (Bloomberg/TradingView style is gorgeous in dark!)
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("finsight-theme");
    return (saved as "dark" | "light") || "dark";
  });

  // Selected Stock & Range State
  const [selectedSymbol, setSelectedSymbol] = useState("AAPL");
  const [selectedRange, setSelectedRange] = useState("1M");

  // Live Market State
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [marketOverview, setMarketOverview] = useState<MarketOverviewData | null>(null);
  const [historyData, setHistoryData] = useState<StockHistoryPoint[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);

  // Simulation Trading State
  const [profiles, setProfiles] = useState<UserProfile[]>(() => {
    const saved = localStorage.getItem("finsight-profiles");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse profiles", e);
      }
    }
    return [
      { id: "prof-main", username: "Main Quantum Growth", email: "growth@finsight.ai", balance: 100000.00, createdAt: new Date().toISOString() },
      { id: "prof-def", username: "Defensive Value Buffer", email: "hedge@finsight.ai", balance: 250000.00, createdAt: new Date().toISOString() },
      { id: "prof-crypto", username: "High-Beta Speculative", email: "crypto@finsight.ai", balance: 50000.00, createdAt: new Date().toISOString() }
    ];
  });

  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    return localStorage.getItem("finsight-active-profile-id") || "prof-main";
  });

  const prevProfileIdRef = useRef<string>(activeProfileId);

  const [balance, setBalance] = useState<number>(() => {
    const activeId = localStorage.getItem("finsight-active-profile-id") || "prof-main";
    const saved = localStorage.getItem(`finsight-balance-${activeId}`);
    if (saved) return parseFloat(saved);
    const savedProfilesStr = localStorage.getItem("finsight-profiles");
    const profilesList = savedProfilesStr ? JSON.parse(savedProfilesStr) : [
      { id: "prof-main", balance: 100000.00 },
      { id: "prof-def", balance: 250000.00 },
      { id: "prof-crypto", balance: 50000.00 }
    ];
    return profilesList.find((p: any) => p.id === activeId)?.balance ?? 100000.00;
  });
  
  const [portfolio, setPortfolio] = useState<PortfolioAsset[]>(() => {
    const activeId = localStorage.getItem("finsight-active-profile-id") || "prof-main";
    const saved = localStorage.getItem(`finsight-portfolio-${activeId}`);
    return saved ? JSON.parse(saved) : [];
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const activeId = localStorage.getItem("finsight-active-profile-id") || "prof-main";
    const saved = localStorage.getItem(`finsight-transactions-${activeId}`);
    return saved ? JSON.parse(saved) : [];
  });

  // Price Threshold Alerts & Toast Notification States
  const [alerts, setAlerts] = useState<PriceAlert[]>(() => {
    const saved = localStorage.getItem("finsight-alerts");
    return saved ? JSON.parse(saved) : [];
  });

  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Portfolio History State
  const [portfolioHistory, setPortfolioHistory] = useState<PortfolioHistoryPoint[]>(() => {
    const activeId = localStorage.getItem("finsight-active-profile-id") || "prof-main";
    const saved = localStorage.getItem(`finsight-portfolio-history-${activeId}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse portfolio history", e);
      }
    }
    return [];
  });

  // Portfolio Snapshots State (Saved portfolios)
  const [snapshots, setSnapshots] = useState<PortfolioSnapshot[]>(() => {
    const saved = localStorage.getItem("finsight-snapshots");
    return saved ? JSON.parse(saved) : [];
  });

  // Real Market API state
  const [useRealMarketApi, setUseRealMarketApi] = useState<boolean>(() => {
    return localStorage.getItem("finsight-use-real-market") === "true";
  });

  // Watchlist State (Version 3)
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    const saved = localStorage.getItem("finsight-watchlist");
    return saved ? JSON.parse(saved) : ["AAPL", "NVDA", "TSLA", "MSFT", "GOOGL"];
  });

  const toggleWatchlist = useCallback((symbol: string) => {
    setWatchlist(prev => {
      const next = prev.includes(symbol)
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol];
      localStorage.setItem("finsight-watchlist", JSON.stringify(next));
      return next;
    });
  }, []);

  const resetPortfolioHistory = useCallback(() => {
    localStorage.removeItem(`finsight-portfolio-history-${activeProfileId}`);
    setPortfolioHistory([]);
  }, [activeProfileId]);

  // Synchronizers and profile switches (Version 3 Account Management)
  useEffect(() => {
    const prevId = prevProfileIdRef.current;
    if (prevId && prevId !== activeProfileId) {
      // Save current states of previous profile in background localstorage namespaces
      localStorage.setItem(`finsight-balance-${prevId}`, balance.toString());
      localStorage.setItem(`finsight-portfolio-${prevId}`, JSON.stringify(portfolio));
      localStorage.setItem(`finsight-transactions-${prevId}`, JSON.stringify(transactions));
      localStorage.setItem(`finsight-portfolio-history-${prevId}`, JSON.stringify(portfolioHistory));

      // Make sure the profile record itself records correct balance value
      setProfiles(prev => {
        const idx = prev.findIndex(p => p.id === prevId);
        if (idx !== -1 && prev[idx].balance !== balance) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], balance };
          localStorage.setItem("finsight-profiles", JSON.stringify(updated));
          return updated;
        }
        return prev;
      });
    }

    // Load states of incoming active profile
    const savedBal = localStorage.getItem(`finsight-balance-${activeProfileId}`);
    const activeProf = profiles.find(p => p.id === activeProfileId);
    const defaultBal = activeProf?.balance ?? 100000.00;
    const newBalance = savedBal ? parseFloat(savedBal) : defaultBal;

    const savedPort = localStorage.getItem(`finsight-portfolio-${activeProfileId}`);
    const newPortfolio = savedPort ? JSON.parse(savedPort) : [];

    const savedTx = localStorage.getItem(`finsight-transactions-${activeProfileId}`);
    const newTx = savedTx ? JSON.parse(savedTx) : [];

    const savedHistory = localStorage.getItem(`finsight-portfolio-history-${activeProfileId}`);
    const newHistory = savedHistory ? JSON.parse(savedHistory) : [];

    setBalance(newBalance);
    setPortfolio(newPortfolio);
    setTransactions(newTx);
    setPortfolioHistory(newHistory);

    prevProfileIdRef.current = activeProfileId;
    localStorage.setItem("finsight-active-profile-id", activeProfileId);
  }, [activeProfileId]);

  // Continuous auto-saving React states to current active profile's localstorage spaces
  useEffect(() => {
    localStorage.setItem(`finsight-balance-${activeProfileId}`, balance.toString());
    setProfiles(prev => {
      const idx = prev.findIndex(p => p.id === activeProfileId);
      if (idx !== -1 && prev[idx].balance !== balance) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], balance };
        localStorage.setItem("finsight-profiles", JSON.stringify(updated));
        return updated;
      }
      return prev;
    });
  }, [balance, activeProfileId]);

  useEffect(() => {
    localStorage.setItem(`finsight-portfolio-${activeProfileId}`, JSON.stringify(portfolio));
  }, [portfolio, activeProfileId]);

  useEffect(() => {
    localStorage.setItem(`finsight-transactions-${activeProfileId}`, JSON.stringify(transactions));
  }, [transactions, activeProfileId]);

  useEffect(() => {
    localStorage.setItem(`finsight-portfolio-history-${activeProfileId}`, JSON.stringify(portfolioHistory));
  }, [portfolioHistory, activeProfileId]);

  useEffect(() => {
    localStorage.setItem("finsight-profiles", JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem("finsight-snapshots", JSON.stringify(snapshots));
  }, [snapshots]);

  useEffect(() => {
    localStorage.setItem("finsight-use-real-market", useRealMarketApi.toString());
  }, [useRealMarketApi]);

  // Profiles and user accounts creation and deletion handlers
  const createProfile = (username: string, email: string, initialBalance: number) => {
    if (!username.trim()) return;
    const newProfile: UserProfile = {
      id: `prof-${Date.now()}`,
      username: username.trim(),
      email: email.trim() || `${username.toLowerCase().replace(/\s+/g, "-")}@finsight.ai`,
      balance: initialBalance > 10 ? initialBalance : 100000.00,
      createdAt: new Date().toISOString()
    };
    
    // Save current active profile states first before changing profile
    localStorage.setItem(`finsight-balance-${activeProfileId}`, balance.toString());
    localStorage.setItem(`finsight-portfolio-${activeProfileId}`, JSON.stringify(portfolio));
    localStorage.setItem(`finsight-transactions-${activeProfileId}`, JSON.stringify(transactions));
    localStorage.setItem(`finsight-portfolio-history-${activeProfileId}`, JSON.stringify(portfolioHistory));

    setProfiles(prev => [...prev, newProfile]);
    setActiveProfileId(newProfile.id);
    addToast("Account Initialized", `Welcome back! Switched to user profile: ${newProfile.username}`, "success");
  };

  const deleteProfile = (id: string) => {
    if (profiles.length <= 1) {
      addToast("Action Blocked", "At least one active user account profile is required.", "warning");
      return;
    }
    
    const targetIdx = profiles.findIndex(p => p.id === id);
    if (targetIdx === -1) return;

    const remaining = profiles.filter(p => p.id !== id);
    setProfiles(remaining);

    // Wipe out the records from localstorage for deleted profile
    localStorage.removeItem(`finsight-balance-${id}`);
    localStorage.removeItem(`finsight-portfolio-${id}`);
    localStorage.removeItem(`finsight-transactions-${id}`);
    localStorage.removeItem(`finsight-portfolio-history-${id}`);

    if (activeProfileId === id) {
      // Switch active profile
      setActiveProfileId(remaining[0].id);
    }
    
    addToast("Account Deleted", "Successfully purges designated sandbox portfolio history.", "info");
  };

  // Portfolio snapshots control methods
  const savePortfolioSnapshot = (name: string, note?: string) => {
    if (!name.trim()) return;
    
    const totalAssetsWorth = portfolio.reduce((sum, item) => sum + (item.shares * item.currentPrice), 0);
    const totalValue = parseFloat((balance + totalAssetsWorth).toFixed(2));
    
    const newSnapshot: PortfolioSnapshot = {
      id: `snap-${Date.now()}`,
      name: name.trim(),
      profileId: activeProfileId,
      assets: JSON.parse(JSON.stringify(portfolio)),
      balance,
      totalValue,
      timestamp: new Date().toISOString(),
      note: note?.trim() || "Simulation Snapshot checkpoint"
    };

    setSnapshots(prev => [newSnapshot, ...prev]);
    addToast("Holdings Saved", `Successfully recorded saved portfolio snapshot "${name.trim()}".`, "success");
  };

  const deletePortfolioSnapshot = (id: string) => {
    setSnapshots(prev => prev.filter(s => s.id !== id));
    addToast("Snapshot Cleared", "The selected saved portfolio checkpoint has been deleted.", "info");
  };

  const loadPortfolioSnapshot = (id: string) => {
    const snap = snapshots.find(s => s.id === id);
    if (!snap) return;

    setBalance(snap.balance);
    setPortfolio(JSON.parse(JSON.stringify(snap.assets)));
    
    const tx: Transaction = {
      id: `tx-rest-${Date.now()}`,
      symbol: "SNAPSHOT-RESTORE",
      type: TransactionType.BUY,
      shares: 0,
      price: 0,
      totalAmount: snap.totalValue,
      timestamp: new Date().toISOString()
    };
    setTransactions(prev => [tx, ...prev]);
    addToast("Snapshot Loaded", `Successfully restored assets matching snapshot: "${snap.name}"`, "success");
  };

  // Add a Toast Notification with auto-dismiss duration
  const addToast = useCallback((title: string, message: string, type: "success" | "warning" | "info" | "alert") => {
    const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newToast: ToastNotification = {
      id,
      title,
      message,
      type,
      timestamp: new Date().toISOString()
    };
    setToasts((prev) => [newToast, ...prev]);

    // Automatically clear toast notification after 6 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter(t => t.id !== id));
    }, 6000);
  }, []);

  // Remove toast programmatically
  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter(t => t.id !== id));
  }, []);

  // Add custom price threshold alert
  const addAlert = useCallback((symbol: string, targetPrice: number, condition: "ABOVE" | "BELOW") => {
    const newAlert: PriceAlert = {
      id: `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      symbol: symbol.toUpperCase(),
      targetPrice,
      condition,
      triggered: false,
      createdAt: new Date().toISOString()
    };
    
    setAlerts((prev) => {
      const updated = [newAlert, ...prev];
      localStorage.setItem("finsight-alerts", JSON.stringify(updated));
      return updated;
    });

    addToast(
      "Price Alert Threshold Set",
      `Active alert established for ${symbol.toUpperCase()} when price moves ${condition === "ABOVE" ? "above" : "below"} $${targetPrice.toFixed(2)}.`,
      "success"
    );
  }, [addToast]);

  // Remove a manual price threshold alert
  const removeAlert = useCallback((id: string) => {
    setAlerts((prev) => {
      const updated = prev.filter(a => a.id !== id);
      localStorage.setItem("finsight-alerts", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Flush already triggered price alerts from logs
  const clearTriggeredAlerts = useCallback(() => {
    setAlerts((prev) => {
      const updated = prev.filter(a => !a.triggered);
      localStorage.setItem("finsight-alerts", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Check price threshold triggers on live stock price ticks
  useEffect(() => {
    if (stocks.length === 0) return;

    setAlerts((prevAlerts) => {
      if (prevAlerts.length === 0) return prevAlerts;

      let hasChanges = false;
      const updated = prevAlerts.map(alert => {
        if (alert.triggered) return alert;

        const live = stocks.find(s => s.symbol.toUpperCase() === alert.symbol.toUpperCase());
        if (!live) return alert;

        let shouldTrigger = false;
        if (alert.condition === "ABOVE" && live.price >= alert.targetPrice) {
          shouldTrigger = true;
        } else if (alert.condition === "BELOW" && live.price <= alert.targetPrice) {
          shouldTrigger = true;
        }

        if (shouldTrigger) {
          hasChanges = true;
          addToast(
            "🚨 Price Alert Triggered",
            `${alert.symbol} ticker met your threshold of $${alert.targetPrice.toFixed(2)}. Current price: $${live.price.toFixed(2)}.`,
            "alert"
          );
          return {
            ...alert,
            triggered: true,
            triggeredAt: new Date().toISOString()
          };
        }

        return alert;
      });

      if (hasChanges) {
        localStorage.setItem("finsight-alerts", JSON.stringify(updated));
        return updated;
      }
      return prevAlerts;
    });
  }, [stocks, addToast]);


  // Loading & Error states
  const [loadingStocks, setLoadingStocks] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingNews, setLoadingNews] = useState(true);
  const [errorMassage, setErrorMassage] = useState<string | null>(null);

  // Toggle Theme
  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("finsight-theme", newTheme);
  };

  // Sync classes to HTML tag for Tailwind
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Persist Portfolio details
  useEffect(() => {
    localStorage.setItem("finsight-balance", balance.toString());
    localStorage.setItem("finsight-portfolio", JSON.stringify(portfolio));
    localStorage.setItem("finsight-transactions", JSON.stringify(transactions));
  }, [balance, portfolio, transactions]);

  // Load Quotes and Overview
  const fetchMarketData = useCallback(async () => {
    try {
      const [stocksRes, overviewRes] = await Promise.all([
        fetch("/api/market/stocks"),
        fetch("/api/market/overview")
      ]);

      if (!stocksRes.ok || !overviewRes.ok) throw new Error("Connection failed");

      const stocksData = await stocksRes.json();
      const overviewData = await overviewRes.json();

      setStocks(stocksData);
      setMarketOverview(overviewData);
      setErrorMassage(null);
    } catch (err) {
      console.error("Error loading market data:", err);
      setErrorMassage("Unable to connection to live ticker feed. Using offline cached parameters.");
    } finally {
      setLoadingStocks(false);
    }
  }, []);

  // Sync portfolio current asset pricing from stock quotes state
  useEffect(() => {
    if (stocks.length > 0 && portfolio.length > 0) {
      let changed = false;
      const updatedPortfolio = portfolio.map(asset => {
        const liveStock = stocks.find(s => s.symbol === asset.symbol);
        if (liveStock && liveStock.price !== asset.currentPrice) {
          changed = true;
          const val = liveStock.price * asset.shares;
          const returnVal = val - asset.costBasis;
          const returnPercent = asset.costBasis > 0 ? (returnVal / asset.costBasis) * 100 : 0;
          return {
            ...asset,
            currentPrice: liveStock.price,
            currentValue: parseFloat(val.toFixed(2)),
            totalReturn: parseFloat(returnVal.toFixed(2)),
            totalReturnPercent: parseFloat(returnPercent.toFixed(2))
          };
        }
        return asset;
      });

      if (changed) {
        setPortfolio(updatedPortfolio);
      }
    }
  }, [stocks, portfolio]);

  // Fetch Historical series for active stock
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/market/history?symbol=${selectedSymbol}&range=${selectedRange}`);
      if (!res.ok) throw new Error("History fetch failed");
      const hData = await res.json();
      setHistoryData(hData);
    } catch (err) {
      console.error("Error fetching historical charts:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, [selectedSymbol, selectedRange]);

  // Load news feed
  const fetchNews = useCallback(async () => {
    setLoadingNews(true);
    try {
      const res = await fetch("/api/market/news");
      if (!res.ok) throw new Error("News fetch failed");
      const newsData: NewsArticle[] = await res.json();
      
      // Preserve local bookmark states from localStorage
      const bookmarkedIds: string[] = JSON.parse(localStorage.getItem("finsight-bookmark-ids") || "[]");
      const parsedNews = newsData.map(item => ({
        ...item,
        bookmarked: bookmarkedIds.includes(item.id)
      }));

      setNews(parsedNews);
    } catch (err) {
      console.error("Error loading news feed:", err);
    } finally {
      setLoadingNews(false);
    }
  }, []);

  // Periodic Polling for live stock updates
  useEffect(() => {
    fetchMarketData();
    const interval = setInterval(fetchMarketData, 6000);
    return () => clearInterval(interval);
  }, [fetchMarketData]);

  // Handle stock and range details change
  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Fetch news on mount
  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  // Dynamic portfolio analytics calculations
  const totalAssetsWorth = portfolio.reduce((acc, item) => acc + item.currentValue, 0);
  const portfolioValue = parseFloat((balance + totalAssetsWorth).toFixed(2));
  
  const totalCostBasis = portfolio.reduce((acc, item) => acc + item.costBasis, 0);
  const totalPAndL = parseFloat((totalAssetsWorth - totalCostBasis).toFixed(2));
  const totalPAndLPercent = totalCostBasis > 0 ? parseFloat(((totalPAndL / totalCostBasis) * 100).toFixed(2)) : 0.00;

  // Synchronize and update the simulated portfolio value timeline
  useEffect(() => {
    // 1. If history is empty, seed 30 days of standard relative fluctuation leading to the current value
    if (portfolioHistory.length === 0 && stocks.length > 0) {
      const seeded: PortfolioHistoryPoint[] = [];
      let currentVal = 100000; // Start at baseline balance
      
      for (let i = 29; i >= 1; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        // daily walk walk: -1.2% to +2.0%
        const pct = -0.012 + Math.random() * 0.032;
        currentVal = parseFloat((currentVal * (1 + pct)).toFixed(2));
        
        seeded.push({
          timestamp: d.toISOString(),
          value: currentVal,
          balance: parseFloat((currentVal * 0.55).toFixed(2)),
          assetsValue: parseFloat((currentVal * 0.45).toFixed(2))
        });
      }

      // Add the final active real-time anchor point
      seeded.push({
        timestamp: new Date().toISOString(),
        value: portfolioValue,
        balance: balance,
        assetsValue: totalAssetsWorth
      });

      setPortfolioHistory(seeded);
      localStorage.setItem("finsight-portfolio-history", JSON.stringify(seeded));
      return;
    }

    if (portfolioHistory.length === 0) return;

    // 2. Real-time logging of values
    const now = new Date();
    const lastPoint = portfolioHistory[portfolioHistory.length - 1];
    const timeDiffMs = now.getTime() - new Date(lastPoint.timestamp).getTime();
    const valueDiff = Math.abs(portfolioValue - lastPoint.value);

    // Limit logging to every 30s for minor shifts, or immediately (5s limit) on trades/significant shifts
    if (timeDiffMs >= 30000 || (valueDiff > 0.01 && timeDiffMs >= 5000)) {
      const updated = [
        ...portfolioHistory,
        {
          timestamp: now.toISOString(),
          value: portfolioValue,
          balance: balance,
          assetsValue: totalAssetsWorth
        }
      ].slice(-550); // Keep max 550 points to stay fast and avoid storage issues

      setPortfolioHistory(updated);
      localStorage.setItem("finsight-portfolio-history", JSON.stringify(updated));
    }
  }, [portfolioValue, balance, totalAssetsWorth, portfolioHistory, stocks.length]);

  // Order execution helper (BUY)
  const buyStock = (symbol: string, shares: number) => {
    if (shares <= 0 || isNaN(shares)) {
      return { success: false, message: "Order rejected. Share volume must be greater than zero." };
    }

    const targetStock = stocks.find(s => s.symbol === symbol);
    if (!targetStock) {
      return { success: false, message: `Ticker error. Sym '${symbol}' unavailable.` };
    }

    const tradeCost = targetStock.price * shares;
    if (balance < tradeCost) {
      return { 
        success: false, 
        message: `Order rejected. Insufficient balance. Buy requires $${tradeCost.toLocaleString("en-US", { minimumFractionDigits: 2 })}. Balance is $${balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}.` 
      };
    }

    // Process portfolio updates
    const existingAssetIdx = portfolio.findIndex(item => item.symbol === symbol);
    let updatedPortfolio = [...portfolio];

    if (existingAssetIdx >= 0) {
      const asset = portfolio[existingAssetIdx];
      const newShares = asset.shares + shares;
      const newCostBasis = asset.costBasis + tradeCost;
      const avgBuyPrice = parseFloat((newCostBasis / newShares).toFixed(2));
      const currentValue = parseFloat((newShares * targetStock.price).toFixed(2));
      const totalReturn = parseFloat((currentValue - newCostBasis).toFixed(2));
      const totalReturnPercent = parseFloat(((totalReturn / newCostBasis) * 100).toFixed(2));

      updatedPortfolio[existingAssetIdx] = {
        ...asset,
        shares: newShares,
        costBasis: parseFloat(newCostBasis.toFixed(2)),
        avgBuyPrice,
        currentValue,
        totalReturn,
        totalReturnPercent
      };
    } else {
      updatedPortfolio.push({
        symbol: targetStock.symbol,
        name: targetStock.name,
        shares,
        avgBuyPrice: targetStock.price,
        currentPrice: targetStock.price,
        costBasis: parseFloat(tradeCost.toFixed(2)),
        currentValue: parseFloat(tradeCost.toFixed(2)),
        totalReturn: 0,
        totalReturnPercent: 0
      });
    }

    // Complete values
    setPortfolio(updatedPortfolio);
    setBalance(prev => parseFloat((prev - tradeCost).toFixed(2)));

    // Create formal ticket log
    const tx: Transaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      symbol,
      type: TransactionType.BUY,
      shares,
      price: targetStock.price,
      totalAmount: parseFloat(tradeCost.toFixed(2)),
      timestamp: new Date().toISOString()
    };
    setTransactions(prev => [tx, ...prev]);

    return { success: true, message: `Dispatched trade. Successfully bought ${shares} shares of ${symbol} at $${targetStock.price}.` };
  };

  // Order execution helper (SELL)
  const sellStock = (symbol: string, shares: number) => {
    if (shares <= 0 || isNaN(shares)) {
      return { success: false, message: "Order rejected. Share volume must be greater than zero." };
    }

    const targetStock = stocks.find(s => s.symbol === symbol);
    if (!targetStock) {
      return { success: false, message: `Ticker error. Sym '${symbol}' unavailable.` };
    }

    const assetIdx = portfolio.findIndex(item => item.symbol === symbol);
    if (assetIdx < 0 || portfolio[assetIdx].shares < shares) {
      const held = assetIdx >= 0 ? portfolio[assetIdx].shares : 0;
      return { success: false, message: `Order rejected. Insufficient shares. Requested sell of ${shares} shares, but you only hold ${held} shares.` };
    }

    const asset = portfolio[assetIdx];
    const tradeValue = targetStock.price * shares;
    const costReduction = asset.avgBuyPrice * shares;

    let updatedPortfolio = [...portfolio];
    
    if (asset.shares === shares) {
      // Remove asset entirely
      updatedPortfolio = updatedPortfolio.filter(item => item.symbol !== symbol);
    } else {
      const newShares = asset.shares - shares;
      const newCostBasis = parseFloat((asset.costBasis - costReduction).toFixed(2));
      const currentValue = parseFloat((newShares * targetStock.price).toFixed(2));
      const totalReturn = parseFloat((currentValue - newCostBasis).toFixed(2));
      const totalReturnPercent = newCostBasis > 0 ? parseFloat(((totalReturn / newCostBasis) * 100).toFixed(2)) : 0;

      updatedPortfolio[assetIdx] = {
        ...asset,
        shares: newShares,
        costBasis: newCostBasis,
        currentValue,
        totalReturn,
        totalReturnPercent
      };
    }

    setPortfolio(updatedPortfolio);
    setBalance(prev => parseFloat((prev + tradeValue).toFixed(2)));

    // Create ticket log
    const tx: Transaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      symbol,
      type: TransactionType.SELL,
      shares,
      price: targetStock.price,
      totalAmount: parseFloat(tradeValue.toFixed(2)),
      timestamp: new Date().toISOString()
    };
    setTransactions(prev => [tx, ...prev]);

    return { success: true, message: `Dispatched trade. Successfully sold ${shares} shares of ${symbol} at $${targetStock.price}.` };
  };

  // Toggle bookmarked news article
  const bookmarkArticle = (id: string) => {
    const updatedNews = news.map(item => {
      if (item.id === id) {
        return { ...item, bookmarked: !item.bookmarked };
      }
      return item;
    });
    setNews(updatedNews);

    // Sync state identifiers
    const bookmarkedIds = updatedNews.filter(n => n.bookmarked).map(n => n.id);
    localStorage.setItem("finsight-bookmark-ids", JSON.stringify(bookmarkedIds));
  };

  // Quick manually refresh all feeds
  const refreshAllData = async () => {
    setLoadingStocks(true);
    setLoadingHistory(true);
    setLoadingNews(true);
    await Promise.all([fetchMarketData(), fetchHistory(), fetchNews()]);
  };

  // Call server-side GenAI for Bloomberg intelligence predictions
  const getAIAnalysis = async (prompt: string): Promise<string> => {
    try {
      const activeStock = stocks.find(s => s.symbol === selectedSymbol);
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          contextData: {
            activeStock,
            balance,
            activeHoldings: portfolio,
            marketIndexes: marketOverview?.indices
          }
        })
      });

      if (!res.ok) throw new Error("AI Agent model offline.");
      const parsed = await res.json();
      return parsed.text;
    } catch (err) {
      console.error("AI Analysis module error:", err);
      return "### ⏳ Connection Error\n\nFinSight AI Analyst terminal was unable to establish a secure handshake. Please verify your GEMINI_API_KEY environment configuration.";
    }
  };

  return (
    <FinSightContext.Provider value={{
      stocks,
      selectedSymbol,
      setSelectedSymbol,
      selectedRange,
      setSelectedRange,
      historyData,
      marketOverview,
      portfolio,
      balance,
      portfolioValue,
      totalAssetsWorth,
      totalPAndL,
      totalPAndLPercent,
      transactions,
      news,
      loadingStocks,
      loadingHistory,
      loadingNews,
      errorMassage,
      buyStock,
      sellStock,
      bookmarkArticle,
      refreshAllData,
      theme,
      toggleTheme,
      getAIAnalysis,
      alerts,
      addAlert,
      removeAlert,
      clearTriggeredAlerts,
      toasts,
      addToast,
      removeToast,
      portfolioHistory,
      resetPortfolioHistory,
      profiles,
      activeProfileId,
      setActiveProfileId,
      createProfile,
      deleteProfile,
      snapshots,
      savePortfolioSnapshot,
      deletePortfolioSnapshot,
      loadPortfolioSnapshot,
      useRealMarketApi,
      setUseRealMarketApi,
      watchlist,
      toggleWatchlist
    }}>
      {children}
    </FinSightContext.Provider>
  );
};
