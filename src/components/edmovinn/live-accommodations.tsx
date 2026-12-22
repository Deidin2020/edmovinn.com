import { inventoryText } from "@/lib/localization";
import { recordStep } from "@/lib/booking-metrics";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  MapPin,
  BedDouble,
  Images,
  X,
  Check,
  TrainFront,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import {
  catalogQuery,
  propertyQuery,
  publicAsset,
  type PublicProperty,
  type PublicRoom,
} from "@/lib/public-catalog";
import { type ResultsSearch, type ResultsPatch } from "@/lib/accommodation-results";
import { AccommodationSearchBar } from "./accommodation-results";
import { TenantFavorite } from "./tenant-favorite";
import { HousingLabel } from "./housing-label";
import { area } from "@/lib/public-head";
import { saveRoomIntent } from "@/lib/auth-ui";

export function RemoteState({
  pending,
  error,
  retry,
}: {
  pending?: boolean;
  error?: unknown;
  retry?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="live-state" role={error ? "alert" : "status"}>
      <p>{t(pending ? "common.loading" : error ? "live.loadError" : "live.noResults")}</p>
      {Boolean(error) && retry && (
        <Button variant="outline" onClick={retry}>
          {t("live.retry")}
        </Button>
      )}
    </div>
  );
}
export function SiteImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 640px) 95vw, 420px",
  priority = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const responsive = src?.match(/\/api\/v1\/public\/media\/\d+$/);
  return src && !failed ? (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      sizes={responsive ? sizes : undefined}
      srcSet={
        responsive
          ? [480, 960, 1600].map((w) => src + "?width=" + w + " " + w + "w").join(", ")
          : undefined
      }
      onError={(e) => {
        if (e.currentTarget.hasAttribute("srcset")) {
          e.currentTarget.removeAttribute("srcset");
          e.currentTarget.src = src;
        } else setFailed(true);
      }}
    />
  ) : (
    <div className={`live-photo-empty ${className}`} role="img" aria-label={alt}>
      <Building2 size={36} />
    </div>
  );
}
function LiveGender({ value }: { value: string }) {
  return value === "Male" || value === "Female" ? (
    <HousingLabel genderKey={value === "Male" ? "search.male" : "search.female"} />
  ) : (
    <span className="room-contract-badge">{value}</span>
  );
}
function PropertyCard({ property }: { property: PublicProperty }) {
  const { t, money, contractMoney, language } = useLanguage();
  return (
    <article className="accommodation-card">
      <div className="accommodation-image">
        <Link
          to={language === "ar" ? "/ar/accommodations/$slug" : "/accommodations/$slug"}
          params={{ slug: property.slug }}
        >
          <SiteImage
            src={publicAsset(property.image)}
            alt={[property.name, t("housing.residence"), area(property)].join(" · ")}
          />
        </Link>
        <span className="card-gender">
          <LiveGender value={property.gender} />
        </span>
        <TenantFavorite kind="property" id={property.id} />
      </div>
      <div className="accommodation-content">
        <h3>
          <Link
            to={language === "ar" ? "/ar/accommodations/$slug" : "/accommodations/$slug"}
            params={{ slug: property.slug }}
          >
            {inventoryText(language, property.name)}
          </Link>
        </h3>
        <p className="accommodation-location">
          <MapPin size={14} />
          {inventoryText(language, area(property))}
        </p>
        <div className="live-card-prices">
          {property.price_summaries?.length ? (
            property.price_summaries.map((p) => (
              <p
                key={`${p.currency}-${inventoryText(language, p.contract)}`}
                className="accommodation-price"
              >
                {t("featured.from")} <strong>{money(p.price, p.currency)}</strong>{" "}
                <span>/ {inventoryText(language, p.contract)}</span>
                <small className="live-source-price">
                  {t("common.contractCurrency")}: {contractMoney(p.price, p.currency)}
                </small>
              </p>
            ))
          ) : (
            <p>{t("live.priceOnRequest")}</p>
          )}
        </div>
        <p className="live-facility-summary">
          {property.facilities
            .slice(0, 4)
            .map((f) => inventoryText(language, f))
            .join(" · ")}
        </p>
        <Button variant="brandOutline" className="details-button" asChild>
          <Link
            to={language === "ar" ? "/ar/accommodations/$slug" : "/accommodations/$slug"}
            params={{ slug: property.slug }}
          >
            {t("featured.viewDetails")}
          </Link>
        </Button>
      </div>
    </article>
  );
}
export function FeaturedLiveAccommodations() {
  const { language, currency } = useLanguage();
  const query = useQuery(catalogQuery({}, language, currency, true));
  if (!query.data || !query.data.accommodations.length)
    return (
      <RemoteState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
    );
  return (
    <div className="accommodation-grid">
      {query.data.accommodations.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
}
export function LiveAccommodationResults({
  search,
  update,
}: {
  search: ResultsSearch;
  update: (patch: ResultsPatch) => void;
}) {
  const { t, language, currency } = useLanguage();
  const query = useQuery(catalogQuery(search, language, currency));
  const page = query.data?.accommodations_pagination;
  const selected = search.facilities?.split(",").filter(Boolean) ?? [];
  return (
    <main className="results-page">
      <div className="page-container">
        <AccommodationSearchBar search={search} update={update} />
        <div className="live-results-heading">
          <div>
            <h1>{t("housing.directory")}</h1>
            {page && (
              <p aria-live="polite">
                {page.total_records} {t("live.residencesFound")}
              </p>
            )}
          </div>
          <label className="live-field">
            {t("live.sort")}
            <select
              value={search.sort ?? ""}
              onChange={(e) => update({ sort: e.target.value, page: 1 })}
            >
              <option value="">{t("live.latest")}</option>
              <option value="low">
                {t("live.lowPrice")} ({currency})
              </option>
              <option value="high">
                {t("live.highPrice")} ({currency})
              </option>
            </select>
          </label>
        </div>
        <details className="live-filters">
          <summary>
            {t("details.facilities")}
            {selected.length ? ` (${selected.length})` : ""}
          </summary>
          <div className="live-filter-options">
            {query.data?.facets["facilities"]?.map((facility) => (
              <label key={inventoryText(language, facility)}>
                <input
                  type="checkbox"
                  checked={selected.includes(facility)}
                  onChange={(e) =>
                    update({
                      facilities: (e.target.checked
                        ? [...selected, facility]
                        : selected.filter((f) => f !== facility)
                      ).join(","),
                      page: 1,
                    })
                  }
                />
                {inventoryText(language, facility)}
              </label>
            ))}
          </div>
        </details>
        {search.university && (
          <p className="live-search-context">
            {search.university}
            <Button
              variant="link"
              onClick={() => update({ university: undefined, campus: undefined, page: 1 })}
            >
              {t("live.clear")}
            </Button>
          </p>
        )}
        {!query.data || !query.data.accommodations.length ? (
          <RemoteState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
        ) : (
          <div className="accommodation-grid live-results-grid">
            <h2 className="sr-only">{t("header.accommodations")}</h2>
            {query.data.accommodations.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
        {page && page.last_page > 1 && (
          <nav className="results-pagination" aria-label={t("live.pages")}>
            <Button
              variant="outline"
              disabled={page.current_page <= 1}
              onClick={() => update({ page: page.current_page - 1 })}
            >
              <ArrowLeft />
              {t("details.previous")}
            </Button>
            <span>
              {page.current_page} / {page.last_page}
            </span>
            <Button
              variant="outline"
              disabled={!page.has_more}
              onClick={() => update({ page: page.current_page + 1 })}
            >
              {t("details.next")}
              <ArrowRight />
            </Button>
          </nav>
        )}
      </div>
    </main>
  );
}
function Gallery({
  photos,
  title,
  featured = false,
}: {
  photos: PublicProperty["media"];
  title: string;
  featured?: boolean;
}) {
  const { t, language } = useLanguage();
  const caption = (source?: string | null) => {
    if (!source || source === "MovInn") return "";
    const text = inventoryText(language, source);
    return title.startsWith(text) ? "" : text;
  };
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  if (!photos.length) return <SiteImage alt={t("live.noPhoto")} />;
  const step = (delta: number) =>
    setActive((index) => (index + delta + photos.length) % photos.length);
  return (
    <div className="residence-gallery-wrap">
      <div className="residence-gallery">
        {photos.slice(0, 5).map((photo, index) => (
          <button
            className="residence-photo"
            type="button"
            key={photo.id}
            onClick={() => {
              setActive(index);
              dialog.current?.showModal();
            }}
            aria-label={`${t("details.photos")} ${index + 1}`}
          >
            <SiteImage
              src={publicAsset(photo.url)}
              priority={featured && index === 0}
              sizes={featured ? "(max-width: 720px) 95vw, 600px" : "(max-width: 640px) 95vw, 360px"}
              alt={[title, caption(photo.caption), t("housing.photo") + " " + (index + 1)]
                .filter(Boolean)
                .join(" · ")}
            />
          </button>
        ))}
      </div>
      <Button
        variant="outline"
        className="residence-gallery-all"
        onClick={() => dialog.current?.showModal()}
      >
        <Images />
        {t("details.viewPhotos")} ({photos.length})
      </Button>
      <dialog
        ref={dialog}
        className="residence-lightbox"
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        <div className="residence-lightbox-inner">
          <div className="residence-lightbox-heading">
            <h2>{title}</h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("common.close")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </Button>
          </div>
          <div className="residence-lightbox-image">
            <SiteImage
              src={publicAsset(photos[active]?.url)}
              sizes="95vw"
              alt={[
                title,
                caption(photos[active]?.caption),
                t("housing.photo") + " " + (active + 1),
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          </div>
          <div className="residence-lightbox-controls">
            <Button
              variant="outline"
              disabled={photos.length < 2}
              aria-label={t("details.previous")}
              onClick={() => step(-1)}
            >
              <ArrowLeft />
            </Button>
            <span aria-live="polite">
              {active + 1} / {photos.length}
            </span>
            <Button
              variant="outline"
              disabled={photos.length < 2}
              aria-label={t("details.next")}
              onClick={() => step(1)}
            >
              <ArrowRight />
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
function RoomOffer({
  room,
  selected,
  onSelect,
}: {
  room: PublicRoom;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t, money, contractMoney, language } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  return (
    <article className={`room-option-card ${selected ? "is-selected" : ""}`}>
      <div className="room-option-photo">
        <Gallery photos={room.media} title={inventoryText(language, room.name)} />
        <TenantFavorite kind="room" id={room.id} />
      </div>
      <div className="room-option-body">
        <span className="room-contract-badge">
          {inventoryText(language, room.reservation_type)}
        </span>
        <h3>{inventoryText(language, room.name)}</h3>
        <dl className="room-option-facts">
          <div>
            <dt>
              <BedDouble />
              {t("live.capacity")}
            </dt>
            <dd>
              {room.capacity} · {inventoryText(language, room.room_type)}
            </dd>
          </div>
          {room.area && (
            <div>
              <dt>{t("details.size")}</dt>
              <dd>{room.area} m²</dd>
            </div>
          )}
          {room.available_from && (
            <div>
              <dt>{t("details.availableFrom")}</dt>
              <dd>{room.available_from}</dd>
            </div>
          )}
        </dl>
        <div className="room-option-terms">
          <div>
            <span>{t("live.contractPrice")}</span>
            <p>
              <strong>{room.price === null ? "—" : money(room.price, room.currency)}</strong>
            </p>
            {room.price !== null && (
              <small className="live-source-price">
                {t("common.contractCurrency")}: {contractMoney(room.price, room.currency)}
              </small>
            )}
          </div>
          <div>
            <span>{t("details.deposit")}</span>
            <p>{room.deposit === null ? "—" : contractMoney(room.deposit, room.currency)}</p>
          </div>
          <div>
            <span>{t("details.contract")}</span>
            <p>{inventoryText(language, room.reservation_type)}</p>
          </div>
        </div>
        <p>{t(room.bookable ? "live.requestAvailable" : "live.unavailable")}</p>
        {!room.bookable && room.booking_unavailable_reason && (
          <p className="room-option-note">{room.booking_unavailable_reason}</p>
        )}
        <div className="room-option-actions">
          <Button
            variant="brandOutline"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {t("details.viewRoomDetails")}
          </Button>
          <Button
            variant={selected ? "default" : "search"}
            disabled={!room.bookable}
            aria-pressed={selected}
            onClick={onSelect}
          >
            <Check />
            {t(selected ? "live.selected" : "details.select")}
          </Button>
        </div>
        {expanded && (
          <div className="room-option-extra">
            <p className="live-copy">
              {room.description === "60006000"
                ? t("housing.contact")
                : inventoryText(language, room.description)}
            </p>
            <ul>
              {room.details.map((detail) => (
                <li key={inventoryText(language, detail)}>{inventoryText(language, detail)}</li>
              ))}
            </ul>
            {room.transport_notes && room.transport_notes.trim().toLowerCase() !== "test" && (
              <p>{inventoryText(language, room.transport_notes)}</p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
export function LiveResidence({ slug }: { slug: string }) {
  const { t, language, contractMoney } = useLanguage();
  const navigate = useNavigate();
  const query = useQuery(propertyQuery(slug, language));
  const [selected, setSelected] = useState<string | null>(null);
  if (!query.data)
    return (
      <main className="page-container residence-page">
        <RemoteState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      </main>
    );
  const property = query.data;
  const room = property.rooms.find((item) => item.offer_id === selected);
  const terms = publicAsset(property.housing_terms?.url);
  function book() {
    if (!room?.bookable) return;
    const intent = {
      residenceSlug: slug,
      roomId: String(room.id),
      priceId: room.price_id ?? undefined,
    };
    recordStep("begin_booking");
    saveRoomIntent(intent);
    void navigate({ to: "/booking", search: intent });
  }
  return (
    <main className="residence-page page-container">
      <nav className="residence-breadcrumb" aria-label={t("details.residences")}>
        <Link to={language === "ar" ? "/ar" : "/"}>{t("header.home")}</Link> /{" "}
        <Link to={language === "ar" ? "/ar/accommodations" : "/accommodations"}>
          {t("header.accommodations")}
        </Link>{" "}
        / <span>{inventoryText(language, property.name)}</span>
      </nav>
      <div className="residence-overview">
        <div className="residence-overview-copy">
          <div className="residence-title-row">
            <h1>
              {inventoryText(language, property.name)} · {t("housing.residence")} ·{" "}
              {inventoryText(language, area(property))}
            </h1>
            <TenantFavorite kind="property" id={property.id} />
          </div>
          <p className="residence-address">
            <MapPin />
            {property.address || area(property)}
          </p>
          <LiveGender value={property.gender} />
          <p className="live-copy">{property.description}</p>
          <p className="live-copy">{t("housing.intro")}</p>
          <a className="underline" href="#residence-rooms">
            {t("housing.compare")}
          </a>
        </div>
        <Gallery featured photos={property.media} title={inventoryText(language, property.name)} />
      </div>
      <div className="residence-columns">
        <div className="residence-main">
          <section className="residence-section">
            <h2>{t("details.facilities")}</h2>
            <div className="residence-facilities">
              {property.facilities.map((f) => (
                <div key={inventoryText(language, f)}>
                  <Check size={22} />
                  <span>{inventoryText(language, f)}</span>
                </div>
              ))}
            </div>
          </section>
          {property.transportation.length > 0 && (
            <section className="residence-section">
              <h2>{t("live.transport")}</h2>
              <ul className="live-transport">
                {property.transportation.map((item, index) => (
                  <li key={index}>
                    <TrainFront />
                    <div>
                      <strong>{item.name}</strong>
                      <p>{item.destination}</p>
                      <small>
                        {item.walking_minutes} {t("live.walkMinutes")} · {item.travel_minutes}{" "}
                        {t("live.travelMinutes")}
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {terms && (
            <section className="residence-section">
              <h2>{t("live.housingTerms")}</h2>
              <a href={terms} target="_blank" rel="noopener noreferrer">
                {t("live.readTerms")}
              </a>
            </section>
          )}
          <section className="residence-section" id="residence-rooms">
            <h2>{t("details.rooms")}</h2>
            <p>{t("live.availabilityNote")}</p>
            <div className="room-option-grid">
              {property.rooms.map((item) => (
                <RoomOffer
                  key={item.offer_id}
                  room={item}
                  selected={selected === item.offer_id}
                  onSelect={() => {
                    if (selected !== item.offer_id) recordStep("select_room");
                    setSelected(selected === item.offer_id ? null : item.offer_id);
                  }}
                />
              ))}
            </div>
            {!property.rooms.length && <RemoteState />}
          </section>
        </div>
        <aside className="room-booking-sidebar live-booking-sidebar">
          <h2>{t("booking.summary")}</h2>
          {room ? (
            <>
              <h3>{inventoryText(language, room.name)}</h3>
              <p>{inventoryText(language, room.reservation_type)}</p>
              <dl className="booking-definition">
                <div>
                  <dt>{t("live.contractPrice")}</dt>
                  <dd>{room.price === null ? "—" : contractMoney(room.price, room.currency)}</dd>
                </div>
                <div>
                  <dt>{t("details.deposit")}</dt>
                  <dd>
                    {room.deposit === null ? "—" : contractMoney(room.deposit, room.currency)}
                  </dd>
                </div>
              </dl>
              <Button variant="search" disabled={!room.bookable} onClick={book}>
                {t("live.continueBooking")}
              </Button>
              <Button variant="ghost" onClick={() => setSelected(null)}>
                {t("details.cancelSelection")}
              </Button>
            </>
          ) : (
            <p>{t("live.chooseRoom")}</p>
          )}
          <a href={language === "ar" ? "/ar/contact" : "/contact"}>{t("housing.contact")}</a>
          {property.phone && <a href={`tel:${property.phone}`}>{property.phone}</a>}
          {property.email && <a href={`mailto:${property.email}`}>{property.email}</a>}
        </aside>
      </div>
    </main>
  );
}
