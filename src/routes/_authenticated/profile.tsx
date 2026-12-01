import { createFileRoute } from "@tanstack/react-router";
import {
  StudentPortalShell,
  StudentProfile,
  PortalError,
  PortalLoading,
} from "@/components/edmovinn/student-portal";
export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [{ title: "My Profile | Edmovinn" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: () => (
    <StudentPortalShell>
      <StudentProfile />
    </StudentPortalShell>
  ),
  pendingComponent: PortalLoading,
  errorComponent: PortalError,
});
