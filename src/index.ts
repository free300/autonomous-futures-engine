import { getDemoAccount, getKlines } from "./binance";
import { DEFAULT_RISK, validateTrade } from "./risk";
import type { Env, TradeProposal } from "./types";

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

function authorized(request: Request, env: Env): boolean {
  const token = env.AFE_ACCESS_TOKEN;
  return !!token && request.headers.get("Authorization") === `Bearer ${token}`;
}

async function audit(env: Env, event: string, detail: unknown): Promise<void> {
  try {
    await env.DB.prepare("INSERT INTO audit_events (event_type, detail_json, created_at) VALUES (?, ?, ?)")
      .bind(event, JSON.stringify(detail), new Date().toISOString()).run();
  } catch { /* audit storage failure must not change a risk decision */ }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (request.method === "OPTIONS") return new Response(null, { status: 204 });
      if (url.pathname === "/api/health") {
        return json({ ok: true, service: "AFE", mode: "DEMO_ONLY", liveTrading: false, timestamp: new Date().toISOString() });
      }
      if (url.pathname === "/api/market/klines" && request.method === "GET") {
        const symbol = (url.searchParams.get("symbol") || "BTCUSDT").toUpperCase();
        if (!/^[A-Z0-9]{3,20}$/.test(symbol)) return json({ error: "Invalid symbol" }, 400);
        const interval = url.searchParams.get("interval") || "15m";
        if (!["1m","5m","15m","1h","4h","1d"].includes(interval)) return json({ error: "Invalid interval" }, 400);
        const upstream = await getKlines(symbol, interval, Number(url.searchParams.get("limit") || 100));
        return new Response(upstream.body, { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=15" } });
      }
      if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
      if (!authorized(request, env)) return json({ error: "Unauthorized" }, 401);

      if (url.pathname === "/api/risk/config" && request.method === "GET") {
        return json({ mode: "DEMO_ONLY", liveTrading: false, config: DEFAULT_RISK });
      }
      if (url.pathname === "/api/risk/validate" && request.method === "POST") {
        let proposal: TradeProposal;
        try { proposal = await request.json() as TradeProposal; } catch { return json({ error: "Invalid JSON" }, 400); }
        const decision = validateTrade(proposal);
        await audit(env, "RISK_VALIDATION", { proposal, decision });
        return json({ mode: "DEMO_ONLY", orderSubmitted: false, decision }, decision.allowed ? 200 : 422);
      }
      if (url.pathname === "/api/account" && request.method === "GET") {
        if (!env.BINANCE_DEMO_API_KEY || !env.BINANCE_DEMO_API_SECRET) return json({ error: "Binance Demo API secrets are not configured." }, 503);
        const upstream = await getDemoAccount(env.BINANCE_DEMO_API_KEY, env.BINANCE_DEMO_API_SECRET);
        const body = await upstream.text();
        await audit(env, "BINANCE_DEMO_ACCOUNT_READ", { status: upstream.status });
        return new Response(body, { status: upstream.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      return json({ error: "Not found" }, 404);
    } catch {
      return json({ error: "AFE internal error. Check Worker logs; no order was submitted." }, 500);
    }
  }
};
