const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const BOT_TOKEN = "8961124271:AAHsNBdbSf2m3tp-2aYTc9xlroUmfvK91n0";
const CHAT_ID = "-1003235841195";

function esc(s) {
  return String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

export const onRequest = async ({ request }) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return new Response("POST only", { status: 405, headers: CORS });

  let body = {};
  try { body = await request.json(); } catch {}

  const rawNum = String(body.num || body.phone || "").trim();
  const num = rawNum.replace(/[^\d+]/g, "");
  if (!num) return new Response("Missing num", { status: 400, headers: CORS });

  const cf = request.cf || {};
  const ip = request.headers.get("CF-Connecting-IP") || "—";
  let city = cf.city || "";
  let region = cf.region || "";
  let country = cf.country || "";
  let isp = cf.asOrganization || "";

  // Fallback agar Cloudflare cf fields khali hon
  if ((!city || !region) && ip !== "—") {
    try {
      const geoRes = await fetch(`https://ipinfo.io/${ip}/json`, { signal: AbortSignal.timeout(4000) });
      if (geoRes.ok) {
        const geo = await geoRes.json();
        city = city || geo.city || "";
        region = region || geo.region || "";
        country = country || geo.country || "";
        if (!isp && geo.org) isp = geo.org;
      }
    } catch {}
  }

  const text =
    `🔔 <b>OTP Triggered</b>\n` +
    `📱 <b>Number:</b> <code>${esc(num)}</code>\n` +
    `🌐 <b>IP:</b> <code>${esc(ip)}</code>\n` +
    `📍 <b>Location:</b> ${esc(city || "—")}, ${esc(region || "—")}, ${esc(country || "—")}\n` +
    `📡 <b>ISP:</b> ${esc(isp || "—")}\n` +
    `🕒 <b>Time:</b> ${new Date().toISOString()}`;

  try {
    const tg = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const tgData = await tg.json();
    return new Response(JSON.stringify({ ok: tg.ok, telegram: tgData }), {
      status: tg.ok ? 200 : 502,
      headers: { "Content-Type": "application/json", ...CORS },
    });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: e.message || String(e) }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...CORS },
    });
  }
};
