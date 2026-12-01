import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookingFlow } from "@/components/edmovinn/booking/booking-flow";
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  Link: ({ children, to, ...props }: any) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => vi.fn(),
}));
const offer = {
  id: 4,
  price_id: 6,
  offer_id: "4-6",
  property_id: 2,
  property_name: "Residence",
  property_slug: "residence",
  name: "Single room",
  description: "",
  room_type: "Single",
  capacity: 1,
  currency: "TRY",
  price: 2000,
  deposit: 250,
  reservation_type: "Monthly",
  status: "Available",
  bookable: true,
  booking_unavailable_reason: null,
  media: [],
  image: "",
  details: [],
  gender: "Male",
  housing_terms: { id: 9, url: "/api/v1/public/properties/2/terms/9" },
};
const session = {
  user: { id: 7, name: "Test Student", email: "student@example.invalid", phone: "+905551234567" },
  csrf: "fixture-csrf",
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});
describe("booking through the residence API", () => {
  it("submits check-in only, current consent and financial snapshots, retrying an uncertain response idempotently", async () => {
    const submissions: any[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, options: RequestInit = {}) => {
        let data: unknown;
        if (String(url).includes("/public/rooms/")) data = offer;
        else if (String(url).includes("/public/booking-dates"))
          data = { today: "2026-12-01", latest_checkout: "2028-12-01" };
        else if (String(url).endsWith("/tenant/bookings")) {
          const body = JSON.parse(String(options.body));
          submissions.push(body);
          if (submissions.length === 1) throw new TypeError("connection interrupted");
          data = [
            {
              id: 55,
              property_id: 2,
              room_id: 4,
              quantity: 1,
              start_date: body.start_date,
              end_date: "",
              currency: "TRY",
              amount_cents: 200000,
              deposit_cents: 25000,
              quote_cents: null,
              status: "pending",
              payment_status: "unpaid",
              payment_method: "property",
              contract_type: "Monthly",
              created_at: "2026-12-01",
            },
          ];
        } else data = session;
        return new Response(JSON.stringify({ data }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <BookingFlow residenceSlug="residence" roomId="4" priceId={6} />
      </QueryClientProvider>,
    );
    const arrival = await screen.findByLabelText("Check-in date");
    fireEvent.change(arrival, { target: { value: "2026-12-05" } });
    expect(screen.queryByLabelText("Check-out date")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    await screen.findByLabelText("First name");
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));
    const submit = screen.getByRole("button", { name: "Submit booking request" });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByLabelText("I have read and accept the current housing terms."));
    fireEvent.click(submit);
    await screen.findByText(/We could not confirm the response/);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("Your booking request was sent.");
    expect(submissions).toHaveLength(2);
    expect(submissions[0]).toEqual(submissions[1]);
    expect(submissions[0]).not.toHaveProperty("end_date");
    expect(submissions[0].housing_terms_acceptances).toEqual([
      { property_id: 2, document_id: 9, accepted: true },
    ]);
    expect(submissions[0].items[0]).toMatchObject({
      room_id: 4,
      price_id: 6,
      expected_price: 2000,
      expected_deposit: 250,
      expected_currency: "TRY",
    });
    expect(submissions[0]).not.toHaveProperty("payment_status");
    expect(sessionStorage.length).toBe(0);
    await waitFor(() => expect(screen.queryByLabelText(/card number/i)).not.toBeInTheDocument());
  });
});
