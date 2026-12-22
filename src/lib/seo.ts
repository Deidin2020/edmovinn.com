export const origin = "https://edmovinn.com";
export function canonical(path: string) {
  return [{ rel: "canonical", href: origin + path }];
}

export function indexableContent(
  page:
    | { published: number; title: string; seo_title: string; seo_description: string }
    | null
    | undefined,
) {
  return (
    !!page?.published &&
    !/\bEdmovy\b/i.test(page.seo_description) &&
    !/\b(demo|placeholder)\b/i.test([page.title, page.seo_title, page.seo_description].join(" "))
  );
}
