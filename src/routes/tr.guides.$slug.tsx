import { createFileRoute } from "@tanstack/react-router";
import { Guide, guideHead, guideSlug } from "@/components/edmovinn/guide";
export const Route = createFileRoute("/tr/guides/$slug")({
  loader: ({ params }) => guideSlug(params.slug),
  head: ({ loaderData }) => (loaderData ? guideHead(loaderData, "tr") : {}),
  component: Page,
});
function Page() {
  return <Guide slug={Route.useLoaderData()} lang="tr" />;
}
