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
assert.match(await robots.text(), /Disallow: \/booking/);
console.log(`Website release smoke checks passed (${assets.size} referenced assets).`);
