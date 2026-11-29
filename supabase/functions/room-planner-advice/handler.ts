import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import type {} from "./generated/models.d.ts";
import { z } from "zod";
import { validOutline, roomContains } from "../_shared/room-polygon.ts";
import { evaluateCandidates } from "./model.ts";

const point = z.object({ x: z.number().finite().min(0).max(25), y: z.number().finite().min(0).max(25) }).strict();
const geometrySchema = z.object({
  outline: z.array(point).min(3).max(128).optional(),
  width: z.number().min(3).max(20), length: z.number().min(3).max(25), height: z.number().min(2.4).max(6), seatCount: z.number().int().min(2).max(24),
  tableShape: z.enum(["rectangle", "oval"]), table: point, camera: point, microphone: point, speakers: z.array(point).min(1).max(4),
  cameraId: z.enum(["yealink-a40", "logitech-rally-bar-mini", "aver-cam520-pro3"]), microphoneId: z.enum(["integrated", "shure-mxa920", "open"]), speakerId: z.enum(["integrated", "yamaha-vxc4", "front-column", "front-point", "open"]),
  cameraHeight: z.number().min(0.8).max(6), displaySize: z.union([z.literal(75), z.literal(86), z.literal(98)]),
}).strict().refine((p) => p.cameraHeight <= p.height && (!p.outline || validOutline(p.outline)) && [p.table, p.camera, p.microphone, ...p.speakers].every((v) => v.x <= p.width && v.y <= p.length && roomContains(p,v)));
const adviceSchema = z.object({ candidateId: z.string().max(100), summary: z.string().trim().min(1).max(1600), reasons: z.array(z.string().trim().min(1).max(600)).min(1).max(6), checks: z.array(z.string().trim().min(1).max(600)).min(1).max(8) }).strict();

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

// HMAC authenticates a server-to-server request without giving the browser a Cloud key.
async function signedRequest(raw: string, request: Request): Promise<boolean> {
  const secret = Deno.env.get("SLT_PLANNER_AI_PROXY_SECRET");
  if (!secret || secret.length < 32) return false;
  const stamp = request.headers.get("X-Planner-Timestamp") ?? "";
  const nonce = request.headers.get("X-Planner-Nonce") ?? "";
  const signature = request.headers.get("X-Planner-Signature") ?? "";
  if (!/^\d{10}$/.test(stamp) || Math.abs(Date.now() / 1000 - Number(stamp)) > 60 || !/^[a-f0-9]{32}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const bytes = Uint8Array.from(signature.match(/.{2}/g) ?? [], (hex) => parseInt(hex, 16));
  return crypto.subtle.verify("HMAC", key, bytes, encoder.encode(`${stamp}.${nonce}.${raw}`));
}

const usedNonces = new Map<string, number>();
export async function handleRequest(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return reply({ success: false, error: "Nur POST erlaubt." }, 405);
  const origin=request.headers.get("Origin")??"";
  const publicBrowser = origin === "https://www.slt-tg.de" || origin === "https://slt-tg.de" || origin === "http://localhost:8080" || origin === "https://id-preview--c3003494-fd4e-47f4-a518-7393a6adc600.lovable.app";
  // Public geometry endpoint: origin narrows browser access, it is not an authentication claim.
  if (!publicBrowser && !Deno.env.get("SLT_PLANNER_AI_PROXY_SECRET")) return reply({ success: false, error: "Cloud-KI-Verbindung noch nicht konfiguriert." }, 503);
  if (Number(request.headers.get("Content-Length") ?? 0) > 12000) return reply({ success: false, error: "Raummodell zu groß." }, 413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 12000) return reply({ success: false, error: "Raummodell zu groß." }, 413);
  if (!publicBrowser && !await signedRequest(raw, request)) return reply({ success: false, error: "Gültiger Planungsserver-Nachweis erforderlich." }, 403);
  const now = Date.now();
  for (const [nonce, at] of usedNonces) if (now - at > 120000) usedNonces.delete(nonce);
  const nonce = request.headers.get("X-Planner-Nonce") ?? "";
  if (!publicBrowser && (usedNonces.has(nonce) || usedNonces.size > 1000)) return reply({ success: false, error: "Wiederholte Anfrage verweigert." }, 409);
  if(!publicBrowser) usedNonces.set(nonce, now);
  try {
    const parsed = z.object({ geometry: geometrySchema }).strict().safeParse(JSON.parse(raw));
    if (!parsed.success) return reply({ success: false, error: "Ungültiges Raummodell." }, 422);
    const geometry = parsed.data.geometry;
    const candidates = evaluateCandidates(geometry);
    const response = await generateResponse({
      model: "openai/gpt-6.1-terra",
      input: [{ role: "user", content: JSON.stringify({ geometry, candidates }) }],
      instructions: "Du bist AV-Fachplanungsassistent der SLT Technology Group. Antworte auf Deutsch. Wähle eine erlaubte candidateId anhand Raummaßen, Sitzplätzen und getrennten Kamera-/Audio-Prüfwerten. Erfinde keine Geräte, Preise, Reichweiten oder Kompatibilitätszusagen. MXA920 9,14m Standardquadrat und VXC4 130 Grad nominell sind geometrische Hinweise, keine Akustiknachweise. Integrierte Audioabdeckung ist unbekannt, niemals aus dem Kamera-FOV ableiten. Separate Audiokette bei mehr als acht Plätzen oder vier Metern Kamera-Sitzdistanz ist lediglich ein Planansatz. Displaygröße ist kein Lesbarkeitsnachweis. Erkläre 1 bis 6 konkrete Gründe und 1 bis 8 offene Prüfpunkte zu Sicht, Hindernissen, Raumakustik, DSP/AEC, UC/Netzwerk und Montage. summary maximal 1600 Zeichen, Listenpunkte maximal 600 Zeichen. Keine Ausführungsfreigabe. Grundrissbilder, Türen und Hindernisse liegen nicht vor; keine solche Erkennung behaupten.",
      max_output_tokens: 2200,
      text: { format: { type: "json_schema", name: "room_advice", strict: true, schema: { type: "object", additionalProperties: false, required: ["candidateId", "summary", "reasons", "checks"], properties: { candidateId: { type: "string", enum: candidates.map((c) => c.id) }, summary: { type: "string" }, reasons: { type: "array", items: { type: "string" } }, checks: { type: "array", items: { type: "string" } } } } } },
    });
    if (response.status !== "completed") return reply({ success: false, error: "Die KI-Bewertung wurde nicht abgeschlossen." }, 502);
    const text = response.output.flatMap((item) => item.type === "message" ? item.content.flatMap((content) => content.type === "output_text" ? [content.text] : []) : []).join("");
    const advice = adviceSchema.parse(JSON.parse(text));
    if (!candidates.some((candidate) => candidate.id === advice.candidateId)) return reply({ success: false, error: "Unbekannte Gerätekette verworfen." }, 502);
    return reply({ success: true, advice });
  } catch (error) {
    if (error instanceof GatewayError) {
      // Only error category, never raw provider payload, room data or secrets.
      console.error("planner-ai", error.code);
      return reply({ success: false, error: error.httpStatus === 429 ? "KI momentan ausgelastet. Bitte später erneut prüfen." : "Die KI konnte keine gültige Bewertung liefern." }, error.httpStatus === 429 ? 429 : 502);
    }
    return reply({ success: false, error: "Die KI-Antwort konnte nicht validiert werden." }, 502);
  }
}
