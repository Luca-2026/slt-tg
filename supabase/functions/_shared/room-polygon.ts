export type Point = { x: number; y: number };
type RoomPlan = {
  width: number;
  length: number;
  outline?: Point[];
  camera: Point;
};

export function roomOutline(
  plan: Pick<RoomPlan, "outline" | "width" | "length">,
): Point[] {
  return (
    plan.outline ?? [
      { x: 0, y: 0 },
      { x: plan.width, y: 0 },
      { x: plan.width, y: plan.length },
      { x: 0, y: plan.length },
    ]
  );
}
export function polygonArea(points: Point[]): number {
  return (
    Math.abs(
      points.reduce((sum, p, i) => {
        const q = points[(i + 1) % points.length];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    ) / 2
  );
}
function cross(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function onEdge(p: Point, a: Point, b: Point) {
  return (
    Math.abs(cross(a, b, p)) < 1e-7 &&
    p.x >= Math.min(a.x, b.x) - 1e-7 &&
    p.x <= Math.max(a.x, b.x) + 1e-7 &&
    p.y >= Math.min(a.y, b.y) - 1e-7 &&
    p.y <= Math.max(a.y, b.y) + 1e-7
  );
}
export function pointInPolygon(p: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j],
      b = polygon[i];
    if (onEdge(p, a, b)) return true;
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}
export function validOutline(points: Point[]): boolean {
  if (
    points.length < 3 ||
    points.length > 128 ||
    !points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) ||
    polygonArea(points) < 0.1
  )
    return false;
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (Math.hypot(a.x - b.x, a.y - b.y) < 0.001) return false;
    for (let j = i + 1; j < points.length; j++) {
      if (j === i + 1 || (i === 0 && j === points.length - 1)) continue;
      const c = points[j],
        d = points[(j + 1) % points.length];
      if (
        (cross(a, b, c) * cross(a, b, d) < 0 &&
          cross(c, d, a) * cross(c, d, b) < 0) ||
        onEdge(c, a, b) ||
        onEdge(d, a, b) ||
        onEdge(a, c, d) ||
        onEdge(b, c, d)
      )
        return false;
    }
  }
  return true;
}
export function polygonPoints(points: Point[]) {
  return points.map((p) => `${p.x},${p.y}`).join(" ");
}
export function roomContains(plan: RoomPlan, p: Point, margin = 0): boolean {
  const polygon = roomOutline(plan);
  return [
    { x: p.x - margin, y: p.y - margin },
    { x: p.x + margin, y: p.y - margin },
    { x: p.x + margin, y: p.y + margin },
    { x: p.x - margin, y: p.y + margin },
  ].every((q) => pointInPolygon(q, polygon));
}
export function interiorPoint(polygon: Point[]): Point {
  const minX = Math.min(...polygon.map((p) => p.x)),
    maxX = Math.max(...polygon.map((p) => p.x));
  const minY = Math.min(...polygon.map((p) => p.y)),
    maxY = Math.max(...polygon.map((p) => p.y));
  let best = polygon[0],
    clearance = -1;
  for (let x = 0; x < 30; x++)
    for (let y = 0; y < 30; y++) {
      const p = {
        x: minX + ((x + 0.5) / 30) * (maxX - minX),
        y: minY + ((y + 0.5) / 30) * (maxY - minY),
      };
      if (!pointInPolygon(p, polygon)) continue;
      const distance = Math.min(
        ...polygon.map((a, i) => {
          const b = polygon[(i + 1) % polygon.length],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const t = Math.max(
            0,
            Math.min(
              1,
              ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy),
            ),
          );
          return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
        }),
      );
      if (distance > clearance) {
        best = p;
        clearance = distance;
      }
    }
  return best;
}
export function roomSight(plan: RoomPlan, from: Point, to: Point): boolean {
  if (!roomContains(plan, from) || !roomContains(plan, to)) return false;
  const dx = to.x - from.x,
    dy = to.y - from.y,
    cuts = [0, 1],
    polygon = roomOutline(plan);
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length],
      ex = b.x - a.x,
      ey = b.y - a.y,
      den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) return;
    const t = ((a.x - from.x) * ey - (a.y - from.y) * ex) / den,
      u = ((a.x - from.x) * dy - (a.y - from.y) * dx) / den;
    if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t);
  });
  cuts.sort((a, b) => a - b);
  return cuts
    .slice(1)
    .every((t, i) =>
      pointInPolygon(
        {
          x: from.x + (dx * (t + cuts[i])) / 2,
          y: from.y + (dy * (t + cuts[i])) / 2,
        },
        polygon,
      ),
    );
}
export function roomRayEnd(plan: RoomPlan, angle: number): Point {
  const from = plan.camera,
    dx = Math.sin(angle),
    dy = Math.cos(angle),
    polygon = roomOutline(plan);
  let closest = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length],
      ex = b.x - a.x,
      ey = b.y - a.y,
      den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) return;
    const t = ((a.x - from.x) * ey - (a.y - from.y) * ex) / den,
      u = ((a.x - from.x) * dy - (a.y - from.y) * dx) / den;
    if (t > 1e-7 && u >= 0 && u <= 1) closest = Math.min(closest, t);
  });
  return {
    x: from.x + dx * (Number.isFinite(closest) ? closest : 0),
    y: from.y + dy * (Number.isFinite(closest) ? closest : 0),
  };
}
