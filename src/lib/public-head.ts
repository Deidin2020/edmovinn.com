import { origin, canonical, indexableContent } from "./seo";
import hero from "@/assets/student-istanbul.png.asset.json";
import { publicAsset, type PublicProperty } from "./public-catalog";

type Page = {
  path: string;
  title: string;
  description: string;
  image?: string | null | undefined;
  index?: boolean;
  type?: string;
  entity?: Record<string, unknown> | Record<string, unknown>[];
  crumbs?: string[][];
};
export function publicHead({
  path,
  title,
  description,
  image,
  index = true,
  type = "WebPage",
  entity,
  crumbs,
}: Page) {
  const url = origin + path;
  const lang =
    path === "/ar" || path.startsWith("/ar/") ? "ar" : path.startsWith("/tr/") ? "tr" : "en";
  const enPath = lang === "en" ? path : path.slice(3) || "/";
  const languages =
    ["/about-us", "/faq"].includes(enPath) || enPath.startsWith("/guides/")
      ? ["en", "tr", "ar", "x-default"]
      : enPath === "/contact" ||
          enPath === "/" ||
          enPath === "/accommodations" ||
          enPath.startsWith("/accommodations/")
        ? ["en", "ar", "x-default"]
        : [];
  const alternate = languages.map((hrefLang) => ({
    rel: "alternate",
    hrefLang,
    href:
      origin +
      (hrefLang === "ar" || hrefLang === "tr"
        ? "/" + hrefLang + (enPath === "/" ? "" : enPath)
        : enPath),
  }));
  const photo = image || origin + hero.url;
  const graph: Record<string, unknown>[] = [
    {
      "@type": type,
      "@id": url + "#page",
      url,
      name: title,
      description,
      inLanguage: lang,
      isPartOf: { "@id": origin + "/#website" },
      ...(type === "Article"
        ? {
            headline: title.replace(/ \| Edmovinn$/, ""),
            mainEntityOfPage: url,
            publisher: { "@id": origin + "/#organization" },
          }
        : {}),
      ...(entity ? { mainEntity: entity } : {}),
    },
    {
      "@type": "WebSite",
      "@id": origin + "/#website",
      name: "Edmovinn",
      url: origin + "/",
      publisher: { "@id": origin + "/#organization" },
    },
    {
      "@type": "Organization",
      "@id": origin + "/#organization",
      name: "Edmovinn",
      url: origin + "/",
    },
  ];
  if (crumbs)
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, href], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: origin + href,
      })),
    });
  return {
    links: index ? [...canonical(path), ...alternate] : [],
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: type === "Article" ? "article" : "website" },
      { property: "og:site_name", content: "Edmovinn" },
      { property: "og:url", content: url },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: photo },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: photo },
      ...(index
        ? [{ "script:ld+json": { "@context": "https://schema.org", "@graph": graph } }]
        : [{ name: "robots", content: "noindex, follow" }]),
    ],
  };
}
type ManagedPage = NonNullable<Parameters<typeof indexableContent>[0]> & {
  sections?: { heading: string; body: string; visible: number }[];
};
export function contentHead(path: string, data: ManagedPage | null | undefined) {
  if ((path === "/terms" || path === "/privacy") && !indexableContent(data)) {
    return publicHead({
      path,
      index: false,
      title: path === "/terms" ? "Terms | Edmovinn" : "Privacy | Edmovinn",
      description:
        path === "/terms"
          ? "Contact Edmovinn for current housing terms and confirm the conditions of your selected room before booking."
          : "Contact Edmovinn with questions about your personal information or the privacy of your housing request.",
    });
  }
  const title = data?.seo_title || data?.title || "Edmovinn";
  const questions =
    path.endsWith("/faq") && indexableContent(data)
      ? data?.sections
          ?.filter((s) => s.visible === 1 && s.heading.trim() && s.body.trim())
          .map((s) => ({
            "@type": "Question",
            name: s.heading,
            acceptedAnswer: { "@type": "Answer", text: s.body },
          }))
      : undefined;
  return publicHead({
    path,
    index: indexableContent(data),
    ...(questions?.length ? { entity: questions } : {}),
    type: questions?.length
      ? "FAQPage"
      : path.endsWith("/about-us")
        ? "AboutPage"
        : path.endsWith("/contact")
          ? "ContactPage"
          : "WebPage",
    title: /edmovinn|إدموف/i.test(title)
      ? title
      : title +
        (path.startsWith("/ar/")
          ? " | إدموف إن"
          : path.startsWith("/tr/")
            ? " | Edmovinn"
            : " | Edmovinn Student Housing"),
    description:
      data?.seo_description ||
      "Learn about Edmovinn student housing in Istanbul and how to request a room.",
  });
}
export function area(p: PublicProperty) {
  return p.district && p.district !== p.city ? p.district + ", " + p.city : p.city;
}
export function residenceHead(p: PublicProperty | undefined, arabic = false) {
  if (!p) return { links: [], meta: [{ name: "robots", content: "noindex, follow" }] };
  const path = (arabic ? "/ar" : "") + "/accommodations/" + p.slug;
  const gender = p.gender === "Male" ? "Men’s " : p.gender === "Female" ? "Women’s " : "";
  const title =
    p.seo_title && p.seo_title !== p.name
      ? p.seo_title
      : gender + "Student Residence in " + area(p) + " | " + p.name;
  const description =
    p.seo_description && p.seo_description !== "Movinn"
      ? p.seo_description
      : "Explore rooms at " +
        p.name +
        " in " +
        area(p) +
        ". Compare contract prices, deposits and facilities, then choose a room and request your stay.";
  const image = publicAsset(p.image);
  return publicHead({
    path,
    title: arabic && !/[ء-ي]/.test(title) ? p.name + " | سكن طلابي في " + area(p) : title,
    description:
      arabic && !/[ء-ي]/.test(description)
        ? "تعرّف على غرف " +
          p.name +
          " والمرافق وأسعار العقود ومبالغ التأمين. اختر غرفتك وتاريخ الوصول وأرسل طلب حجزك إلى إدارة السكن."
        : description,
    image,
    entity: {
      "@type": "Place",
      name: p.name,
      url: origin + path,
      ...(image ? { image } : {}),
      address: {
        "@type": "PostalAddress",
        streetAddress: p.address,
        addressLocality: p.city,
        addressCountry: p.country,
      },
    },
    crumbs: [
      arabic ? ["الرئيسية", "/ar"] : ["Home", "/"],
      arabic ? ["المساكن", "/ar/accommodations"] : ["Accommodations", "/accommodations"],
      [p.name, path],
    ],
  });
}
