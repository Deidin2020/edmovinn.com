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
import { publicHead } from "@/lib/public-head";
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
  head: ({ loaderData }) =>
    publicHead({
      path: "/",
      title: loaderData?.title || "Student Housing in Turkey | Edmovinn",
      description:
        loaderData?.description ||
        "Find student accommodation in Istanbul. Compare room types, contract prices and facilities, then send a booking request to the residence.",
      image: loaderData?.image,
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
export function HomepageContent() {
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
