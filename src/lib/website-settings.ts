/** Empty settings retain the existing approved copy; explicit zero hides a section. */
export const uiKeys: Record<string, string> = {
  "header.home": "nav_home",
  "header.accommodations": "nav_accommodations",
  "header.universities": "nav_universities",
  "header.howItWorks": "nav_how_it_works",
  "header.about": "nav_about",
  "header.login": "nav_login",
  "header.signup": "nav_signup",
  "portal.dashboard": "nav_dashboard",
  "header.listProperty": "nav_list_property",
  "footer.tagline": "footer_description",
  "hero.title": "hero_title",
  "hero.description": "hero_description",
  "featured.title": "featured_title",
  "featured.viewAll": "featured_link",
  "universities.title": "universities_title",
  "universities.subtitle": "universities_description",
  "why.title": "why_title",
  "why.subtitle": "why_description",
  "how.title": "how_title",
  "how.subtitle": "how_description",
  "search.district": "search_district",
  "search.gender": "search_gender",
  "search.roomType": "search_room_type",
  "search.budget": "search_budget",
  "search.submit": "search_submit",
};
for (const [group, prefix, keys] of [
  ["quickBenefits", "quick", ["studentFocused", "verified", "easy", "support"]],
  ["why", "why", ["smartSearch", "verified", "tracking", "payments", "support", "ai"]],
  ["how", "step", ["search", "compare", "book"]],
] as const)
  keys.forEach((key, index) => {
    uiKeys[`${group}.${key}.title`] = `${prefix}${index + 1}_title`;
    uiKeys[`${group}.${key}.description`] = `${prefix}${index + 1}_description`;
  });

export type WebsiteUniversity = { name: string; image: string; visible: number };
export function websiteUniversities(value?: string): WebsiteUniversity[] | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((u): u is WebsiteUniversity =>
      Boolean(
        u &&
        typeof u === "object" &&
        typeof u.name === "string" &&
        typeof u.image === "string" &&
        u.visible === 1,
      ),
    );
  } catch {
    return null;
  }
}
