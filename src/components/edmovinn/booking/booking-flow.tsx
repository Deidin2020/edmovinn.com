import { inventoryText } from "@/lib/localization";
import { recordStep } from "@/lib/booking-metrics";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import { readRoomIntent, saveRoomIntent, validateRoomIntent, type RoomIntent } from "@/lib/auth-ui";
import { publicAsset, roomQuery } from "@/lib/public-catalog";
import { useTenantSession, websiteRequest, WebsiteApiError } from "@/lib/student-api";
import { tenantBookingSchema, type TenantBooking } from "@/lib/tenant-bookings";
import { RemoteState, SiteImage } from "../live-accommodations";

const guestFields = [
  "first_name",
  "last_name",
  "email",
  "mobile",
  "date_of_birth",
  "nationality",
  "university_name",
  "address",
] as const;
type GuestField = (typeof guestFields)[number];
const emptyGuest = Object.fromEntries(guestFields.map((key) => [key, ""])) as Record<
  GuestField,
  string
>;
const guestLabels: Record<GuestField, string> = {
  first_name: "firstName",
  last_name: "lastName",
  email: "email",
  mobile: "phone",
  date_of_birth: "birthDate",
  nationality: "nationality",
  university_name: "university",
  address: "address",
};

export function BookingFlow(props: RoomIntent) {
  const { t, language, contractMoney } = useLanguage();
  const client = useQueryClient();
  const session = useTenantSession();
  const [intent, setIntent] = useState(() => validateRoomIntent(props));
  const [step, setStep] = useState(1);
  const [start, setStart] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [guest, setGuest] = useState(emptyGuest);
  const [notes, setNotes] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [saved, setSaved] = useState<TenantBooking | null>(null);
  const request = useRef<Record<string, unknown> | null>(null);
  const prefilled = useRef<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const selected = validateRoomIntent(props) ?? readRoomIntent();
    setIntent(selected);
    if (selected) saveRoomIntent(selected);
  }, [props.residenceSlug, props.roomId, props.priceId]);
  const numericId = Number(intent?.roomId);
  const room = useQuery({
    ...roomQuery(numericId, intent?.priceId, language),
    enabled: Number.isSafeInteger(numericId) && numericId > 0,
  });
  const dates = useQuery({
    queryKey: ["booking-date-window"],
    queryFn: async ({ signal }) =>
      z
        .object({ today: z.string().date(), latest_checkout: z.string().date() })
        .parse(await websiteRequest("/public/booking-dates", { signal })),
    retry: 1,
  });
  useEffect(() => {
    const user = session.data?.user;
    if (user && prefilled.current !== user.id) {
      prefilled.current = user.id;
      const names = user.name.trim().split(/\s+/);
      setGuest({
        ...emptyGuest,
        first_name: names.shift() ?? "",
        last_name: names.join(" "),
        email: user.email,
        mobile: user.phone,
        date_of_birth: user.date_of_birth ?? "",
        nationality: user.nationality ?? "",
        university_name: user.university ?? "",
        address: user.address ?? "",
      });
    }
  }, [session.data]);
  useEffect(
    () => setAgreed(false),
    [
      room.data?.housing_terms?.id,
      room.data?.price_id,
      room.data?.price,
      room.data?.deposit,
      language,
    ],
  );
  function next(value: number) {
    setStep(value);
    setNotice("");
    setTimeout(() => heading.current?.focus(), 0);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (step === 1) {
      if (!dates.data || start < dates.data.today || start > dates.data.latest_checkout) {
        setNotice(t("live.arrivalRequired"));
        return;
      }
      next(2);
      return;
    }
    if (step === 2) {
      next(3);
      return;
    }
    const offer = room.data;
    const auth = session.data;
    if (!auth) {
      setNotice(t("live.loginRequired"));
      return;
    }
    if (!offer?.bookable || !offer.price_id || offer.price === null || offer.deposit === null) {
      setNotice(t("live.invalidSelection"));
      return;
    }
    if (offer.housing_terms && !agreed) {
      setNotice(t("live.termsRequired"));
      return;
    }
    request.current ??= {
      request_key: crypto.randomUUID(),
      start_date: start,
      notes,
      payment_method: "property",
      checkout_details: guest,
      items: [
        {
          room_id: offer.id,
          price_id: offer.price_id,
          payment_type: offer.reservation_type,
          quantity,
          expected_price: offer.price,
          expected_deposit: offer.deposit,
          expected_currency: offer.currency,
        },
      ],
      housing_terms_acceptances: offer.housing_terms
        ? [{ property_id: offer.property_id, document_id: offer.housing_terms.id, accepted: true }]
        : [],
    };
    setBusy(true);
    setNotice("");
    try {
      const bookings = z
        .array(tenantBookingSchema)
        .min(1)
        .parse(
          await websiteRequest("/tenant/bookings", {
            method: "POST",
            csrf: auth.csrf,
            body: request.current,
          }),
        );
      recordStep("booking_request_sent");
      setSaved(bookings[0] ?? null);
      setUncertain(false);
      saveRoomIntent(null);
      await client.invalidateQueries({ queryKey: ["tenant"] });
    } catch (error) {
      const ambiguous =
        !(error instanceof WebsiteApiError) || error.status === 0 || error.status >= 500;
      setUncertain(ambiguous);
      if (!ambiguous) {
        request.current = null;
        if (error.status === 409) {
          setAgreed(false);
          await room.refetch();
        }
        if (error.status === 401) await client.invalidateQueries({ queryKey: ["tenant-session"] });
      }
      setNotice(
        ambiguous
          ? t("live.requestUncertain")
          : error instanceof WebsiteApiError
            ? error.message
            : t("live.requestError"),
      );
    } finally {
      setBusy(false);
    }
  }
  if (saved)
    return (
      <main className="booking-page page-container">
        <section className="booking-main live-success">
          <Check size={40} />
          <h1>{t("live.bookingSent")}</h1>
          <p>{t("live.bookingPending")}</p>
          <p>
            {t("live.bookingReference")}: {saved.id}
          </p>
          <Button asChild>
            <Link to="/my-bookings/$bookingId" params={{ bookingId: String(saved.id) }}>
              {t("live.view")}
            </Link>
          </Button>
        </section>
      </main>
    );
  if (!intent || !Number.isSafeInteger(numericId) || numericId < 1)
    return (
      <main className="booking-page page-container">
        <h1>{t("live.invalidSelection")}</h1>
        <Link to={language === "ar" ? "/ar/accommodations" : "/accommodations"}>
          {t("header.accommodations")}
        </Link>
      </main>
    );
  if (!room.data)
    return (
      <main className="booking-page page-container">
        <RemoteState
          pending={room.isPending}
          error={room.error}
          retry={() => void room.refetch()}
        />
      </main>
    );
  const offer = room.data;
  if (offer.property_slug !== intent.residenceSlug)
    return (
      <main className="booking-page page-container">
        <h1>{t("live.invalidSelection")}</h1>
        <Link to={language === "ar" ? "/ar/accommodations" : "/accommodations"}>
          {t("header.accommodations")}
        </Link>
      </main>
    );
  const terms = publicAsset(offer.housing_terms?.url);
  const locked = busy || uncertain;
  const totals = (
    <dl className="booking-definition">
      <div>
        <dt>{t("booking.contractType")}</dt>
        <dd>{inventoryText(language, offer.reservation_type)}</dd>
      </div>
      <div>
        <dt>{t("live.total")}</dt>
        <dd>
          {offer.price === null ? "—" : contractMoney(offer.price * quantity, offer.currency)}
        </dd>
      </div>
      <div>
        <dt>{t("live.deposit")}</dt>
        <dd>
          {offer.deposit === null ? "—" : contractMoney(offer.deposit * quantity, offer.currency)}
        </dd>
      </div>
    </dl>
  );
  return (
    <main className="booking-page page-container">
      <h1>{t("booking.title")}</h1>
      <ol className="booking-steps">
        {["details", "student", "review"].map((key, index) => (
          <li
            key={key}
            className={step === index + 1 ? "is-current" : step > index + 1 ? "is-complete" : ""}
            aria-current={step === index + 1 ? "step" : undefined}
          >
            <span>{step > index + 1 ? <Check size={17} /> : index + 1}</span>
            <strong>{t("booking." + key)}</strong>
          </li>
        ))}
      </ol>
      {!session.data && (
        <div className="booking-notice">
          <LockKeyhole />
          <p>{t("live.loginRequired")}</p>
          <Button asChild>
            <Link to="/auth" search={{ mode: "login" }}>
              {t("auth.login")}
            </Link>
          </Button>
        </div>
      )}
      <div className="booking-layout">
        <section className="booking-main">
          <h2 ref={heading} tabIndex={-1}>
            {t("booking." + (["details", "student", "review"][step - 1] ?? "review"))}
          </h2>
          <form onSubmit={(event) => void submit(event)}>
            {step === 1 && (
              <>
                <fieldset disabled={locked} className="live-form-grid">
                  <label className="live-field">
                    {t("live.arrival")}
                    <input
                      type="date"
                      value={start}
                      min={dates.data?.today}
                      max={dates.data?.latest_checkout}
                      required
                      onChange={(e) => setStart(e.target.value)}
                    />
                  </label>
                  <label className="live-field">
                    {t("live.quantity")}
                    <input
                      type="number"
                      min="1"
                      max={Math.min(offer.capacity, 20)}
                      step="1"
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                    />
                  </label>
                </fieldset>
                {dates.isError && (
                  <RemoteState error={dates.error} retry={() => void dates.refetch()} />
                )}
                <p className="booking-note">{t("live.contractNote")}</p>
                {totals}
              </>
            )}
            {step === 2 && (
              <fieldset disabled={locked} className="live-form-grid">
                {guestFields.map((field) => (
                  <label key={field} className="live-field">
                    {t("live." + guestLabels[field])}
                    {!["first_name", "last_name", "email", "mobile"].includes(field) && (
                      <small>{t("booking.optional")}</small>
                    )}
                    <input
                      type={
                        field === "email"
                          ? "email"
                          : field === "mobile"
                            ? "tel"
                            : field === "date_of_birth"
                              ? "date"
                              : "text"
                      }
                      value={guest[field]}
                      maxLength={
                        field === "email"
                          ? 254
                          : field === "mobile"
                            ? 50
                            : field === "address"
                              ? 400
                              : 150
                      }
                      max={field === "date_of_birth" ? dates.data?.today : undefined}
                      required={["first_name", "last_name", "email", "mobile"].includes(field)}
                      autoComplete={
                        field === "first_name"
                          ? "given-name"
                          : field === "last_name"
                            ? "family-name"
                            : field === "mobile"
                              ? "tel"
                              : field === "email"
                                ? "email"
                                : field === "date_of_birth"
                                  ? "bday"
                                  : undefined
                      }
                      onChange={(e) => setGuest((old) => ({ ...old, [field]: e.target.value }))}
                    />
                  </label>
                ))}
                <label className="live-field">
                  {t("live.notes")}
                  <textarea
                    value={notes}
                    maxLength={2000}
                    rows={3}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
              </fieldset>
            )}
            {step === 3 && (
              <>
                <dl className="booking-definition">
                  <div>
                    <dt>{t("live.arrival")}</dt>
                    <dd>{start}</dd>
                  </div>
                  <div>
                    <dt>{t("live.departure")}</dt>
                    <dd>{t("live.endByResidence")}</dd>
                  </div>
                  <div>
                    <dt>{t("live.quantity")}</dt>
                    <dd>{quantity}</dd>
                  </div>
                  {guestFields
                    .filter((field) => guest[field])
                    .map((field) => (
                      <div key={field}>
                        <dt>{t("live." + guestLabels[field])}</dt>
                        <dd>{guest[field]}</dd>
                      </div>
                    ))}
                </dl>
                {totals}
                {terms && (
                  <div className="live-terms">
                    <a href={terms} target="_blank" rel="noopener noreferrer">
                      {t("live.readTerms")}
                    </a>
                    <label className="booking-agreement">
                      <input
                        type="checkbox"
                        checked={agreed}
                        disabled={locked}
                        onChange={(e) => setAgreed(e.target.checked)}
                      />
                      {t("live.agreeTerms")}
                    </label>
                  </div>
                )}
                <p className="booking-note">
                  {t("live.paymentInfo")} {t("live.bookingPending")}
                </p>
              </>
            )}
            {!offer.bookable && (
              <p role="alert" className="booking-error">
                {offer.booking_unavailable_reason || t("live.unavailable")}
              </p>
            )}
            {notice && (
              <p className="booking-error" role="alert">
                {notice}
              </p>
            )}
            <div className="booking-actions">
              {step === 1 ? (
                <Button variant="outline" asChild>
                  <Link to="/accommodations/$slug" params={{ slug: intent.residenceSlug }}>
                    <ArrowLeft />
                    {t("booking.backRoom")}
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled={locked}
                  onClick={() => next(step - 1)}
                >
                  <ArrowLeft />
                  {t("common.back")}
                </Button>
              )}
              <Button
                type="submit"
                variant="search"
                disabled={
                  busy ||
                  !offer.bookable ||
                  (step === 1 && !dates.data) ||
                  (step === 3 && (!session.data || Boolean(terms && !agreed)))
                }
              >
                {t(
                  busy
                    ? "common.loading"
                    : step < 3
                      ? "booking.continue"
                      : uncertain
                        ? "live.retry"
                        : "live.requestBooking",
                )}
                <ArrowRight />
              </Button>
            </div>
          </form>
        </section>
        <aside className="booking-summary">
          <h2>{t("booking.summary")}</h2>
          <SiteImage src={publicAsset(offer.image)} alt={inventoryText(language, offer.name)} />
          <p>{offer.property_name}</p>
          <h3>{inventoryText(language, offer.name)}</h3>
          {totals}
          <p className="booking-note">{t("live.contractNote")}</p>
        </aside>
      </div>
    </main>
  );
}
