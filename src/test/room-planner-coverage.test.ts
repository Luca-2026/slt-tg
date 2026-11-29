import { describe, expect, it } from "vitest";
import { cameraCoverageTriangles, microphoneCoverageTriangles, LISTENING_HEIGHT } from "@/features/room-planner/coverage-geometry";
import { DEFAULT_PLAN, assessSeats, buildBom, speakerOptions } from "@/features/room-planner/planner-engine";
import { roomContains, roomSight, pointInPolygon, polygonArea } from "@/features/room-planner/room-geometry";
import { createDxf } from "@/features/room-planner/planner-export";
import { evaluateCandidates } from "../../supabase/functions/room-planner-advice/model";
import type { RoomPlan } from "@/features/room-planner/planner-types";

const lRoom: RoomPlan = {...DEFAULT_PLAN, width:8,length:8,outline:[{x:0,y:0},{x:8,y:0},{x:8,y:4},{x:4,y:4},{x:4,y:8},{x:0,y:8}],camera:{x:6,y:.3},microphone:{x:4,y:4},microphoneId:"shure-mxa920"};
describe("raumbegrenzte Abdeckungen", () => {
 it("hält Kamera-Flächen innerhalb der L-Wände und direkten Sicht", () => {
  const triangles = cameraCoverageTriangles(lRoom);
  expect(triangles.length).toBeGreaterThan(10);
  for(const t of triangles) {
   const center = {x:t.reduce((s,p)=>s+p.x,0)/3,y:t.reduce((s,p)=>s+p.y,0)/3};
   expect(roomContains(lRoom,center)).toBe(true);
   expect(roomSight(lRoom,lRoom.camera,center)).toBe(true);
  }
 });
 it("begrenzt die 9,14m Mikrofon-Standardfläche exakt auf die 48m² L-Kontur", () => {
  const triangles = microphoneCoverageTriangles(lRoom);
  expect(triangles.reduce((s,t)=>s+polygonArea(t),0)).toBeCloseTo(48,6);
  expect(triangles.some(t=>pointInPolygon({x:6,y:6},t))).toBe(false);
 });
 it("modelliert keine erfundene Reichweite für integrierte Mikrofone", () => {
  expect(microphoneCoverageTriangles(DEFAULT_PLAN)).toEqual([]);
 });
 it("verwendet vertikales Kamera-FOV auf optischer Tiefe und stimmt mit der Sitzbewertung überein", () => {
  const p = {...DEFAULT_PLAN,cameraHeight:3};
  const triangles = cameraCoverageTriangles(p);
  for(const assessment of assessSeats(p)) expect(triangles.some(t=>pointInPolygon(assessment.seat.position,t))).toBe(assessment.camera);
  const near = Math.abs(3-LISTENING_HEIGHT)/Math.tan(54*Math.PI/360);
  expect(triangles.flat().every(p=>p.y>=DEFAULT_PLAN.camera.y+near-1e-8)).toBe(true);
 });
 it("hält Advisor und Sitzbewertung auf demselben optischen Modell", () => {
  const p={...DEFAULT_PLAN,cameraHeight:3};
  const c=evaluateCandidates(p).find(c=>c.id==="yealink-a40:compact");
  expect(c?.cameraCovered).toBe(assessSeats(p).filter(s=>s.camera).length);
 });
});
describe("Frontlautsprecher", () => {
 for(const speakerId of ["front-column","front-point"] as const) it(`erhält ${speakerId} als eigene Auswahl ohne erfundene Abdeckung oder Preise und exportiert Positionen`, () => {
  const p={...DEFAULT_PLAN,speakerId,speakers:[{x:2,y:.3},{x:5,y:.3}]};
  expect(speakerOptions(p).some(s=>s.id===speakerId)).toBe(true);
  expect(assessSeats(p).every(s=>s.speakerNominal===null)).toBe(true);
  const line=buildBom(p).find(l=>l.key==="speakers-front");
  expect(line?.quantity).toBe(2);expect(line?.low).toBe(0);expect(line?.high).toBe(0);
  expect(createDxf(p).match(/8\nLAUTSPRECHER\n/g)).toHaveLength(2);
  expect(createDxf(p)).toContain(speakerId);
 });
});
