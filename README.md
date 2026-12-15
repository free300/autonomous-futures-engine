# Autonomous Futures Engine (AFE)

AFE is a free-first, demo-first futures trading platform. The first exchange connector is Binance USDⓈ-M Demo; Bitget USDT-M Futures is planned as connector two. The application targets Cloudflare Workers + D1 and is designed for mobile-friendly operation.

## Current implementation

- Worker API and static dashboard.
- Public Binance Demo market candles.
- Signed, read-only Binance Demo account endpoint.
- Token-protected risk configuration and trade-proposal validation.
- D1 audit-event migration.
- No order submission endpoint and no live-trading capability.

## Safety defaults

- Demo-only mode; live trading is not implemented.
- 1x leverage, isolated margin policy.
- One position per symbol.
- Mandatory stop-loss validation.
- Maximum planned loss per trade: 0.5% of equity.
- Daily loss cutoff: 2% of equity.
- Private routes require an AFE access token.
- Exchange keys belong in Cloudflare Worker Secrets, never browser code or Git.
- No automatic retry of uncertain orders; order execution is not enabled in this phase.

## Cloudflare setup

1. Create a Cloudflare D1 database named `afe-db`.
2. Replace `REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID` in `wrangler.toml` with its database ID.
3. Apply migrations with `npx wrangler d1 migrations apply afe-db --remote`.
4. Set Worker secrets: `AFE_ACCESS_TOKEN`, `BINANCE_DEMO_API_KEY`, and `BINANCE_DEMO_API_SECRET`. Use a strong random AFE token. Binance keys must be created for Demo Trading only.
5. Install dependencies, run `npm run typecheck`, then deploy with `npm run deploy`.

## API

- `GET /api/health` — public health and mode.
- `GET /api/market/klines?symbol=BTCUSDT&interval=15m` — public demo market candles.
- `GET /api/risk/config` — protected default risk policy.
- `POST /api/risk/validate` — protected trade proposal check; never places an order.
- `GET /api/account` — protected read-only Binance Demo account query.

Private routes require `Authorization: Bearer <AFE_ACCESS_TOKEN>`.

## Validation proposal example

```json
{
  "symbol": "BTCUSDT",
  "side": "BUY",
  "quantity": 0.001,
  "entryPrice": 60000,
  "stopPrice": 59700,
  "accountEquity": 1000,
  "dailyPnl": 0,
  "openSymbols": []
}
```

The validator calculates estimated stop-loss exposure as `abs(entryPrice - stopPrice) * quantity`. It is a pre-trade guard, not an exchange order and not a guarantee of fill price or realized loss.

## Not ready for live use

Backtesting, strategy evaluation, exchange order lifecycle, protective stop placement, position reconciliation, robust SAFE MODE recovery, Bitget, and deployment verification remain unfinished. Do not connect a live-trading key or enable real trading.
