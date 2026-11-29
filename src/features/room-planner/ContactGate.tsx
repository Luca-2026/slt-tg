import { useRef, useState } from "react";
import { createPlannerSession, PlannerApiError } from "./planner-api";
import type { PlannerCapabilities, PlannerContact, PlannerSession, RoomPlan } from "./planner-types";
import { validateContact, type ContactErrors } from "./planner-validation";
import { Button } from "@/components/ui/button";

const EMPTY_CONTACT: PlannerContact = { company: "", contactName: "", email: "", location: "" };

type Props = {
  plan: RoomPlan;
  csrf: string | null;
  capabilities: PlannerCapabilities | null;
  onUnlocked: (session: PlannerSession, contact: PlannerContact) => void;
  exportOnly?: boolean;
  onLocalTest?: (contact: PlannerContact) => void;
};

export function ContactGate({ plan, csrf, capabilities, onUnlocked, onLocalTest, exportOnly = false }: Props) {
  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const refs = {
    company: useRef<HTMLInputElement>(null),
    contactName: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    location: useRef<HTMLInputElement>(null),
  };

  async function submit(event?: React.FormEvent, local = false) {
    event?.preventDefault();
    local = local || (exportOnly && Boolean(onLocalTest));
    const nextErrors = validateContact(contact);
    setErrors(nextErrors);
    setMessage("");
    const first = (Object.keys(nextErrors) as (keyof PlannerContact)[])[0];
    if (first) { refs[first].current?.focus(); return; }
    if (local && onLocalTest) {
      try {
        if (website) throw new Error("Die Eingabe konnte nicht angenommen werden.");
        onLocalTest({ company: contact.company.trim(), contactName: contact.contactName.trim(), email: contact.email.trim(), location: contact.location.trim() });
      } catch (error) { setMessage(error instanceof Error ? error.message : "Lokale Testplanung konnte nicht gestartet werden."); }
      return;
    }
    if (!csrf || !capabilities?.persistence) { setMessage("Der selbsthostbare Planungsspeicher ist nicht verfügbar. Ohne bestätigte Speicherung bleibt die Demo schreibgeschützt; es wurde keine Anfrage gesendet."); return; }
    setBusy(true);
    try {
      if (website) { setMessage("Die Eingabe konnte nicht angenommen werden."); return; }
      const session = await createPlannerSession(contact, plan, csrf);
      onUnlocked(session, { company: contact.company.trim(), contactName: contact.contactName.trim(), email: contact.email.trim(), location: contact.location.trim() });
    } catch (error) {
      if (error instanceof PlannerApiError && error.fields) {
        const serverErrors = error.fields as ContactErrors;
        setErrors(serverErrors);
        const field = (Object.keys(serverErrors) as (keyof PlannerContact)[])[0];
        if (field) refs[field].current?.focus();
      }
      setMessage(error instanceof Error ? error.message : "Die Planung wurde nicht gespeichert. Ihre Eingaben bleiben erhalten.");
    } finally { setBusy(false); }
  }

  const fields: { key: keyof PlannerContact; label: string; autoComplete: string; type?: string }[] = [
    { key: "company", label: "Firma", autoComplete: "organization" },
    { key: "contactName", label: "Ansprechpartner", autoComplete: "name" },
    { key: "email", label: "E-Mail", autoComplete: "email", type: "email" },
    { key: "location", label: "Standort / Ort", autoComplete: "address-level2" },
  ];

  return (
    <section id="planung-freischalten" className="scroll-mt-24 border-y py-6" aria-labelledby="contact-gate-title">
      <h2 id="contact-gate-title" className="mt-1 text-2xl">{exportOnly ? "Kontaktdaten für den Export" : "Planung und Export freischalten"}</h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{exportOnly ? "Die Planung ist frei nutzbar. Für Ihren Export benötigen wir Firma, Ansprechpartner, E-Mail und Ort. Es wird keine E-Mail versendet." : "Die öffentliche Demo bleibt ohne Kontaktangaben vollständig sichtbar, aber schreibgeschützt. Für eine eigene Planung sind Firma, Ansprechpartner, E-Mail und Ort erforderlich. Die Freischaltung erfolgt erst, wenn der Server den Datensatz tatsächlich angenommen hat. Es wird keine E-Mail versendet."}</p>
      {onLocalTest && !exportOnly && <p className="mt-3 text-sm text-primary">Lokale Testplanung in dieser Vorschau verfügbar. Kontaktangaben bleiben nur für diese Sitzung; Raummodell und Varianten werden ausschließlich in diesem Browser gespeichert. Keine Anfrage oder E-Mail.</p>}
      <form onSubmit={submit} noValidate className="mt-5 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => <label key={field.key} className="grid gap-2 text-sm font-semibold">{field.label} *<input aria-label={`${field.label} *`} ref={refs[field.key]} type={field.type ?? "text"} autoComplete={field.autoComplete} value={contact[field.key]} maxLength={field.key === "email" ? 254 : 160} aria-invalid={Boolean(errors[field.key])} aria-describedby={errors[field.key] ? `planner-${field.key}-error` : undefined} onChange={(event) => { setContact({ ...contact, [field.key]: event.target.value }); setErrors({ ...errors, [field.key]: undefined }); }} className="rounded-md border bg-background px-3 py-3 font-normal" />{errors[field.key] && <span id={`planner-${field.key}-error`} className="text-xs font-normal text-destructive">{errors[field.key]}</span>}</label>)}
        </div>
        <label className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(event) => setWebsite(event.target.value)} /></label>
        {message && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{message}</p>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center"><Button type="submit" disabled={busy || (!capabilities?.persistence && !(exportOnly && onLocalTest))} className="h-auto min-h-10 max-w-full self-start whitespace-normal rounded-sm py-2">{busy ? "Export wird vorbereitet …" : exportOnly ? "Kontaktdaten bestätigen und exportieren" : "Kontakt prüfen und eigene Planung anlegen"}</Button><span className="text-xs text-muted-foreground">{exportOnly ? (onLocalTest ? "Vorschau: lokale Ausgabe, keine Übermittlung" : "Planung wird vor der Ausgabe sicher gespeichert") : capabilities?.persistence ? "Eigene Planung verfügbar" : onLocalTest ? "Serverplanung hier nicht verfügbar · lokal testbar" : "Eigene Planung derzeit nicht verfügbar"}</span></div>
        {onLocalTest && !exportOnly && <Button type="button" variant="outline" className="justify-self-start" disabled={busy} onClick={() => void submit(undefined, true)}>Kontakt prüfen und lokal testen</Button>}
      </form>
    </section>
  );
}
