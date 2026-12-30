import { describe, expect, it } from "vitest";
import { filters, footerGuides, guides, guideSources, relatedGuides } from "@/lib/guides";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";
import tr from "@/locales/tr.json";

describe("published housing guides", () => {
  it.each(["en", "ar", "tr"] as const)(
    "has complete copy and translated source links in %s",
    (lang) => {
      const copy = { en, ar, tr }[lang].guides;
      for (const slug of guides) {
        const article = copy[slug];
        expect(article).toHaveLength(8);
        expect(article.every((line) => line.trim().length > 0)).toBe(true);
        const sources = guideSources[slug];
        if (!sources) continue;
        const labels: Record<string, string[]> = copy.sources;
        expect(labels[slug]).toHaveLength(sources.length);
        expect(sources.length).toBeLessThanOrEqual(3);
        sources.forEach((url, i) => {
          expect(new URL(url).protocol).toBe("https:");
          expect(labels[slug]![i]!.trim()).not.toBe("");
        });
      }
      expect(new Set(guides.map((slug) => copy[slug][0])).size).toBe(guides.length);
      expect(new Set(guides.map((slug) => copy[slug][1])).size).toBe(guides.length);
    },
  );

  it("makes every article reachable from the footer within two guide links", () => {
    const reached = new Set<(typeof guides)[number]>(footerGuides);
    for (let depth = 0; depth < 2; depth++) {
      for (const slug of [...reached]) {
        expect(relatedGuides(slug)).not.toContain(slug);
        for (const target of relatedGuides(slug)) reached.add(target);
      }
    }
    expect(reached).toEqual(new Set(guides));
  });

  it("keeps the district and men's filter on the Küçükçekmece listing link", () => {
    const params = new URLSearchParams(filters["kucukcekmece-student-housing"]);
    expect(params.get("district")).toBe("Küçükçekmece");
    expect(params.get("gender")).toBe("male");
  });
});
