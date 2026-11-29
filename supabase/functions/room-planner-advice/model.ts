import { roomContains, roomSight } from "../_shared/room-polygon.ts";

export type Geometry = {
  outline?: {x:number;y:number}[];
  width: number; length: number; height: number; seatCount: number;
  table: { x: number; y: number }; camera: { x: number; y: number };
  microphone: { x: number; y: number }; speakers: { x: number; y: number }[];
  cameraHeight: number;
};

export function evaluateCandidates(plan: Geometry) {
  const sideCount = Math.ceil(plan.seatCount / 2);
  const tableWidth = Math.min(Math.max(1.25 + plan.seatCount * 0.025, 1.3), Math.min(2.2, plan.width - 2));
  const tableLength = Math.min(Math.max(1.4 + sideCount * 0.62, 2), Math.max(2, plan.length - 2.2));
  const usableLength = Math.max(0.6, tableLength - 0.65);
  const seats = Array.from({ length: plan.seatCount }, (_, index) => ({
    x: plan.table.x + (index % 2 === 0 ? -1 : 1) * (tableWidth / 2 + 0.58),
    y: plan.table.y - usableLength / 2 + (sideCount === 1 ? 0.5 : Math.floor(index / 2) / (sideCount - 1)) * usableLength,
  }));
  const farthest = Math.max(...seats.map((seat) => Math.hypot(seat.x - plan.camera.x, seat.y - plan.camera.y)));
  const catalogue = [
    { id: "yealink-a40", h: 110, v: 54, integrated: true },
    { id: "logitech-rally-bar-mini", h: 113, v: 80.7, integrated: true },
    { id: "aver-cam520-pro3", h: 72.8, v: 44.1, integrated: false },
  ];
  return catalogue.flatMap((device) => (device.integrated ? ["compact", "ceiling"] : ["ceiling"]).map((mode) => {
    const cameraCovered = seats.filter((seat) => {
      const dx = seat.x - plan.camera.x, dy = seat.y - plan.camera.y;
      return dy > 0 && Math.abs(Math.atan2(dx, dy) * 180 / Math.PI) <= device.h / 2 && Math.abs(Math.atan2(plan.cameraHeight - 1.15, Math.hypot(dx, dy)) * 180 / Math.PI) <= device.v / 2 && roomSight(plan,plan.camera,seat);
    }).length;
    const radius = Math.max(0, plan.height - 1.15) * Math.tan(65 * Math.PI / 180);
    const audioGeometricCovered = mode === "ceiling" ? seats.filter((seat) => Math.abs(seat.x - plan.microphone.x) <= 9.14 / 2 && Math.abs(seat.y - plan.microphone.y) <= 9.14 / 2 && plan.speakers.some((speaker) => Math.hypot(seat.x - speaker.x, seat.y - speaker.y) <= radius)).length : null;
    return { id: `${device.id}:${mode}`, cameraId: device.id, cameraFovH: device.h, cameraFovV: device.v, cameraCovered, audioGeometricCovered, audio: mode === "ceiling" ? "Shure MXA920 -> DSP/AEC -> UC; amplifier -> Yamaha VXC4" : "integrated; audio reach unknown", speakerCount: plan.speakers.length, displayInchPlanningAssumption: farthest > 7 ? 98 : farthest > 4 ? 86 : 75, seatsOutsideRoom: seats.filter((seat) => !roomContains(plan,seat,.25)).length };
  }));
}