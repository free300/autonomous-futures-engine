export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  AFE_ACCESS_TOKEN?: string;
  BINANCE_DEMO_API_KEY?: string;
  BINANCE_DEMO_API_SECRET?: string;
  AFE_MODE?: string;
}

export interface RiskConfig {
  leverage: 1;
  marginMode: "ISOLATED";
  maxRiskPerTradePct: number;
  maxDailyLossPct: number;
  maxPositionsPerSymbol: 1;
  requireStopLoss: true;
}

export interface TradeProposal {
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  entryPrice: number;
  stopPrice: number;
  accountEquity: number;
  dailyPnl: number;
  openSymbols: string[];
}

export interface RiskDecision {
  allowed: boolean;
  reasons: string[];
  estimatedLoss: number;
  riskLimit: number;
}
