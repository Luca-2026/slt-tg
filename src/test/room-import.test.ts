import { describe, expect, it } from "vitest";
import {
  applyOutline,
  polygonArea,
  roomContains,
  roomSight,
  validOutline,
} from "@/features/room-planner/room-geometry";
import {
  DEFAULT_PLAN,
  createVariant,
  summarizePlan,
} from "@/features/room-planner/planner-engine";
import { createDxf } from "@/features/room-planner/planner-export";
import { detectRasterRooms } from "@/features/room-planner/contour-analysis";
import { recommendationModelKey } from "@/features/room-planner/planner-recommendations";
const l = [
  { x: 0, y: 0 },
  { x: 8, y: 0 },
  { x: 8, y: 4 },
  { x: 4, y: 4 },
  { x: 4, y: 8 },
  { x: 0, y: 8 },
];
describe("file-derived polygon geometry", () => {
  it("keeps the 48 m² L-room rather than its 64 m² bounding box", () => {
    const plan = applyOutline(DEFAULT_PLAN, l, 1, 3.2);
    expect(plan.outline).toEqual(l);
    expect(summarizePlan(plan).area).toBe(48);
    expect(roomContains(plan, { x: 6, y: 6 })).toBe(false);
    expect(roomContains(plan, plan.table)).toBe(true);
  });
  it("uses DWG millimetres and retains edit height", () => {
    const plan = applyOutline(
      DEFAULT_PLAN,
      l.map((p) => ({ x: p.x * 1000, y: p.y * 1000 })),
      0.001,
      3.6,
    );
    expect(plan.width).toBe(8);
    expect(plan.length).toBe(8);
    expect(plan.height).toBe(3.6);
    expect(plan.outline).toEqual(l);
  });
  it("blocks sight through the missing corner", () => {
    const plan = applyOutline(DEFAULT_PLAN, l, 1, 3);
    expect(roomSight(plan, { x: 7, y: 2 }, { x: 2, y: 7 })).toBe(false);
    expect(roomSight(plan, { x: 1, y: 1 }, { x: 2, y: 7 })).toBe(true);
  });
  it("preserves six walls in DXF and independent variants", () => {
    const plan = applyOutline(DEFAULT_PLAN, l, 1, 3),
      variant = createVariant(plan, 1);
    expect(createDxf(plan).split("8\nRAUM\n")).toHaveLength(7);
    plan.outline?.splice(0, 1);
    expect(variant.plan.outline).toHaveLength(6);
  });
  it("invalidates advisor results when a contour changes without changed extents", () => {
    const plan = applyOutline(DEFAULT_PLAN, l, 1, 3);
    expect(recommendationModelKey(plan)).not.toBe(
      recommendationModelKey({ ...plan, outline: undefined }),
    );
  });
  it("rejects self-intersections and invalid height or scale", () => {
    expect(
      validOutline([
        { x: 0, y: 0 },
        { x: 8, y: 8 },
        { x: 0, y: 8 },
        { x: 8, y: 0 },
      ]),
    ).toBe(false);
    expect(() => applyOutline(DEFAULT_PLAN, l, 1, NaN)).toThrow();
    expect(() => applyOutline(DEFAULT_PLAN, l, 0, 3)).toThrow();
  });
  it("finds two enclosed scan rooms including a concave outline", () => {
    const w = 200,
      h = 120,
      pixels = new Uint8ClampedArray(w * h * 4).fill(255);
    const walls = [
      [
        [10, 10],
        [100, 10],
        [100, 50],
        [60, 50],
        [60, 100],
        [10, 100],
      ],
      [
        [120, 10],
        [180, 10],
        [180, 100],
        [120, 100],
      ],
    ];
    for (const poly of walls)
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i],
          b = poly[(i + 1) % poly.length],
          steps = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
        for (let n = 0; n <= steps; n++) {
          const x = Math.round(a[0] + ((b[0] - a[0]) * n) / steps),
            y = Math.round(a[1] + ((b[1] - a[1]) * n) / steps);
          pixels[(y * w + x) * 4] =
            pixels[(y * w + x) * 4 + 1] =
            pixels[(y * w + x) * 4 + 2] =
              0;
        }
      }
    const rooms = detectRasterRooms(pixels, w, h, 1);
    expect(rooms).toHaveLength(2);
    const concave = rooms.find((r) => r.points.length > 5);
    expect(concave).toBeDefined();
    if (!concave) throw new Error("L contour missing");
    const width =
      Math.max(...concave.points.map((p) => p.x)) -
      Math.min(...concave.points.map((p) => p.x));
    const height =
      Math.max(...concave.points.map((p) => p.y)) -
      Math.min(...concave.points.map((p) => p.y));
    expect(polygonArea(concave.points)).toBeLessThan(width * height * 0.9);
  });
});
