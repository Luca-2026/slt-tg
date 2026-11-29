import { ShapeUtils, Vector2 } from "three";
import { getCamera, MXA920 } from "./device-catalog";
import { roomOutline, roomRayEnd } from "./room-geometry";
import type { Point, RoomPlan } from "./planner-types";

export const LISTENING_HEIGHT = 1.15;
export type CoverageTriangle = [Point, Point, Point];

function clip(points: Point[], inside: (p: Point) => number): Point[] {
  const output: Point[] = [];
  points.forEach((b, i) => {
    const a = points[(i + points.length - 1) % points.length];
    const da = inside(a), db = inside(b);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      output.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
    if (db >= 0) output.push(b);
  });
  return output;
}
function triangles(points: Point[]): CoverageTriangle[] {
  if (points.length < 3) return [];
  return points.slice(2).map((p, i) => [points[0], points[i + 1], p]);
}

/** Exact wall-hit rays plus regular samples: camera sight never crosses a concave wall. */
export function cameraCoverageRays(plan: RoomPlan): Point[] {
  const half = getCamera(plan.cameraId).horizontalFov * Math.PI / 360;
  const angles = Array.from({ length: 65 }, (_, i) => -half + 2 * half * i / 64);
  roomOutline(plan).forEach(p => {
    const a = Math.atan2(p.x - plan.camera.x, p.y - plan.camera.y);
    for (const offset of [-0.000001, 0, 0.000001]) if (a + offset > -half && a + offset < half) angles.push(a + offset);
  });
  return angles.sort((a, b) => a - b).map(a => roomRayEnd(plan, a));
}

export function cameraCoverageTriangles(plan: RoomPlan): CoverageTriangle[] {
  const rays = cameraCoverageRays(plan);
  const near = Math.abs(plan.cameraHeight - LISTENING_HEIGHT) / Math.tan(getCamera(plan.cameraId).verticalFov * Math.PI / 360);
  return rays.slice(1).flatMap((p, i) => triangles(clip([plan.camera, rays[i], p], q => q.y - plan.camera.y - near)));
}

/** Manufacturer's standard square clipped to the actual room, not an acoustic beam simulation. */
export function microphoneCoverageTriangles(plan: RoomPlan): CoverageTriangle[] {
  if (plan.microphoneId !== "shure-mxa920") return [];
  const outline = roomOutline(plan);
  const half = MXA920.standardAreaSide / 2;
  return ShapeUtils.triangulateShape(outline.map(p => new Vector2(p.x, p.y)), []).flatMap(indices => {
    let points = indices.map(i => outline[i]);
    for (const inside of [
      (p: Point) => p.x - plan.microphone.x + half,
      (p: Point) => plan.microphone.x + half - p.x,
      (p: Point) => p.y - plan.microphone.y + half,
      (p: Point) => plan.microphone.y + half - p.y,
    ]) points = clip(points, inside);
    return triangles(points);
  });
}
export function coverageSvgPath(polygons: CoverageTriangle[]): string {
  return polygons.map(t => `M ${t.map(p => `${p.x} ${p.y}`).join(" L ")} Z`).join(" ");
}
