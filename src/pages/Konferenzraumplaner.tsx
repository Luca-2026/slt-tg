import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEOHead } from "@/components/SEOHead";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { AssessmentPanel } from "@/features/room-planner/AssessmentPanel";
import { BomAndVariants } from "@/features/room-planner/BomAndVariants";
import { ContactGate } from "@/features/room-planner/ContactGate";
import { FloorPlanImport } from "@/features/room-planner/FloorPlanImport";
import { Plan2D } from "@/features/room-planner/Plan2D";
import { PlannerControls } from "@/features/room-planner/PlannerControls";
import { PrintableReport } from "@/features/room-planner/PrintableReport";
import { RoomScene3D } from "@/features/room-planner/RoomScene3D";
import { downloadPlannerReport, getPlannerCapabilities, savePlannerSession } from "@/features/room-planner/planner-api";
import { createVariant, DEFAULT_PLAN } from "@/features/room-planner/planner-engine";
import { createDxf, downloadBlob, exportPlanJson } from "@/features/room-planner/planner-export";
import type { FloorPlanCalibration, PlannerCapabilities, PlannerContact, PlannerSession, PlannerVariant, RoomPlan } from "@/features/room-planner/planner-types";

const initialPlan = (): RoomPlan => ({ ...DEFAULT_PLAN, table: { ...DEFAULT_PLAN.table }, camera: { ...DEFAULT_PLAN.camera }, microphone: { ...DEFAULT_PLAN.microphone }, speakers: DEFAULT_PLAN.speakers.map((speaker) => ({ ...speaker })) });

export default function Konferenzraumplaner() {
  const [plan, setPlan] = useState<RoomPlan>(initialPlan);
  const [variants, setVariants] = useState<PlannerVariant[]>([]);
  const [session, setSession] = useState<PlannerSession | null>(null);
  const [contact, setContact] = useState<PlannerContact | null>(null);
  const [csrf, setCsrf] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<PlannerCapabilities | null>(null);
  const [background, setBackground] = useState<FloorPlanCalibration | null>(null);
  const [message, setMessage] = useState("Serverfähigkeiten werden geprüft …");
  const [busy, setBusy] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const readOnly = !session;

  useEffect(() => {
    let active = true;
    getPlannerCapabilities().then((result) => {
      if (!active) return;
      setCsrf(result.csrf); setCapabilities(result.capabilities);
      setMessage(result.capabilities.persistence ? "Selbsthostbarer Planungsspeicher erreichbar. Die Demo bleibt bis zur bestätigten Anlage schreibgeschützt." : "Der Planungsspeicher ist nicht konfiguriert. Die Demo bleibt schreibgeschützt; es wurde nichts übertragen.");
    }).catch((error) => {
      if (!active) return;
      setCapabilities(null);
      setMessage(error instanceof Error ? error.message : "Der Planungsspeicher ist nicht erreichbar. Die Demo bleibt schreibgeschützt.");
    });
    return () => { active = false; };
  }, []);

  function updatePlan(next: RoomPlan) {
    if (!readOnly) setPlan(next);
  }

  async function saveCurrent(): Promise<boolean> {
    if (!session) return false;
    await savePlannerSession(session, plan, variants);
    return true;
  }

  async function runExport(action: () => void | Promise<void>) {
    if (!session || busy) return;
    setBusy(true); setMessage("Aktueller Plan wird vor dem Export gespeichert …");
    try {
      await saveCurrent();
      await action();
      setMessage("Planung serverseitig gespeichert; der ausgewählte Export wurde gestartet.");
    } catch (error) {
      setMessage(error instanceof Error ? `${error.message} Die aktuelle Planung und alle Eingaben bleiben erhalten.` : "Export nicht ausgeführt; Planung und Eingaben bleiben erhalten.");
    } finally { setBusy(false); }
  }

  return (
    <Layout>
      <SEOHead title="Interaktiver Konferenzraumplaner | SLT Technology Group" description="Konferenzraum online vorplanen: 3D-Raum, maßstäblicher 2D-Grundriss, Sitzplatzprüfung, Geräteketten und Exporte mit Herstellerdaten." />
      <div className="planner-page">
        <div className="planner-screen">
          <section className="relative overflow-hidden border-b bg-hero py-14 text-hero-foreground sm:py-20">
            <div className="section-container relative z-10">
              <Breadcrumbs items={[{ label: "Konferenzraumplaner" }]} />
              <div className="mt-6 grid items-end gap-8 lg:grid-cols-[1fr_auto]">
                <div className="max-w-4xl"><p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-accent">SLT AV · Parametrische Vorplanung</p><h1 className="text-3xl leading-tight sm:text-5xl">Konferenzraumplaner mit 3D, Grundriss und Sitzplatzprüfung</h1><p className="mt-5 max-w-3xl text-base leading-relaxed text-hero-foreground/80 sm:text-lg">Räume maßstäblich modellieren, Kamera und Audiotechnik fachlich getrennt prüfen und Varianten nachvollziehbar vergleichen. Die öffentliche Demo zeigt den vollständigen Arbeitsablauf, ohne Eingaben zu speichern.</p></div>
                <a href="#planung-freischalten" className="inline-flex min-h-12 items-center justify-center rounded-md bg-accent px-6 py-3 text-sm font-bold text-accent-foreground">Eigene Planung freischalten</a>
              </div>
              <div className="mt-8 grid gap-3 text-sm sm:grid-cols-3"><div className="rounded-lg border border-hero-foreground/15 p-4"><strong className="block text-accent">3D + 2D</strong><span className="text-hero-foreground/75">Perspektive, Grundriss und Gerätesicht</span></div><div className="rounded-lg border border-hero-foreground/15 p-4"><strong className="block text-accent">Lokal kalibriert</strong><span className="text-hero-foreground/75">PDF und Bilder ohne Datei-Upload</span></div><div className="rounded-lg border border-hero-foreground/15 p-4"><strong className="block text-accent">Nachvollziehbar</strong><span className="text-hero-foreground/75">Quellen, Netto-Planwerte und offene Prüfungen</span></div></div>
            </div>
          </section>

          <section className="section-container py-8" aria-label="Hinweise zum Betrieb">
            <div role="status" className="rounded-lg border border-primary/20 bg-secondary/40 p-4 text-sm text-secondary-foreground">{message}</div>
          </section>

          <div id="arbeitsbereich" className="section-container grid scroll-mt-28 gap-6 pb-8">
            <RoomScene3D plan={plan} readOnly={readOnly} onChange={updatePlan} />
            <div className="grid items-start gap-6 xl:grid-cols-[1.25fr_0.75fr]"><Plan2D plan={plan} readOnly={readOnly} onChange={updatePlan} background={background} /><PlannerControls plan={plan} readOnly={readOnly} onChange={updatePlan} /></div>
            <AssessmentPanel plan={plan} />
          </div>

          {!session ? <div className="section-container pb-8"><ContactGate plan={plan} csrf={csrf} capabilities={capabilities} onUnlocked={(nextSession, nextContact) => { setSession(nextSession); setCapabilities(nextSession.capabilities); setContact(nextContact); setMessage("Eigene Planung wurde serverseitig angelegt und bestätigt. Bearbeitung und Exporte sind jetzt freigeschaltet; es wurde keine E-Mail versendet."); }} /></div> : <div className="section-container grid gap-6 pb-8">
            <section className="rounded-xl border border-primary/20 bg-secondary/35 p-5" aria-labelledby="workspace-title"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Bestätigte eigene Planung</p><h2 id="workspace-title" className="text-xl">{contact?.company} · {contact?.location}</h2><p className="mt-1 text-xs text-muted-foreground">Plan-ID wird nicht als URL-Parameter verwendet. Bearbeitungsdatum und Kontakt bleiben in der geschützten Prüfliste.</p></div><button type="button" disabled={busy} onClick={() => runExport(() => { exportPlanJson(plan, variants); })} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">Jetzt speichern + JSON</button></div></section>
            <FloorPlanImport plan={plan} onPlanChange={updatePlan} onCalibration={setBackground} />
          </div>}

          <div className="section-container pb-8"><BomAndVariants plan={plan} variants={variants} readOnly={readOnly} onAddVariant={() => setVariants((current) => [...current, createVariant(plan, current.length + 1)])} onLoadVariant={(variant) => setPlan({ ...variant.plan, table: { ...variant.plan.table }, camera: { ...variant.plan.camera }, microphone: { ...variant.plan.microphone }, speakers: variant.plan.speakers.map((speaker) => ({ ...speaker })) })} /></div>

          <section className="section-container pb-10" aria-labelledby="export-title">
            <div className="rounded-xl border bg-card p-5 shadow-card"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Nach bestätigter Speicherung</p><h2 id="export-title" className="text-xl">Bericht und Austauschformate</h2><p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted-foreground">Jeder Export speichert zuerst den aktuellen Stand. Schlägt Speicherung oder Berichtserstellung fehl, wird kein Erfolg gemeldet und kein Export gestartet. Der Browserdruck eignet sich als PDF-Fallback über den Systemdialog; die serverseitige PHP-PDF-Option benötigt keine Cloud.</p><div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={readOnly || busy} onClick={() => runExport(() => { downloadBlob(new Blob([createDxf(plan)], { type: "application/dxf" }), "slt-konferenzraumplan.dxf"); })} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40">DXF exportieren</button><button type="button" disabled={readOnly || busy} onClick={() => runExport(async () => { downloadBlob(await downloadPlannerReport(session!, "pdf"), "slt-konferenzraumbericht.pdf"); })} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40">{capabilities?.pdfEngine === "latex" ? "PDF mit LaTeX" : "PDF mit PHP-Fallback"}</button><button type="button" disabled={readOnly || busy} onClick={() => runExport(async () => { downloadBlob(await downloadPlannerReport(session!, "tex"), "slt-konferenzraumbericht.tex"); })} className="rounded-md border border-primary px-4 py-3 text-sm font-semibold text-primary disabled:opacity-40">LaTeX-Vorlage</button><button type="button" disabled={readOnly || busy} onClick={() => runExport(() => { setShowReport(true); window.setTimeout(() => window.print(), 50); })} className="rounded-md border border-primary px-4 py-3 text-sm font-semibold text-primary disabled:opacity-40">Bericht anzeigen / drucken</button><button type="button" onClick={() => setMessage("DWG wird nicht erzeugt und nicht als unterstützt ausgegeben. Bitte DXF verwenden oder eine DWG-Fachprüfung mit einem CAD-Programm beauftragen.")} className="rounded-md border border-accent px-4 py-3 text-sm font-semibold text-accent">DWG-Fachprüfung · kein Export</button></div></div>
          </section>

          <section className="bg-muted/45 py-12"><div className="section-container grid gap-8 lg:grid-cols-2"><div><h2 className="text-2xl">Vom Modell zur belastbaren Raumplanung</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Der Planer rechnet mit Raumkoordinaten in Metern und setzt Herstellerwinkel direkt an der gewählten Geräteposition an. Die Bestuhlung folgt parametrisch aus Sitzplatzzahl und Tischform. Das ist für frühe Vergleiche hilfreich: Eine engere Kamera kann entgegen der Gerätebezeichnung „Weitwinkel“ einzelne seitliche Plätze nicht mehr erfassen, während eine große Mikrofon-Standardfläche noch keine automatisch korrekte DSP-Konfiguration bedeutet.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Für die Sitzplatzbewertung werden horizontale und vertikale Kamerawinkel gemeinsam betrachtet. Die MXA920-Fläche wird als Quadrat mit 9,14 m Seitenlänge gezeichnet. Der Yamaha VXC4 nutzt dagegen eine nominelle konische Projektion von 130° auf Ohrhöhe. Diese drei Größen bleiben in Tabellen und Bericht getrennt, damit aus optischer Sicht keine akustische Qualitätsaussage entsteht.</p></div><div><h2 className="text-2xl">Serverprofis-tauglicher Export ohne Cloud-Zwang</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Die Seite wird wie die übrigen Inhalte statisch vorgerendert. Eigene Planungen nutzen einen separaten PHP-Endpunkt mit serverseitiger Prüfung und einer Ablage außerhalb des öffentlichen Webverzeichnisses. SQLite wird unterstützt, sofern verfügbar; eine dateibasierte Ablage mit exklusiver Sperre dient als PHP-Fallback. Kontaktangaben werden ausschließlich im Anfragekörper übertragen und niemals an URLs gehängt.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Der Bericht steht als druckbare Ansicht, als LaTeX-Datei und als serverseitig erzeugtes PDF zur Verfügung. LaTeX wird nur aktiviert, wenn der Tarif die sichere Ausführung ausdrücklich erlaubt. Andernfalls erzeugt PHP ein schlichtes PDF ohne externe Dienste. DWG bleibt bewusst ausgenommen: Der DXF-Export enthält echte CAD-Elemente, während eine DWG-Umwandlung und deren Inhalt fachlich kontrolliert werden müssen.</p><Link to="/konferenzraum-ausstattung" className="mt-5 inline-flex font-semibold text-primary underline underline-offset-4">Konferenzraum-Ausstattung und Leistungen ansehen</Link></div></div></section>
        </div>
        <div className={`${showReport ? "block" : "hidden"} planner-report-wrap section-container py-8 print:block`}><PrintableReport plan={plan} contact={contact} /></div>
      </div>
    </Layout>
  );
}
