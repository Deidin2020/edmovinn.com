import { createFileRoute } from "@tanstack/react-router";
import { Header, Footer } from "@/components/edmovinn/homepage";
import { ManagedContent } from "@/components/edmovinn/managed-content";
import { LanguageProvider } from "@/lib/localization";
import { contentQuery } from "@/lib/website-content";
import { contentHead } from "@/lib/public-head";
export const Route = createFileRoute("/about-us")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery("about", "en")),
  head: ({ loaderData }) => contentHead("/about-us", loaderData),
  component: () => (
    <LanguageProvider pageLanguage="en">
      <Header />
      <ManagedContent slug="about" />
      <Footer />
    </LanguageProvider>
  ),
});
