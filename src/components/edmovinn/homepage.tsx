import {
  CONTACT_ADDRESS as DEFAULT_ADDRESS,
  CONTACT_EMAIL as DEFAULT_EMAIL,
  CONTACT_PHONE as DEFAULT_PHONE,
  CONTACT_PHONE_DISPLAY as DEFAULT_PHONE_DISPLAY,
  LIST_PROPERTY_URL as DEFAULT_LIST_URL,
  WHATSAPP_URL as DEFAULT_WHATSAPP,
} from "@/lib/contact";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BedDouble,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  Facebook,
  Globe,
  GraduationCap,
  Headphones,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Twitter,
  UserRound,
  UsersRound,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import {
  budgetOptions,
  initialFilters,
  prepareSearchParams,
  roomTypes,
  validateFilters,
  type SearchFilters,
} from "@/lib/accommodation-search";
import { DistrictSelect } from "./district-select";
import logo from "@/assets/edmovinn-logo.png.asset.json";
import { footerGuides } from "@/lib/guides";
import hero from "@/assets/student-istanbul.png.asset.json";
import { FeaturedLiveAccommodations } from "./live-accommodations";
import { Link, useNavigate } from "@tanstack/react-router";
import { validateResultsSearch } from "@/lib/accommodation-results";
import { AuthenticationModal } from "./authentication";
import { useBookingAccount } from "@/lib/booking-account";
import { ManagedFooterContent } from "./managed-content";

function Logo({ footer = false }: { footer?: boolean }) {
  const { t, settings, language } = useLanguage();
  return (
    <Link
      to={language === "ar" ? "/ar" : "/"}
      hash="home"
      className={`brand-logo ${footer ? "footer-logo" : ""}`}
      aria-label={t("common.brand")}
    >
      <img
        src={settings["logo_url"] || logo.url}
        alt={settings["logo_alt"] || t("common.brand")}
        onError={(event) => {
          event.currentTarget.onerror = null;
          event.currentTarget.src = logo.url;
        }}
      />
    </Link>
  );
}
function useContact() {
  const { settings } = useLanguage();
  const whatsapp = settings["whatsapp_url"] || DEFAULT_WHATSAPP;
  return {
    CONTACT_EMAIL: settings["contact_email"] || DEFAULT_EMAIL,
    CONTACT_PHONE: settings["contact_phone"] || DEFAULT_PHONE,
    CONTACT_PHONE_DISPLAY: settings["contact_phone"] || DEFAULT_PHONE_DISPLAY,
    CONTACT_ADDRESS: settings["contact_address"] || DEFAULT_ADDRESS,
    WHATSAPP_URL: whatsapp,
    LIST_PROPERTY_URL:
      settings["nav_list_property_href"] ||
      (settings["whatsapp_url"]
        ? `${whatsapp}${whatsapp.includes("?") ? "&" : "?"}text=${encodeURIComponent("Hello Edmovinn, I would like to list my property.")}`
        : DEFAULT_LIST_URL),
  };
}
function LanguageSwitcher({ footer = false }: { footer?: boolean }) {
  const { t, language, setLanguage } = useLanguage();
  return (
    <label className={`language-switch ${footer ? "footer-language" : ""}`}>
      <Globe size={17} />
      <span className="sr-only">{t("common.language")}</span>
      <select
        aria-label={t("common.language")}
        value={language}
        onChange={(e) =>
          setLanguage(e.target.value === "ar" ? "ar" : e.target.value === "tr" ? "tr" : "en")
        }
      >
        <option value="en">EN</option>
        <option value="tr">TR</option>
        <option value="ar">عربي</option>
      </select>
      <ChevronDown size={12} />
    </label>
  );
}
function CurrencySwitcher() {
  const { t, currency, setCurrency } = useLanguage();
  return (
    <label className="language-switch currency-switch">
      <span className="sr-only">{t("common.currency")}</span>
      <select
        aria-label={t("common.currency")}
        value={currency}
        onChange={(e) => setCurrency(e.target.value === "TRY" ? "TRY" : "USD")}
      >
        <option value="USD">USD $</option>
        <option value="TRY">TRY ₺</option>
      </select>
      <ChevronDown size={12} />
    </label>
  );
}
function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const { t, settings, language } = useLanguage();
  const links = [
    { key: "home", label: "header.home", path: "/#home" },
    { key: "accommodations", label: "header.accommodations", path: "/accommodations" },
    { key: "universities", label: "header.universities", path: "/#universities" },
    { key: "how_it_works", label: "header.howItWorks", path: "/#how-it-works" },
    {
      key: "about",
      label: "header.about",
      path: language === "en" ? "/about-us" : "/" + language + "/about-us",
    },
  ];
  return (
    <nav aria-label={t("header.menu")} className="main-navigation">
      {links.map(({ key, label, path }, index) => (
        <Button key={key} variant={index === 0 ? "link" : "ghost"} asChild>
          <a
            href={
              language === "ar"
                ? key === "about"
                  ? path
                  : "/ar" + path.replace("/#", "#")
                : settings[`nav_${key}_href`] || path
            }
            onClick={onNavigate}
          >
            {t(label)}
          </a>
        </Button>
      ))}
    </nav>
  );
}
export function Header({ studentPortal = false }: { studentPortal?: boolean } = {}) {
  const { t, rateStatus, settings } = useLanguage();
  const { LIST_PROPERTY_URL } = useContact();
  const account = useBookingAccount();
  const signedIn = studentPortal || Boolean(account.data);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>("a,button,select")?.focus();
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [open]);
  return (
    <>
      <header className="site-header">
        <div className="page-container header-inner">
          <Logo />
          <div className="desktop-navigation">
            <Navigation />
          </div>
          <div className="header-actions">
            <LanguageSwitcher />
            <CurrencySwitcher />
            <Button variant="brandOutline" asChild>
              <a href={LIST_PROPERTY_URL} target="_blank" rel="noopener noreferrer">
                {t("header.listProperty")}
              </a>
            </Button>
            {signedIn ? (
              <Button variant="ghost" asChild>
                <a href={settings["nav_dashboard_href"] || "/dashboard"}>
                  <UserRound />
                  {t("portal.dashboard")}
                </a>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <a href={settings["nav_login_href"] || "/auth?mode=login"}>
                    <UserRound />
                    {t("header.login")}
                  </a>
                </Button>
                <Button asChild>
                  <a href={settings["nav_signup_href"] || "/auth?mode=signup"}>
                    {t("header.signup")}
                  </a>
                </Button>
              </>
            )}
          </div>
          <div className="mobile-actions">
            <CurrencySwitcher />
            <Button variant="ghost" size="icon" asChild>
              {signedIn ? (
                <a
                  href={settings["nav_dashboard_href"] || "/dashboard"}
                  aria-label={t("header.account")}
                >
                  <UserRound />
                </a>
              ) : (
                <a
                  href={settings["nav_login_href"] || "/auth?mode=login"}
                  aria-label={t("header.account")}
                >
                  <UserRound />
                </a>
              )}
            </Button>
            <Button
              ref={trigger}
              variant="ghost"
              size="icon"
              aria-label={open ? t("common.close") : t("header.menu")}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {open && (
          <div id="mobile-navigation" ref={menuRef} className="mobile-navigation">
            <Navigation onNavigate={() => setOpen(false)} />
            <div className="mobile-menu-actions">
              <LanguageSwitcher />
              <CurrencySwitcher />
              <Button variant="brandOutline" asChild>
                <a href={LIST_PROPERTY_URL} target="_blank" rel="noopener noreferrer">
                  {t("header.listProperty")}
                </a>
              </Button>
              {signedIn ? (
                <Button asChild>
                  <a href={settings["nav_dashboard_href"] || "/dashboard"}>
                    {t("portal.dashboard")}
                  </a>
                </Button>
              ) : (
                <>
                  <Button asChild>
                    <a href={settings["nav_signup_href"] || "/auth?mode=signup"}>
                      {t("header.signup")}
                    </a>
                  </Button>
                  <Button variant="ghost" asChild>
                    <a href={settings["nav_login_href"] || "/auth?mode=login"}>
                      {t("header.login")}
                    </a>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>
      {rateStatus !== "ready" && (
        <div className="currency-status" role="status">
          <p className="page-container">
            {t(
              rateStatus === "loading"
                ? "common.conversionPending"
                : "common.conversionUnavailable",
            )}
          </p>
        </div>
      )}
      <AuthenticationModal />
    </>
  );
}
export function Hero() {
  const { t, settings } = useLanguage();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img
        className="hero-photo"
        src={settings["hero_image"] || "/images/istanbul-student-housing-1024.webp"}
        width={2060}
        height={763}
        sizes="(max-width: 960px) 960px, 100vw"
        srcSet={
          settings["hero_image"]
            ? undefined
            : "/images/istanbul-student-housing-1024.webp 1024w, /images/istanbul-student-housing-2060.webp 2060w"
        }
        alt={settings["hero_image_alt"] || ""}
        fetchPriority="high"
        onError={(event) => {
          event.currentTarget.onerror = null;
          event.currentTarget.removeAttribute("srcset");
          if (!event.currentTarget.src.endsWith(hero.url)) event.currentTarget.src = hero.url;
        }}
      />
      <div className="page-container hero-inner">
        <div className="hero-copy">
          <h1 id="hero-title">{t("hero.title")}</h1>
          <p>{t("hero.description")}</p>
        </div>
      </div>
    </section>
  );
}
export function AccommodationSearch() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [message, setMessage] = useState<string | null>(null);
  function update(key: keyof SearchFilters, value: string) {
    setFilters((old) => ({ ...old, [key]: value }));
    setMessage(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const error = validateFilters(filters);
    if (error) {
      setMessage(error);
      return;
    }
    void navigate({
      to: language === "ar" ? "/ar/accommodations" : "/accommodations",
      search: validateResultsSearch(Object.fromEntries(prepareSearchParams(filters))),
    });
  }
  const fields: {
    key: "gender" | "roomType" | "budget";
    label: string;
    placeholder: string;
    icon: LucideIcon;
    options: readonly string[];
  }[] = [
    {
      key: "gender",
      label: "search.gender",
      placeholder: "search.genderPlaceholder",
      icon: UsersRound,
      options: ["male", "female"],
    },
    {
      key: "roomType",
      label: "search.roomType",
      placeholder: "search.anyRoom",
      icon: BedDouble,
      options: roomTypes,
    },
    {
      key: "budget",
      label: "search.budget",
      placeholder: "search.anyBudget",
      icon: Wallet,
      options: budgetOptions,
    },
  ];
  return (
    <div className="page-container search-container">
      <form className="accommodation-search" onSubmit={submit} noValidate>
        <div className="search-fields">
          <DistrictSelect
            value={filters.district ?? ""}
            onChange={(value) => update("district", value)}
          />
          {fields.map(({ key, label, placeholder, icon: Icon, options }) => (
            <div className="search-field" key={key}>
              <label htmlFor={key}>
                <Icon size={18} />
                {t(label)}
              </label>
              <div className="select-wrap">
                <select id={key} value={filters[key]} onChange={(e) => update(key, e.target.value)}>
                  <option value="">{t(placeholder)}</option>
                  {options.map((option) => (
                    <option key={option} value={option}>
                      {t(`search.${option}`)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </div>
            </div>
          ))}
          <Button type="submit" variant="search" className="search-submit">
            <Search size={21} />
            {t("search.submit")}
          </Button>
        </div>
        {message && (
          <p
            className={`search-message ${message === "search.searchUnavailable" ? "" : "validation-message"}`}
            role="status"
          >
            {t(message)}
          </p>
        )}
      </form>
    </div>
  );
}
const quickBenefits: { key: string; icon: LucideIcon }[] = [
  { key: "studentFocused", icon: GraduationCap },
  { key: "verified", icon: ShieldCheck },
  { key: "easy", icon: Zap },
  { key: "support", icon: Headphones },
];
export function QuickBenefits() {
  const { t } = useLanguage();
  return (
    <section className="page-container quick-benefits">
      {quickBenefits.map(({ key, icon: Icon }) => (
        <div className="quick-benefit" key={key}>
          <Icon size={31} strokeWidth={1.7} />
          <div>
            <h2>{t(`quickBenefits.${key}.title`)}</h2>
            <p>{t(`quickBenefits.${key}.description`)}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
export function FeaturedAccommodations() {
  const { t, settings, language } = useLanguage();
  return (
    <section
      id="accommodations"
      className="page-container featured-section"
      aria-labelledby="featured-title"
    >
      <div className="section-heading">
        <h2 id="featured-title">{t("featured.title")}</h2>
        <Button variant="link" asChild>
          <a
            href={
              language === "ar"
                ? "/ar/accommodations"
                : settings["featured_href"] || "/accommodations"
            }
          >
            {t("featured.viewAll")}
            <ArrowRight />
          </a>
        </Button>
      </div>
      <FeaturedLiveAccommodations />
    </section>
  );
}
const whyBenefits: { key: string; icon: LucideIcon }[] = [
  { key: "smartSearch", icon: Search },
  { key: "verified", icon: MapPin },
  { key: "tracking", icon: ShieldCheck },
  { key: "payments", icon: Star },
  { key: "support", icon: UsersRound },
  { key: "ai", icon: Sparkles },
];
export function WhyChooseEdmovinn() {
  const { t } = useLanguage();
  return (
    <section className="page-container why-section" aria-labelledby="why-title">
      <div className="center-heading">
        <h2 id="why-title">{t("why.title")}</h2>
        <span className="heading-accent" />
        <p>{t("why.subtitle")}</p>
      </div>
      <div className="why-grid">
        {whyBenefits.map(({ key, icon: Icon }) => (
          <article className="benefit-card" key={key}>
            <Icon size={27} strokeWidth={1.8} />
            <h3>{t(`why.${key}.title`)}</h3>
            <p>{t(`why.${key}.description`)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
export function HowItWorks() {
  const { t } = useLanguage();
  const steps: { key: string; icon: LucideIcon }[] = [
    { key: "search", icon: Search },
    { key: "compare", icon: Layers },
    { key: "book", icon: CalendarCheck },
  ];
  return (
    <section id="how-it-works" className="page-container how-section" aria-labelledby="how-title">
      <div className="center-heading">
        <h2 id="how-title">{t("how.title")}</h2>
        <span className="heading-accent" />
        <p>{t("how.subtitle")}</p>
      </div>
      <div className="steps-grid">
        {steps.map(({ key, icon: Icon }, index) => (
          <article className="step-card" key={key}>
            <div className="step-icon">
              <Icon size={31} strokeWidth={1.7} />
            </div>
            <div>
              <span className="step-number">0{index + 1}</span>
              <h3>{t(`how.${key}.title`)}</h3>
              <p>{t(`how.${key}.description`)}</p>
            </div>
            {index < 2 && <ChevronRight className="step-arrow" size={22} />}
          </article>
        ))}
      </div>
    </section>
  );
}
export function Footer() {
  const { t, settings, language } = useLanguage();
  const {
    CONTACT_EMAIL,
    CONTACT_PHONE,
    CONTACT_PHONE_DISPLAY,
    CONTACT_ADDRESS,
    WHATSAPP_URL,
    LIST_PROPERTY_URL,
  } = useContact();
  const socials: { key: string; icon: LucideIcon }[] = [
    { key: "instagram", icon: Instagram },
    { key: "facebook", icon: Facebook },
    { key: "x", icon: Twitter },
    { key: "linkedin", icon: Linkedin },
  ];
  const groups = [
    {
      title: "footer.explore",
      links: [
        { key: "header.accommodations", href: "accommodations" },
        { key: "header.universities", href: "#universities" },
        { key: "header.howItWorks", href: "#how-it-works" },
      ],
    },
    {
      title: "footer.partners",
      links: [{ key: "header.listProperty", external: LIST_PROPERTY_URL }],
    },
    {
      title: "footer.contact",
      links: [
        { key: "footer.whatsappChat", external: WHATSAPP_URL },
        { key: "footer.help", page: language === "en" ? "/faq" : "/" + language + "/faq" },
      ],
    },
    {
      title: "guides.label",
      links: footerGuides.map((slug) => ({
        key: "guides." + slug + ".0",
        page: (language === "en" ? "" : "/" + language) + "/guides/" + slug,
      })),
    },
    { title: "footer.company", links: [{ key: "footer.about", to: "/about-us" }] },
    {
      title: "footer.legal",
      links: [
        { key: "footer.privacy", page: "/privacy" },
        { key: "footer.terms", page: "/terms" },
        { key: "live.contact", page: language === "ar" ? "/ar/contact" : "/contact" },
      ],
    },
  ];
  return (
    <footer className="site-footer">
      <div className="page-container">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo footer />
            <p>{t("footer.tagline")}</p>
            <address className="footer-contact">
              <a href={`mailto:${CONTACT_EMAIL}`}>
                <Mail size={15} />
                {CONTACT_EMAIL}
              </a>
              <a href={`tel:${CONTACT_PHONE}`} dir="ltr">
                <Phone size={15} />
                {CONTACT_PHONE_DISPLAY}
              </a>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" dir="ltr">
                <MessageCircle size={15} />
                {t("footer.whatsappChat")}
              </a>
              <span>
                <MapPin size={15} />
                {CONTACT_ADDRESS}
              </span>
            </address>
            <div className="footer-social" aria-label={t("footer.social")}>
              <span className="footer-social-title">{t("footer.followUs")}</span>
              <div className="footer-social-icons">
                {socials.map(({ key, icon: Icon }) =>
                  settings[key + "_url"] ? (
                    <a
                      key={key}
                      href={settings[key + "_url"]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("footer.socials." + key)}
                    >
                      <Icon size={16} />
                    </a>
                  ) : (
                    <button
                      key={key}
                      type="button"
                      disabled
                      title={t("footer.socialSoon")}
                      aria-label={t("footer.socials." + key)}
                    >
                      <Icon size={16} />
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>
          {groups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h2>{t(group.title)}</h2>
              {group.links.map((link) =>
                "page" in link && typeof link.page === "string" ? (
                  <Button key={link.key} variant="link" asChild>
                    <a href={link.page}>{t(link.key)}</a>
                  </Button>
                ) : "external" in link && typeof link.external === "string" ? (
                  <Button key={link.key} variant="link" asChild>
                    <a href={link.external} target="_blank" rel="noopener noreferrer">
                      {t(link.key)}
                    </a>
                  </Button>
                ) : "to" in link && link.to === "/about-us" ? (
                  <Button key={link.key} variant="link" asChild>
                    <a
                      href={
                        language === "ar"
                          ? "/ar/about-us"
                          : settings["nav_about_href"] ||
                            (language === "en" ? "/about-us" : "/" + language + "/about-us")
                      }
                    >
                      {t(link.key)}
                    </a>
                  </Button>
                ) : "href" in link && typeof link.href === "string" ? (
                  <Button key={link.key} variant="link" asChild>
                    <a
                      href={
                        language === "ar"
                          ? "/ar" + (link.href.startsWith("#") ? "" : "/") + link.href
                          : settings[
                              link.key === "header.accommodations"
                                ? "nav_accommodations_href"
                                : link.key === "header.universities"
                                  ? "nav_universities_href"
                                  : "nav_how_it_works_href"
                            ] || "/" + link.href
                      }
                    >
                      {t(link.key)}
                    </a>
                  </Button>
                ) : (
                  <Button key={link.key} variant="link" disabled>
                    {t(link.key)}
                  </Button>
                ),
              )}
            </div>
          ))}
        </div>
        <ManagedFooterContent />
        <div className="footer-bottom">
          <p>{t("footer.copyright")}</p>
          <LanguageSwitcher footer />
        </div>
      </div>
    </footer>
  );
}
