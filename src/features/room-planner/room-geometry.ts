import type { Point, RoomPlan } from "./planner-types";
import {
  validOutline,
  interiorPoint,
} from "../../../supabase/functions/_shared/room-polygon";
export * from "../../../supabase/functions/_shared/room-polygon";

export function applyOutline(
  plan: RoomPlan,
  raw: Point[],
  scale: number,
  height: number,
): RoomPlan {
  if (
    !Number.isFinite(scale) ||
    scale <= 0 ||
    !Number.isFinite(height) ||
    height < 2.4 ||
    height > 6
  )
    throw new Error("Maßstab und Höhe prüfen (2,4–6 m).");
  const minX = Math.min(...raw.map((p) => p.x)),
    minY = Math.min(...raw.map((p) => p.y));
  const outline = raw.map((p) => ({
    x: Math.round((p.x - minX) * scale * 1000) / 1000,
    y: Math.round((p.y - minY) * scale * 1000) / 1000,
  }));
  if (!validOutline(outline))
    throw new Error("Kontur ist zu klein oder überschneidet sich.");
  const width = Math.max(...outline.map((p) => p.x)),
    length = Math.max(...outline.map((p) => p.y));
  if (width < 3 || length < 3 || width > 20 || length > 25)
    throw new Error(
      "Ausgewählter Raum liegt außerhalb 3–20 m Breite bzw. 3–25 m Länge; Referenzmaß und Raumauswahl prüfen.",
    );
  const center = interiorPoint(outline);
  const top = [...outline].sort((a, b) => a.y - b.y)[0];
  const camera = {
    x: top.x + (center.x - top.x) * 0.15,
    y: top.y + (center.y - top.y) * 0.15,
  };
  return {
    ...plan,
    outline,
    width,
    length,
    height,
    table: center,
    microphone: center,
    camera,
    ...(plan.display ? {display:{...camera}} : {}),
    speakers: [center],
  };
}
