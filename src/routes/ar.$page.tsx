import { createFileRoute, notFound } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { ManagedContent } from "@/components/edmovinn/managed-content";
import { LanguageProvider } from "@/lib/localization";
import { contentQuery } from "@/lib/website-content";
import { contentHead } from "@/lib/public-head";
import { indexableContent } from "@/lib/seo";

export const Route = createFileRoute("/ar/$page")({
  loader: async ({ params, context }) => {
    if (params.page !== "faq" && params.page !== "about-us" && params.page !== "contact")
      throw notFound();
    const data = await context.queryClient.ensureQueryData(
      contentQuery(params.page === "about-us" ? "about" : params.page, "ar"),
    );
    if (data?.language !== "ar" || !indexableContent(data)) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => contentHead("/ar/" + params.page, loaderData),
  component: Page,
});
function Page() {
  const { page } = Route.useParams();
  return (
    <LanguageProvider pageLanguage="ar">
      <Header />
      <ManagedContent slug={page === "contact" ? "contact" : page === "faq" ? "faq" : "about"} />
      <Footer />
    </LanguageProvider>
  );
}
