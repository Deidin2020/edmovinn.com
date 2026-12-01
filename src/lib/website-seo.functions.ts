import { createServerFn } from "@tanstack/react-start";
import { WEBSITE_API_ORIGIN } from "@/lib/website-api";

export const getWebsiteSeo = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const response = await fetch(`${WEBSITE_API_ORIGIN}/api/v1/public/ui/en`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const result: unknown = await response.json();
    if (
      !result ||
      typeof result !== "object" ||
      !("data" in result) ||
      !result.data ||
      typeof result.data !== "object"
    )
      return null;
    const data = result.data as Record<string, unknown>;
    const text = (key: string) => (typeof data[key] === "string" ? (data[key] as string) : "");
    const image = text("seo_image");
    return {
      title: text("seo_title"),
      description: text("seo_description"),
      image: /^https:\/\//i.test(image) ? image : "",
    };
  } catch {
    return null;
  }
});
