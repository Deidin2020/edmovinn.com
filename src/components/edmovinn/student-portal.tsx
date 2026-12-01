import { useState, type ReactNode, type FormEvent } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BedDouble, LayoutDashboard, LogOut, UserRound, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageProvider, useLanguage } from "@/lib/localization";
import { logoutTenant, useTenantSession, websiteRequest } from "@/lib/student-api";
import { studentPortalQuery } from "@/lib/student-portal-query";
import { tenantBookingQuery, type TenantBooking } from "@/lib/tenant-bookings";
import type { BookingFilter } from "@/lib/student-portal";
import { WEBSITE_API_ORIGIN } from "@/lib/website-api";
import { Header, Footer } from "./homepage";
import { RemoteState } from "./live-accommodations";
import { TenantFavorite, useTenantFavorites } from "./tenant-favorite";
import { BankPayment } from "./booking/bank-payment";
function PortalNavigation() {
  const { t } = useLanguage();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function signOut() {
    setBusy(true);
    setError(false);
    try {
      await logoutTenant(client);
      await navigate({ to: "/auth", search: { mode: "login" }, replace: true });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="portal-nav-band">
      <div className="page-container portal-nav">
        <nav aria-label={t("portal.navigation")}>
          <Button variant="ghost" asChild>
            <Link to="/dashboard">
              <LayoutDashboard />
              {t("portal.dashboard")}
            </Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/my-bookings" search={{ filter: "all" }}>
              <BedDouble />
              {t("live.bookings")}
            </Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/favorites">
              <Heart />
              {t("live.favorites")}
            </Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/profile">
              <UserRound />
              {t("live.profile")}
            </Link>
          </Button>
        </nav>
        <Button variant="ghost" disabled={busy} onClick={() => void signOut()}>
          <LogOut />
          {t("live.logout")}
        </Button>
      </div>
      {error && <p role="alert">{t("live.requestError")}</p>}
    </div>
  );
}
export function StudentPortalShell({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <Header studentPortal />
      <PortalNavigation />
      {children}
      <Footer />
    </LanguageProvider>
  );
}
export function PortalLoading() {
  return (
    <main className="page-container portal-page">
      <RemoteState pending />
    </main>
  );
}
export function PortalError() {
  const router = useRouter();
  return (
    <main className="page-container portal-page">
      <RemoteState error retry={() => void router.invalidate()} />
    </main>
  );
}
export function PortalEmpty() {
  const { t } = useLanguage();
  return (
    <div className="portal-empty">
      <BedDouble size={36} />
      <h2>{t("live.noBookings")}</h2>
      <Button asChild>
        <Link to="/accommodations">{t("header.accommodations")}</Link>
      </Button>
    </div>
  );
}
function status(t: (key: string) => string, value: string) {
  const key = "live." + value;
  const text = t(key);
  return text === key ? value.replaceAll("_", " ") : text;
}
function BookingCard({ booking, detail = false }: { booking: TenantBooking; detail?: boolean }) {
  const { t, contractMoney } = useLanguage();
  return (
    <article className="portal-booking-card">
      <div className="portal-booking-content">
        <div className="portal-booking-image portal-image-fallback">
          <BedDouble size={36} />
        </div>
        <div className="portal-booking-info">
          <div className="portal-card-top">
            <p className="portal-reference">
              {t("live.bookingReference")} #{booking.id}
            </p>
            <span className="portal-status">{status(t, booking.status)}</span>
          </div>
          <h3>{booking.property_name ?? "#" + booking.property_id}</h3>
          <p>
            {booking.room_number} · {booking.contract_type} · {booking.quantity}{" "}
            {t("live.quantity")}
          </p>
          <dl className="booking-definition">
            <div>
              <dt>{t("live.arrival")}</dt>
              <dd>{booking.start_date}</dd>
            </div>
            <div>
              <dt>{t("live.departure")}</dt>
              <dd>{booking.end_date || t("live.endByResidence")}</dd>
            </div>
            <div>
              <dt>{t("live.total")}</dt>
              <dd>{contractMoney(booking.amount_cents / 100, booking.currency)}</dd>
            </div>
            <div>
              <dt>{t("live.deposit")}</dt>
              <dd>{contractMoney(booking.deposit_cents / 100, booking.currency)}</dd>
            </div>
            <div>
              <dt>{t("live.paymentStatus")}</dt>
              <dd>{status(t, booking.payment_status)}</dd>
            </div>
          </dl>
          {!detail && (
            <Button variant="brandOutline" asChild>
              <Link to="/my-bookings/$bookingId" params={{ bookingId: String(booking.id) }}>
                {t("live.view")}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
export function StudentDashboard({ studentId }: { studentId: string }) {
  const { t } = useLanguage();
  const { data } = useSuspenseQuery(studentPortalQuery(studentId));
  const recent = data.bookings[0];
  return (
    <main className="page-container portal-page">
      <div className="portal-heading">
        <h1>{t("portal.welcomeName").replace("{name}", data.name)}</h1>
      </div>
      <div className="portal-overview">
        <Link className="portal-stat" to="/my-bookings" search={{ filter: "all" }}>
          <div>
            <p>{t("live.bookings")}</p>
            <strong>{data.bookings.length}</strong>
          </div>
          <BedDouble />
        </Link>
        <Link className="portal-stat" to="/my-bookings" search={{ filter: "pending" }}>
          <div>
            <p>{t("live.pending")}</p>
            <strong>{data.bookings.filter((b) => b.status === "pending").length}</strong>
          </div>
        </Link>
      </div>
      <section className="portal-recent">
        <h2>{t("portal.recent")}</h2>
        {recent ? <BookingCard booking={recent} /> : <PortalEmpty />}
      </section>
    </main>
  );
}
export function StudentBookings({
  studentId,
  filter,
}: {
  studentId: string;
  filter: BookingFilter;
}) {
  const { t } = useLanguage();
  const { data } = useSuspenseQuery(studentPortalQuery(studentId));
  const bookings = data.bookings.filter((b) => filter === "all" || b.status === filter);
  return (
    <main className="page-container portal-page">
      <h1>{t("live.bookings")}</h1>
      <nav className="portal-filter-tabs" aria-label={t("portal.filterBookings")}>
        {(["all", "pending", "confirmed"] as const).map((key) => (
          <Button variant="ghost" asChild key={key}>
            <Link
              to="/my-bookings"
              search={{ filter: key }}
              aria-current={filter === key ? "page" : undefined}
            >
              {key === "all" ? t("portal.all") : t("live." + key)}
            </Link>
          </Button>
        ))}
      </nav>
      {bookings.length ? (
        <div className="portal-booking-list">
          {bookings.map((b) => (
            <BookingCard key={b.id} booking={b} />
          ))}
        </div>
      ) : (
        <PortalEmpty />
      )}
    </main>
  );
}
export function BookingDetailsDestination({
  studentId,
  bookingId,
}: {
  studentId: string;
  bookingId: string;
}) {
  const { t } = useLanguage();
  const { data: booking } = useSuspenseQuery(tenantBookingQuery(studentId, bookingId));
  return (
    <main className="page-container portal-page">
      <h1>
        {t("live.bookingReference")} #{booking.id}
      </h1>
      <BookingCard booking={booking} detail />
      {booking.receipt && (
        <section className="live-receipt">
          <h2>{t("live.receipt")}</h2>
          <p>
            {t(
              booking.receipt.status === "accepted"
                ? "live.receiptAccepted"
                : booking.receipt.status === "rejected"
                  ? "live.receiptRejected"
                  : "live.receiptPending",
            )}
          </p>
          <p>{booking.receipt.review_note}</p>
          <a href={WEBSITE_API_ORIGIN + "/api/v1/tenant/bookings/" + booking.id + "/receipt"}>
            {t("live.openReceipt")}
          </a>
        </section>
      )}
      <BankPayment booking={booking} />
    </main>
  );
}
export function StudentFavorites() {
  const { t } = useLanguage();
  const query = useTenantFavorites();
  return (
    <main className="page-container portal-page">
      <h1>{t("live.favorites")}</h1>
      {query.isPending || query.error ? (
        <RemoteState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      ) : (
        <>
          {!query.data?.properties.length && !query.data?.rooms.length && (
            <p>{t("live.noFavorites")}</p>
          )}
          <div className="live-favorites-list">
            {query.data?.properties.map((p) => (
              <article key={"p" + p.id}>
                <Link to="/accommodations/$slug" params={{ slug: p.slug }}>
                  {p.slug.replaceAll("-", " ")}
                </Link>
                <TenantFavorite kind="property" id={p.id} />
              </article>
            ))}
            {query.data?.rooms.map((r) => (
              <article key={"r" + r.id}>
                <Link to="/accommodations/$slug" params={{ slug: r.property_slug }}>
                  {r.property_slug.replaceAll("-", " ")} · {t("details.rooms")} #{r.id}
                </Link>
                <TenantFavorite kind="room" id={r.id} />
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
export function StudentProfile() {
  const { t } = useLanguage();
  const session = useTenantSession();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session.data || busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await websiteRequest("/tenant/profile", {
        method: "PUT",
        body: values,
        csrf: session.data.csrf,
      });
      await client.invalidateQueries({ queryKey: ["tenant-session"] });
      await client.invalidateQueries({ queryKey: ["tenant", String(session.data.user.id)] });
      setNotice(t("live.profileUpdated"));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("live.requestError"));
    } finally {
      setBusy(false);
    }
  }
  if (!session.data) return <RemoteState pending={session.isPending} error={session.error} />;
  const user = session.data.user;
  return (
    <main className="page-container portal-page">
      <h1>{t("live.profile")}</h1>
      <p>{user.email}</p>
      <form className="live-form live-profile-form" onSubmit={(event) => void save(event)}>
        <div className="live-form-grid">
          {(
            ["name", "phone", "university", "nationality", "address", "date_of_birth"] as const
          ).map((key) => (
            <label key={key} className="live-field">
              {t("live." + (key === "date_of_birth" ? "birthDate" : key))}
              <input
                name={key}
                defaultValue={user[key] ?? ""}
                type={key === "date_of_birth" ? "date" : key === "phone" ? "tel" : "text"}
                required={key === "name"}
                maxLength={key === "address" ? 1000 : 150}
              />
            </label>
          ))}
        </div>
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>
          {t(busy ? "common.loading" : "live.save")}
        </Button>
      </form>
    </main>
  );
}
