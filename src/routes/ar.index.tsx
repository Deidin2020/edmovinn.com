import { createFileRoute } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { LanguageProvider } from "@/lib/localization";
import { HomepageContent } from "./index";
import { publicHead } from "@/lib/public-head";
import { catalogQuery } from "@/lib/public-catalog";
import { DEFAULT_DISPLAY_CURRENCY } from "@/lib/display-money";
export const Route = createFileRoute("/ar/")({
  loader: async ({ context }) => {
    await context.queryClient.prefetchQuery({
      ...catalogQuery({}, "ar", DEFAULT_DISPLAY_CURRENCY, true),
      retry: false,
    });
  },
  head: () =>
    publicHead({
      path: "/ar",
      title: "سكن طلابي في إسطنبول | إدموف إن",
      description:
        "ابحث عن سكن طلابي في إسطنبول حسب المنطقة والجامعة. قارن الغرف والمرافق وأسعار العقود ومبالغ التأمين وأرسل طلبك إلى إدارة السكن.",
    }),
  component: () => (
    <LanguageProvider pageLanguage="ar">
      <div id="home">
        <Header />
        <HomepageContent />
        <Footer />
      </div>
    </LanguageProvider>
  ),
});
