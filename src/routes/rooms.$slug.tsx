import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { publicRoomSchema } from "@/lib/public-catalog";
import { WebsiteApiError, websiteRequest } from "@/lib/student-api";

export const Route = createFileRoute("/rooms/$slug")({
  loader: async ({ params }) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.slug)) throw notFound();
    try {
      const room = publicRoomSchema.parse(
        await websiteRequest(`/public/rooms/by-slug/${params.slug}`),
      );
      throw redirect({
        to: "/accommodations/$slug",
        params: { slug: room.property_slug },
        hash: "residence-rooms",
        statusCode: 301,
      });
    } catch (error) {
      if (error instanceof WebsiteApiError && error.status === 404) throw notFound();
      throw error;
    }
  },
});
