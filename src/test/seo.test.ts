import { afterEach, describe, it, expect, vi } from "vitest";
import { seoResponse } from "@/lib/seo-server";
import { guides } from "@/lib/guides";
import { websiteRequest, WebsiteApiError } from "@/lib/student-api";
vi.mock("@/lib/student-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/student-api")>()),
  websiteRequest: vi.fn(),
}));
const api = vi.mocked(websiteRequest);
const get = (path: string, host = "edmovinn.com") =>
  seoResponse(new Request("https://" + host + path));
afterEach(() => {
  api.mockReset();
});
describe("SEO routing", () => {
  it.each([
    ["/about/", "/about-us"],
    ["/cart", "/booking?residenceSlug=&roomId="],
    ["/auth/?tab=signup", "/auth?mode=signup"],
    ["/auth?tab=signin", "/auth?mode=login"],
    ["/auth?tab=signup&mode=reset", "/auth?mode=reset"],
    ["/accommodations/?city=istanbul", "/accommodations?city=istanbul"],
    ["/", "/"],
  ])("redirects www directly: %s", async (url, target) => {
    const r = await get(url, "www.edmovinn.com");
    expect(r?.status).toBe(301);
    expect(r?.headers.get("location")).toBe("https://edmovinn.com" + target);
  });
  it("resolves the archived room by its real ID, independent of price parameters", async () => {
    api.mockResolvedValue({ property_slug: "inn", property_id: 4 });
    const r = await get("/rooms/quadruple-room-9457-8431/?price_id=1");
    expect(api).toHaveBeenCalledWith("/public/rooms/5");
    expect(r?.headers.get("location")).toBe("/accommodations/inn#residence-rooms");
  });
  it("maps a published property by id", async () => {
    api.mockResolvedValue({ slug: "inn" });
    expect((await get("/search/?property_id=4"))?.headers.get("location")).toBe(
      "/accommodations/inn",
    );
  });
  it("distinguishes missing records from outages", async () => {
    api.mockRejectedValueOnce(new WebsiteApiError(404, "missing")).mockRejectedValue(new Error());
    expect((await get("/rooms/unknown"))?.status).toBe(404);
    expect((await get("/rooms/unknown"))?.status).toBe(503);
    expect((await get("/sitemap.xml"))?.status).toBe(503);
  });
  it("uses property pagination and excludes placeholders and drafts", async () => {
    api.mockImplementation(async (path) => {
      if (path.includes("/pages/"))
        return {
          published: path.includes("contact") ? 0 : 1,
          title: path.includes("about") ? "About" : "demo",
          seo_title: "",
          seo_description: "",
        };
      const n = Number(path.split("page=").pop());
      return {
        accommodations: [{ slug: "inn-" + n }],
        accommodations_pagination: { current_page: n, has_more: n === 1, total_records: 2 },
      };
    });
    const xml = await (await get("/sitemap.xml"))?.text();
    expect(xml?.match(/<loc>/g)).toHaveLength(9 + 3 * guides.length);
    for (const slug of guides)
      for (const prefix of ["", "/tr", "/ar"])
        expect(xml).toContain(`<loc>https://edmovinn.com${prefix}/guides/${slug}</loc>`);
    expect(xml).toContain("/ar/guides/istanbul-student-housing-prices");
    expect(xml).toContain("/tr/guides/monthly-or-semester");
    expect(xml).toContain("inn-2");
    expect(xml).not.toMatch(/faq|terms|contact|privacy/);
  });
});
