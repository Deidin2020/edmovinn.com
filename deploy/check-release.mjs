import assert from "node:assert/strict";
const base = new URL(process.argv[2] || "http://127.0.0.1:8000");
const assets = new Set();
for (const path of [
  "/",
  "/accommodations",
  "/auth?mode=login",
  "/booking",
  "/my-bookings",
  "/profile",
  "/favorites",
]) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert.match(html, /<html/);
  assert.doesNotMatch(html, /Something went wrong|Internal Server Error/);
  if (!["/", "/accommodations"].includes(path))
    assert.match(
      response.headers.get("x-robots-tag") || html,
      /noindex/,
      `Private page must be excluded from indexing: ${path}`,
    );
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?]+\.(?:js|css))"/g))
    assets.add(match[1]);
}
assert(assets.size > 0, "Built JavaScript and CSS must be present");
for (const path of assets) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, 200, path);
  assert(!(response.headers.get("content-type") || "").includes("text/html"), path);
}
const robots = await fetch(new URL("/robots.txt", base));
assert.match(await robots.text(), /Disallow: \/booking/);
console.log(`Website release smoke checks passed (${assets.size} referenced assets).`);
