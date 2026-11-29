import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Projektanfrage from "@/pages/Projektanfrage";
import { attachmentsWithinFormLimit, PROJECT_ATTACHMENT_LIMIT_BYTES } from "@/lib/project-request-validation";

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), toast: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/components/layout/Layout", () => ({ Layout: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
vi.mock("@/components/SEOHead", () => ({ SEOHead: () => null }));

const originalScroll = Element.prototype.scrollIntoView;
afterEach(() => {
  cleanup(); vi.unstubAllGlobals();
  Element.prototype.scrollIntoView = originalScroll;
});
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = vi.fn();
  vi.clearAllMocks();
  mocks.invoke.mockResolvedValue({ data: { success: true }, error: null });
});

function setup() { return render(<MemoryRouter><Projektanfrage /></MemoryRouter>); }
function submitStep() {
  const form = document.querySelector("form");
  if (!form) throw new Error("Missing form");
  fireEvent.submit(form);
}
function contact() {
  fireEvent.change(screen.getByLabelText("Firma *"), { target: { value: " Test GmbH " } });
  fireEvent.change(screen.getByLabelText("Ansprechpartner *"), { target: { value: "Testkontakt" } });
  fireEvent.change(screen.getByLabelText("E-Mail *"), { target: { value: "test@example.com" } });
}
function finish() {
  contact(); submitStep();
  fireEvent.click(screen.getByLabelText("Konferenzraum")); submitStep();
  submitStep(); submitStep();
}

function uploadStep() {
  setup(); contact(); submitStep();
  fireEvent.click(screen.getByLabelText("Konferenzraum")); submitStep(); submitStep();
  const input = document.getElementById("fileUpload");
  if (!input) throw new Error("Missing upload control");
  return input;
}
function sizedFile(name: string, size: number) {
  const file = new File(["mock attachment"], name, { type: "application/pdf" });
  Object.defineProperty(file, "size", { configurable: true, value: size });
  return file;
}

describe("25 MB decimal aggregate form budget", () => {
  it("uses exactly 25,000,000 bytes and accepts the combined boundary, not one byte over", () => {
    expect(PROJECT_ATTACHMENT_LIMIT_BYTES).toBe(25_000_000);
    expect(attachmentsWithinFormLimit([{ size: 12_000_000 }, { size: 13_000_000 }])).toBe(true);
    expect(attachmentsWithinFormLimit([{ size: 12_000_000 }, { size: 13_000_001 }])).toBe(false);
  });
  it("accepts multiple files at the boundary, rejects the whole new batch and permits correction by removal", () => {
    const input = uploadStep();
    fireEvent.change(input, { target: { files: [sizedFile("a.pdf", 12_000_000), sizedFile("b.pdf", 13_000_000)] } });
    expect(screen.getByRole("button", { name: "a.pdf entfernen" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "b.pdf entfernen" })).toBeEnabled();
    fireEvent.change(input, { target: { files: [sizedFile("c.pdf", 1), sizedFile("d.pdf", 2)] } });
    expect(screen.queryByRole("button", { name: "c.pdf entfernen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "d.pdf entfernen" })).toBeNull();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "b.pdf entfernen" }));
    fireEvent.change(input, { target: { files: [sizedFile("c.pdf", 13_000_000)] } });
    expect(screen.getByRole("button", { name: "c.pdf entfernen" })).toBeEnabled();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it("excludes a single oversized file without discarding accepted files", () => {
    const input = uploadStep();
    fireEvent.change(input, { target: { files: [sizedFile("accepted.pdf", 1)] } });
    fireEvent.change(input, { target: { files: [sizedFile("oversized.pdf", 25_000_001)] } });
    expect(screen.getByRole("button", { name: "accepted.pdf entfernen" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "oversized.pdf entfernen" })).toBeNull();
  });
  it("rechecks the total before reading or sending even if previously accepted file sizes change", () => {
    const input = uploadStep(); const file = sizedFile("changed.pdf", 25_000_000);
    fireEvent.change(input, { target: { files: [file] } });
    Object.defineProperty(file, "size", { value: 25_000_001 });
    submitStep(); fireEvent.click(document.getElementById("dsgvo") as HTMLElement); submitStep();
    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "changed.pdf entfernen" })).toBeEnabled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
  it("keeps every attachment and contact value after mocked transport failure, then retries the complete selection", async () => {
    mocks.invoke.mockResolvedValueOnce({ data: null, error: new Error("mock transport") });
    const input = uploadStep();
    fireEvent.change(input, { target: { files: [sizedFile("first.pdf", 12_000_000), sizedFile("second.pdf", 13_000_000)] } });
    submitStep(); fireEvent.click(document.getElementById("dsgvo") as HTMLElement); submitStep();
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" })));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByRole("button", { name: "first.pdf entfernen" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "second.pdf entfernen" })).toBeEnabled();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByLabelText("Firma *")).toHaveValue(" Test GmbH ");
    for (let i = 0; i < 4; i++) submitStep();
    submitStep();
    await waitFor(() => expect(document.querySelector("form")).toBeNull());
    expect(mocks.invoke).toHaveBeenCalledTimes(2);
    for (const call of mocks.invoke.mock.calls) expect(call[1].body.attachments.map((a: { filename: string }) => a.filename)).toEqual(["first.pdf", "second.pdf"]);
  });
});

describe("Project request interaction with exclusively mocked delivery", () => {
  it("selects both other values independently by their labels and distinct group names", async () => {
    setup(); contact(); submitStep();
    fireEvent.click(screen.getByLabelText("Sonstiges", { exact: true }));
    fireEvent.click(screen.getByLabelText("Andere Plattform", { exact: true }));
    expect(screen.getByLabelText("Sonstiges", { exact: true })).toBeChecked();
    expect(screen.getByLabelText("Andere Plattform", { exact: true })).toBeChecked();
    expect(document.querySelectorAll("#room-type-other")).toHaveLength(1);
    expect(document.querySelectorAll("#uc-platform-other")).toHaveLength(1);
    submitStep(); submitStep(); submitStep();
    fireEvent.click(document.getElementById("dsgvo") as HTMLElement); submitStep();
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("send-contact-email", { body: expect.objectContaining({ roomType: "Sonstiges", platform: "Andere Plattform" }) }));
  });
  it.each([true, false])("preserves free text and sends the readable callback choice (%s) with mocked acceptance", async callback => {
    setup(); contact(); submitStep();
    fireEvent.click(screen.getByLabelText("Konferenzraum")); submitStep();
    fireEvent.change(screen.getByLabelText("Weitere Informationen"), { target: { value: "Freitext bleibt erhalten" } });
    submitStep(); submitStep(); fireEvent.click(document.getElementById("dsgvo") as HTMLElement);
    if (callback) {
      fireEvent.click(document.getElementById("callback") as HTMLElement); submitStep();
      expect(mocks.invoke).not.toHaveBeenCalled();
      expect(document.activeElement?.id).toBe("phone");
      expect(screen.getByLabelText("Telefon *")).toHaveAttribute("aria-describedby", "phone-error");
      fireEvent.change(screen.getByLabelText("Telefon *"), { target: { value: "+49 123 456789" } });
      for (let i = 0; i < 4; i++) submitStep();
    }
    submitStep();
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("send-contact-email", { body: expect.objectContaining({ additionalInfo: `Freitext bleibt erhalten\n\nRückruf zur Terminvereinbarung: ${callback ? "Ja" : "Nein"}.`, phone: callback ? "+49 123 456789" : "" }) }));
  });
  it("blocks the Weiter click and focuses the first invalid input", () => {
    setup(); fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Firma *"));
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it("blocks form/keyboard submission with invalid email", () => {
    setup(); contact(); fireEvent.change(screen.getByLabelText("E-Mail *"), { target: { value: "ungültig" } });
    submitStep(); expect(document.activeElement).toBe(screen.getByLabelText("E-Mail *"));
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it("blocks missing room type and preserves contact values after Zurück", () => {
    setup(); contact(); submitStep(); submitStep();
    expect(document.activeElement).toBe(screen.getByLabelText("Boardroom / Vorstandsraum"));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByLabelText("Firma *")).toHaveValue(" Test GmbH ");
    expect(screen.getByLabelText("E-Mail *")).toHaveValue("test@example.com");
    submitStep(); fireEvent.click(screen.getByLabelText("Konferenzraum")); submitStep();
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByLabelText("Konferenzraum")).toBeChecked();
  });
  it("requires consent even for keyboard submission", () => {
    setup(); finish(); submitStep();
    expect(document.activeElement?.id).toBe("dsgvo");
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
  it("keeps optional steps skippable and accepts a confirmed submission", async () => {
    setup(); finish(); fireEvent.click(document.getElementById("dsgvo") as HTMLElement); submitStep();
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(1));
    expect(mocks.invoke).toHaveBeenCalledWith("send-contact-email", { body: expect.objectContaining({
      type: "project", company: "Test GmbH", name: "Testkontakt", email: "test@example.com", roomType: "Konferenzraum", attachments: [],
    }) });
    await waitFor(() => expect(document.querySelector("form")).toBeNull());
  });
  it("preserves uploaded documents across back navigation and sends the existing attachment contract", async () => {
    setup(); contact(); submitStep();
    fireEvent.click(screen.getByLabelText("Konferenzraum")); submitStep(); submitStep();
    const input = document.getElementById("fileUpload");
    if (!input) throw new Error("Missing upload control");
    fireEvent.change(input, { target: { files: [new File(["local test"], "Grundriss.pdf", { type: "application/pdf" })] } });
    submitStep();
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByRole("button", { name: "Grundriss.pdf entfernen" })).toBeEnabled();
    submitStep();
    const consent = document.getElementById("dsgvo");
    if (!consent) throw new Error("Missing consent");
    fireEvent.click(consent); submitStep();
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("send-contact-email", {
      body: expect.objectContaining({ attachments: [{ filename: "Grundriss.pdf", content: "bG9jYWwgdGVzdA==" }] }),
    }));
  });
  it("blocks duplicate submissions while awaiting the intercepted response", async () => {
    mocks.invoke.mockImplementation(() => new Promise(() => {}));
    setup(); finish();
    const consent = document.getElementById("dsgvo");
    if (!consent) throw new Error("Missing consent");
    fireEvent.click(consent); submitStep(); submitStep();
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
  });
  it.each(["error", "abort", "invalid", "empty", "throw"])("never sends partial attachments after a reader %s and retains files and values", async failure => {
    let reads = 0;
    vi.stubGlobal("FileReader", class {
      result: unknown = null;
      onload?: () => void;
      onerror?: () => void;
      onabort?: () => void;
      readAsDataURL() {
        reads++;
        if (reads === 1) { this.result = "data:application/pdf;base64,c2ltdWxhdGVk"; this.onload?.(); return; }
        if (failure === "throw") throw new Error("simulated");
        if (failure === "empty") { this.result = "data:application/pdf;base64,"; this.onload?.(); return; }
        if (failure === "invalid") { this.result = "not a data URL"; this.onload?.(); }
        else if (failure === "abort") this.onabort?.();
        else this.onerror?.();
      }
    });
    setup(); contact(); submitStep();
    fireEvent.click(screen.getByLabelText("Konferenzraum")); submitStep(); submitStep();
    const input = document.getElementById("fileUpload");
    if (!input) throw new Error("Missing upload control");
    fireEvent.change(input, { target: { files: [
      new File(["simulated"], "readable.pdf", { type: "application/pdf" }),
      new File(["simulated"], "test.pdf", { type: "application/pdf" }),
    ] } });
    submitStep();
    const consent = document.getElementById("dsgvo");
    if (!consent) throw new Error("Missing consent");
    fireEvent.click(consent); submitStep();
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Anhang konnte nicht gelesen werden" })));
    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(reads).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByRole("button", { name: "test.pdf entfernen" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "readable.pdf entfernen" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByLabelText("Firma *")).toHaveValue(" Test GmbH ");
  });
  it.each([
    { data: null, error: new Error("local test failure") },
    { data: { success: false, error: "local test failure" }, error: null },
    { data: {}, error: null },
  ])("does not show success for unconfirmed/error responses", async response => {
    mocks.invoke.mockResolvedValue(response);
    setup(); finish(); fireEvent.click(document.getElementById("dsgvo") as HTMLElement); submitStep();
    await waitFor(() => expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" })));
    expect(document.querySelector("form")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByLabelText("Ansprechpartner *")).toHaveValue("Testkontakt");
  });
});