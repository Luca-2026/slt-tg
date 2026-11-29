import { useId } from "react";
import { getCamera, MXA920, VXC4, isFrontSpeaker } from "./device-catalog";
import { generateSeats, tableDimensions } from "./planner-engine";
import type { Point, RoomPlan } from "./planner-types";

import { cameraCoverageTriangles, microphoneCoverageTriangles, coverageSvgPath } from "./coverage-geometry";
import { displayMount } from "./camera-preview";
import { deskDevices, displayPosition } from "./device-layout";
import { roomOutline, polygonPoints } from "./room-geometry";

function ProjectedPoint({ point }: { point: Point }) {
  return <circle cx={point.x} cy={point.y} r="0.09" className="fill-primary" />;
}

function SpatialPlan({ plan }: { plan: RoomPlan }) {
  const table = tableDimensions(plan);
  const scale = Math.min(135 / plan.width, 150 / plan.length, 65 / plan.height);
  const project = (point: Point, z = 0) => ({ x: 35 + point.x * scale + point.y * scale * 0.55, y: 205 - point.y * scale * 0.38 - z * scale });
  const floor = roomOutline(plan).map((point) => project(point));
  const points = floor.map((point) => `${point.x},${point.y}`).join(" ");
  const backLeft = project({ x: 0, y: plan.length });
  const backRight = project({ x: plan.width, y: plan.length });
  const backLeftTop = project({ x: 0, y: plan.length }, plan.height);
  const backRightTop = project({ x: plan.width, y: plan.length }, plan.height);
  const frontLeft = project({ x: 0, y: 0 });
  const frontLeftTop = project({ x: 0, y: 0 }, plan.height);
  const tableCorners = [
    { x: plan.table.x - table.width / 2, y: plan.table.y - table.length / 2 },
    { x: plan.table.x + table.width / 2, y: plan.table.y - table.length / 2 },
    { x: plan.table.x + table.width / 2, y: plan.table.y + table.length / 2 },
    { x: plan.table.x - table.width / 2, y: plan.table.y + table.length / 2 },
  ];
  const tabletop = tableCorners.map((point) => project(point, 0.74));
  const camera = project(plan.camera, plan.cameraHeight);
  const microphone = project(plan.microphone, plan.height - 0.12);
  const display = project(displayPosition(plan),displayMount(plan).centerHeight);
  return <section className="rounded-lg border p-3" aria-labelledby="report-spatial-title"><h3 id="report-spatial-title" className="text-sm">Räumliche Modellansicht</h3><p className="mt-1 text-xs text-muted-foreground">Schematische Perspektive · identische Raum- und Gerätekoordinaten</p><svg data-testid="report-model-3d" viewBox="0 0 360 240" className="mt-2 max-h-64 w-full bg-background" role="img" aria-label="Räumliche Ansicht aus dem gespeicherten Raummodell">
    <polygon points={points} className="fill-secondary/25 stroke-primary" strokeWidth="1.2" />
    {roomOutline(plan).map((p,i,polygon)=>{const q=polygon[(i+1)%polygon.length];const corners=[project(p),project(q),project(q,plan.height),project(p,plan.height)];return <polygon key={i} points={polygonPoints(corners)} className="fill-secondary/10 stroke-primary" strokeWidth=".8"/>;})}
    <polygon points={tabletop.map((point) => `${point.x},${point.y}`).join(" ")} className="fill-muted-foreground stroke-foreground" strokeWidth="1" />
    {tabletop.map((point, index) => { const bottom = project(tableCorners[index], 0); return <line key={index} x1={point.x} y1={point.y} x2={bottom.x} y2={bottom.y} className="stroke-foreground" strokeWidth="1" />; })}
    {generateSeats(plan).map((seat) => { const point = project(seat.position, 0.43); return <g key={seat.id}><circle cx={point.x} cy={point.y} r="2.4" className="fill-primary" /></g>; })}
    <rect x={display.x-14} y={display.y-8} width="28" height="16" className="fill-card stroke-primary"/><text x={display.x} y={display.y+2} fontSize="5" textAnchor="middle" className="fill-primary">SLT AV</text>
    {deskDevices(plan).map(device=>{const p=project(device.point,.82);return <g key={device.id}><rect x={p.x-4} y={p.y-2} width="8" height="4" className="fill-primary"/><text x={p.x+5} y={p.y+2} className="fill-foreground" fontSize="6">{device.label}</text></g>;})}
    <rect x={camera.x - 5} y={camera.y - 3} width="10" height="6" rx="1" className="fill-foreground stroke-accent" /><text x={camera.x + 7} y={camera.y + 3} fontSize="8" className="fill-foreground">Kamera</text>
    {plan.microphoneId === "shure-mxa920" && <g><rect x={microphone.x - 4} y={microphone.y - 4} width="8" height="8" className="fill-card stroke-primary" /><text x={microphone.x + 6} y={microphone.y + 3} fontSize="8" className="fill-primary">MXA920</text></g>}
    {(plan.speakerId === "yamaha-vxc4" || isFrontSpeaker(plan.speakerId)) && plan.speakers.map((speaker, index) => { const point = project(speaker, isFrontSpeaker(plan.speakerId) ? plan.cameraHeight + .7 : plan.height - 0.15); return <circle key={index} cx={point.x} cy={point.y} r="3" className="fill-card stroke-secondary" strokeWidth="1.5" />; })}
  </svg></section>;
}

export function ReportModelViews({ plan }: { plan: RoomPlan }) {
  const clipId = useId();
  const table = tableDimensions(plan);
  const seats = generateSeats(plan);
  const camera = getCamera(plan.cameraId);
  const display=displayPosition(plan);
  const coverage = coverageSvgPath(cameraCoverageTriangles(plan));
  return <section className="mt-6 break-inside-avoid" aria-labelledby="report-views-title"><h2 id="report-views-title" className="text-lg">Modellansichten</h2><p className="mt-1 text-xs text-muted-foreground">Aus dem gespeicherten parametrischen Modell erzeugt. Ein importierter Grundriss oder dessen Bilddaten sind nicht enthalten.</p><div className="mt-3 grid gap-4 xl:grid-cols-2 print:grid-cols-1">
    <section className="rounded-lg border p-3" aria-labelledby="report-plan-title"><h3 id="report-plan-title" className="text-sm">Maßstäblicher Grundriss</h3><p className="mt-1 text-xs text-muted-foreground">Meterkoordinaten · Kamera-, Mikrofon- und Lautsprecherpositionen getrennt</p><svg data-testid="report-model-2d" viewBox={`-0.4 -0.4 ${plan.width + 0.8} ${plan.length + 0.8}`} className="mt-2 max-h-80 w-full bg-background" role="img" aria-label="Maßstäblicher Grundriss aus dem gespeicherten Raummodell">
      <defs><clipPath id={clipId}><polygon points={polygonPoints(roomOutline(plan))} /></clipPath></defs>
      <polygon points={polygonPoints(roomOutline(plan))} className="fill-background stroke-primary" strokeWidth="0.05" />
      <g clipPath={`url(#${clipId})`}><path d={coverage} className="fill-accent/10 stroke-accent" strokeWidth="0.025" />{plan.microphoneId === "shure-mxa920" && <path d={coverageSvgPath(microphoneCoverageTriangles(plan))} className="fill-primary/5 stroke-primary/50" strokeWidth="0.025" />}{plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => <circle key={index} cx={speaker.x} cy={speaker.y} r={Math.max(0, plan.height - 1.15) * Math.tan(VXC4.nominalCoverage / 2 * Math.PI / 180)} className="fill-secondary/10 stroke-secondary" strokeWidth="0.025" />)}</g>
      {plan.tableShape === "oval" ? <ellipse cx={plan.table.x} cy={plan.table.y} rx={table.width / 2} ry={table.length / 2} className="fill-muted-foreground stroke-foreground" strokeWidth="0.035" /> : <rect x={plan.table.x - table.width / 2} y={plan.table.y - table.length / 2} width={table.width} height={table.length} className="fill-muted-foreground stroke-foreground" strokeWidth="0.035" />}
      <line x1={display.x-plan.displaySize*.011} y1={display.y} x2={display.x+plan.displaySize*.011} y2={display.y} className="stroke-primary" strokeWidth=".1"/>
      {deskDevices(plan).map(device=><g key={device.id}><rect x={device.point.x-device.width/2} y={device.point.y-device.depth/2} width={device.width} height={device.depth} className="fill-primary"/><text x={device.point.x+.2} y={device.point.y+.2} fontSize=".12" className="fill-foreground">{device.label}</text></g>)}
      {seats.map((seat) => <g key={seat.id}><ProjectedPoint point={seat.position} /><text x={seat.position.x + 0.12} y={seat.position.y - 0.12} fontSize="0.13" className="fill-foreground">{seat.label}</text></g>)}
      <rect x={plan.camera.x - 0.25} y={plan.camera.y - 0.09} width="0.5" height="0.18" className="fill-foreground stroke-accent" strokeWidth="0.025" /><text x={plan.camera.x} y={plan.camera.y - 0.17} textAnchor="middle" fontSize="0.14" className="fill-foreground">Kamera</text>
      {plan.microphoneId === "shure-mxa920" && <g><rect x={plan.microphone.x - 0.23} y={plan.microphone.y - 0.23} width="0.46" height="0.46" className="fill-card stroke-primary" strokeWidth="0.035" /><text x={plan.microphone.x} y={plan.microphone.y + 0.05} textAnchor="middle" fontSize="0.12" className="fill-primary">MXA</text></g>}
      {(plan.speakerId === "yamaha-vxc4" || isFrontSpeaker(plan.speakerId)) && plan.speakers.map((speaker, index) => <circle key={index} cx={speaker.x} cy={speaker.y} r="0.13" className="fill-card stroke-primary" strokeWidth="0.035" />)}
    </svg></section>
    <SpatialPlan plan={plan} />
  </div></section>;
}
