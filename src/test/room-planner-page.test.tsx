import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AssessmentPanel } from "@/features/room-planner/AssessmentPanel";
import { PlannerControls } from "@/features/room-planner/PlannerControls";
import { DEFAULT_PLAN } from "@/features/room-planner/planner-engine";
import { ALL_ROUTES } from "@/data/seo-routes";
import { ROOM_PLANNER_URL } from "@/data/roomPlannerDestination";

function clonePlan() {
  return { ...DEFAULT_PLAN, table: { ...DEFAULT_PLAN.table }, camera: { ...DEFAULT_PLAN.camera }, microphone: { ...DEFAULT_PLAN.microphone }, speakers: DEFAULT_PLAN.speakers.map((speaker) => ({ ...speaker })) };
}

describe("Konferenzraumplaner öffentliche Demo", () => {
  it("behält den SEO-Einstieg ohne die stillgelegte interne Prüfliste", () => {
    expect(ALL_ROUTES.filter((route) => route.path === "/konferenzraumplaner")).toHaveLength(1);
    expect(ALL_ROUTES.find((route) => route.path === "/konferenzraumplaner")?.noindex).not.toBe(true);
    expect(ALL_ROUTES.find((route) => route.path === "/konferenzraumplaner/pruefliste")).toBeUndefined();
  });
  it("verwendet ausschließlich die bestätigte HTTPS-Subdomain als Planungsziel", () => {
    expect(ROOM_PLANNER_URL).toBe("https://raumplaner.slt-tg.de/");
  });
  it("sperrt alle Planungsparameter ohne bestätigte Kontaktspeicherung", () => {
    render(<PlannerControls plan={clonePlan()} readOnly onChange={() => { throw new Error("read-only demo changed"); }} />);
    expect(screen.getByLabelText("Breite in Metern")).toBeDisabled();
    expect(screen.getByLabelText("Anzahl Sitzplätze")).toBeDisabled();
    expect(screen.getByLabelText("Kamera / Videobar")).toBeDisabled();
  });
  it("zeigt Herstellerquellen mit neuem Tab und Kennzeichnung", () => {
    render(<MemoryRouter><AssessmentPanel plan={clonePlan()} /></MemoryRouter>);
    const sources = screen.getAllByRole("link").filter((link) => link.textContent?.includes("↗"));
    expect(sources.length).toBeGreaterThanOrEqual(5);
    expect(sources.every((link) => link.getAttribute("target") === "_blank" && link.getAttribute("rel") === "noopener noreferrer")).toBe(true);
    expect(screen.getByText(/keine Aussage zu SPL/)).toBeInTheDocument();
  });
});
