import { expect, it } from "vitest";
import { seoResponse } from "@/lib/seo-server";

it.each(["www.edmovinn.com", "edmovinn.com"])(
  "redirects only public catalog media on %s",
  async (host) => {
    const path = "/api/v1/public/media/21";
    const result = await seoResponse(new Request("https://" + host + path + "?ref=old"));
    expect(result?.status).toBe(301);
    expect(result?.headers.get("Location")).toBe("https://api.edmovinn.com" + path);
    for (const other of [
      "/api/v1/private/media/21",
      path + "/extra",
      "/api/v1/public/media/invalid",
    ]) {
      const response = await seoResponse(new Request("https://" + host + other));
      if (host.startsWith("www.")) {
        expect(response?.headers.get("Location")).toBe("https://edmovinn.com" + other);
      } else {
        expect(response).toBeUndefined();
      }
    }
  },
);

it.each(["/guides/$slug", "/ar/guides/%24slug", "/tr/guides/$slug/"])(
  "retires the literal template %s",
  async (path) => {
    const result = await seoResponse(new Request("https://edmovinn.com" + path));
    expect(result?.status).toBe(410);
    expect(result?.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(
      await seoResponse(new Request("https://edmovinn.com/guides/real-guide")),
    ).toBeUndefined();
  },
);
