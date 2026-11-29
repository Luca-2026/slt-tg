import { contours } from "d3-contour";
import simplify from "simplify-js";
import { polygonArea } from "./room-geometry";
import type { Point } from "./planner-types";

export type DetectedRoom = {
  id: string;
  points: Point[];
  basis: "vector" | "raster" | "dwg";
  warning: string;
};

/** Local enclosed-free-space segmentation. Exterior and small text islands are excluded. */
export function detectRasterRooms(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  gap = 2,
): DetectedRoom[] {
  const count = width * height;
  const dark = new Uint8Array(count),
    walls = new Uint8Array(count),
    seen = new Uint8Array(count);
  for (let i = 0; i < count; i++)
    dark[i] =
      rgba[i * 4] * 0.2126 +
        rgba[i * 4 + 1] * 0.7152 +
        rgba[i * 4 + 2] * 0.0722 <
      150
        ? 1
        : 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (!dark[y * width + x]) continue;
      for (let dy = -gap; dy <= gap; dy++)
        for (let dx = -gap; dx <= gap; dx++)
          if (x + dx >= 0 && x + dx < width && y + dy >= 0 && y + dy < height)
            walls[(y + dy) * width + x + dx] = 1;
    }
  const queue = new Int32Array(count),
    rooms: DetectedRoom[] = [];
  for (let start = 0; start < count; start++) {
    if (walls[start] || seen[start]) continue;
    let tail = 1,
      head = 0,
      exterior = false;
    queue[0] = start;
    seen[start] = 1;
    while (head < tail) {
      const i = queue[head++],
        x = i % width,
        y = Math.floor(i / width);
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1)
        exterior = true;
      for (const next of [
        x > 0 ? i - 1 : -1,
        x < width - 1 ? i + 1 : -1,
        y > 0 ? i - width : -1,
        y < height - 1 ? i + width : -1,
      ]) {
        if (next >= 0 && !walls[next] && !seen[next]) {
          seen[next] = 1;
          queue[tail++] = next;
        }
      }
    }
    if (exterior || tail < count * 0.008 || rooms.length >= 30) continue;
    const mask = new Uint8Array(count);
    for (let n = 0; n < tail; n++) mask[queue[n]] = 1;
    const result = contours().size([width, height]).thresholds([0.5])(
      Array.from(mask),
    )[0];
    for (const polygon of result?.coordinates ?? []) {
      // Holes are not silently discarded: such contours require another selection/correction.
      if (polygon.length !== 1) continue;
      const points = simplify(
        polygon[0].slice(0, -1).map(([x, y]) => ({ x, y })),
        2,
        true,
      );
      if (
        points.length >= 3 &&
        points.length <= 128 &&
        polygonArea(points) > count * 0.008
      )
        rooms.push({
          id: `raster-${rooms.length + 1}`,
          points,
          basis: "raster",
          warning:
            "Geschlossene helle Fläche erkannt; Wanddicke, Türlücken und Möbel können die Kontur verändern. Kontur und Referenzmaß prüfen.",
        });
    }
  }
  return rooms.sort((a, b) => polygonArea(b.points) - polygonArea(a.points));
}
