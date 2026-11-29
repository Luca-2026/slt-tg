import type { PlannerVariant, RoomPlan } from "./planner-types";
import { isPlanWithinBounds, safePlanForTransport } from "./planner-validation";

function geometryOnly(input: RoomPlan): RoomPlan {
  const p = safePlanForTransport(input);
  return { name:p.name, width:p.width, length:p.length, height:p.height, seatCount:p.seatCount,
    tableShape:p.tableShape, table:p.table, camera:p.camera, microphone:p.microphone, speakers:p.speakers,
    cameraId:p.cameraId, microphoneId:p.microphoneId, speakerId:p.speakerId, cameraHeight:p.cameraHeight,
    displaySize:p.displaySize, ...(p.display?{display:{...p.display}}:{}), ...(p.touchPanel!==undefined?{touchPanel:p.touchPanel}:{}), ...(p.tableConnection!==undefined?{tableConnection:p.tableConnection}:{}), ...(p.outline ? {outline:p.outline} : {}) };
}

export const LOCAL_TEST_PLAN_KEY = "slt-av-room-planner-local-test-v1";

/** Separate browser-only test snapshot. Contacts and background files are never persisted. */
export function saveLocalTestPlan(storage: Pick<Storage, "setItem" | "getItem">, plan: RoomPlan, variants: PlannerVariant[]) {
  if (!isPlanWithinBounds(plan) || variants.some(v => !isPlanWithinBounds(v.plan))) {
    throw new Error("Raummaße und Positionen prüfen. Die Testplanung wurde nicht gespeichert.");
  }
  const snapshot = structuredClone({
    format: "slt-konferenzraumplan", version: 1, mode: "local-test",
    plan: geometryOnly(plan),
    variants: variants.map(v => ({ id: v.id, name: v.name, plan: geometryOnly(v.plan) })),
  });
  try {
    const serialized = JSON.stringify(snapshot);
    storage.setItem(LOCAL_TEST_PLAN_KEY, serialized);
    if (storage.getItem(LOCAL_TEST_PLAN_KEY) !== serialized) throw new Error("readback");
  } catch {
    throw new Error("Der Browser erlaubt keine lokale Speicherung. Eingaben bleiben erhalten; kein Export wurde gestartet.");
  }
  return snapshot;
}
