import type { PlannerCapabilities, PlannerContact, PlannerSession, PlannerVariant, RoomPlan } from "./planner-types";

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

export async function downloadPlannerReport(session: PlannerSession, format: "pdf" | "tex"): Promise<Blob> {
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
  return response.blob();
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
