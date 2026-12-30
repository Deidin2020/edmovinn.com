import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WhatsAppContact } from "@/components/edmovinn/whatsapp-contact";

const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("@tanstack/react-router", () => ({
  useRouterState: ({ select }: { select: (state: { location: typeof route }) => string }) =>
    select({ location: route }),
}));
vi.mock("@/lib/localization", () => ({
  useLanguage: () => ({ settings: {}, language: "en", t: () => "Chat on WhatsApp" }),
}));
vi.mock("@/components/edmovinn/favorite-button", () => ({ WhatsAppIcon: () => <svg /> }));
afterEach(cleanup);
it.each([
  ["/my-bookings", "my booking"],
  ["/my-bookings/123", "my booking"],
  ["/profile", "my account"],
  ["/auth", "my account"],
  ["/accommodations", "rooms"],
])("renders the correct WhatsApp inquiry on %s", (pathname, topic) => {
  route.pathname = pathname;
  render(<WhatsAppContact />);
  const link = screen.getByRole("link", { name: "Chat on WhatsApp" });
  expect(link).toHaveAttribute("data-whatsapp", "floating");
  const url = new URL(link.getAttribute("href")!);
  expect(url.pathname).toBe("/905550772000");
  const text = url.searchParams.get("text");
  expect(text).toContain("[EDMOVINN-WEB]");
  expect(text).toContain(topic);
  expect(text).not.toContain("123");
});
