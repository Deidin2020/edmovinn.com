import { queryOptions } from "@tanstack/react-query";
import { tenantBookings } from "./tenant-bookings";
import { websiteRequest, type TenantSession } from "./student-api";

export const studentPortalQuery = (studentId: string) =>
  queryOptions({
    queryKey: ["tenant", studentId, "portal"],
    queryFn: async ({ signal }) => {
      const [session, bookings] = await Promise.all([
        websiteRequest<TenantSession>("/tenant/me", { signal }),
        tenantBookings(signal),
      ]);
      return { name: session.user.name, bookings };
    },
    staleTime: 0,
    retry: false,
  });
