const SB_URL = "https://jshkkfabmfhcmjbiuwdf.supabase.co";
const SB_KEY = "sb_publishable_t2zXt4ep6ix_IjL1Suf3vg_Dtv-_YGB";
const DEFAULT_OG = "https://eomessage.pages.dev/og-image.jpg";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = decodeURIComponent(url.pathname || "");

  const m = path.match(/^\/@([a-zA-Z0-9_.-]{3,24})\/?$/);
  if (!m) {
    return env.ASSETS.fetch(request);
  }

  const usn = m[1].toLowerCase();
  const indexRes = await env.ASSETS.fetch(new Request(new URL("/", url.origin).toString(), request));
  let html = await indexRes.text();

  try {
    const rpcRes = await fetch(`${SB_URL}/rest/v1/rpc/eo_get_public_profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SB_KEY,
        "Authorization": `Bearer ${SB_KEY}`
      },
      body: JSON.stringify({ p_usn: usn })
    });
    if (rpcRes.ok) {
      const p = await rpcRes.json();
      if (p && p.usn) {
        const title = `${p.display_name || p.usn} (@${p.usn}) — eomessage`;
        const desc = (p.bio || p.status_text || `mutualan & chat langsung sama @${p.usn} di eomessage!`).replace(/\s+/g, " ").slice(0, 160);
        const imgUrl = (p.avatar_type === "upload" && p.avatar_value) ? p.avatar_value : DEFAULT_OG;

        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
        html = html.replace(/<meta property="og:title"[^>]*>/i, `<meta property="og:title" content="${esc(title)}" />`);
        html = html.replace(/<meta property="og:description"[^>]*>/i, `<meta property="og:description" content="${esc(desc)}" />`);
        html = html.replace(/<meta property="og:url"[^>]*>/i, `<meta property="og:url" content="${esc(url.toString())}" />`);
        html = html.replace(/<meta property="og:image"[^>]*>/i, `<meta property="og:image" content="${esc(imgUrl)}" />`);
        html = html.replace(/<meta name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${esc(title)}" />`);
        html = html.replace(/<meta name="twitter:description"[^>]*>/i, `<meta name="twitter:description" content="${esc(desc)}" />`);
        html = html.replace(/<meta name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${esc(imgUrl)}" />`);
      }
    }
  } catch {}

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60"
    }
  });
}
