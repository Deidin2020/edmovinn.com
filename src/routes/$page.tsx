import { createFileRoute, notFound } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { ManagedContent } from "@/components/edmovinn/managed-content";
import { LanguageProvider } from "@/lib/localization";
import { contentQuery, type ContentPageName } from "@/lib/website-content";
import { contentHead } from "@/lib/public-head";
export const Route = createFileRoute("/$page")({
  beforeLoad: ({ params }) => {
    if (!["contact", "terms", "privacy", "faq"].includes(params.page)) throw notFound();
  },
  loader: ({ params, context }) =>
    context.queryClient.ensureQueryData(contentQuery(params.page as ContentPageName, "en")),
  head: ({ loaderData, params }) => contentHead("/" + params.page, loaderData),
  component: Page,
});
function Page() {
  const { page } = Route.useParams();
  return (
    <LanguageProvider pageLanguage={page === "faq" ? "en" : undefined}>
      <Header />
      <ManagedContent slug={page as ContentPageName} />
      <Footer />
    </LanguageProvider>
  );
}
