import { createFileRoute } from "@tanstack/react-router";
import {
  StudentPortalShell,
  StudentFavorites,
  PortalError,
  PortalLoading,
} from "@/components/edmovinn/student-portal";
export const Route = createFileRoute("/_authenticated/favorites")({
  head: () => ({
    meta: [{ title: "My Favorites | Edmovinn" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: () => (
    <StudentPortalShell>
      <StudentFavorites />
    </StudentPortalShell>
  ),
  pendingComponent: PortalLoading,
  errorComponent: PortalError,
});
