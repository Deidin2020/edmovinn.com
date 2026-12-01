import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";
import { websiteRequest } from "./student-api";
import { WEBSITE_API_ORIGIN } from "./website-api";
import { districtName } from "./istanbul-districts";
import type { ResultsSearch } from "./accommodation-results";

const media = z.object({
  id: z.number(),
  url: z.string(),
  caption: z.string().nullable().optional(),
});
const terms = z.object({ id: z.number(), url: z.string() }).passthrough().nullable();
export const publicRoomSchema = z.object({
  id: z.number(),
  price_id: z.number().nullable(),
  offer_id: z.string(),
  property_id: z.number(),
  property_name: z.string(),
  property_slug: z.string(),
  name: z.string(),
  description: z.string(),
  room_type: z.string(),
  capacity: z.number(),
  currency: z.string(),
  price: z.number().nullable(),
  deposit: z.number().nullable(),
  reservation_type: z.string(),
  status: z.string(),
  bookable: z.boolean(),
  booking_unavailable_reason: z.string().nullable(),
  media: z.array(media),
  image: z.string(),
  details: z.array(z.string()),
  gender: z.string(),
  housing_terms: terms,
  area: z.string().optional(),
  available_from: z.string().optional(),
  available_to: z.string().optional(),
  transport_notes: z.string().optional(),
});
const summary = z.object({ price: z.number(), currency: z.string(), contract: z.string() });
export const publicPropertySchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  address: z.string(),
  city: z.string(),
  district: z.string(),
  country: z.string(),
  gender: z.string(),
  facilities: z.array(z.string()),
  media: z.array(media),
  image: z.string(),
  housing_terms: terms,
  phone: z.string().optional(),
  email: z.string().optional(),
  seo_title: z.string().optional(),
  seo_description: z.string().optional(),
  university: z.string().optional(),
  transportation: z.array(
    z.object({
      type: z.string(),
      name: z.string(),
      destination: z.string(),
      walking_minutes: z.number(),
      travel_minutes: z.number(),
    }),
  ),
  price_summaries: z.array(summary).optional(),
});
const page = z.object({
  current_page: z.number(),
  last_page: z.number(),
  has_more: z.boolean(),
  total_records: z.number(),
});
const catalogSchema = z.object({
  accommodations: z.array(publicPropertySchema),
  rooms: z.array(publicRoomSchema),
  facets: z.record(z.array(z.string())),
  accommodations_pagination: page,
  rooms_pagination: page,
});
export type PublicProperty = z.infer<typeof publicPropertySchema>;
export type PublicRoom = z.infer<typeof publicRoomSchema>;

export function publicAsset(path?: string | null): string | null {
  return path && /^\/api\/v1\/public\/(?:media\/\d+|properties\/\d+\/terms\/\d+)$/.test(path)
    ? WEBSITE_API_ORIGIN + path
    : null;
}
const facilities: Record<string, string> = {
  wifi: "WiFi",
  gym: "Gym",
  laundry: "Laundry Room",
  library: "Library",
  heating: "Heating",
  buffet: "Buffet",
  cafeteria: "Cafeteria",
  mosque: "Mosque",
  refrigerator: "Refrigerator",
  sauna: "Sauna",
  turkishBath: "Turkish Bath",
  receptionHall: "Reception Hall",
};
const titleCase = (s: string) =>
  s
    .split(",")
    .map((v) => v[0]?.toUpperCase() + v.slice(1))
    .join(",");
export function catalogParams(
  search: ResultsSearch,
  language: string,
  currency: string,
  featured = false,
) {
  const params = new URLSearchParams({
    lang: language,
    per_page: featured ? "4" : "8",
    page: String(Math.max(1, Math.floor(search.page ?? 1))),
  });
  if (search.city) params.set("city", titleCase(search.city));
  if (search.district && search.district !== "all")
    params.set("district", districtName(search.district) ?? search.district);
  if (search.gender) params.set("gender", titleCase(search.gender));
  if (search.roomType) params.set("room_type", titleCase(search.roomType));
  if (search.university) params.set("university_name", search.university);
  if (search.facilities)
    params.set(
      "facilities",
      search.facilities
        .split(",")
        .map((f) => facilities[f] ?? f)
        .join(","),
    );
  const budget: Record<string, [number | undefined, number | undefined]> = {
    under300: [undefined, 299.99],
    between300and600: [300, 600],
    between600and1000: [600, 1000],
    above1000: [1000.01, undefined],
  };
  const [min, max] = budget[search.monthlyBudget ?? ""] ?? [search.min, search.max];
  if (min !== undefined) params.set("min_price", String(min));
  if (max !== undefined) params.set("max_price", String(max));
  if (min !== undefined || max !== undefined) {
    params.set("currency", "USD");
    params.set("reservation_type", "Monthly");
  }
  if (search.sort === "low" || search.sort === "high") {
    params.set("sort", search.sort);
    params.set("sort_currency", currency);
  }
  return params;
}
export const catalogQuery = (
  search: ResultsSearch,
  language: string,
  currency: string,
  featured = false,
) =>
  queryOptions({
    queryKey: ["public-catalog", search, language, currency, featured],
    retry: 1,
    staleTime: 30000,
    queryFn: async ({ signal }) =>
      catalogSchema.parse(
        await websiteRequest(
          `/public/catalog?${catalogParams(search, language, currency, featured)}`,
          { signal },
        ),
      ),
  });
export const propertyQuery = (slug: string, language: string) =>
  queryOptions({
    queryKey: ["public-property", slug, language],
    retry: false,
    staleTime: 30000,
    queryFn: async ({ signal }) =>
      publicPropertySchema
        .extend({ rooms: z.array(publicRoomSchema) })
        .parse(
          await websiteRequest(
            `/public/properties/by-slug/${encodeURIComponent(slug)}?lang=${language}`,
            { signal },
          ),
        ),
  });
export const roomQuery = (roomId: number, priceId: number | undefined, language: string) =>
  queryOptions({
    queryKey: ["public-room", roomId, priceId, language],
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal }) =>
      publicRoomSchema.parse(
        await websiteRequest(
          `/public/rooms/${roomId}?lang=${language}${priceId ? `&price_id=${priceId}` : ""}`,
          { signal },
        ),
      ),
  });
