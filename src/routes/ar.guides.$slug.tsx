import { createFileRoute } from "@tanstack/react-router";
import { Guide, guideHead, guideSlug } from "@/components/edmovinn/guide";
export const Route = createFileRoute("/ar/guides/$slug")({
  loader: ({ params }) => guideSlug(params.slug),
  head: ({ loaderData }) => (loaderData ? guideHead(loaderData, "ar") : {}),
  component: Page,
});
function Page() {
  return <Guide slug={Route.useLoaderData()} lang="ar" />;
}
