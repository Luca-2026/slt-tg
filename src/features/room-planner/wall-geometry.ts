import { roomOutline } from "./room-geometry";
import type { RoomPlan } from "./planner-types";
export function roomWalls(plan: RoomPlan) {
  const outline = roomOutline(plan);
  return outline.map((p,i) => {
    const q = outline[(i+1)%outline.length];
    return { position: [(p.x+q.x)/2-plan.width/2,plan.height/2,(p.y+q.y)/2-plan.length/2] as [number,number,number],
      size: [Math.hypot(q.x-p.x,q.y-p.y),plan.height,.1] as [number,number,number], rotation: -Math.atan2(q.y-p.y,q.x-p.x) };
  });
}
