import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { websiteRequest } from "./student-api";
export const contentPages = ["about", "contact", "terms", "privacy", "faq", "footer"] as const;
export type ContentPageName = (typeof contentPages)[number];
const contentSchema = z
  .object({
    title: z.string(),
    body: z.string(),
    seo_title: z.string(),
    seo_description: z.string(),
    email: z.string(),
    phone: z.string(),
    address: z.string(),
    language: z.string(),
    published: z.number(),
    sections: z.array(
      z.object({
        slot: z.string().optional(),
        heading: z.string(),
        body: z.string(),
        image: z.string(),
        link: z.string(),
        label: z.string(),
        visible: z.number(),
      }),
    ),
  })
  .nullable();
export const contentQuery = (slug: ContentPageName, language: string) =>
  queryOptions({
    queryKey: ["website-page", slug, language],
    retry: 1,
    staleTime: 30000,
    queryFn: async ({ signal }) =>
      contentSchema.parse(await websiteRequest(`/public/pages/${slug}/${language}`, { signal })),
  });
export function contentImage(source: string) {
  return /^https:\/\//.test(source) ||
    /^\/legacy-assets\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(source)
    ? source
    : null;
}
export function contentLink(source: string) {
  return /^\/(?!\/)[a-zA-Z0-9_/?=&%#.-]*$/.test(source) && !source.includes("..") ? source : null;
}
