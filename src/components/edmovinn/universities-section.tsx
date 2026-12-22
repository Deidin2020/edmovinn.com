import { inventoryText } from "@/lib/localization";
import { universityLogoUrl } from "@/lib/university-domains";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, GraduationCap, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import { universities, type University } from "@/lib/universities";
import { useQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/public-catalog";
import { websiteUniversities } from "@/lib/website-settings";

function UniversityLogo({ name, image }: { name: string; image?: string | undefined }) {
  const [failed, setFailed] = useState(false);
  const src = image || universityLogoUrl(name);
  return (
    <div className="university-card-icon" aria-hidden="true">
      {src && !failed ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          width={40}
          height={40}
          onError={() => setFailed(true)}
        />
      ) : (
        <GraduationCap size={28} strokeWidth={1.7} />
      )}
    </div>
  );
}
function UniversityCard({
  university,
  image,
}: {
  university: University;
  image?: string | undefined;
}) {
  const { t, language } = useLanguage();
  return (
    <article className="university-card">
      <UniversityLogo name={university.name} image={image} />
      <h3>{inventoryText(language, university.name)}</h3>
      <p className="university-card-city">
        <MapPin size={14} />
        {t("search.cities.istanbul")}
      </p>
      <Button variant="brandOutline" asChild>
        <Link
          to={language === "ar" ? "/ar/accommodations" : "/accommodations"}
          search={{ university: university.name }}
        >
          {t("universities.explore")}
          <ArrowRight />
        </Link>
      </Button>
    </article>
  );
}
export function UniversitiesSection() {
  const { t, settings, language, currency } = useLanguage();
  const { data } = useQuery(catalogQuery({}, language, currency, true));
  const [query, setQuery] = useState("");
  const allowed = data?.facets["university_name"] ?? [];
  const configured = websiteUniversities(settings["university_items"]);
  const custom = configured
    ? configured.filter((u) => allowed.includes(u.name))
    : allowed.map((name) => ({ name, image: "" }));
  if (!custom.length) return null;
  const matches = custom.filter((item) =>
    (item.name + " " + inventoryText(language, item.name))
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  return (
    <section
      id="universities"
      className="page-container universities-section"
      aria-labelledby="universities-title"
    >
      <div className="center-heading">
        <h2 id="universities-title">{t("universities.title")}</h2>
        <span className="heading-accent" />
        <p>{t("universities.subtitle")}</p>
      </div>
      <div className="universities-search">
        <Search size={17} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("universities.searchPlaceholder")}
          aria-label={t("universities.searchPlaceholder")}
        />
      </div>
      {matches.length ? (
        <div className="universities-grid">
          {matches.map((u, index) => (
            <UniversityCard
              key={`${u.name}-${index}`}
              image={u.image}
              university={
                universities.find((existing) => existing.name === u.name) ??
                ({ name: u.name, city: "istanbul", campuses: [] } as University)
              }
            />
          ))}
        </div>
      ) : (
        <p className="universities-empty">{t("universities.noMatch")}</p>
      )}
    </section>
  );
}
