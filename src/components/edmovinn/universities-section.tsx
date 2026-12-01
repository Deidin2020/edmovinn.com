import { universityLogoUrl } from "@/lib/university-domains";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, GraduationCap, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import {
  featuredUniversities,
  searchUniversities,
  universities,
  type University,
} from "@/lib/universities";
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
  const { t } = useLanguage();
  return (
    <article className="university-card">
      <UniversityLogo name={university.name} image={image} />
      <h3>{university.name}</h3>
      <p className="university-card-city">
        <MapPin size={14} />
        {t("search.cities.istanbul")}
      </p>
      <Button variant="brandOutline" asChild>
        <Link to="/accommodations" search={{ city: "istanbul", university: university.name }}>
          {t("universities.explore")}
          <ArrowRight />
        </Link>
      </Button>
    </article>
  );
}
export function UniversitiesSection() {
  const { t, settings } = useLanguage();
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const custom = websiteUniversities(settings["university_items"]);
  if (custom) {
    const matches = custom.filter((item) =>
      item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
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
  const list = query.trim() ? searchUniversities(query) : all ? universities : featuredUniversities;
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
      {list.length ? (
        <div className="universities-grid">
          {list.map((u) => (
            <UniversityCard key={u.name} university={u} />
          ))}
        </div>
      ) : (
        <p className="universities-empty">{t("universities.noMatch")}</p>
      )}
      {!query.trim() && (
        <div className="universities-more">
          <Button variant="link" onClick={() => setAll((v) => !v)}>
            {t(all ? "universities.showFewer" : "universities.viewAll")}
            <ArrowRight />
          </Button>
        </div>
      )}
    </section>
  );
}
