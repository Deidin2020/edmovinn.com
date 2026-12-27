import { describe, expect, it } from "vitest";
import { contentHead } from "@/lib/public-head";

const first = { heading: "Which room?", body: "Choose a room.", visible: 1 };
const page = {
  published: 1,
  title: "FAQ",
  seo_title: "FAQ",
  seo_description: "Room questions",
  sections: [first, { ...first, visible: 0, heading: "Hidden" }, { ...first, body: " " }],
};
describe("FAQ structured data", () => {
  it.each(["/faq", "/ar/faq", "/tr/faq"])("uses visible published answers at %s", (path) => {
    const entry = contentHead(path, page).meta.find((m) => "script:ld+json" in m);
    expect(entry?.["script:ld+json"]?.["@graph"][0]).toMatchObject({
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: first.heading,
          acceptedAnswer: { "@type": "Answer", text: first.body },
        },
      ],
    });
  });
  it("excludes drafts, other pages and empty lists", () => {
    expect(JSON.stringify(contentHead("/contact", page))).not.toContain("FAQPage");
    expect(JSON.stringify(contentHead("/faq", { ...page, published: 0 }))).not.toContain(
      "Question",
    );
    expect(JSON.stringify(contentHead("/faq", { ...page, sections: [] }))).not.toContain("FAQPage");
  });
});
