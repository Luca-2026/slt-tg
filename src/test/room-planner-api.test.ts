import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadPlannerReport } from "@/features/room-planner/planner-api";
import type { PlannerSession } from "@/features/room-planner/planner-types";

const session: PlannerSession = { id: "test-plan", editToken: "synthetic-edit-token", csrf: "synthetic-csrf", capabilities: { persistence: true, pdfEngine: "php", reviewEnabled: false } };
afterEach(() => vi.unstubAllGlobals());

describe("confirmed PHP exports", () => {
  it("requests JSON from the owned saved record without URL parameters", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ format: "slt-konferenzraumplan", version: 1, plan: { seatCount: 12 }, variants: [] }), { headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetch);
    await downloadPlannerReport(session, "json");
    expect(fetch.mock.calls[0][0]).toBe("/api/room-planner.php");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ action: "report", id: "test-plan", editToken: "synthetic-edit-token", format: "json" });
    expect(fetch.mock.calls[0][1].credentials).toBe("same-origin");
  });
  it("rejects HTML served instead of a PHP PDF", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html></html>", { headers: { "Content-Type": "text/html" } })));
    await expect(downloadPlannerReport(session, "pdf")).rejects.toThrow("keine gültige Exportdatei");
  });
  it("rejects a JSON success response in place of a planning export", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"success":true}', { headers: { "Content-Type": "application/json" } })));
    await expect(downloadPlannerReport(session, "json")).rejects.toThrow("Planungsexport ist ungültig");
  });
  it("does not accept a failed storage response as a DXF download", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"success":false,"error":"Speicher nicht verfügbar"}', { status: 503, headers: { "Content-Type": "application/json" } })));
    await expect(downloadPlannerReport(session, "dxf")).rejects.toThrow("Speicher nicht verfügbar");
  });
});