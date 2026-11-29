import { describe, expect, it } from "vitest";
import { CAMERAS, MXA920, VXC4 } from "@/features/room-planner/device-catalog";
import { assessSeats, buildBom, budgetTotal, DEFAULT_PLAN, generateSeats, isWithinMxa920, normalizeForCamera, summarizePlan, tableDimensions } from "@/features/room-planner/planner-engine";
import { createDxf } from "@/features/room-planner/planner-export";
import { isPlanWithinBounds, validateContact } from "@/features/room-planner/planner-validation";
import type { RoomPlan } from "@/features/room-planner/planner-types";

function plan(overrides: Partial<RoomPlan> = {}): RoomPlan {
  return { ...DEFAULT_PLAN, table: { ...DEFAULT_PLAN.table }, camera: { ...DEFAULT_PLAN.camera }, microphone: { ...DEFAULT_PLAN.microphone }, speakers: DEFAULT_PLAN.speakers.map((speaker) => ({ ...speaker })), ...overrides };
}

describe("Konferenzraumplaner Herstellerdaten", () => {
  it("verwendet exakt die beauftragten Kamerawinkel", () => {
    expect(CAMERAS.map(({ id, horizontalFov, verticalFov }) => [id, horizontalFov, verticalFov])).toEqual([
      ["yealink-a40", 110, 54],
      ["logitech-rally-bar-mini", 113, 80.7],
      ["aver-cam520-pro3", 72.8, 44.1],
    ]);
    expect(CAMERAS.every((camera) => camera.source.startsWith("https://"))).toBe(true);
  });
  it("trennt MXA920-Quadrat und VXC4-Nominalwinkel", () => {
    expect(MXA920.standardAreaSide).toBe(9.14);
    expect(VXC4.nominalCoverage).toBe(130);
    expect(MXA920.note).toContain("Quadrat");
    expect(VXC4.note).toContain("keine Aussage zu SPL");
  });
});

describe("parametrisches Raummodell", () => {
  it("erzeugt genau die gewählte Bestuhlung", () => {
    for (const count of [2, 10, 24]) expect(generateSeats(plan({ seatCount: count }))).toHaveLength(count);
  });
  it("wächst maßstäblich mit der Bestuhlung und bleibt im Raum", () => {
    const small = tableDimensions(plan({ seatCount: 4 }));
    const large = tableDimensions(plan({ seatCount: 20 }));
    expect(large.length).toBeGreaterThan(small.length);
    expect(large.length).toBeLessThanOrEqual(DEFAULT_PLAN.length - 2.2);
  });
  it("bewertet Kamera und Mikrofon getrennt", () => {
    const result = assessSeats(plan({ microphoneId: "shure-mxa920" }));
    expect(result).toHaveLength(10);
    expect(result.every((item) => typeof item.camera === "boolean")).toBe(true);
    expect(result.every((item) => typeof item.microphone === "boolean")).toBe(true);
    expect(result.every((item) => item.speakerNominal === null)).toBe(true);
  });
  it("verwendet die MXA920-Seitenlänge als Halbseite, nicht als Radius", () => {
    const microphone = { x: 3.6, y: 4.8 };
    const nearCorner = { x: 3.6 + 4.5, y: 4.8 + 4.5 };
    const outside = { x: 3.6 + 4.58, y: 4.8 };
    expect(isWithinMxa920(nearCorner, microphone)).toBe(true);
    expect(isWithinMxa920(outside, microphone)).toBe(false);
  });
  it("entfernt nicht verfügbare integrierte Audioketten bei CAM520 Pro3", () => {
    const next = normalizeForCamera(plan(), "aver-cam520-pro3");
    expect(next.microphoneId).toBe("open");
    expect(next.speakerId).toBe("open");
  });
  it("berechnet transparente positive Spannen und behandelt offene Nullwerte nicht als Kosten", () => {
    const range = budgetTotal(plan());
    expect(range[0]).toBeGreaterThan(0);
    expect(range[1]).toBeGreaterThan(range[0]);
    const openLine = buildBom(plan({ cameraId: "aver-cam520-pro3", microphoneId: "open", speakerId: "open" })).find((line) => line.key === "microphone-open");
    expect(openLine?.low).toBe(0);
    expect(openLine?.basis).toContain("nicht als kostenlos");
  });
  it("liefert konsistente Vergleichskennzahlen", () => {
    const summary = summarizePlan(plan());
    expect(summary.total).toBe(10);
    expect(summary.area).toBeCloseTo(60.48);
  });
});

describe("Kontaktbarriere und Exportregeln", () => {
  it("akzeptiert vollständige Kontaktangaben", () => {
    expect(validateContact({ company: "Beispiel GmbH", contactName: "Alex Beispiel", email: "alex@example.org", location: "Krefeld" })).toEqual({});
  });
  it("blockiert jedes fehlende Pflichtfeld und Leerzeichen", () => {
    const errors = validateContact({ company: "  ", contactName: "", email: "fehler", location: "\t" });
    expect(Object.keys(errors).sort()).toEqual(["company", "contactName", "email", "location"]);
  });
  it("prüft Maße und Objektgrenzen vor dem Transport", () => {
    expect(isPlanWithinBounds(plan())).toBe(true);
    expect(isPlanWithinBounds(plan({ width: 2.9 }))).toBe(false);
    expect(isPlanWithinBounds(plan({ camera: { x: 100, y: 2 } }))).toBe(false);
  });
  it("schreibt echte DXF-Entitäten und keinen DWG-Erfolg", () => {
    const dxf = createDxf(plan({ seatCount: 4, speakerId: "yamaha-vxc4" }));
    expect(dxf).toContain("0\nSECTION\n2\nENTITIES\n");
    expect(dxf.match(/CIRCLE/g)).toHaveLength(7);
    expect(dxf).toContain("KAMERA");
    expect(dxf.endsWith("0\nEOF\n")).toBe(true);
    expect(dxf).not.toContain("DWG");
  });
});
