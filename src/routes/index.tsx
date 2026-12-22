import { UniversitiesSection } from "@/components/edmovinn/universities-section";
import { createFileRoute } from "@tanstack/react-router";
import { LanguageProvider, useLanguage } from "@/lib/localization";
import {
  AccommodationSearch,
  FeaturedAccommodations,
  Footer,
  Header,
  Hero,
  HowItWorks,
  QuickBenefits,
  WhyChooseEdmovinn,
} from "@/components/edmovinn/homepage";
import { getWebsiteSeo } from "@/lib/website-seo.functions";
import { canonical } from "@/lib/seo";
import { catalogQuery } from "@/lib/public-catalog";
import { DEFAULT_DISPLAY_CURRENCY } from "@/lib/display-money";
export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [seo] = await Promise.all([
      getWebsiteSeo(),
      context.queryClient.prefetchQuery({
        ...catalogQuery({}, "en", DEFAULT_DISPLAY_CURRENCY, true),
        retry: false,
      }),
    ]);
    return seo;
  },
  head: ({ loaderData }) => ({
    links: canonical("/"),
    meta: [
      { title: loaderData?.title || "Edmovinn — Find Your Student Home in Turkey" },
      {
        name: "description",
        content:
          loaderData?.description ||
          "Discover student accommodation in Turkey, compare housing options, and find the right place to live near your university with Edmovinn.",
      },
      {
        property: "og:title",
        content: loaderData?.title || "Edmovinn — Find Your Student Home in Turkey",
      },
      {
        property: "og:description",
        content:
          loaderData?.description ||
          "Discover student accommodation and find your place near your university in Turkey.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.image
        ? [
            { property: "og:image", content: loaderData.image },
            { name: "twitter:image", content: loaderData.image },
          ]
        : []),
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <LanguageProvider>
      <div id="home">
        <Header />
        <HomepageContent />
        <Footer />
      </div>
    </LanguageProvider>
  );
}
function HomepageContent() {
  const { settings } = useLanguage();
  const visible = (name: string) => settings[name + "_visible"] !== "0";
  return (
    <main>
      {visible("hero") && <Hero />}
      {visible("search") && <AccommodationSearch />}
      {visible("quick") && <QuickBenefits />}
      {visible("featured") && <FeaturedAccommodations />}
      {visible("universities") && <UniversitiesSection />}
      {visible("why") && <WhyChooseEdmovinn />}
      {visible("how") && <HowItWorks />}
    </main>
  );
}
