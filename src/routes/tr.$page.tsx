import { createFileRoute, notFound } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { ManagedContent } from "@/components/edmovinn/managed-content";
import { LanguageProvider } from "@/lib/localization";
import { contentQuery } from "@/lib/website-content";
import { contentHead } from "@/lib/public-head";
import { indexableContent } from "@/lib/seo";

export const Route = createFileRoute("/tr/$page")({
  loader: async ({ params, context }) => {
    if (params.page !== "faq" && params.page !== "about-us") throw notFound();
    const data = await context.queryClient.ensureQueryData(
      contentQuery(params.page === "faq" ? "faq" : "about", "tr"),
    );
    if (data?.language !== "tr" || !indexableContent(data)) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => contentHead("/tr/" + params.page, loaderData),
  component: Page,
});
function Page() {
  const { page } = Route.useParams();
  return (
    <LanguageProvider pageLanguage="tr">
      <Header />
      <ManagedContent slug={page === "faq" ? "faq" : "about"} />
      <Footer />
    </LanguageProvider>
  );
}
