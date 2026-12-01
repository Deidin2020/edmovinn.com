import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import { useTenantSession, websiteRequest } from "@/lib/student-api";
import { WEBSITE_API_ORIGIN } from "@/lib/website-api";
import type { TenantBooking } from "@/lib/tenant-bookings";

export function BankPayment({ booking }: { booking: TenantBooking }) {
  const { t, contractMoney } = useLanguage();
  const session = useTenantSession();
  const [submitting, setSubmitting] = useState(false);
  const config = useQuery({
    queryKey: ["tenant", session.data?.user.id, "payment-config"],
    enabled: !!session.data,
    queryFn: ({ signal }) =>
      websiteRequest<{ enabled: boolean; mode: string }>("/tenant/payment/config", { signal }),
    retry: false,
  });
  if (booking.payment_status === "paid") return null;
  if (
    ["starting", "awaiting", "provisioning", "review", "paid"].includes(
      booking.latest_payment_status ?? "",
    )
  )
    return <p role="status">{t("live.paymentReview")}</p>;
  if (
    booking.status !== "confirmed" ||
    !booking.quote_cents ||
    booking.payment_method === "bank_transfer"
  )
    return <p>{t("live.paymentInfo")}</p>;
  if (!config.data?.enabled || booking.currency !== "TRY" || !session.data)
    return <p>{t("live.paymentUnavailable")}</p>;
  const fields = [
    ["card_holder", "cardName", "text", "cc-name"],
    ["card_number", "cardNumber", "text", "cc-number"],
    ["card_month", "expiryMonth", "text", "cc-exp-month"],
    ["card_year", "expiryYear", "text", "cc-exp-year"],
    ["card_cvv", "securityCode", "password", "cc-csc"],
    ["address", "address", "text", "billing street-address"],
    ["city", "city", "text", "billing address-level2"],
    ["state", "state", "text", "billing address-level1"],
    ["country_code", "countryCode", "text", "billing country"],
    ["postcode", "postcode", "text", "billing postal-code"],
    ["phone_code", "phoneCode", "tel", "tel-country-code"],
    ["phone", "phone", "tel", "tel-national"],
  ] as const;
  return (
    <section className="live-payment">
      <h2>
        {t("live.pay")} · {contractMoney(booking.quote_cents / 100, booking.currency)}
      </h2>
      {config.data.mode === "test" && (
        <p className="live-test-notice" role="status">
          {t("live.paymentTest")}
        </p>
      )}
      <form
        action={WEBSITE_API_ORIGIN + "/api/v1/tenant/payment/start"}
        method="post"
        className="live-form"
        onSubmit={() => setSubmitting(true)}
      >
        <input type="hidden" name="_csrf" value={session.data.csrf} />
        <input type="hidden" name="booking_id" value={booking.id} />
        <input type="hidden" name="expected_quote_cents" value={booking.quote_cents} />
        <div className="live-form-grid">
          {fields.map(([name, label, type, autoComplete]) => (
            <label className="live-field" key={name}>
              {t("live." + label)}
              <input
                name={name}
                type={type}
                autoComplete={autoComplete}
                required
                maxLength={
                  name === "card_number"
                    ? 19
                    : name === "card_cvv"
                      ? 4
                      : name === "card_month" || name === "card_year"
                        ? 2
                        : 300
                }
                inputMode={
                  ["card_number", "card_cvv", "card_month", "card_year", "country_code"].includes(
                    name,
                  )
                    ? "numeric"
                    : undefined
                }
                pattern={
                  name === "card_number"
                    ? "[0-9]{13,19}"
                    : name === "card_cvv"
                      ? "[0-9]{3,4}"
                      : name === "card_month"
                        ? "(0[1-9]|1[0-2])"
                        : name === "card_year"
                          ? "[0-9]{2}"
                          : name === "country_code"
                            ? "[0-9]{3}"
                            : undefined
                }
              />
            </label>
          ))}
        </div>
        <Button type="submit" disabled={submitting}>
          {t(submitting ? "common.loading" : "live.pay")} ·{" "}
          {contractMoney(booking.quote_cents / 100, booking.currency)}
        </Button>
      </form>
    </section>
  );
}
