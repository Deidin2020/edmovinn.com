import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { tenantSessionQuery } from "@/lib/student-api";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.fetchQuery(tenantSessionQuery());
    if (!session) throw redirect({ to: "/auth", search: { mode: "login" } });
    return { studentId: String(session.user.id) };
  },
  component: Outlet,
});
