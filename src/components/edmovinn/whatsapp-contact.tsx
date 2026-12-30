import { useRouterState } from "@tanstack/react-router";
import { useLanguage } from "@/lib/localization";
import { whatsappLink } from "@/lib/contact";
import { WhatsAppIcon } from "./favorite-button";

export function WhatsAppContact({ inline = false }: { inline?: boolean }) {
  const { settings, language, t } = useLanguage();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const intent = /^\/(booking|my-bookings)(\/|$)/.test(path)
    ? "booking"
    : /^\/(auth|reset-password|profile)(\/|$)/.test(path)
      ? "account"
      : "rooms";
  const label = t("footer.whatsappChat");
  return (
    <a
      className={inline ? "inn-wa inn-wa-inline" : "inn-wa inn-wa-float"}
      data-whatsapp={inline ? "inquiry" : "floating"}
      href={whatsappLink(settings["whatsapp_url"], language, intent)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <WhatsAppIcon />
      <span>{label}</span>
    </a>
  );
}
