import { it, expect, vi, afterEach } from "vitest";
import { recordStep } from "@/lib/booking-metrics";
afterEach(() => vi.unstubAllGlobals());
it("queues only the step name", () => {
  const dataLayer: unknown[] = [];
  vi.stubGlobal("window", { dataLayer });
  recordStep("booking_request_sent");
  expect(dataLayer).toEqual([{ event: "booking_request_sent" }]);
});
it("keeps booking usable if a queue is locked", () => {
  vi.stubGlobal("window", { dataLayer: Object.freeze([]) });
  expect(() => recordStep("begin_booking")).not.toThrow();
});
