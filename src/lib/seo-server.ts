import { guides } from "./guides";
import { z } from "zod";
import { origin, indexableContent } from "./seo";
import { WebsiteApiError, websiteRequest } from "./student-api";
import { legacyPaths } from "./legacy-paths";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const batch = z.object({
  accommodations: z.array(z.object({ slug })),
  accommodations_pagination: z.object({
    current_page: z.number(),
    has_more: z.boolean(),
    total_records: z.number(),
  }),
});
const content = z
  .object({
    published: z.number(),
    title: z.string(),
    seo_title: z.string(),
    seo_description: z.string(),
  })
  .nullable();

export async function sitemap(signal: AbortSignal) {
  const paths = new Set(["/", "/ar"]);
  for (const slug of guides) {
    paths.add("/guides/" + slug);
    paths.add("/tr/guides/" + slug);
    paths.add("/ar/guides/" + slug);
  }
  const names = ["about", "contact", "privacy", "faq", "terms"];
  const pages = await Promise.all(
    names.map((name) => websiteRequest("/public/pages/" + name + "/en", { signal })),
  );
  pages.forEach((page, i) => {
    if (indexableContent(content.parse(page)))
      paths.add(names[i] === "about" ? "/about-us" : "/" + names[i]);
  });
  await Promise.all(
    ["tr", "ar"].flatMap((lang) =>
      (lang === "ar" ? ["faq", "about", "contact"] : ["faq", "about"]).map(async (name) => {
        const path = name === "about" ? "/about-us" : "/" + name;
        if (!paths.has(path)) return;
        const page = await websiteRequest("/public/pages/" + name + "/" + lang, { signal });
        if (
          z.object({ language: z.literal(lang) }).safeParse(page).success &&
          indexableContent(content.parse(page))
        )
          paths.add("/" + lang + path);
      }),
    ),
  );
  const properties = new Set<string>();
  for (let n = 1; ; n++) {
    const data = batch.parse(
      await websiteRequest("/public/catalog?lang=en&per_page=100&page=" + n, { signal }),
    );
    const p = data.accommodations_pagination;
    if (p.current_page !== n || n > 500 || (!data.accommodations.length && p.has_more))
      throw Error("Invalid catalog pagination");
    for (const item of data.accommodations) properties.add(item.slug);
    if (!p.has_more) {
      if (properties.size !== p.total_records) throw Error("Incomplete catalog");
      break;
    }
  }
  if (properties.size) {
    paths.add("/accommodations");
    paths.add("/ar/accommodations");
  }
  for (const id of properties) {
    paths.add("/accommodations/" + id);
    paths.add("/ar/accommodations/" + id);
  }
  if (paths.size > 50000) throw Error("Split sitemap required");
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    [...paths].map((path) => "<url><loc>" + origin + path + "</loc></url>").join("\n") +
    "\n</urlset>"
  );
}

function redirect(location: string) {
  return new Response(null, {
    status: 301,
    headers: {
      Location: location,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function seoResponse(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const u = new URL(request.url);
  const www =
    u.hostname === "www.edmovinn.com" || request.headers.get("host") === "www.edmovinn.com";
  const path = u.pathname.replace(/\/+$/, "") || "/";
  // Old relative image URLs resolve on the public catalog API, not the web app.
  if (/^\/api\/v1\/public\/media\/[1-9][0-9]*$/.test(path))
    return redirect("https://api.edmovinn.com" + path);
  // A router template was once crawled as a guide. It never identified a real article.
  if (/^\/(?:(?:ar|tr)\/)?guides\/(?:\$|%24)slug$/.test(path))
    return new Response(null, { status: 410, headers: { "X-Robots-Tag": "noindex" } });
  const prefix = www ? origin : "";
  const room = path.match(/^\/rooms\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1];
  const propertyId = u.searchParams.get("property_id");
  try {
    if (room) {
      // Archived catalog: old room slug was room 5 in property 4.
      const endpoint =
        room === "quadruple-room-9457-8431" ? "/public/rooms/5" : "/public/rooms/by-slug/" + room;
      const record = z
        .object({ property_slug: slug, property_id: z.number() })
        .parse(await websiteRequest(endpoint));
      if (room === "quadruple-room-9457-8431" && record.property_id !== 4)
        return new Response("Not found", { status: 404 });
      return redirect(prefix + "/accommodations/" + record.property_slug + "#residence-rooms");
    }
    if (
      (path === "/search" || path === "/accommodations") &&
      propertyId &&
      /^[1-9][0-9]{0,9}$/.test(propertyId)
    ) {
      const record = z
        .object({ slug })
        .parse(await websiteRequest("/public/properties/" + propertyId));
      return redirect(prefix + "/accommodations/" + record.slug);
    }
  } catch (error) {
    if (error instanceof WebsiteApiError && error.status === 404)
      return new Response("Not found", { status: 404 });
    return unavailable();
  }
  if (path === "/auth" && ["signup", "signin"].includes(u.searchParams.get("tab") || "")) {
    if (!u.searchParams.get("mode"))
      u.searchParams.set("mode", u.searchParams.get("tab") === "signup" ? "signup" : "login");
    u.searchParams.delete("tab");
    return redirect(prefix + "/auth" + u.search);
  }
  if (Object.hasOwn(legacyPaths, path)) {
    const target = new URL(legacyPaths[path]!, origin);
    for (const [key, value] of u.searchParams)
      if (!target.searchParams.has(key)) target.searchParams.append(key, value);
    // Match the booking router's normalized empty selection for old cart links.
    if (path === "/cart" && !target.search) target.search = "?residenceSlug=&roomId=";
    return redirect(prefix + target.pathname + target.search);
  }
  if (
    www ||
    (path !== u.pathname &&
      /^\/(accommodations(\/[a-z0-9-]+)?|ar|ar\/contact|ar\/accommodations(\/[a-z0-9-]+)?|(ar|tr)\/(faq|about-us)|((tr|ar)\/)?guides\/[a-z0-9-]+|contact|faq|privacy|terms|about-us|sitemap\.xml)$/.test(
        path,
      ))
  )
    return redirect(prefix + path + u.search);
  if (path === "/sitemap.xml") {
    try {
      const xml = await sitemap(AbortSignal.timeout(12000));
      return new Response(request.method === "HEAD" ? null : xml, {
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Cache-Control": "public, max-age=300, stale-if-error=3600",
        },
      });
    } catch {
      return unavailable();
    }
  }
  return undefined;
}
function unavailable() {
  return new Response("Temporarily unavailable", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "120" },
  });
}
