import type { RiskConfig, TradeProposal, RiskDecision } from "./types";

export const DEFAULT_RISK: RiskConfig = {
  leverage: 1,
  marginMode: "ISOLATED",
  maxRiskPerTradePct: 0.5,
  maxDailyLossPct: 2,
  maxPositionsPerSymbol: 1,
  requireStopLoss: true
};

export function validateTrade(p: TradeProposal, c: RiskConfig = DEFAULT_RISK): RiskDecision {
  const reasons: string[] = [];
  const values = [p?.quantity, p?.entryPrice, p?.stopPrice, p?.accountEquity, p?.dailyPnl];
  const openSymbols = Array.isArray(p?.openSymbols) ? p.openSymbols : [];
  if (!p || typeof p !== "object") reasons.push("Trade proposal is required.");
  if (!p?.symbol || !/^[A-Z0-9]{3,20}$/.test(p.symbol)) reasons.push("Invalid symbol.");
  if (!["BUY", "SELL"].includes(p?.side)) reasons.push("Invalid side.");
  if (!values.every(v => typeof v === "number" && Number.isFinite(v)) ||
      p.quantity <= 0 || p.entryPrice <= 0 || p.stopPrice <= 0 || p.accountEquity <= 0) {
    reasons.push("Quantity, prices, equity, and daily PnL must be finite; quantity, prices, and equity must be positive.");
  }
  if (p?.side === "BUY" && p.stopPrice >= p.entryPrice) reasons.push("BUY stop-loss must be below entry.");
  if (p?.side === "SELL" && p.stopPrice <= p.entryPrice) reasons.push("SELL stop-loss must be above entry.");
  if (p?.symbol && openSymbols.includes(p.symbol)) reasons.push("A position already exists for this symbol.");

  const estimatedLoss = Number.isFinite(p?.quantity) && Number.isFinite(p?.entryPrice) && Number.isFinite(p?.stopPrice)
    ? Math.abs(p.entryPrice - p.stopPrice) * p.quantity : 0;
  const riskLimit = Number.isFinite(p?.accountEquity) && p.accountEquity > 0
    ? p.accountEquity * (c.maxRiskPerTradePct / 100) : 0;
  const dailyLossLimit = Number.isFinite(p?.accountEquity) && p.accountEquity > 0
    ? p.accountEquity * (c.maxDailyLossPct / 100) : 0;
  if (estimatedLoss > riskLimit) reasons.push("Proposed stop-loss risk exceeds the per-trade risk limit.");
  if (Number.isFinite(p?.dailyPnl) && p.dailyPnl <= -dailyLossLimit) reasons.push("Daily loss limit reached; SAFE MODE required.");
  return { allowed: reasons.length === 0, reasons, estimatedLoss, riskLimit };
}
