import { describe, expect, it } from "vitest";
import { getPartnerBySlug } from "@/data/partners";

describe("Yealink manufacturer-verified accessory combinations", () => {
  const partner = getPartnerBySlug("yealink");
  it("uses CTP25 for A40, A50 and Android MeetingBoard Pro, not older MeetingBars", () => {
    expect(partner?.compatibility?.find(item => item.accessory === "CTP25")?.systems)
      .toEqual(["MeetingBar A40", "MeetingBar A50", "MeetingBoard Pro (Android)"]);
  });
  it("keeps CTP18 with A10, A20 and A30", () => {
    expect(partner?.compatibility?.find(item => item.accessory === "CTP18")?.systems)
      .toEqual(["MeetingBar A10", "MeetingBar A20", "MeetingBar A30"]);
  });
  it("preserves the manufacturer minimum firmware for VCM35 Pro", () => {
    expect(partner?.compatibility?.find(item => item.accessory === "VCM35 Pro")?.minimumFirmware)
      .toEqual({ "MeetingBar A40": "289.320.0.94", "MeetingBar A50": "323.320.0.71" });
  });
  it("does not assign RoomPanel as a MeetingBar control accessory", () => {
    expect(partner?.compatibility?.find(item => item.accessory === "RoomPanel / RoomPanel Plus")?.systems)
      .toEqual(["Unterstützte Teams- oder Zoom-Raumbuchung"]);
  });
  it("keeps A40 camera and audio specifications distinct from A50", () => {
    expect(partner?.modelTable?.rows.find(row => row.model === "MeetingBar A40")?.specs)
      .toEqual({ cameraSensors: 2, sensorMegapixels: 48, microphones: 8, pickupMetres: 6 });
    expect(partner?.modelTable?.rows.find(row => row.model === "MeetingBar A50")?.specs)
      .toEqual({ cameraSensors: 3, sensorMegapixels: 50, microphones: 16, pickupMetres: 10 });
  });
  it("keeps the Pro board's 16 microphones separate from 16 microphone arrays", () => {
    expect(partner?.modelTable?.rows.find(row => row.model === "MeetingBoard Pro")?.specs)
      .toEqual({ cameraSensors: 3, sensorMegapixels: 50, microphones: 16, pickupMetres: 12 });
  });
});