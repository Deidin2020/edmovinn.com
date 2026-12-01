import { createFileRoute } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { ManagedContent } from "@/components/edmovinn/managed-content";
import { LanguageProvider } from "@/lib/localization";
import { contentQuery } from "@/lib/website-content";
export const Route = createFileRoute("/about-us")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery("about", "en")),
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.seo_title || loaderData?.title || "About Edmovinn" },
      { name: "description", content: loaderData?.seo_description || "" },
      ...(!loaderData ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
  }),
  component: () => (
    <LanguageProvider>
      <Header />
      <ManagedContent slug="about" />
      <Footer />
    </LanguageProvider>
  ),
});
