import { clampPoint, tableDimensions } from "./planner-engine";
import { isFrontSpeaker } from "./device-catalog";
import { roomContains } from "./room-geometry";
import type { Point, RoomPlan } from "./planner-types";

export function displayPosition(plan: RoomPlan): Point {
  return plan.display ?? (plan.outline ? plan.camera : { x: plan.camera.x, y: 0.09 });
}
export function deskDevices(plan: RoomPlan) {
  const table = tableDimensions(plan);
  return [
    ...(plan.touchPanel ? [{id:"touch-panel", label:"Touchpanel", point:{x:plan.table.x + table.width * .24, y:plan.table.y - table.length * .27}, width:.28, depth:.18}] : []),
    ...(plan.tableConnection ? [{id:"table-connection", label:"Tischanschlussfeld", point:{x:plan.table.x, y:plan.table.y}, width:.3, depth:.14}] : []),
  ];
}

/** Translate the front assembly without losing the existing camera/speaker offsets. */
export function moveDisplay(plan: RoomPlan, target: Point): RoomPlan {
  if(!Number.isFinite(target.x) || !Number.isFinite(target.y)) return plan;
  const from=displayPosition(plan);
  const attached=[plan.camera, ...(isFrontSpeaker(plan.speakerId) ? plan.speakers : [])];
  const half=plan.displaySize*.011;
  const dx=Math.max(Math.max(half-from.x,...attached.map(p=>-p.x)),Math.min(target.x-from.x,Math.min(plan.width-half-from.x,...attached.map(p=>plan.width-p.x))));
  const dy=Math.max(Math.max(-from.y,...attached.map(p=>-p.y)),Math.min(target.y-from.y,Math.min(plan.length-from.y,...attached.map(p=>plan.length-p.y))));
  const shift=(p:Point,t=1)=>({x:p.x+dx*t,y:p.y+dy*t});
  // Stop at the first wall in a concave room; never jump through an excluded corner.
  let fraction=1;
  for(let i=1;i<=100;i++) if (![from,...attached].every(p=>roomContains(plan,shift(p,i/100)))) {fraction=(i-1)/100;break;}
  return {...plan,display:shift(from,fraction),camera:shift(plan.camera,fraction),speakers:isFrontSpeaker(plan.speakerId)?plan.speakers.map(p=>shift(p,fraction)):plan.speakers};
}

/** Preserve relative placements when room extents change, including an explicit display position. */
export function resizeRoom(plan: RoomPlan, key: "width"|"length"|"height", value:number): RoomPlan {
  const bounds={width:[3,20],length:[3,25],height:[2.4,6]} as const;
  if(!Number.isFinite(value) || value<bounds[key][0] || value>bounds[key][1]) return plan;
  const next={...plan,[key]:value};
  const scale=(p:Point)=>({x:key==="width"?p.x*value/plan.width:p.x,y:key==="length"?p.y*value/plan.length:p.y});
  if(plan.outline && key!=="height") next.outline=plan.outline.map(scale);
  next.table=clampPoint(scale(plan.table),next);
  next.camera=clampPoint(scale(plan.camera),next);
  next.microphone=clampPoint(scale(plan.microphone),next);
  next.speakers=plan.speakers.map(p=>clampPoint(scale(p),next));
  next.display=scale(displayPosition(plan));
  next.cameraHeight=Math.min(plan.cameraHeight,next.height);
  return next;
}
