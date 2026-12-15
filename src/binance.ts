const DEMO_BASE = "https://demo-fapi.binance.com";

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function sign(query: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(query)));
}

export async function getKlines(symbol: string, interval = "15m", limit = 100): Promise<Response> {
  const url = new URL("/fapi/v1/klines", DEMO_BASE);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("interval", interval);
  url.searchParams.set("limit", String(Math.min(Math.max(limit, 1), 500)));
  return fetch(url.toString(), { headers: { "Accept": "application/json" } });
}

export async function getDemoAccount(apiKey: string, secret: string): Promise<Response> {
  const params = new URLSearchParams({ recvWindow: "5000", timestamp: String(Date.now()) });
  const signature = await sign(params.toString(), secret);
  params.set("signature", signature);
  return fetch(`${DEMO_BASE}/fapi/v2/account?${params.toString()}`, {
    headers: { "X-MBX-APIKEY": apiKey, "Accept": "application/json" }
  });
}
