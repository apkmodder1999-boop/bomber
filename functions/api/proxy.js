const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const onRequest = async ({ request }) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return new Response("POST only", { status: 405, headers: CORS });

  let payload;
  try { payload = await request.json(); } catch { return new Response("Invalid JSON", { status: 400, headers: CORS }); }

  const { url, method = "GET", headers = {}, body } = payload;
  if (!url || !/^https?:\/\//i.test(url)) return new Response("Bad url", { status: 400, headers: CORS });

  const t0 = Date.now();
  try {
    const opts = {
      method,
      headers,
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    };
    if (body !== undefined && method !== "GET" && method !== "HEAD") opts.body = typeof body === "string" ? body : JSON.stringify(body);

    const r = await fetch(url, opts);
    const text = await r.text();
    const outHeaders = {};
    r.headers.forEach((v, k) => { outHeaders[k.toLowerCase()] = v; });

    return new Response(JSON.stringify({
      ok: r.ok,
      status: r.status,
      statusText: r.statusText,
      headers: outHeaders,
      body: text,
      durationMs: Date.now() - t0,
    }), { headers: { "Content-Type": "application/json", ...CORS } });
  } catch (e) {
    return new Response(JSON.stringify({
      ok: false,
      status: 0,
      statusText: "Network Error",
      error: e?.name === "TimeoutError" ? "Timeout 10000ms" : (e?.message || String(e)),
      durationMs: Date.now() - t0,
    }), { headers: { "Content-Type": "application/json", ...CORS } });
  }
};
