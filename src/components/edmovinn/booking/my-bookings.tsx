import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BedDouble, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import { useBookingAccount } from "@/lib/booking-account";
import { getMyBookings } from "@/lib/booking.functions";
import { getResidence } from "@/lib/residences";
import { whatsappLink } from "@/lib/contact";
import { WhatsAppIcon } from "../favorite-button";
import { HousingLabel } from "../housing-label";
export function MyBookings() {
  const { t, language, money: displayMoney, settings } = useLanguage();
  const account = useBookingAccount();
  const fetchBookings = useServerFn(getMyBookings);
  const bookings = useQuery({
    queryKey: ["student-bookings", account.data?.id],
    queryFn: () => fetchBookings(),
    enabled: Boolean(account.data),
    retry: false,
  });
  return (
    <main className="booking-page page-container">
      <div className="booking-row booking-heading">
        <div>
          <p className="booking-eyebrow">EDMOVINN</p>
          <h1>{t("booking.dashboard")}</h1>
          <p>{t("booking.dashboardSubtitle")}</p>
        </div>
        <Button variant="brandOutline" asChild>
          <a
            href={whatsappLink(settings["whatsapp_url"], language, "booking")}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon />
            {t("details.getInTouch")}
          </a>
        </Button>
      </div>
      {account.isPending || (account.data && bookings.isPending) ? (
        <p role="status">{t("common.loading")}</p>
      ) : !account.data ? (
        <div className="booking-notice">
          <LockKeyhole />
          <div>
            <strong>{t("booking.authRequired")}</strong>
            <p>{t("booking.previewOnly")}</p>
          </div>
          <Button asChild>
            <Link to="/auth" search={{ mode: "login" }}>
              {t("auth.login")}
            </Link>
          </Button>
        </div>
      ) : bookings.isError ? (
        <p className="booking-error" role="alert">
          {t("common.error")}
        </p>
      ) : !bookings.data?.length ? (
        <div className="booking-empty">
          <BedDouble size={36} />
          <h2>{t("booking.emptyBookings")}</h2>
          <p>{t("booking.emptyBookingsText")}</p>
          <Button asChild>
            <Link to="/accommodations">{t("header.accommodations")}</Link>
          </Button>
        </div>
      ) : (
        <div className="booking-records">
          {bookings.data.map((b) => {
            const residence = getResidence(b.residence_slug);
            const room = residence?.rooms.find((r) => r.id === b.room_id);
            const money = (v: number) => displayMoney(v, b.currency);
            return (
              <article className="booking-record" key={b.id}>
                <div className="booking-row">
                  <div>
                    <p className="booking-eyebrow">
                      {t("booking.reference")} · {b.reference}
                    </p>
                    <h2>{residence?.name ?? b.residence_slug}</h2>
                    <p>
                      {room?.nameKey
                        ? t(room.nameKey)
                        : room
                          ? t(`search.${room.type}`)
                          : b.room_id}
                    </p>
                  </div>
                  <strong className="booking-status">{t(`booking.statuses.${b.status}`)}</strong>
                </div>
                {room && (
                  <img
                    src={room.image}
                    alt={room.nameKey ? t(room.nameKey) : t(`search.${room.type}`)}
                  />
                )}{" "}
                {residence && <HousingLabel genderKey={residence.genderKey} />}{" "}
                {b.payment_status === "received" && b.status === "pending_confirmation" && (
                  <div className="booking-notice">
                    <div>
                      <strong>{t("booking.paymentReceived")}</strong>
                      <p>{t("booking.pendingConfirmationTitle")}</p>
                    </div>
                  </div>
                )}
                <dl className="booking-definition">
                  {[
                    ["booking.moveIn", b.move_in],
                    ["booking.contractEnd", b.contract_end],
                    ["booking.paymentPlan", t(`booking.${b.payment_plan}`)],
                    ["booking.totalRent", money(b.total_rent)],
                    ["booking.depositToday", money(b.deposit)],
                    ["booking.remainingRent", money(b.remaining_rent)],
                    ["booking.paymentStatus", t(`booking.payments.${b.payment_status}`)],
                    ["booking.contractStatus", t(`booking.progress.${b.contract_status}`)],
                    ["booking.checkInStatus", t(`booking.progress.${b.check_in_status}`)],
                    ["booking.refundStatus", t(`booking.refunds.${b.refund_status}`)],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{t(label ?? "")}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <h3>{t("booking.updates")}</h3>
                {Array.isArray(b.residence_updates) && b.residence_updates.length ? (
                  b.residence_updates.map((u, i) => <p key={i}>{typeof u === "string" ? u : ""}</p>)
                ) : (
                  <p>{t("booking.noUpdates")}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
