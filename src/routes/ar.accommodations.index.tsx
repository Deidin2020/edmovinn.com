import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { LiveAccommodationResults } from "@/components/edmovinn/live-accommodations";
import { LanguageProvider } from "@/lib/localization";
import { validateResultsSearch, type ResultsPatch } from "@/lib/accommodation-results";

import { publicHead } from "@/lib/public-head";
import { catalogQuery } from "@/lib/public-catalog";
import { DEFAULT_DISPLAY_CURRENCY } from "@/lib/display-money";
export const Route = createFileRoute("/ar/accommodations/")({
  validateSearch: validateResultsSearch,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ context, deps }) => {
    if (Object.keys(deps.search).length) return false;
    const data = await context.queryClient.fetchQuery({
      ...catalogQuery({}, "ar", DEFAULT_DISPLAY_CURRENCY),
      retry: false,
    });
    return data.accommodations.length > 0;
  },
  head: ({ loaderData, match }) =>
    publicHead({
      path: "/ar/accommodations",
      type: "CollectionPage",
      index: !!loaderData && !Object.keys(match.search).length,
      title: "سكن طلابي في إسطنبول | الغرف والأسعار | إدموف إن",
      description:
        "ابحث عن سكن طلابي في إسطنبول حسب المنطقة أو الجامعة ونوع الغرفة. قارن الصور والخدمات وأسعار العقود ومبالغ التأمين قبل إرسال طلب الحجز.",
    }),
  component: ResultsRoute,
});
function ResultsRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  function update(patch: ResultsPatch, reset = patch.page === undefined) {
    void navigate({
      search: (previous) =>
        validateResultsSearch(
          Object.fromEntries(
            Object.entries({ ...previous, ...patch, ...(reset ? { page: 1 } : {}) }).filter(
              ([, value]) => value !== undefined && value !== "",
            ),
          ),
        ),
      resetScroll: false,
    });
  }
  return (
    <LanguageProvider pageLanguage="ar">
      <Header />
      <LiveAccommodationResults search={search} update={update} />
      <Footer />
    </LanguageProvider>
  );
}
