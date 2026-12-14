// CSP script-src (CSP_SCRIPT_SRC wrangler var):
//   unset / anything else -> no script-src of either kind (the default). The
//                            enforced header still carries base-uri,
//                            object-src, frame-src, frame-ancestors and
//                            form-action on every response.
//   "enforce"             -> script-src joins the enforced header, by an
//                            explicit per-site decision.
// The default used to be Content-Security-Policy-Report-Only with no report
// endpoint: it enforced nothing, reported nowhere, and every browser logged a
// console error about it on every page, which the QA tester reported as the
// site's defect (Mashup Creator run_0a7bd2d5-2e9-infra-qa, 2026-11-14).
// Enforcing by default is not safe yet: the sites' ad and analytics tags load
// scripts the allowlist cannot foresee, and a blocked script is a broken tool
// or lost revenue that nothing on the page reports.
// The enforce allowlist comes from dist/__shipsite/csp.json (written by the
// postbuild generate-csp-manifest.mjs): per-route sha256 hashes for inline
// scripts plus the sanctioned external script hosts, with 'wasm-unsafe-eval'
// and blob: for the in-browser tools (WebAssembly decoders, blob-URL workers
// and audio worklets). A missing manifest or an unmapped route fails open: no
// script-src is sent for that response, with a console note so the gap is
// observable.
const cspManifestCache = new WeakMap();

function loadCspManifest(env, requestUrl) {
  let cached = cspManifestCache.get(env.ASSETS);
  if (!cached) {
    cached = env.ASSETS.fetch(new URL("/__shipsite/csp.json", requestUrl))
      .then(async (response) => {
        if (!response.ok) throw new Error(`status_${response.status}`);
        const manifest = await response.json();
        if (!manifest || typeof manifest !== "object" || typeof manifest.routes !== "object" || manifest.routes === null) {
          throw new Error("malformed_manifest");
        }
        return manifest;
      })
      .catch((error) => {
        console.warn(`csp-manifest-unavailable: withholding script-src (fail-open): ${error?.message ?? error}`);
        return null;
      });
    cspManifestCache.set(env.ASSETS, cached);
  }
  return cached;
}

// Request pathname -> manifest route key. Must stay behavior-identical to
// routeKeyForDistPath in scripts/generate-csp-manifest.mjs.
export function cspRouteKey(pathname) {
  let path = pathname;
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length);
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path === "" ? "/" : path;
}

// huggingface.co answers a model download whose Referer is a *.workers.dev
// page with a 404 and no CORS header, while the same request with no Referer,
// or with a custom-domain or pages.dev Referer, gets its CDN redirect and
// Access-Control-Allow-Origin (measured 2026-11-17). Under
// strict-origin-when-cross-origin every preview's on-device model failed to
// load and the tool fell back silently (Mashup Creator HTDemucs). A page on
// workers.dev (previews, dev Workers, a site with no domain yet) therefore
// sends no Referer off its own origin; a site on its own domain keeps the
// default policy, so ad networks, partners' referral reports and API keys
// restricted by referrer still see where the visitor came from. Must stay
// behavior-identical to referrerPolicyFor in worker.backend.mjs.
export function referrerPolicyFor(requestUrl) {
  let host = "";
  try { host = new URL(requestUrl).hostname.toLowerCase(); } catch { /* unparsable: strictest */ return "same-origin"; }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// Search hygiene the asset layer leaves out (claude-seo audit of Beat Maker,
// 2026-11-18). Must stay behavior-identical to the same functions in
// worker.backend.mjs.
// - A visitor or crawler on plain http is sent to https once, permanently.
//   HSTS only works after a first https visit, and http answered 200, so
//   every page also existed at a second, insecure URL. Local hosts
//   (wrangler dev, the local stack) keep http.
export function httpsRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  return url.toString();
}

// - A production request that does not arrive on the site's own canonical
//   host (its workers.dev address, before the domain attaches and for anyone
//   holding an old link after) is moved once, permanently, to the same path
//   and query on NEXT_PUBLIC_SITE_URL, so search ranking and visitors gather
//   on one origin. The preview never redirects, local hosts never redirect,
//   and a request already on the canonical host (the www. variant included,
//   which moves to the apex) passes through untouched.
export function canonicalRedirectFor(requestUrl, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production") return null;
  let canonical;
  try { canonical = new URL(String(env.NEXT_PUBLIC_SITE_URL ?? "")); } catch { return null; }
  if (canonical.protocol !== "https:" || !canonical.hostname) return null;
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  const host = url.hostname.toLowerCase();
  const canonicalHost = canonical.hostname.toLowerCase();
  if (host === canonicalHost) return null;
  if (host === "localhost" || host.endsWith(".localhost") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  url.protocol = "https:";
  url.host = canonical.host;
  return url.toString();
}

// - A page or crawler request is moved with 301. Any other method (a
//   webhook or form POST sent to http) gets 308, because a 301 lets the
//   client resend it as a GET without its body.
export function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

// - Retired routes keep working for old links: a pathname that no longer
//   serves a page is moved once, permanently, to the page that now carries
//   its content (301 for GET/HEAD like the other permanent moves; 308 for
//   any other method so a body is kept). The query string survives the move.
// Merged content: /how-conversions-work moved into /pte-ielts-concordance.
const LEGACY_PAGE_REDIRECTS = {
  "/how-conversions-work": "/pte-ielts-concordance/",
  "/how-conversions-work/": "/pte-ielts-concordance/",
};
export function legacyRedirectFor(requestUrl) {
  let url;
  try { url = new URL(requestUrl); } catch { return null; }
  const target = LEGACY_PAGE_REDIRECTS[url.pathname];
  if (!target) return null;
  url.pathname = target;
  return url.toString();
}

// - The asset layer's trailing-slash redirect (/pricing -> /pricing/) is a
//   307, which says "temporary"; the slash URL is the canonical one for
//   good, so the redirect says so (308 keeps the method like 307 does).
export function permanentRedirectStatus(status) {
  return status === 307 ? 308 : status;
}

// - Next's hashed build output (/_next/static/), and the platform files
//   emit-static-assets.mjs names by their hash (/__shipsite/static/), never
//   change under their name, yet they were served max-age=0, so every page
//   view re-checked every script and stylesheet. Hashed files are cached for
//   a year, on a 304 too, since a revalidation answer replaces the cached
//   headers.
export function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/")) ? "public, max-age=31536000, immutable" : null;
}

// ---- Public hashed stylesheet retention -------------------------------------
// A redeploy changes the hashed CSS names, and for a moment (propagation, a
// stale HTML page held open) a browser still asks for the old name. The assets
// layer answered that with a bare 404 and the page rendered unstyled. The
// first 200 answer for each public hashed stylesheet is therefore kept in the
// Cache API (30 days, not a year: the cache entry is a recovery copy, the
// delivery header below still says immutable), and a production 404 for that
// exact URL is answered with the kept copy. Production only, plain GET, no
// query, no Authorization/Range; the restore hands back the exact cached
// response — the security headers below are applied to it like to any asset.
// Cache availability never blocks asset delivery.
export async function retainedStyle(request, response, env, ctx) {
  const url = new URL(request.url);
  if (env.SHIPSITE_ENVIRONMENT !== "production" || request.method !== "GET" || url.search ||
      request.headers.has("Authorization") || request.headers.has("Range") ||
      !/^\/(?:_next\/static\/(?:chunks|css)|__shipsite\/static)\/(?:recipe\.)?[a-z0-9_-]{8,}\.css$/i.test(url.pathname)) return response;
  try {
    const cache = globalThis.caches?.default;
    if (!cache) return response;
    if (response.status === 404) {
      const old = await cache.match(url.href);
      if (old?.status === 200 && old.headers.get("X-Shipsite-Style") === "1" && /^text\/css\b/i.test(old.headers.get("Content-Type"))) return old;
    }
    if (ctx?.waitUntil && response.status === 200 && /^text\/css\b/i.test(response.headers.get("Content-Type")) &&
        !response.headers.has("Set-Cookie") && !/private|no-store/i.test(response.headers.get("Cache-Control"))) {
      const copy = new Response(response.clone().body, { headers: {
        "Content-Type": "text/css; charset=utf-8", "Cache-Control": "public, max-age=2592000, immutable", "X-Shipsite-Style": "1",
      } });
      ctx.waitUntil(cache.put(url.href, copy).catch(() => {}));
    }
  } catch { /* Cache availability never blocks asset delivery. */ }
  return response;
}
// Host canonicalization note: the maintenance brief's publicHostRedirect
// helper (production-only, GET/HEAD, the www./apex twin moved to
// NEXT_PUBLIC_SITE_URL) is NOT added: canonicalRedirectFor above already
// performs that exact move for every non-canonical host, the twin included,
// before the custom routes run — an added helper behind it could never fire,
// and lifting it in front would drop the workers.dev → canonical move the
// transport rules require. Both aliases are verified in checks/ below.

// ---- The site's own API -----------------------------------------------------
// POST /api/contact: the contact form's store. Each submission is one row in
// the D1 table shipsite_contact_messages (id "msg_"+16 hex, the page path it
// was sent from, the submission itself as JSON, created_at) on the
// environment's own database (preview rows and visitor rows never share a
// database). The success answer goes out only after the insert has committed.
// GET answers with the contact page, so a visitor who opens the endpoint sees
// a page, never raw JSON.

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function messageId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "msg_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// The environment's own D1 holds the two tables the Worker writes. The
// migrations (migrations/0003, 0002) create them; the first write also makes
// sure they exist, so a database that has not had its migrations applied
// (a fresh local copy, a new environment) answers instead of turning the
// visitor's submit into a 500. Same schema as the migrations, idempotent,
// run at most once per isolate.
let tablesEnsured = false;
async function ensureTables(env) {
  if (tablesEnsured) return;
  // D1's exec() splits a multi-statement string on newlines, so the DDL goes
  // through batch() — one single-line statement each. Same schema as the
  // migrations; idempotent.
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT, occurred_at TEXT NOT NULL)"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at)"),
  ]);
  tablesEnsured = true;
}

async function handleContact(request, env) {
  const url = new URL(request.url);
  if (request.method === "GET" || request.method === "HEAD") {
    return Response.redirect(new URL("/contact/", url.origin), 302);
  }
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST", Location: "/contact/" } });
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "bad_request" }, 400);
  }
  const record = (typeof body === "object" && body !== null ? body : {});
  const email = String(record.email ?? "").trim();
  const message = String(record.message ?? "").trim();
  const name = String(record.name ?? "").trim().slice(0, 200);
  const emailOk = email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const messageOk = message.length > 0 && message.length <= 5000;
  if (!emailOk || !messageOk) return jsonResponse({ ok: false, error: "invalid" }, 400);
  if (!env.DB) return jsonResponse({ ok: false, error: "storage_missing" }, 503);
  const path =
    typeof record.path === "string" && record.path.startsWith("/") && record.path.length <= 256
      ? record.path
      : "/contact/";
  try {
    await ensureTables(env);
    // P28: the contact page promises "kept 12 months, then deleted" — make the
    // store keep that promise on every write (ISO stamps compare as strings,
    // so a plain < works).
    await env.DB.batch([
      env.DB
        .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
        .bind(messageId(), path, JSON.stringify({ name, email, message }), new Date().toISOString()),
      env.DB
        .prepare("DELETE FROM shipsite_contact_messages WHERE created_at < ?")
        .bind(new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString()),
    ]);
    return jsonResponse({ ok: true });
  } catch (error) {
    console.error("contact-store-failed:", error && typeof error === "object" && "message" in error ? error.message : error);
    return jsonResponse({ ok: false, error: "store_failed" }, 500);
  }
}

// ---- POST /api/_site/events: the site's own metric events -------------------
// page_view (with its entrance/returning props) and the converter's
// task_start / task_complete / export / task_error (one per attempt, each
// carrying the attempt's in-memory attempt_id) land here from
// lib/track.ts (props carry the tool and the test pair, never the score).
// Kept in
// shipsite_events on the environment's
// own database; rows older than 90 days are pruned at most once an hour, and
// one visitor cannot flood the table (120 events a minute — the verify-live
// sweep and a visitor converting several targets post ~45 a minute, which the
// old cap of 30 turned into telemetry 429s).

const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const EVENT_PRUNE_INTERVAL_MS = 60 * 60 * 1000;
const EVENT_RATE_LIMIT_PER_MINUTE = 120;
const lastEventPrune = { at: 0 };
const eventWindow = new Map(); // visitor key -> [windowStartMs, count]

function eventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "evt_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function eventAllowed(visitorKey) {
  const now = Date.now();
  const entry = eventWindow.get(visitorKey);
  if (!entry || now - entry[0] > 60000) {
    eventWindow.set(visitorKey, [now, 1]);
    return true;
  }
  entry[1] += 1;
  return entry[1] <= EVENT_RATE_LIMIT_PER_MINUTE;
}

async function handleEvents(request, env) {
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  const visitorKey = request.headers.get("x-shipsite-qa-visit") || request.headers.get("cf-connecting-ip") || "unknown";
  if (!eventAllowed(visitorKey)) return jsonResponse({ ok: false, error: "rate_limited" }, 429);
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "bad_request" }, 400);
  }
  const record = typeof body === "object" && body !== null ? body : {};
  const name = String(record.name ?? "");
  const path = String(record.path ?? "/").slice(0, 256);
  const props = record.props;
  if (!EVENT_NAME.test(name)) return jsonResponse({ ok: false, error: "bad_name" }, 400);
  // The events log measures the free tool only. Purchase, refund and
  // checkout events are the payment platform's and the Worker's own to
  // write; a client-pushed one would fabricate exactly the record the
  // trust copy must never invent (and the events contract refuses them).
  if (/^(purchase|refund|checkout_)/.test(name)) {
    return jsonResponse({ ok: false, error: "forbidden_name" }, 400);
  }
  if (!path.startsWith("/")) return jsonResponse({ ok: false, error: "bad_path" }, 400);
  if (typeof props !== "object" || props === null || Array.isArray(props)) {
    return jsonResponse({ ok: false, error: "bad_props" }, 400);
  }
  if (!env.DB) return jsonResponse({ ok: false, error: "storage_missing" }, 503);
  try {
    await ensureTables(env);
    await env.DB
      .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?, ?, ?, ?, ?)")
      .bind(eventId(), name, path, JSON.stringify(props), new Date().toISOString())
      .run();
    if (Date.now() - lastEventPrune.at > EVENT_PRUNE_INTERVAL_MS) {
      lastEventPrune.at = Date.now();
      await env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
        .bind(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
        .run();
    }
    return jsonResponse({ ok: true });
  } catch (error) {
    console.error("event-store-failed:", error && typeof error === "object" && "message" in error ? error.message : error);
    return jsonResponse({ ok: false, error: "store_failed" }, 500);
  }
}

// ---- GET /api/_site/stats: the trust line's real counts ---------------------
// The only source is the events log itself — the numbers the site shows are
// the ones it recorded, never invented. Two counts, seven days back.
async function handleStats(request, env) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  if (!env.DB) return jsonResponse({ ok: false, error: "storage_missing" }, 503);
  try {
    await ensureTables(env);
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const uses = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'task_start' AND occurred_at >= ?")
      .bind(since)
      .first();
    const results = await env.DB
      .prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'task_complete' AND occurred_at >= ?")
      .bind(since)
      .first();
    return jsonResponse({
      ok: true,
      uses7d: uses ? Number(uses.n) : 0,
      results7d: results ? Number(results.n) : 0,
    });
  } catch (error) {
    console.error("stats-failed:", error && typeof error === "object" && "message" in error ? error.message : error);
    return jsonResponse({ ok: false, error: "stats_failed" }, 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" } });
    const canonicalUrl = canonicalRedirectFor(request.url, env);
    if (canonicalUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: canonicalUrl, "Cache-Control": "public, max-age=3600" } });
    const legacyUrl = legacyRedirectFor(request.url);
    if (legacyUrl) return new Response(null, { status: httpsRedirectStatus(request.method), headers: { Location: legacyUrl, "Cache-Control": "public, max-age=3600" } });
    if (new URL(request.url).pathname === "/api/contact") {
      return handleContact(request, env);
    }
    if (new URL(request.url).pathname === "/api/_site/events") {
      return handleEvents(request, env);
    }
    if (new URL(request.url).pathname === "/api/_site/stats") {
      return handleStats(request, env);
    }
    const response0 = await env.ASSETS.fetch(request);
    // Awaited before any response header is applied: a production 404 for a
    // public hashed stylesheet may be answered here with the exact cached copy,
    // and the header pipeline below (Content-Type fallback, cache-control and
    // every security header) must then apply to that restored response.
    const response = await retainedStyle(request, response0, env, ctx);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(new URL(request.url).pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    // The assets layer answers a miss (404) with no Content-Type header at
    // all. Paired with the nosniff header this worker always sets, firefox
    // reports any such script/style miss as `blocked due to MIME type ("")
    // mismatch` — which reads like a serving bug and buried a propagation
    // 404 behind a MIME mystery (run_2873ca24-9c0-infra, 2026-08-12). A body
    // without a declared type is served as plain text, so the block message
    // names an honest type and the 404 stays diagnosable as a 404.
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");
    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set("Content-Security-Policy", `base-uri 'self'; object-src 'none'; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors ${preview ? "https://shipsite.ai https://www.shipsite.ai" : "'none'"}; form-action 'self' https://accounts.google.com https://connect.stripe.com`);
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    if (!preview) headers.set("X-Frame-Options", "DENY");
    else headers.delete("X-Frame-Options");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(self), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);
    const enforceScriptSrc = String(env.CSP_SCRIPT_SRC ?? "").toLowerCase() === "enforce";
    if (enforceScriptSrc && (headers.get("Content-Type") ?? "").toLowerCase().includes("text/html")) {
      const manifest = await loadCspManifest(env, request.url);
      // Unknown paths serve the exported 404 page, so its hashes are the
      // right ones for every 404 response regardless of the requested path.
      const routeKey = response.status === 404 ? "/404" : cspRouteKey(new URL(request.url).pathname);
      const hashes = manifest?.routes?.[routeKey];
      if (Array.isArray(hashes)) {
        const hosts = Array.isArray(manifest.hosts) ? manifest.hosts : [];
        const scriptSrc = ["script-src 'self' 'wasm-unsafe-eval' blob:", ...hosts, ...hashes.map((hash) => `'${hash}'`)].join(" ");
        headers.set("Content-Security-Policy", `${headers.get("Content-Security-Policy")}; ${scriptSrc}; worker-src 'self' blob:`);
      } else if (manifest) {
        console.warn(`csp-route-unmapped:${routeKey} — withholding script-src (fail-open)`);
      }
    }
    const status = permanentRedirectStatus(response.status);
    return new Response(response.body, { status, statusText: status === response.status ? response.statusText : "Permanent Redirect", headers });
  },
};
