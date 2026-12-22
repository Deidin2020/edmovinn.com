import { createFileRoute } from "@tanstack/react-router";
import { Guide, guideHead, guideSlug } from "@/components/edmovinn/guide";
export const Route = createFileRoute("/guides/$slug")({
  loader: ({ params }) => guideSlug(params.slug),
  head: ({ loaderData }) => (loaderData ? guideHead(loaderData, "en") : {}),
  component: Page,
});
function Page() {
  return <Guide slug={Route.useLoaderData()} lang="en" />;
}
