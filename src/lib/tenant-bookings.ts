import { z } from "zod";
import { queryOptions } from "@tanstack/react-query";
import { websiteRequest } from "./student-api";
export const tenantBookingSchema = z.object({
  id: z.number(),
  property_id: z.number(),
  room_id: z.number(),
  property_name: z.string().optional(),
  room_number: z.string().optional(),
  quantity: z.number(),
  start_date: z.string(),
  end_date: z.string(),
  currency: z.string(),
  amount_cents: z.number(),
  deposit_cents: z.number(),
  quote_cents: z.number().nullable(),
  status: z.string(),
  payment_status: z.string(),
  payment_method: z.string(),
  contract_type: z.string(),
  created_at: z.string(),
  latest_payment_status: z.string().nullable().optional(),
  receipt: z
    .object({
      status: z.string(),
      review_note: z.string(),
      created_at: z.string(),
      reviewed_at: z.string().nullable(),
    })
    .nullable()
    .optional(),
});
export type TenantBooking = z.infer<typeof tenantBookingSchema>;
export const tenantBookingQuery = (studentId: string, id: string) =>
  queryOptions({
    queryKey: ["tenant", studentId, "booking", id],
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal }) =>
      tenantBookingSchema.parse(
        await websiteRequest(`/tenant/bookings/${encodeURIComponent(id)}`, { signal }),
      ),
  });
export const tenantBookings = async (signal?: AbortSignal) =>
  z.array(tenantBookingSchema).parse(await websiteRequest("/tenant/bookings", { signal }));
