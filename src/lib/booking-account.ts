import { useTenantSession } from "./student-api";
export function useBookingAccount() {
  const session = useTenantSession();
  return { ...session, data: session.data?.user ?? null };
}
