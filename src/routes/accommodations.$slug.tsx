import { createFileRoute, notFound } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { LiveResidence, RemoteState } from "@/components/edmovinn/live-accommodations";
import { propertyQuery, publicAsset } from "@/lib/public-catalog";
import { WebsiteApiError } from "@/lib/student-api";
import { LanguageProvider } from "@/lib/localization";
import { canonical } from "@/lib/seo";
export const Route = createFileRoute("/accommodations/$slug")({
  loader: async ({ params, context }) => {
    try {
      return await context.queryClient.ensureQueryData(propertyQuery(params.slug, "en"));
    } catch (error) {
      if (error instanceof WebsiteApiError && error.status === 404) throw notFound();
      throw error;
    }
  },
  head: ({ loaderData }) => {
    const title = loaderData?.seo_title || (loaderData?.name ?? "Accommodation") + " | Edmovinn";
    const description = loaderData?.seo_description || loaderData?.description.slice(0, 180) || "";
    const image = publicAsset(loaderData?.image);
    return {
      links: loaderData ? canonical("/accommodations/" + loaderData.slug) : [],
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(image ? [{ property: "og:image", content: image }] : []),
      ],
    };
  },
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
