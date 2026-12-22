import { createFileRoute, notFound } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { LiveResidence, RemoteState } from "@/components/edmovinn/live-accommodations";
import { propertyQuery } from "@/lib/public-catalog";
import { WebsiteApiError } from "@/lib/student-api";
import { LanguageProvider } from "@/lib/localization";
import { residenceHead } from "@/lib/public-head";
export const Route = createFileRoute("/accommodations/$slug")({
  loader: async ({ params, context }) => {
    try {
      return await context.queryClient.ensureQueryData(propertyQuery(params.slug, "en"));
    } catch (error) {
      if (error instanceof WebsiteApiError && error.status === 404) throw notFound();
      throw error;
    }
  },
  head: ({ loaderData }) => residenceHead(loaderData),
  errorComponent: ({ error, reset }) => (
    <LanguageProvider>
      <Header />
      <main className="page-container">
        <RemoteState error={error} retry={reset} />
      </main>
      <Footer />
    </LanguageProvider>
  ),
  component: AccommodationRoute,
});
function AccommodationRoute() {
  const { slug } = Route.useParams();
  return (
    <LanguageProvider>
      <Header />
      <LiveResidence key={slug} slug={slug} />
      <Footer />
    </LanguageProvider>
  );
}
