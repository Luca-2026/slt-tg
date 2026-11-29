/** Read-only characterization: these findings are intentionally NOT fixed in this round. */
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

it("documents contact's false success on a resolved success:false response", async () => {
  mocks.invoke.mockResolvedValue({ data: { success: false }, error: null });
  const { container, getByLabelText } = render(<MemoryRouter><Kontakt /></MemoryRouter>);
  fireEvent.change(getByLabelText("Name *"), { target: { value: "Lokaler Test" } });
  fireEvent.change(getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
  fireEvent.change(getByLabelText("Nachricht *"), { target: { value: "Lokaler Test" } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing contact form");
  fireEvent.submit(form);
  await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
  expect(mocks.toast.mock.calls[0]?.[0].variant).not.toBe("destructive");
  expect(getByLabelText("Name *")).toHaveValue("");
});

it("documents contact's lack of a whitespace-only input guard", async () => {
  mocks.invoke.mockResolvedValue({ data: { success: true }, error: null });
  const { container, getByLabelText } = render(<MemoryRouter><Kontakt /></MemoryRouter>);
  fireEvent.change(getByLabelText("Name *"), { target: { value: "   " } });
  fireEvent.change(getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
  fireEvent.change(getByLabelText("Nachricht *"), { target: { value: "   " } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing contact form");
  fireEvent.submit(form);
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("send-contact-email", {
    body: expect.objectContaining({ name: "   ", message: "   " }),
  }));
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