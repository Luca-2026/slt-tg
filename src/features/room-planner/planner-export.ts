import { budgetTotal, generateSeats, tableDimensions } from "./planner-engine";
import type { PlannerContact, PlannerVariant, RoomPlan } from "./planner-types";

import { deskDevices, displayPosition } from "./device-layout";
import { isFrontSpeaker } from "./device-catalog";
import { roomOutline } from "./room-geometry";

function dxfPair(code: number, value: string | number): string {
  return `${code}\n${value}\n`;
}

function dxfLine(layer: string, start: { x: number; y: number }, end: { x: number; y: number }): string {
  return dxfPair(0, "LINE") + dxfPair(8, layer) + dxfPair(10, start.x) + dxfPair(20, start.y) + dxfPair(30, 0) + dxfPair(11, end.x) + dxfPair(21, end.y) + dxfPair(31, 0);
}

function dxfCircle(layer: string, center: { x: number; y: number }, radius: number): string {
  return dxfPair(0, "CIRCLE") + dxfPair(8, layer) + dxfPair(10, center.x) + dxfPair(20, center.y) + dxfPair(30, 0) + dxfPair(40, radius);
}

function dxfText(layer: string, point: { x: number; y: number }, text: string): string {
  const ascii = text.normalize("NFKD").replace(/[^\x20-\x7E]/g, "?");
  return dxfPair(0, "TEXT") + dxfPair(8, layer) + dxfPair(10, point.x) + dxfPair(20, point.y) + dxfPair(30, 0) + dxfPair(40, 0.18) + dxfPair(1, ascii);
}

export function createDxf(plan: RoomPlan): string {
  const table = tableDimensions(plan);
  const corners = roomOutline(plan);
  let entities = corners.map((corner, index) => dxfLine("RAUM", corner, corners[(index + 1) % corners.length])).join("");
  const tableCorners = [
    { x: plan.table.x - table.width / 2, y: plan.table.y - table.length / 2 },
    { x: plan.table.x + table.width / 2, y: plan.table.y - table.length / 2 },
    { x: plan.table.x + table.width / 2, y: plan.table.y + table.length / 2 },
    { x: plan.table.x - table.width / 2, y: plan.table.y + table.length / 2 },
  ];
  entities += tableCorners.map((corner, index) => dxfLine("TISCH", corner, tableCorners[(index + 1) % 4])).join("");
  generateSeats(plan).forEach((seat) => {
    entities += dxfCircle("STUEHLE", seat.position, 0.24);
    entities += dxfText("BESCHRIFTUNG", { x: seat.position.x - 0.1, y: seat.position.y }, seat.label);
  });
  const display=displayPosition(plan);
  entities += dxfLine("DISPLAY",{x:display.x-plan.displaySize*.011,y:display.y},{x:display.x+plan.displaySize*.011,y:display.y}) + dxfText("BESCHRIFTUNG",display,"Display");
  deskDevices(plan).forEach(device=>{
    const p=device.point;
    entities+=dxfLine(device.id==="touch-panel"?"TOUCHPANEL":"TISCHANSCHLUSSFELD",{x:p.x-device.width/2,y:p.y-device.depth/2},{x:p.x+device.width/2,y:p.y+device.depth/2})+dxfText("BESCHRIFTUNG",p,device.label);
  });
  entities += dxfCircle("KAMERA", plan.camera, 0.12) + dxfText("BESCHRIFTUNG", { x: plan.camera.x + 0.15, y: plan.camera.y }, plan.cameraId);
  if (plan.microphoneId === "shure-mxa920") {
    entities += dxfCircle("MIKROFON", plan.microphone, 0.3) + dxfText("BESCHRIFTUNG", { x: plan.microphone.x + 0.35, y: plan.microphone.y }, "MXA920");
  }
  if ((plan.speakerId === "yamaha-vxc4" || isFrontSpeaker(plan.speakerId))) {
    plan.speakers.forEach((speaker) => { entities += dxfCircle("LAUTSPRECHER", speaker, 0.12) + dxfText("BESCHRIFTUNG", {x:speaker.x+0.15,y:speaker.y}, plan.speakerId); });
  }
  return dxfPair(0, "SECTION") + dxfPair(2, "ENTITIES") + entities + dxfPair(0, "ENDSEC") + dxfPair(0, "EOF");
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportPlanJson(plan: RoomPlan, variants: PlannerVariant[]): void {
  const payload = { format: "slt-konferenzraumplan", version: 1, plan, variants: variants.map((variant) => ({ name: variant.name, plan: variant.plan })) };
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "slt-konferenzraumplan.json");
}

export function formatEuro(value: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}

export function reportText(plan: RoomPlan, contact?: PlannerContact): string {
  const [low, high] = budgetTotal(plan);
  return [
    "SLT Technology Group – Konferenzraum-Vorplanung",
    contact ? `${contact.company}, ${contact.contactName}, ${contact.location}` : "Öffentliche Demo",
    `${plan.width.toFixed(2)} × ${plan.length.toFixed(2)} m, ${plan.seatCount} Sitzplätze`,
    `Unverbindliche Budgetannahmen netto: ${formatEuro(low)} bis ${formatEuro(high)}`,
    "Kein Angebot, keine verbindliche technische oder akustische Auslegung.",
  ].join("\n");
}
