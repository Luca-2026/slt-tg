import type { RoomPlan } from "./planner-types";
import { getCamera } from "./device-catalog";

export function displayMount(plan: RoomPlan) {
  const height = plan.displaySize * 0.0125;
  // Top of the 13 cm videobar, then a clear 12 cm mounting gap.
  return { height, centerHeight: plan.cameraHeight + 0.065 + 0.12 + height / 2 };
}

export function dragLook(yaw: number, pitch: number, dx: number, dy: number) {
  return { yaw: yaw - dx * 0.005, pitch: Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch - dy * 0.005)) };
}

/** Keep the preview on the same +room-Y optical axis as the seat assessment. */
export function cameraPreview(plan: RoomPlan) {
  const device = getCamera(plan.cameraId);
  const position: [number, number, number] = [plan.camera.x - plan.width / 2, plan.cameraHeight, plan.camera.y - plan.length / 2];
  const target: [number, number, number] = [position[0], position[1], position[2] + 1];
  const aspect = Math.tan(device.horizontalFov * Math.PI / 360) / Math.tan(device.verticalFov * Math.PI / 360);
  return { position, target, aspect, verticalFov: device.verticalFov };
}