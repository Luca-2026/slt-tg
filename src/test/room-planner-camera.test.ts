import { describe, expect, it } from "vitest";
import { cameraPreview } from "@/features/room-planner/camera-preview";
import { DEFAULT_PLAN } from "@/features/room-planner/planner-engine";

describe("Gerätekamera und Sitzplatzmodell", () => {
  it("blickt vom gespeicherten Kamerastand auf der optischen Raumachse, nicht schräg zum Tisch", () => {
    const plan = { ...DEFAULT_PLAN, camera: { x: 2, y: 0.3 }, table: { x: 4, y: 6 }, cameraHeight: 1.4 };
    const preview = cameraPreview(plan);
    expect(preview.position).toEqual([2 - plan.width / 2, 1.4, 0.3 - plan.length / 2]);
    expect(preview.target).toEqual([preview.position[0], 1.4, preview.position[2] + 1]);
  });
  for (const [cameraId, horizontal, vertical] of [["yealink-a40", 110, 54], ["logitech-rally-bar-mini", 113, 80.7], ["aver-cam520-pro3", 72.8, 44.1]] as const) {
    it(`zeigt beide Herstellerwinkel für ${cameraId} ohne horizontale Verzerrung`, () => {
      const preview = cameraPreview({ ...DEFAULT_PLAN, cameraId });
      expect(preview.verticalFov).toBe(vertical);
      const reconstructed = 2 * Math.atan(Math.tan(preview.verticalFov * Math.PI / 360) * preview.aspect) * 180 / Math.PI;
      expect(reconstructed).toBeCloseTo(horizontal, 8);
    });
  }
});