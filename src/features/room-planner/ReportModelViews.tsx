import { useId } from "react";
import { getCamera, MXA920, VXC4 } from "./device-catalog";
import { generateSeats, tableDimensions } from "./planner-engine";
import type { Point, RoomPlan } from "./planner-types";

function ProjectedPoint({ point }: { point: Point }) {
  return <circle cx={point.x} cy={point.y} r="0.09" className="fill-primary" />;
}

function SpatialPlan({ plan }: { plan: RoomPlan }) {
  const table = tableDimensions(plan);
  const scale = Math.min(135 / plan.width, 150 / plan.length, 65 / plan.height);
  const project = (point: Point, z = 0) => ({ x: 35 + point.x * scale + point.y * scale * 0.55, y: 205 - point.y * scale * 0.38 - z * scale });
  const floor = [{ x: 0, y: 0 }, { x: plan.width, y: 0 }, { x: plan.width, y: plan.length }, { x: 0, y: plan.length }].map((point) => project(point));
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
  return <section className="rounded-lg border p-3" aria-labelledby="report-spatial-title"><h3 id="report-spatial-title" className="text-sm">Räumliche Modellansicht</h3><p className="mt-1 text-xs text-muted-foreground">Schematische Perspektive · identische Raum- und Gerätekoordinaten</p><svg data-testid="report-model-3d" viewBox="0 0 360 240" className="mt-2 max-h-64 w-full bg-background" role="img" aria-label="Räumliche Ansicht aus dem gespeicherten Raummodell">
    <polygon points={points} className="fill-secondary/25 stroke-primary" strokeWidth="1.2" />
    <polygon points={`${backLeft.x},${backLeft.y} ${backRight.x},${backRight.y} ${backRightTop.x},${backRightTop.y} ${backLeftTop.x},${backLeftTop.y}`} className="fill-secondary/35 stroke-primary" strokeWidth="1" />
    <polygon points={`${frontLeft.x},${frontLeft.y} ${backLeft.x},${backLeft.y} ${backLeftTop.x},${backLeftTop.y} ${frontLeftTop.x},${frontLeftTop.y}`} className="fill-muted/40 stroke-primary" strokeWidth="1" />
    <line x1={backRight.x} y1={backRight.y} x2={backRightTop.x} y2={backRightTop.y} className="stroke-primary" />
    <polygon points={tabletop.map((point) => `${point.x},${point.y}`).join(" ")} className="fill-muted-foreground stroke-foreground" strokeWidth="1" />
    {tabletop.map((point, index) => { const bottom = project(tableCorners[index], 0); return <line key={index} x1={point.x} y1={point.y} x2={bottom.x} y2={bottom.y} className="stroke-foreground" strokeWidth="1" />; })}
    {generateSeats(plan).map((seat) => { const point = project(seat.position, 0.43); return <g key={seat.id}><circle cx={point.x} cy={point.y} r="2.4" className="fill-primary" /></g>; })}
    <rect x={camera.x - 5} y={camera.y - 3} width="10" height="6" rx="1" className="fill-foreground stroke-accent" /><text x={camera.x + 7} y={camera.y + 3} fontSize="8" className="fill-foreground">Kamera</text>
    {plan.microphoneId === "shure-mxa920" && <g><rect x={microphone.x - 4} y={microphone.y - 4} width="8" height="8" className="fill-card stroke-primary" /><text x={microphone.x + 6} y={microphone.y + 3} fontSize="8" className="fill-primary">MXA920</text></g>}
    {plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => { const point = project(speaker, plan.height - 0.15); return <circle key={index} cx={point.x} cy={point.y} r="3" className="fill-card stroke-secondary" strokeWidth="1.5" />; })}
  </svg></section>;
}

export function ReportModelViews({ plan }: { plan: RoomPlan }) {
  const clipId = useId();
  const table = tableDimensions(plan);
  const seats = generateSeats(plan);
  const camera = getCamera(plan.cameraId);
  const rayLength = Math.hypot(plan.width, plan.length) * 1.4;
  const left = -camera.horizontalFov / 2 * Math.PI / 180;
  const right = camera.horizontalFov / 2 * Math.PI / 180;
  const coverage = `M ${plan.camera.x} ${plan.camera.y} L ${plan.camera.x + Math.sin(left) * rayLength} ${plan.camera.y + Math.cos(left) * rayLength} L ${plan.camera.x + Math.sin(right) * rayLength} ${plan.camera.y + Math.cos(right) * rayLength} Z`;
  return <section className="mt-6 break-inside-avoid" aria-labelledby="report-views-title"><h2 id="report-views-title" className="text-lg">Modellansichten</h2><p className="mt-1 text-xs text-muted-foreground">Aus dem gespeicherten parametrischen Modell erzeugt. Ein importierter Grundriss oder dessen Bilddaten sind nicht enthalten.</p><div className="mt-3 grid gap-4 xl:grid-cols-2 print:grid-cols-1">
    <section className="rounded-lg border p-3" aria-labelledby="report-plan-title"><h3 id="report-plan-title" className="text-sm">Maßstäblicher Grundriss</h3><p className="mt-1 text-xs text-muted-foreground">Meterkoordinaten · Kamera-, Mikrofon- und Lautsprecherpositionen getrennt</p><svg data-testid="report-model-2d" viewBox={`-0.4 -0.4 ${plan.width + 0.8} ${plan.length + 0.8}`} className="mt-2 max-h-80 w-full bg-background" role="img" aria-label="Maßstäblicher Grundriss aus dem gespeicherten Raummodell">
      <defs><clipPath id={clipId}><rect width={plan.width} height={plan.length} /></clipPath></defs>
      <rect width={plan.width} height={plan.length} className="fill-background stroke-primary" strokeWidth="0.05" />
      <g clipPath={`url(#${clipId})`}><path d={coverage} className="fill-accent/10 stroke-accent" strokeWidth="0.025" />{plan.microphoneId === "shure-mxa920" && <rect x={plan.microphone.x - MXA920.standardAreaSide / 2} y={plan.microphone.y - MXA920.standardAreaSide / 2} width={MXA920.standardAreaSide} height={MXA920.standardAreaSide} className="fill-primary/5 stroke-primary/50" strokeWidth="0.025" />}{plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => <circle key={index} cx={speaker.x} cy={speaker.y} r={Math.max(0, plan.height - 1.15) * Math.tan(VXC4.nominalCoverage / 2 * Math.PI / 180)} className="fill-secondary/10 stroke-secondary" strokeWidth="0.025" />)}</g>
      {plan.tableShape === "oval" ? <ellipse cx={plan.table.x} cy={plan.table.y} rx={table.width / 2} ry={table.length / 2} className="fill-muted-foreground stroke-foreground" strokeWidth="0.035" /> : <rect x={plan.table.x - table.width / 2} y={plan.table.y - table.length / 2} width={table.width} height={table.length} className="fill-muted-foreground stroke-foreground" strokeWidth="0.035" />}
      {seats.map((seat) => <g key={seat.id}><ProjectedPoint point={seat.position} /><text x={seat.position.x + 0.12} y={seat.position.y - 0.12} fontSize="0.13" className="fill-foreground">{seat.label}</text></g>)}
      <rect x={plan.camera.x - 0.25} y={plan.camera.y - 0.09} width="0.5" height="0.18" className="fill-foreground stroke-accent" strokeWidth="0.025" /><text x={plan.camera.x} y={plan.camera.y - 0.17} textAnchor="middle" fontSize="0.14" className="fill-foreground">Kamera</text>
      {plan.microphoneId === "shure-mxa920" && <g><rect x={plan.microphone.x - 0.23} y={plan.microphone.y - 0.23} width="0.46" height="0.46" className="fill-card stroke-primary" strokeWidth="0.035" /><text x={plan.microphone.x} y={plan.microphone.y + 0.05} textAnchor="middle" fontSize="0.12" className="fill-primary">MXA</text></g>}
      {plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => <circle key={index} cx={speaker.x} cy={speaker.y} r="0.13" className="fill-card stroke-primary" strokeWidth="0.035" />)}
    </svg></section>
    <SpatialPlan plan={plan} />
  </div></section>;
}
