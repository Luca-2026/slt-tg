import { z } from "zod";
import { CAMERAS } from "./device-catalog";
import { assessSeats, budgetTotal, generateSeats } from "./planner-engine";
import type { RoomPlan } from "./planner-types";

import { roomContains } from "./room-geometry";

export type HardwareCandidate = {
  id: string;
  label: string;
  plan: RoomPlan;
  cameraCovered: number;
  audioCovered: number | null;
  seatsOutside: number;
  budget: [number, number];
  score: number;
};

/** Planning heuristics, not manufacturer-certified audio or display limits. */
export function hardwareCandidates(plan: RoomPlan): HardwareCandidate[] {
  const seats = generateSeats(plan);
  const farthest = Math.max(...seats.map((seat) => Math.hypot(seat.position.x - plan.camera.x, seat.position.y - plan.camera.y)));
  const separateAudio = plan.seatCount > 8 || farthest > 4;
  const displaySize = farthest > 7 ? 98 : farthest > 4 ? 86 : 75;
  const seatsOutside = seats.filter(({ position }) => !roomContains(plan,position,.25)).length;
  return CAMERAS.flatMap((camera) => {
    const modes = camera.integratedAudio ? ["compact", "ceiling"] : ["ceiling"];
    return modes.map((mode): HardwareCandidate => {
      const ceiling = mode === "ceiling";
      const next: RoomPlan = { ...plan, cameraId: camera.id, microphoneId: ceiling ? "shure-mxa920" : "integrated", speakerId: ceiling ? "yamaha-vxc4" : "integrated", displaySize };
      const assessments = assessSeats(next);
      const cameraCovered = assessments.filter((seat) => seat.camera).length;
      const audioCovered = ceiling ? assessments.filter((seat) => seat.microphone && seat.speakerNominal).length : null;
      const budget = budgetTotal(next);
      return {
        id: `${camera.id}:${mode}`,
        label: `${camera.manufacturer} ${camera.model} · ${ceiling ? "separate Deckenaudiokette" : "integriertes Audio"}`,
        plan: next, cameraCovered, audioCovered, seatsOutside, budget,
        score: cameraCovered * 100 + (audioCovered ?? 0) * 5 - seatsOutside * 200 + (ceiling === separateAudio ? 30 : 0) - budget[0] / 10000,
      };
    });
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export const aiAdviceSchema = z.object({
  candidateId: z.string().max(100),
  summary: z.string().trim().min(1).max(1600),
  reasons: z.array(z.string().trim().min(1).max(600)).min(1).max(6),
  checks: z.array(z.string().trim().min(1).max(600)).min(1).max(8),
}).strict();
export type AiAdvice = z.infer<typeof aiAdviceSchema>;

export function validateAiAdvice(input: unknown, plan: RoomPlan): AiAdvice {
  const result = aiAdviceSchema.parse(input);
  if (!hardwareCandidates(plan).some((candidate) => candidate.id === result.candidateId)) throw new Error("Die KI-Antwort enthält eine unbekannte Gerätekette und wurde verworfen.");
  return result;
}

/** Excludes name, contacts, private images and tokens from model freshness keys. */
export function recommendationModelKey(plan: RoomPlan): string {
  const point = (p: RoomPlan["table"]) => [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000];
  return JSON.stringify([plan.width, plan.length, plan.height, plan.seatCount, plan.tableShape, point(plan.table), point(plan.camera), point(plan.microphone), plan.speakers.map(point), plan.cameraId, plan.microphoneId, plan.speakerId, plan.cameraHeight, plan.displaySize, plan.outline?.map(point), plan.display ? point(plan.display) : null, Boolean(plan.touchPanel), Boolean(plan.tableConnection)]);
}