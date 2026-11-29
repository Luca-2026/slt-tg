import type { PlannerCapabilities, PlannerContact, PlannerSession, PlannerVariant, RoomPlan } from "./planner-types";
import { recommendationModelKey, validateAiAdvice } from "./planner-recommendations";
import { supabase } from "@/integrations/supabase/client";
import { saveLocalTestPlan } from "./local-test-plan";
import { z } from "zod";

const API_URL = "/api/room-planner.php";

type ApiErrorBody = { success?: false; error?: string; fields?: Record<string, string> };

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) throw new Error("Der Planungsspeicher ist auf diesem Server nicht erreichbar. Es wurde nichts gespeichert.");
  const body = await response.json() as Record<string, unknown>;
  if (!response.ok || body.success !== true) throw new PlannerApiError(typeof body.error === "string" ? body.error : "Die Anfrage wurde nicht angenommen.", (body as ApiErrorBody).fields);
  return body;
}

export class PlannerApiError extends Error {
  fields?: Record<string, string>;
  constructor(message: string, fields?: Record<string, string>) {
    super(message);
    this.fields = fields;
  }
}

async function post(payload: Record<string, unknown>, csrf?: string): Promise<Record<string, unknown>> {
  const response = await fetch(API_URL, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(csrf ? { "X-CSRF-Token": csrf } : {}) },
    body: JSON.stringify(payload),
  });
  return parseResponse(response);
}

export async function getPlannerCapabilities(): Promise<{ csrf: string; capabilities: PlannerCapabilities }> {
  const body = await post({ action: "session" });
  return { csrf: String(body.csrf), capabilities: body.capabilities as unknown as PlannerCapabilities };
}

export async function createPlannerSession(contact: PlannerContact, plan: RoomPlan, csrf: string): Promise<PlannerSession> {
  const body = await post({ action: "save", contact, plan, variants: [], website: "" }, csrf);
  return { id: String(body.id), editToken: String(body.editToken), csrf, capabilities: body.capabilities as unknown as PlannerCapabilities };
}

export async function savePlannerSession(session: PlannerSession, plan: RoomPlan, variants: PlannerVariant[]): Promise<void> {
  await post({ action: "save", id: session.id, editToken: session.editToken, plan, variants }, session.csrf);
}

export async function requestPlannerAdvice(session: PlannerSession, plan: RoomPlan) {
  const body = await post({ action: "recommend", id: session.id, editToken: session.editToken }, session.csrf);
  const point = z.object({ x: z.number().finite(), y: z.number().finite() });
  const raw = z.record(z.unknown()).parse(body.analyzedPlan);
  const parsePoint = (input: unknown) => { const p = point.parse(input); return { x: z.number().parse(p.x), y: z.number().parse(p.y) }; };
  const analyzed: RoomPlan = { name: z.string().parse(raw.name), width: z.number().parse(raw.width), length: z.number().parse(raw.length), height: z.number().parse(raw.height), seatCount: z.number().parse(raw.seatCount), tableShape: z.enum(["rectangle", "oval"]).parse(raw.tableShape), table: parsePoint(raw.table), camera: parsePoint(raw.camera), microphone: parsePoint(raw.microphone), speakers: z.array(z.unknown()).parse(raw.speakers).map(parsePoint), cameraId: z.enum(["yealink-a40", "logitech-rally-bar-mini", "aver-cam520-pro3"]).parse(raw.cameraId), microphoneId: z.enum(["integrated", "shure-mxa920", "open"]).parse(raw.microphoneId), speakerId: z.enum(["integrated", "yamaha-vxc4", "front-column", "front-point", "open"]).parse(raw.speakerId), cameraHeight: z.number().parse(raw.cameraHeight), displaySize: z.union([z.literal(75), z.literal(86), z.literal(98)]).parse(raw.displaySize) };
  if(raw.display!==undefined) analyzed.display=parsePoint(raw.display);
  if(raw.touchPanel!==undefined) analyzed.touchPanel=z.boolean().parse(raw.touchPanel);
  if(raw.tableConnection!==undefined) analyzed.tableConnection=z.boolean().parse(raw.tableConnection);
  if (raw.outline !== undefined) analyzed.outline = z.array(point).min(3).max(128).parse(raw.outline).map(parsePoint);
  if (recommendationModelKey(analyzed) !== recommendationModelKey(plan)) throw new Error("Der gespeicherte Raumstand wurde inzwischen geändert. Bitte die KI-Prüfung erneut starten.");
  return validateAiAdvice(body.advice, plan);
}

export async function downloadPlannerReport(session: PlannerSession, format: "pdf" | "tex" | "json" | "dxf"): Promise<Blob> {
  const response = await fetch(API_URL, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": session.csrf },
    body: JSON.stringify({ action: "report", id: session.id, editToken: session.editToken, format }),
  });
  if (!response.ok) {
    if ((response.headers.get("content-type") ?? "").includes("application/json")) {
      const body = await response.json();
      throw new Error(body.error || "Der Bericht konnte nicht erstellt werden.");
    }
    throw new Error("Der Bericht konnte nicht erstellt werden.");
  }
  const mime = response.headers.get("content-type") ?? "";
  const expected = { pdf: "application/pdf", tex: "application/x-tex", json: "application/json", dxf: "application/dxf" }[format];
  if (!mime.includes(expected)) throw new Error("Der Server hat keine gültige Exportdatei geliefert. Es wurde kein Download gestartet.");
  const blob = await response.blob();
  if (format === "pdf" && await blob.slice(0, 5).text() !== "%PDF-") throw new Error("Der PDF-Bericht ist ungültig. Es wurde kein Download gestartet.");
  if (format === "json") {
    const data = JSON.parse(await blob.text()) as Record<string, unknown>;
    if (data.format !== "slt-konferenzraumplan" || data.version !== 1 || !data.plan || !Array.isArray(data.variants)) throw new Error("Der Planungsexport ist ungültig. Es wurde kein Download gestartet.");
  }
  return blob;
}

export async function fetchReviewList(token: string, csrf: string) {
  const response = await fetch(API_URL, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}`, "X-CSRF-Token": csrf },
    body: JSON.stringify({ action: "review" }),
  });
  return parseResponse(response);
}

export async function updateReviewStatus(token: string, csrf: string, id: string, status: "neu" | "in-pruefung" | "fertig") {
  const response = await fetch(API_URL, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}`, "X-CSRF-Token": csrf },
    body: JSON.stringify({ action: "review-status", id, status }),
  });
  return parseResponse(response);
}

export async function requestOpenPlannerAdvice(plan:RoomPlan,csrf:string|null) {
  const snapshot=saveLocalTestPlan(window.localStorage,plan,[]);
  const { name: _privateName, ...fullGeometry }=snapshot.plan;
  const {display:_display,touchPanel:_touchPanel,tableConnection:_tableConnection,...geometry}=fullGeometry;
  if(csrf){
    const body=await post({action:"recommend-open",plan:{...fullGeometry,name:"Raumplanung"}},csrf);
    return validateAiAdvice(body.advice,plan);
  }
  const {data,error}=await supabase.functions.invoke("room-planner-advice",{body:{geometry}});
  if(error || data?.success!==true) throw new Error("Die KI-Bewertung ist momentan nicht verfügbar. Ihre Planung bleibt erhalten.");
  return validateAiAdvice(data.advice,plan);
}
