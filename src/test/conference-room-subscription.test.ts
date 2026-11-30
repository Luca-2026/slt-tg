import { describe, expect, it } from "vitest";
import { conferenceRoomSubscription as offer } from "@/data/conferenceRoomSubscription";

describe("confirmed conference-room subscription offer", () => {
  it("starts at 99 euros per month", () => {
    expect(offer).toMatchObject({ monthlyPriceFrom: 99, currency: "EUR", billingPeriod: "month" });
  });
  it("includes hardware", () => {
    expect(offer.includedServices).toContain("hardware");
  });
  it("includes installation", () => {
    expect(offer.includedServices).toContain("installation");
  });
  it("includes operation", () => {
    expect(offer.includedServices).toContain("operation");
  });
});