import { useId, useRef, useState } from "react";
import { getCamera, MXA920, VXC4, isFrontSpeaker } from "./device-catalog";
import { assessSeats, clampPoint, tableDimensions } from "./planner-engine";
import type { FloorPlanCalibration, Point, RoomPlan } from "./planner-types";

import { cameraCoverageTriangles, microphoneCoverageTriangles, coverageSvgPath } from "./coverage-geometry";
import { deskDevices, displayPosition, moveDisplay } from "./device-layout";
import { roomOutline, polygonPoints } from "./room-geometry";

type Props = {
  plan: RoomPlan;
  readOnly: boolean;
  onChange: (plan: RoomPlan) => void;
  coverage?: {camera:boolean;microphone:boolean};
  background?: FloorPlanCalibration | null;
};

type DragObject = "display" | "table" | "camera" | "microphone" | number;

export function Plan2D({ plan, readOnly, onChange, background, coverage }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const activeRef = useRef<DragObject | null>(null);
  const [active, setActive] = useState<DragObject | null>(null);
  const clipId = useId();
  const camera = getCamera(plan.cameraId);
  const table = tableDimensions(plan);
  const display = displayPosition(plan);
  const assessments = assessSeats(plan);

  function toPlanPoint(clientX: number, clientY: number): Point | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    const transformed = point.matrixTransform(matrix.inverse());
    return { x: transformed.x, y: transformed.y };
  }

  function moveObject(object: DragObject, point: Point) {
    const next = clampPoint(point, plan);
    if (object === "display") onChange(moveDisplay(plan,point));
    else if (object === "table") onChange({ ...plan, table: next });
    else if (object === "camera") onChange({ ...plan, camera: next });
    else if (object === "microphone") onChange({ ...plan, microphone: next });
    else onChange({ ...plan, speakers: plan.speakers.map((speaker, index) => index === object ? next : speaker) });
  }

  function dragHandlers(object: DragObject, label: string) {
    return {
      role: "button",
      tabIndex: readOnly ? -1 : 0,
      "aria-label": `${label}${readOnly ? "" : ", mit Pfeiltasten oder Ziehen verschieben"}`,
      style: { cursor: readOnly ? "default" : active === object ? "grabbing" : "grab", touchAction: "none" as const },
      onPointerDown: (event: React.PointerEvent<SVGGElement>) => {
        if (readOnly || event.button !== 0) return;
        event.preventDefault();
        svgRef.current?.setPointerCapture(event.pointerId);
        activeRef.current = object;
        setActive(object);
      },
      onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => {
        if (readOnly || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const current = object === "display" ? displayPosition(plan) : object === "table" ? plan.table : object === "camera" ? plan.camera : object === "microphone" ? plan.microphone : plan.speakers[object];
        const delta = event.shiftKey ? 0.5 : 0.1;
        moveObject(object, { x: current.x + (event.key === "ArrowRight" ? delta : event.key === "ArrowLeft" ? -delta : 0), y: current.y + (event.key === "ArrowDown" ? delta : event.key === "ArrowUp" ? -delta : 0) });
      },
    };
  }

  const coveragePath = coverageSvgPath(cameraCoverageTriangles(plan));
  const microphonePath = coverageSvgPath(microphoneCoverageTriangles(plan));

  return (
    <section className="min-w-0 border-t pt-6" aria-labelledby="plan-2d-title">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="plan-2d-title" className="text-lg">Grundriss und Sitzplatzprüfung</h2>
        <p className="text-xs text-muted-foreground">2D · Meter</p>
      </div>
      <svg ref={svgRef} viewBox={`-0.65 -0.65 ${plan.width + 1.3} ${plan.length + 1.3}`} className="max-h-[680px] min-h-[360px] w-full touch-none rounded-lg bg-background" role="img" aria-label="Maßstäblicher 2D-Grundriss mit Kamera-, Mikrofon- und Lautsprecherbereichen" onPointerMove={(event) => {
        const object = activeRef.current;
        if (object === null || readOnly) return;
        const point = toPlanPoint(event.clientX, event.clientY);
        if (point) moveObject(object, point);
      }} onPointerUp={(event) => {
        if (activeRef.current !== null) svgRef.current?.releasePointerCapture(event.pointerId);
        activeRef.current = null;
        setActive(null);
      }} onPointerCancel={() => { activeRef.current = null; setActive(null); }}>
        <defs><clipPath id={clipId}><polygon points={polygonPoints(roomOutline(plan))} /></clipPath><pattern id={`${clipId}-grid`} width="1" height="1" patternUnits="userSpaceOnUse"><path d="M 1 0 L 0 0 0 1" fill="none" className="stroke-border" strokeWidth="0.015" /></pattern></defs>
        {background && <image href={background.dataUrl} width={plan.width} height={plan.length} preserveAspectRatio="none" opacity="0.28" aria-label={`Kalibrierter Grundriss: ${background.label}`} />}
        <polygon points={polygonPoints(roomOutline(plan))} fill={`url(#${clipId}-grid)`} className="stroke-primary" strokeWidth="0.06" />
        <g clipPath={`url(#${clipId})`}>
          {coverage?.camera !== false && <path d={coveragePath} className="fill-accent/15 stroke-accent" strokeWidth="0.025" strokeDasharray="0.12 0.08" />}
          {coverage?.microphone !== false && plan.microphoneId === "shure-mxa920" && <path d={microphonePath} className="fill-primary/5 stroke-primary/50" strokeWidth="0.035" strokeDasharray="0.16 0.1" />}
          {plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => {
            const radius = Math.max(0, plan.height - 1.15) * Math.tan(VXC4.nominalCoverage / 2 * Math.PI / 180);
            return <circle key={`coverage-${index}`} cx={speaker.x} cy={speaker.y} r={radius} className="fill-secondary/10 stroke-secondary" strokeWidth="0.035" />;
          })}
        </g>
        <g {...dragHandlers("table", "Konferenztisch")} data-object="table" data-x={plan.table.x} data-y={plan.table.y}>
          {plan.tableShape === "oval" ? <ellipse cx={plan.table.x} cy={plan.table.y} rx={table.width / 2} ry={table.length / 2} className="fill-muted-foreground stroke-foreground" strokeWidth="0.04" /> : <rect x={plan.table.x - table.width / 2} y={plan.table.y - table.length / 2} width={table.width} height={table.length} rx="0.12" className="fill-muted-foreground stroke-foreground" strokeWidth="0.04" />}
          {!readOnly && <ellipse cx={plan.table.x} cy={plan.table.y} rx={table.width / 2 + 0.08} ry={table.length / 2 + 0.08} fill="none" className="stroke-accent" strokeWidth="0.035" opacity={active === "table" ? 1 : 0} />}
        </g>
        {deskDevices(plan).map(device=><g key={device.id} data-object={device.id} data-x={device.point.x} data-y={device.point.y} pointerEvents="none"><rect x={device.point.x-device.width/2} y={device.point.y-device.depth/2} width={device.width} height={device.depth} rx=".02" className="fill-primary stroke-background" strokeWidth=".025"/><text x={device.point.x} y={device.point.y+.3} textAnchor="middle" fontSize=".12" className="fill-foreground">{device.label}</text></g>)}
        <g {...dragHandlers("display","Display")} data-object="display" data-x={display.x} data-y={display.y}><rect x={display.x-plan.displaySize*.011} y={display.y-.055} width={plan.displaySize*.022} height=".11" className="fill-primary stroke-foreground" strokeWidth=".025"/><text x={display.x} y={display.y-.22} textAnchor="middle" className="fill-primary" fontSize=".16">Display</text></g>
        {assessments.map((assessment) => (
          <g key={assessment.seat.id} transform={`translate(${assessment.seat.position.x} ${assessment.seat.position.y}) rotate(${assessment.seat.angle})`} aria-label={`${assessment.seat.label}: ${assessment.result === "im-modell" ? "im geometrischen Modell abgedeckt" : "Fachprüfung erforderlich"}`}>
            <rect x="-0.25" y="-0.25" width="0.5" height="0.5" rx="0.08" className={assessment.result === "im-modell" ? "fill-primary" : "fill-accent"} />
            <rect x="-0.27" y="0.18" width="0.54" height="0.1" rx="0.035" className="fill-foreground" />
            <text x="0" y="0.06" textAnchor="middle" className="fill-primary-foreground" fontSize="0.14" fontWeight="700" transform={`rotate(${-assessment.seat.angle})`}>{assessment.seat.label}</text>
          </g>
        ))}
        <g {...dragHandlers("camera", "Kamera")} data-object="camera" data-x={plan.camera.x} data-y={plan.camera.y}>
          <rect x={plan.camera.x - 0.34} y={plan.camera.y - 0.11} width="0.68" height="0.22" rx="0.06" className="fill-foreground stroke-accent" strokeWidth="0.035" />
          <text x={plan.camera.x} y={plan.camera.y + 0.34} textAnchor="middle" className="fill-foreground" fontSize="0.16">Kamera</text>
        </g>
        {plan.microphoneId === "shure-mxa920" && <g {...dragHandlers("microphone", "Shure MXA920")} data-object="microphone" data-x={plan.microphone.x} data-y={plan.microphone.y}><rect x={plan.microphone.x - 0.29} y={plan.microphone.y - 0.29} width="0.58" height="0.58" rx="0.05" className="fill-card stroke-primary" strokeWidth="0.06" /><text x={plan.microphone.x} y={plan.microphone.y + 0.06} textAnchor="middle" className="fill-primary" fontSize="0.14" fontWeight="700">MXA</text></g>}
        {plan.speakerId === "yamaha-vxc4" && plan.speakers.map((speaker, index) => <g key={`speaker-${index}`} {...dragHandlers(index, `Yamaha VXC4 ${index + 1}`)} data-object={`speaker-${index}`} data-x={speaker.x} data-y={speaker.y}><circle cx={speaker.x} cy={speaker.y} r="0.17" className="fill-card stroke-primary" strokeWidth="0.05" /><circle cx={speaker.x} cy={speaker.y} r="0.06" className="fill-primary" /></g>)}
        {isFrontSpeaker(plan.speakerId) && plan.speakers.map((speaker, index) => <g key={`front-${index}`} {...dragHandlers(index, `Frontlautsprecher ${index + 1}`)} data-object={`speaker-${index}`} data-x={speaker.x} data-y={speaker.y}><rect x={speaker.x - 0.09} y={speaker.y - 0.1} width="0.18" height="0.2" className="fill-foreground stroke-primary" strokeWidth="0.035" /><text x={speaker.x} y={speaker.y + 0.34} textAnchor="middle" fontSize="0.13" className="fill-foreground">{plan.speakerId === "front-column" ? "Zeile" : "Wand"}</text></g>)}
        <line x1="0" y1={plan.length + 0.35} x2={plan.width} y2={plan.length + 0.35} className="stroke-muted-foreground" strokeWidth="0.025" />
        <text x={plan.width / 2} y={plan.length + 0.58} textAnchor="middle" className="fill-muted-foreground" fontSize="0.2">Breite {plan.width.toFixed(2).replace(".", ",")} m</text>
        <text x="-0.3" y={plan.length / 2} textAnchor="middle" className="fill-muted-foreground" fontSize="0.2" transform={`rotate(-90 -0.3 ${plan.length / 2})`}>Länge {plan.length.toFixed(2).replace(".", ",")} m</text>
      </svg>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        <span><i className="mr-2 inline-block h-3 w-3 bg-accent align-middle" />Orange: Kamerasicht auf Sitzhöhe / Prüfplatz</span>
        <span><i className="mr-2 inline-block h-3 w-3 bg-primary align-middle" />Blau: MXA920-Standardfläche (keine Akustiksimulation)</span>
        <span><i className="mr-2 inline-block h-3 w-3 bg-secondary align-middle" />Hellblau: VXC4 nominelle Projektion</span>
      </div>
    </section>
  );
}
