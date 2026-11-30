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

const SIZE_TOKENS = ["sm:h-12", "sm:px-8", "sm:w-80", "sm:justify-center"];

function heroButtons() {
  return screen
    .getAllByRole("link")
    .filter((el) => el.className.includes("sm:h-12"));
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

  it("bündelt die Anfrage-CTAs: kein eigener AV-Projekt-Planen-Button im Hero", () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );

    expect(screen.queryByText("AV-Projekt planen")).toBeNull();
    expect(
      screen.queryByRole("link", { name: /AV-Projekt planen/ }),
    ).toBeNull();
  });

  it("zeigt genau zwei gleich große Hero-Buttons mit denselben Größenklassen", () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );

    const buttons = heroButtons();
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      for (const token of SIZE_TOKENS) {
        expect(button.className).toContain(token);
      }
    }
  });
});
