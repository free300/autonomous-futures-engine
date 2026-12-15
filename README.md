# Autonomous Futures Engine (AFE)

A free-first, demo-first autonomous futures trading platform.

## Initial architecture

- Binance USDⓈ-M Futures is the first exchange adapter.
- Bitget USDT-M Futures is planned as the second adapter.
- Exchange-independent strategy, risk, execution, and evaluation layers.
- Cloudflare Workers deployment target.

## Safety defaults

- Demo/paper operation first; live trading remains locked until validation is complete.
- 1x leverage by default and isolated margin.
- One open position per pair.
- Mandatory stop-loss and daily-loss cutoff.
- Enter SAFE MODE on API disconnect or uncertain order state; never blindly retry an order.
- API credentials must be stored as server-side secrets, never in browser code or Git.
- AI evaluation cannot modify risk settings or unlock live trading.

## Project status

This repository is being initialized. Exchange execution, risk controls, backtesting, persistent state, and deployment must be implemented and tested before any live trading is enabled.
