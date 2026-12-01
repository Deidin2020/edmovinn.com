import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider, useLanguage } from "@/lib/localization";

vi.mock("@/lib/exchange-rate.functions", () => ({
  getUsdTryRate: vi.fn().mockResolvedValue({ rate: null }),
}));
function Example() {
  const { t, settings } = useLanguage();
  return (
    <>
      <span>{t("header.home")}</span>
      <span>{settings["contact_email"] || "no email"}</span>
    </>
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("shared website settings", () => {
  it("uses published settings after loading", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          json: async () => ({ data: { nav_home: "Start", contact_email: "hello@example.com" } }),
        }),
    );
    render(
      <LanguageProvider>
        <Example />
      </LanguageProvider>,
    );
    expect(await screen.findByText("Start")).toBeInTheDocument();
    expect(screen.getByText("hello@example.com")).toBeInTheDocument();
  });
  it("keeps bundled text when settings are unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    render(
      <LanguageProvider>
        <Example />
      </LanguageProvider>,
    );
    expect(await screen.findByText("Home")).toBeInTheDocument();
  });
});
