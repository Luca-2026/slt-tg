import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Vector3 } from "three";
import { HardwareAdvisor } from "@/features/room-planner/HardwareAdvisor";
import { chairRotationY, DEFAULT_PLAN, generateSeats } from "@/features/room-planner/planner-engine";
import { hardwareCandidates, recommendationModelKey, validateAiAdvice } from "@/features/room-planner/planner-recommendations";
import { requestPlannerAdvice } from "@/features/room-planner/planner-api";
import { evaluateCandidates } from "../../supabase/functions/room-planner-advice/model";

const session = { id: "synthetic-plan", editToken: "synthetic-edit-token", csrf: "synthetic-csrf", capabilities: { persistence: true, reviewEnabled: true, pdfEngine: "php" as const, aiEnabled: true } };
const advice = { candidateId: "yealink-a40:ceiling", summary: "Synthetische Bewertung", reasons: ["Sichtmodell passt."], checks: ["Akustik vor Ort prüfen."] };
const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
afterEach(() => vi.unstubAllGlobals());

describe("Stühle zum Tisch", () => {
  it("richtet jede 3D-Sitzvorderseite zum Tisch und die Rückenlehne nach außen", () => {
    for (const seat of generateSeats(DEFAULT_PLAN)) {
      const forward = new Vector3(0, 0, -1).applyAxisAngle(new Vector3(0, 1, 0), chairRotationY(seat));
      const back = new Vector3(0, 0, 0.2).applyAxisAngle(new Vector3(0, 1, 0), chairRotationY(seat));
      const inward = DEFAULT_PLAN.table.x - seat.position.x;
      expect(forward.x * inward).toBeGreaterThan(0);
      expect(back.x * inward).toBeLessThan(0);
    }
  });
  it("richtet dieselbe SVG-Sitzvorderseite nach innen", () => {
    for (const seat of generateSeats(DEFAULT_PLAN)) {
      const forwardX = Math.sin(seat.angle * Math.PI / 180);
      expect(forwardX * (DEFAULT_PLAN.table.x - seat.position.x)).toBeGreaterThan(0);
    }
  });
});

describe("Katalogprüfung und Cloud-Parität", () => {
  it("verwendet die konkreten Herstellerwinkel ohne Kamerawinkel als Audioreichweite auszugeben", () => {
    const cloud = evaluateCandidates(DEFAULT_PLAN);
    expect(cloud.find((c) => c.cameraId === "yealink-a40")?.cameraFovH).toBe(110);
    expect(cloud.find((c) => c.cameraId === "yealink-a40")?.cameraFovV).toBe(54);
    expect(cloud.find((c) => c.cameraId === "logitech-rally-bar-mini")?.cameraFovV).toBe(80.7);
    expect(cloud.find((c) => c.cameraId === "aver-cam520-pro3")?.cameraFovH).toBe(72.8);
    expect(cloud.find((c) => c.id.endsWith(":compact"))?.audioGeometricCovered).toBeNull();
  });
  it("liefert bei verschiedenen Raumständen dieselben getrennten Prüfwerte in Browser und Cloud", () => {
    for (const plan of [DEFAULT_PLAN, { ...DEFAULT_PLAN, width: 4, seatCount: 24 }, { ...DEFAULT_PLAN, camera: { x: 0.3, y: 6 }, microphone: { x: 0.3, y: 0.3 } }]) {
      const local = hardwareCandidates(plan);
      for (const cloud of evaluateCandidates(plan)) {
        const candidate = local.find((c) => c.id === cloud.id);
        expect(candidate?.cameraCovered).toBe(cloud.cameraCovered);
        expect(candidate?.audioCovered).toBe(cloud.audioGeometricCovered);
        expect(candidate?.seatsOutside).toBe(cloud.seatsOutsideRoom);
        expect(candidate?.plan.displaySize).toBe(cloud.displayInchPlanningAssumption);
      }
    }
  });
  it("übernimmt keine unbekannte Hardware und keine leeren Modellantworten", () => {
    expect(() => validateAiAdvice({ ...advice, candidateId: "invented-camera" }, DEFAULT_PLAN)).toThrow();
    expect(() => validateAiAdvice({ ...advice, summary: " " }, DEFAULT_PLAN)).toThrow();
    expect(validateAiAdvice(advice, DEFAULT_PLAN).candidateId).toBe("yealink-a40:ceiling");
  });
  it("bewertet kalibrierte Raummaße neu und ignoriert private Raumnamen", () => {
    expect(recommendationModelKey({ ...DEFAULT_PLAN, name: "Privater Projektname" })).toBe(recommendationModelKey(DEFAULT_PLAN));
    expect(recommendationModelKey({ ...DEFAULT_PLAN, width: 8 })).not.toBe(recommendationModelKey(DEFAULT_PLAN));
    const narrow = hardwareCandidates({ ...DEFAULT_PLAN, width: 3.1, table: { x: 0.5, y: 4.8 } });
    expect(narrow[0].seatsOutside).toBeGreaterThan(0);
  });
});

describe("Kontaktbarriere, Annahme und KI-Fehler", () => {
  it("sendet ohne bestätigte Planung keine KI-Anfrage und übernimmt keine Hardware", () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch); const change = vi.fn();
    render(<HardwareAdvisor plan={DEFAULT_PLAN} variants={[]} session={null} onChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    fireEvent.click(screen.getByRole("button", { name: "Vorauswahl übernehmen" }));
    expect(fetch).not.toHaveBeenCalled(); expect(change).not.toHaveBeenCalled();
  });
  it("speichert zuerst denselben Raumstand und übernimmt KI-Hardware erst auf Wunsch", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(response({ success: true })).mockResolvedValueOnce(response({ success: true, advice, analyzedPlan: DEFAULT_PLAN })); vi.stubGlobal("fetch", fetch); const change = vi.fn();
    render(<HardwareAdvisor plan={DEFAULT_PLAN} variants={[]} session={session} onChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    await screen.findByText("Synthetische Bewertung");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ action: "save", plan: DEFAULT_PLAN });
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ action: "recommend", id: session.id, editToken: session.editToken });
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "KI-Vorschlag übernehmen" }));
    expect(change).toHaveBeenCalledWith(expect.objectContaining({ cameraId: "yealink-a40", microphoneId: "shure-mxa920", speakerId: "yamaha-vxc4", table: DEFAULT_PLAN.table }));
  });
  it("startet bei Speicherfehler kein Modell und erhält alle Eingaben", async () => {
    const fetch = vi.fn().mockResolvedValue(response({ success: false, error: "Speicher nicht erreichbar" }, 503)); vi.stubGlobal("fetch", fetch); const change = vi.fn();
    render(<HardwareAdvisor plan={DEFAULT_PLAN} variants={[]} session={session} onChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" }));
    await screen.findByRole("alert"); expect(fetch).toHaveBeenCalledTimes(1); expect(change).not.toHaveBeenCalled();
  });
  it("meldet keinen KI-Erfolg bei abgelehnter Antwort oder verändertem Speicherstand", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ success: false }, 502)).mockResolvedValueOnce(response({ success: true, advice, analyzedPlan: { ...DEFAULT_PLAN, width: 8 } })));
    await expect(requestPlannerAdvice(session, DEFAULT_PLAN)).rejects.toThrow();
    await expect(requestPlannerAdvice(session, DEFAULT_PLAN)).rejects.toThrow(/inzwischen geändert/);
  });
  it("verwirft die sichtbare KI-Bewertung bei einer Änderung am Raummodell", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ success: true })).mockResolvedValueOnce(response({ success: true, advice, analyzedPlan: DEFAULT_PLAN })));
    const { rerender } = render(<HardwareAdvisor plan={DEFAULT_PLAN} variants={[]} session={session} onChange={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Mit KI bewerten" })); await screen.findByText("Synthetische Bewertung");
    rerender(<HardwareAdvisor plan={{ ...DEFAULT_PLAN, seatCount: 12 }} variants={[]} session={session} onChange={() => {}} />);
    await waitFor(() => expect(screen.queryByText("Synthetische Bewertung")).not.toBeInTheDocument());
  });
});