import { notFound } from "@tanstack/react-router";
import { Header, Footer } from "./homepage";
import { LanguageProvider, translate, type Language } from "@/lib/localization";
import { publicHead } from "@/lib/public-head";
import { guides, filters, guideSources, relatedGuides } from "@/lib/guides";
export function guideSlug(slug: string) {
  const found = guides.find((x) => x === slug);
  if (!found) throw notFound();
  return found;
}
export function guideHead(slug: string, lang: Language) {
  const key = "guides." + slug + ".";
  const path = (lang === "en" ? "" : "/" + lang) + "/guides/" + slug;
  const home = { en: "Home", tr: "Ana sayfa", ar: "الرئيسية" }[lang];
  return publicHead({
    path,
    crumbs: [
      [home, lang === "ar" ? "/ar" : "/"],
      [translate(lang, key + "0"), path],
    ],
    title:
      (lang === "tr" && slug === guides[1]
        ? translate(lang, "guides.campusTitle")
        : translate(lang, key + "0")) + " | Edmovinn",
    description: translate(lang, key + "1"),
    type: "Article",
  });
}
export function Guide({ slug, lang }: { slug: (typeof guides)[number]; lang: Language }) {
  const t = (key: string) => translate(lang, "guides." + key);
  const copy = (i: number) => t(slug + "." + i);
  const sources = guideSources[slug];
  const prefix = lang === "en" ? "" : "/" + lang;
  return (
    <LanguageProvider pageLanguage={lang}>
      <Header />
      <main className="page-container live-content">
        <header>
          <h1>{copy(0)}</h1>
          <p className="live-copy">{copy(1)}</p>
          {sources && <p className="live-copy">{t("sourceReview")}</p>}
        </header>
        {[2, 4, 6].map((i, section) => (
          <section key={i} className="live-content-section">
            <h2>{copy(i)}</h2>
            <p className="live-copy">{copy(i + 1)}</p>
            {sources?.[section] && (
              <a className="underline" href={sources[section]}>
                {t("sources." + slug + "." + section)}
              </a>
            )}
            {i === 2 && slug === guides[1] && (
              <a
                className="underline"
                href={
                  lang === "tr"
                    ? "https://www.altinbas.edu.tr/iletisim/"
                    : "https://www.altinbas.edu.tr/en/communication/"
                }
              >
                {t("campus")}
              </a>
            )}
          </section>
        ))}
        <a
          className="underline font-semibold"
          aria-label={translate(lang, "housing.explore") + " — " + copy(0)}
          href={(lang === "ar" ? "/ar/accommodations" : "/accommodations") + (filters[slug] ?? "")}
        >
          {translate(lang, "housing.explore")}
        </a>
        <section className="live-content-section">
          <h2>{t("label")}</h2>
          {relatedGuides(slug).map((x) => (
            <p key={x}>
              <a className="underline" href={prefix + "/guides/" + x}>
                {t(x + ".0")}
              </a>
            </p>
          ))}
          <a className="underline" href={prefix + "/faq"}>
            {translate(lang, "footer.help")}
          </a>
        </section>
      </main>
      <Footer />
    </LanguageProvider>
  );
}
