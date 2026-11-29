/** Contact acceptance regression and read-only characterization of remaining separate findings. */
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Kontakt from "@/pages/Kontakt";
import { JobApplicationForm } from "@/components/karriere/JobApplicationForm";
import { JOBS } from "@/data/jobs";

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), insert: vi.fn(), toast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  functions: { invoke: mocks.invoke }, from: () => ({ insert: mocks.insert }),
} }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/hooks/useScrollAnimation", () => ({ useScrollAnimation: () => ({ ref: null, isVisible: true }), scrollReveal: () => "" }));
vi.mock("@/components/layout/Layout", () => ({ Layout: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
vi.mock("@/components/SEOHead", () => ({ SEOHead: () => null }));
beforeEach(() => { vi.clearAllMocks(); });
afterEach(cleanup);

it.each([false, undefined, "true"])("retains contact inputs unless success is exactly true (%s)", async success => {
  mocks.invoke.mockResolvedValue({ data: { success }, error: null });
  const { container, getByLabelText } = render(<MemoryRouter><Kontakt /></MemoryRouter>);
  fireEvent.change(getByLabelText("Name *"), { target: { value: "Lokaler Test" } });
  fireEvent.change(getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
  fireEvent.change(getByLabelText("Nachricht *"), { target: { value: "Lokaler Test" } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing contact form");
  fireEvent.submit(form);
  await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
  expect(mocks.toast.mock.calls[0]?.[0].variant).toBe("destructive");
  expect(getByLabelText("Name *")).toHaveValue("Lokaler Test");
  expect(getByLabelText("Nachricht *")).toHaveValue("Lokaler Test");
});

it("clears contact inputs only after positive acceptance", async () => {
  mocks.invoke.mockResolvedValue({ data: { success: true }, error: null });
  const { container, getByLabelText } = render(<MemoryRouter><Kontakt /></MemoryRouter>);
  fireEvent.change(getByLabelText("Name *"), { target: { value: "Testformular" } });
  fireEvent.change(getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
  fireEvent.change(getByLabelText("Nachricht *"), { target: { value: "Simulierte Anfrage" } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing form");
  fireEvent.submit(form);
  await waitFor(() => expect(getByLabelText("Name *")).toHaveValue(""));
  expect(mocks.toast.mock.calls[0]?.[0].variant).not.toBe("destructive");
});

it.each(["name", "message"])("blocks whitespace-only contact %s without delivery and retains values", async field => {
  mocks.invoke.mockResolvedValue({ data: { success: true }, error: null });
  const { container, getByLabelText } = render(<MemoryRouter><Kontakt /></MemoryRouter>);
  fireEvent.change(getByLabelText("Name *"), { target: { value: field === "name" ? "   " : "Lokaler Test" } });
  fireEvent.change(getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
  fireEvent.change(getByLabelText("Nachricht *"), { target: { value: field === "message" ? "   " : "Simulierte Anfrage" } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing contact form");
  fireEvent.submit(form);
  expect(mocks.invoke).not.toHaveBeenCalled();
  expect(document.activeElement?.id).toBe(field);
  expect(container.querySelector(`#${field}`)).toHaveValue("   ");
  expect(container.querySelector(`#${field}`)).toHaveAttribute("aria-describedby", `${field}-error`);
});

it("documents successful application storage masking a returned email error", async () => {
  mocks.insert.mockResolvedValue({ error: null });
  mocks.invoke.mockResolvedValue({ data: null, error: new Error("intercepted notification failure") });
  const job = JOBS[0];
  if (!job) throw new Error("Missing job fixture");
  const { container, getByLabelText } = render(<JobApplicationForm job={job} />);
  fireEvent.change(getByLabelText("Vorname *"), { target: { value: "Lokaler" } });
  fireEvent.change(getByLabelText("Nachname *"), { target: { value: "Test" } });
  fireEvent.change(getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
  fireEvent.change(getByLabelText("Höchster Bildungsabschluss *"), { target: { value: "Abitur" } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing application form");
  fireEvent.submit(form);
  await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
  expect(mocks.insert).toHaveBeenCalledTimes(1);
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
  expect(mocks.toast.mock.calls[0]?.[0].variant).not.toBe("destructive");
});