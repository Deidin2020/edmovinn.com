type EventName = "select_room" | "begin_booking" | "booking_request_sent";
export function recordStep(event: EventName) {
  if (typeof window === "undefined") return;
  try {
    const host = window as Window & { dataLayer?: unknown[] };
    (host.dataLayer ??= []).push({ event });
  } catch {
    // A blocked analytics queue must never interrupt a booking.
  }
}
