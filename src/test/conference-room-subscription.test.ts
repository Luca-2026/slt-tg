import { describe, expect, it } from "vitest";
import { conferenceRoomSubscription as offer } from "@/data/conferenceRoomSubscription";

describe("confirmed conference-room subscription offer", () => {
  it("starts at 99 euros per month", () => {
    expect(offer).toMatchObject({ monthlyPriceFrom: 99, currency: "EUR", billingPeriod: "month" });
  });
  it("charges the monthly entry price per room", () => {
    expect(offer.billingUnit).toBe("room");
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
  it("states the entry price as net plus statutory VAT", () => {
    expect(offer.priceIncludesVat).toBe(false);
    expect(offer.priceNote).toBe("Alle Preise netto zzgl. gesetzlicher Umsatzsteuer.");
  });
  it("uses a locally served photo of the commissioning technician", () => {
    expect(offer.image.src).toBe("/assets/services/konferenzraum-abo-inbetriebnahme.jpg");
    expect(offer.image.webp).toBe("/assets/services/konferenzraum-abo-inbetriebnahme.webp");
    expect(offer.image.alt).toContain("Konferenzraum");
  });
});