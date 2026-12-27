import assert from "node:assert/strict";
const base = new URL(process.argv[2] || "http://127.0.0.1:8000");
const assets = new Set();
const privatePages = [
  "/auth?mode=login",
  "/reset-password",
  "/booking",
  "/dashboard",
  "/my-bookings",
  "/profile",
  "/favorites",
];
for (const path of [
  "/",
  "/accommodations",
  "/about-us",
  "/contact",
  "/faq",
  "/terms",
  "/privacy",
  ...privatePages,
]) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.match(html, /<html/);
  assert.doesNotMatch(html, /Something went wrong|Internal Server Error/);
  if (privatePages.includes(path))
    assert.match(
      response.headers.get("x-robots-tag") || html,
      /noindex/,
      `Private page must be excluded from indexing: ${path}`,
    );
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?]+\.(?:js|css))"/g))
    assets.add(match[1]);
  for (const match of html.matchAll(/src="(\/legacy-assets\/[^"?]+\.(?:png|jpg|webp))"/g))
    assets.add(match[1]);
}
for (const [path, expected] of Object.entries({
  "/faqs": "/faq",
  "/terms-condition": "/terms",
  "/privacy-policy": "/privacy",
  "/contact-us": "/contact",
  "/signin": "/auth?mode=login",
  "/checkout": "/booking",
})) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, 301, path);
  assert.equal(response.headers.get("location"), expected, path);
}
const missing = await fetch(new URL("/accommodations/edmovinn-release-missing-residence", base));
assert.equal(missing.status, 404, "Missing residences must not appear as successful pages");
assert(assets.size > 0, "Built JavaScript and CSS must be present");
for (const path of assets) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, path);
  assert(!(response.headers.get("content-type") || "").includes("text/html"), path);
}
const robots = await fetch(new URL("/robots.txt", base));
const rules = await robots.text();
assert.match(rules, /Disallow: \/booking/);
assert(rules.includes("Sitemap: https://edmovinn.com/sitemap.xml"));
assert(!rules.includes("Disallow: /auth"));
const direct = (path) =>
  fetch(new URL(path, base), { redirect: "manual", signal: AbortSignal.timeout(20000) });
const map = await direct("/sitemap.xml");
assert.equal(map.status, 200);
assert.match(map.headers.get("content-type"), /application\/xml/);
const xml = await map.text();
const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
  const u = new URL(m[1]);
  assert.equal(u.href, "https://edmovinn.com" + u.pathname);
  return u.pathname;
});
assert.equal(paths.length, new Set(paths).size);
assert(paths.includes("/"));
const residence = paths.find((p) => p.startsWith("/accommodations/"));
if (residence) assert(paths.includes("/accommodations"));
for (const path of new Set([...paths.slice(0, 25), ...paths.filter(p => p.includes("/guides/"))])) {
  const r = await direct(path);
  assert.equal(r.status, 200, path);
  const body = await r.text();
  assert.deepEqual(
    [...body.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]),
    ["https://edmovinn.com" + path],
  );
  assert.equal((body.match(/<h1[ >]/g) || []).length, 1, path);
  assert(body.includes('property="og:url" content="https://edmovinn.com' + path + '"'), path);
  assert.match(body, /<meta property="og:image" content="https:/);
  assert.match(body, /<meta name="twitter:description" content="[^"]+"/);
  const schema = body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert(schema, path);
  assert.equal(JSON.parse(schema[1])["@graph"][0].url, "https://edmovinn.com" + path);
  assert.doesNotMatch(body, /<meta name="robots"[^>]*noindex/);
  assert.doesNotMatch(r.headers.get("x-robots-tag") || "", /noindex/);
  if (residence && (path === "/" || path === "/accommodations"))
    assert.match(body, /<a [^>]*href="\/accommodations\/[a-z0-9-]+"/, path);
}
const filter = await direct("/accommodations?city=istanbul");
assert.match(await filter.text(), /<meta name="robots"[^>]*noindex/);
const signup = await direct("/auth/?tab=signup");
assert.equal(signup.headers.get("location"), "/auth?mode=signup");
console.log("SEO checks passed for the first 25 URLs and all guides out of", paths.length);
console.log(`Website release smoke checks passed (${assets.size} referenced assets).`);
