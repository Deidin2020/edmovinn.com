import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import {
  contentImage,
  contentLink,
  contentQuery,
  type ContentPageName,
} from "@/lib/website-content";
import { websiteRequest } from "@/lib/student-api";
import { RemoteState, SiteImage } from "./live-accommodations";
import { WhatsAppContact } from "./whatsapp-contact";

export function ManagedContent({ slug }: { slug: ContentPageName }) {
  const { language, t } = useLanguage();
  const query = useQuery(contentQuery(slug, language));
  if (query.isPending || query.error)
    return (
      <main className="page-container live-content">
        <RemoteState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      </main>
    );
  const page = query.data;
  return (
    <main className="page-container live-content">
      {page ? (
        <>
          <header>
            <h1>{page.title}</h1>
            <p className="live-copy">{page.body}</p>
            {(slug === "about" || slug === "contact") && (
              <a
                className="underline"
                href={language === "ar" ? "/ar/accommodations" : "/accommodations"}
              >
                {t("housing.explore")}
              </a>
            )}
          </header>
          {page.sections.map((section, index) => {
            const src = contentImage(section.image),
              href = contentLink(section.link);
            const body = (
              <>
                <p className="live-copy">{section.body}</p>
                {src && <SiteImage src={src} alt={section.heading || page.title} />}
                {href && section.label && (
                  <Button variant="brandOutline" asChild>
                    <a href={href}>{section.label}</a>
                  </Button>
                )}
              </>
            );
            return slug === "faq" ? (
              <details className="live-faq" key={section.slot ?? index}>
                <summary>{section.heading}</summary>
                {body}
              </details>
            ) : (
              <section
                className={src ? "live-content-section has-image" : "live-content-section"}
                key={section.slot ?? index}
              >
                {section.heading && <h2>{section.heading}</h2>}
                {body}
              </section>
            );
          })}
          {(page.email || page.phone || page.address) && (
            <address className="live-contact-details">
              {page.email && <a href={`mailto:${page.email}`}>{page.email}</a>}
              {page.phone && <a href={`tel:${page.phone}`}>{page.phone}</a>}
              {page.address && <p>{page.address}</p>}
            </address>
          )}
        </>
      ) : (
        <>
          <h1>{slug === "contact" ? t("live.contact") : t("live.contentUnavailable")}</h1>
          {slug !== "contact" && <p>{t("live.contentUnavailable")}</p>}
        </>
      )}
      {slug === "contact" && (
        <>
          <WhatsAppContact inline />
          <ResidenceContactForm />
        </>
      )}
    </main>
  );
}
function ResidenceContactForm() {
  const { t, language } = useLanguage();
  const query = useQuery({
    queryKey: ["contact-residences", language],
    queryFn: ({ signal }) =>
      websiteRequest<{ id: number; name: string }[]>(`/public/contact-options?lang=${language}`, {
        signal,
      }),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      await websiteRequest("/public/messages", {
        method: "POST",
        body: {
          property_id: Number(data.get("property_id")),
          name: data.get("name"),
          email: data.get("email"),
          phone: data.get("phone"),
          message: data.get("message"),
        },
      });
      setSent(true);
      form.reset();
    } catch (error) {
      setError(error instanceof Error ? error.message : t("live.requestError"));
    } finally {
      setBusy(false);
    }
  }
  if (!query.data?.length)
    return (
      <RemoteState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
    );
  return (
    <section className="live-contact-form">
      <h2>{t("live.contact")}</h2>
      <form onSubmit={(event) => void submit(event)} className="live-form">
        <label className="live-field">
          {t("live.chooseResidence")}
          <select name="property_id" required defaultValue="">
            <option value="">{t("live.chooseResidence")}</option>
            {query.data.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="live-form-grid">
          <label className="live-field">
            {t("live.name")}
            <input name="name" autoComplete="name" required maxLength={150} />
          </label>
          <label className="live-field">
            {t("live.email")}
            <input name="email" type="email" autoComplete="email" required maxLength={254} />
          </label>
          <label className="live-field">
            {t("live.phone")}
            <input name="phone" type="tel" autoComplete="tel" maxLength={50} />
          </label>
        </div>
        <label className="live-field">
          {t("live.message")}
          <textarea name="message" required rows={5} maxLength={3000} />
        </label>
        {error && <p role="alert">{error}</p>}
        {sent && <p role="status">{t("live.sent")}</p>}
        <Button type="submit" disabled={busy}>
          {t(busy ? "common.loading" : "live.send")}
        </Button>
      </form>
    </section>
  );
}
export function ManagedFooterContent() {
  const { language } = useLanguage();
  const query = useQuery(contentQuery("footer", language));
  const page = query.data;
  return page ? (
    <div className="live-footer-content">
      <p className="live-copy">{page.body}</p>
      {page.sections.map((s, i) => (
        <div key={s.slot ?? i}>
          {s.heading && <h3>{s.heading}</h3>}
          <p>{s.body}</p>
          {contentLink(s.link) && s.label && <a href={s.link}>{s.label}</a>}
        </div>
      ))}
    </div>
  ) : null;
}
