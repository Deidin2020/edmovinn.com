import { describe, expect, it } from "vitest";
import { publicHead } from "@/lib/public-head";
import { guides } from "@/lib/guides";
import { origin } from "@/lib/seo";

describe("guide structured data", () => {
  for (const slug of guides) {
    it.each(["", "/ar", "/tr"])("links article and breadcrumbs " + slug + " %s", (prefix) => {
      const path = prefix + "/guides/" + slug;
      const head = publicHead({ path, title: "Guide | Edmovinn", description: "Student housing",
        type: "Article", crumbs: [["Home", prefix === "/ar" ? "/ar" : "/"], ["Guide", path]] });
      const graph = head.meta.find((x) => "script:ld+json" in x)?.["script:ld+json"]?.["@graph"];
      expect(graph).toContainEqual(expect.objectContaining({ "@type": "Article", headline: "Guide",
        mainEntityOfPage: origin + path, publisher: { "@id": origin + "/#organization" }}));
      expect(graph).toContainEqual(expect.objectContaining({ "@type": "BreadcrumbList",
        itemListElement: expect.arrayContaining([expect.objectContaining({ position: 2, item: origin + path })]) }));
      expect(head.meta).toContainEqual({property: "og:type", content: "article"});
      expect(head.links.filter((l) => l.rel === "alternate")).toHaveLength(4);
    });
  }
});
