import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { HeroSection } from "@/components/home/HeroSection";
import { ROOM_PLANNER_URL } from "@/data/roomPlannerDestination";

class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!("IntersectionObserver" in globalThis)) {
  (globalThis as Record<string, unknown>).IntersectionObserver = IntersectionObserverStub;
}
if (!("ResizeObserver" in globalThis)) {
  (globalThis as Record<string, unknown>).ResizeObserver = ResizeObserverStub;
}

describe("Startseiten-Hero und Raumplaner", () => {
  it("verlinkt den eigenständigen Raumplaner sichtbar im Hero", () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", { name: /Konferenzraum planen/ });
    expect(link).toHaveAttribute("href", ROOM_PLANNER_URL);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link.textContent).toContain("↗");
  });
});
