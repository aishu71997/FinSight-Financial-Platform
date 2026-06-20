/**
 * Types representing the data models for FinSight – Advanced Financial Analytics.
 */

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  avgVolume: number;
  marketCap: number;
  peRatio: number;
  dividendYield: number;
  beta: number;
  week52High: number;
  week52Low: number;
  sector: string;
}

export interface StockHistoryPoint {
  date: string;
  close: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  ma50: number;
  ma200: number;
  rsi: number;
  volatility: number;
}

export interface PortfolioAsset {
  symbol: string;
  name: string;
  shares: number;
  avgBuyPrice: number;
  currentPrice: number;
  currentValue: number;
  costBasis: number;
  totalReturn: number;
  totalReturnPercent: number;
}

export enum TransactionType {
  BUY = "BUY",
  SELL = "SELL"
}

export interface Transaction {
  id: string;
  symbol: string;
  type: TransactionType;
  shares: number;
  price: number;
  totalAmount: number;
  timestamp: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  source: string;
  date: string;
  category: "Markets" | "Technology" | "Crypto" | "Policy" | "Earnings";
  sentiment: "Bullish" | "Bearish" | "Neutral";
  readTime: string;
  trending: boolean;
  bookmarked?: boolean;
}

export interface MarketOverviewData {
  indices: {
    SPX: { value: number; change: number; changePercent: number };
    IXIC: { value: number; change: number; changePercent: number };
    DJI: { value: number; change: number; changePercent: number };
    VIX: { value: number; change: number; changePercent: number };
  };
  fearAndGreed: {
    score: number;
    rating: string;
  };
  topGainers: StockQuote[];
  topLosers: StockQuote[];
}

export interface PriceAlert {
  id: string;
  symbol: string;
  targetPrice: number;
  condition: "ABOVE" | "BELOW";
  triggered: boolean;
  createdAt: string;
  triggeredAt?: string;
}

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  type: "success" | "warning" | "info" | "alert";
  timestamp: string;
}

export interface PortfolioHistoryPoint {
  timestamp: string;
  value: number;
  balance: number;
  assetsValue: number;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  balance: number;
  createdAt: string;
}

export interface PortfolioSnapshot {
  id: string;
  name: string;
  profileId: string;
  assets: PortfolioAsset[];
  balance: number;
  totalValue: number;
  timestamp: string;
  note?: string;
}


