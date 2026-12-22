import { createFileRoute, notFound } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { ManagedContent } from "@/components/edmovinn/managed-content";
import { LanguageProvider } from "@/lib/localization";
import { contentQuery, type ContentPageName } from "@/lib/website-content";
import { canonical, indexableContent } from "@/lib/seo";
export const Route = createFileRoute("/$page")({
  beforeLoad: ({ params }) => {
    if (!["contact", "terms", "privacy", "faq"].includes(params.page)) throw notFound();
  },
  loader: ({ params, context }) =>
    context.queryClient.ensureQueryData(contentQuery(params.page as ContentPageName, "en")),
  head: ({ loaderData, params }) => ({
    links: indexableContent(loaderData) ? canonical("/" + params.page) : [],
    meta: [
      { title: loaderData?.seo_title || loaderData?.title || "Edmovinn" },
      { name: "description", content: loaderData?.seo_description || "" },
      ...(!indexableContent(loaderData) ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
  }),
  component: Page,
});
function Page() {
  const { page } = Route.useParams();
  return (
    <LanguageProvider>
      <Header />
      <ManagedContent slug={page as ContentPageName} />
      <Footer />
    </LanguageProvider>
  );
}
