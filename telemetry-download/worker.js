const maxDownloadLinkTTLSeconds = 15 * 60;

function response(request, env, status, body = null, extra) {
  const headers = new Headers(extra);
  headers.set("Cache-Control", "private, no-store");
  headers.set("Vary", "Origin");
  const origin = request.headers.get("Origin");
  if (origin && env.TELEMETRY_ORIGINS.split(",").map((value) => value.trim()).includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    headers.set("Access-Control-Expose-Headers", "Content-Length, ETag");
  }
  return new Response(body, { status, headers });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return response(request, env, 204);
    if (request.method !== "GET") return response(request, env, 405);
    const url = new URL(request.url);
    const prefix = `/${env.TELEMETRY_ARCHIVE_PREFIX}/objects/`;
    const expires = url.searchParams.get("expires") ?? "";
    const signature = url.searchParams.get("signature") ?? "";
    const now = Math.floor(Date.now() / 1000);
    if (!url.pathname.startsWith(prefix) || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\.zst$/.test(url.pathname.slice(prefix.length)) ||
        !/^\d{1,12}$/.test(expires) || Number(expires) <= now || Number(expires) > now + maxDownloadLinkTTLSeconds || !/^[\da-f]{64}$/.test(signature)) {
      return response(request, env, 403);
    }
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(env.TELEMETRY_CDN_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const signatureBytes = Uint8Array.from(signature.match(/../g), (byte) => Number.parseInt(byte, 16));
    if (!await crypto.subtle.verify("HMAC", key, signatureBytes, encoder.encode(`GET\n${url.pathname}\n${expires}`))) {
      return response(request, env, 403);
    }
    try {
      const object = await env.TELEMETRY_BUCKET.get(url.pathname.slice(1));
      if (!object) return response(request, env, 404);
      return response(request, env, 200, object.body, { "Content-Type": "application/octet-stream", "Content-Length": String(object.size), ETag: object.httpEtag });
    } catch {
      return response(request, env, 503);
    }
  },
};
