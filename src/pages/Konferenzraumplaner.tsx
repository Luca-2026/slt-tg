import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEOHead } from "@/components/SEOHead";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { AssessmentPanel } from "@/features/room-planner/AssessmentPanel";
import { HardwareAdvisor } from "@/features/room-planner/HardwareAdvisor";
import { BomAndVariants } from "@/features/room-planner/BomAndVariants";
import { ContactGate } from "@/features/room-planner/ContactGate";
import { FloorPlanImport } from "@/features/room-planner/FloorPlanImport";
import { PlanFileImport } from "@/features/room-planner/PlanFileImport";
import { Plan2D } from "@/features/room-planner/Plan2D";
import { PlannerControls } from "@/features/room-planner/PlannerControls";
import { PrintableReport } from "@/features/room-planner/PrintableReport";
import { RoomScene3D } from "@/features/room-planner/RoomScene3D";
import { downloadPlannerReport, getPlannerCapabilities, savePlannerSession } from "@/features/room-planner/planner-api";
import { createVariant, DEFAULT_PLAN } from "@/features/room-planner/planner-engine";
import { LOCAL_TEST_PLAN_KEY, saveLocalTestPlan } from "@/features/room-planner/local-test-plan";
import { createDxf, downloadBlob } from "@/features/room-planner/planner-export";
import type { FloorPlanCalibration, PlannerCapabilities, PlannerContact, PlannerSession, PlannerVariant, RoomPlan } from "@/features/room-planner/planner-types";

const initialPlan = (): RoomPlan => ({ ...DEFAULT_PLAN, table: { ...DEFAULT_PLAN.table }, camera: { ...DEFAULT_PLAN.camera }, microphone: { ...DEFAULT_PLAN.microphone }, speakers: DEFAULT_PLAN.speakers.map((speaker) => ({ ...speaker })) });

export default function Konferenzraumplaner() {
  const [plan, setPlan] = useState<RoomPlan>(initialPlan);
  const [importPreview, setImportPreview] = useState<RoomPlan | null>(null);
  const scenePlan = importPreview ?? plan;
  const [variants, setVariants] = useState<PlannerVariant[]>([]);
  const [session, setSession] = useState<PlannerSession | null>(null);
  const [localTest, setLocalTest] = useState(false);
  const [contact, setContact] = useState<PlannerContact | null>(null);
  const [csrf, setCsrf] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<PlannerCapabilities | null>(null);
  const [background, setBackground] = useState<FloorPlanCalibration | null>(null);
  const [message, setMessage] = useState("Serverfähigkeiten werden geprüft …");
  const [busy, setBusy] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportPlan, setReportPlan] = useState<RoomPlan | null>(null);
  const readOnly = !session && !localTest;
  const allowLocalTest = import.meta.env.DEV;

  useEffect(() => {
    let active = true;
    getPlannerCapabilities().then((result) => {
      if (!active) return;
      setCsrf(result.csrf); setCapabilities(result.capabilities);
      setMessage(result.capabilities.persistence ? "Selbsthostbarer Planungsspeicher erreichbar. Die Demo bleibt bis zur bestätigten Anlage schreibgeschützt." : "Der Planungsspeicher ist nicht konfiguriert. Die Demo bleibt schreibgeschützt; es wurde nichts übertragen.");
    }).catch((error) => {
      if (!active) return;
      setCapabilities(null);
      setMessage(allowLocalTest ? "Diese Vorschau bietet lokale Testplanung; der Serverprofis-Speicher wird hier nicht ausgeführt. Kontakt prüfen und lokal testen." : error instanceof Error ? error.message : "Der Planungsspeicher ist nicht erreichbar. Die Demo bleibt schreibgeschützt.");
    });
    return () => { active = false; };
  }, []);

  function updatePlan(next: RoomPlan) {
    if (!readOnly) setPlan(next);
  }

  async function saveCurrent(): Promise<boolean> {
    if (localTest) { saveLocalTestPlan(window.localStorage, plan, variants); return true; }
    if (!session) return false;
    await savePlannerSession(session, plan, variants);
    return true;
  }

  async function runExport(action: () => void | Promise<void>) {
    if (readOnly || busy) return;
    setBusy(true); setMessage(localTest ? "Testplanung wird lokal im Browser gespeichert …" : "Aktueller Plan wird vor dem Export gespeichert …");
    try {
      await saveCurrent();
      await action();
      setMessage(localTest ? "Testplanung nur in diesem Browser gespeichert; lokale Ausgabe gestartet. Keine Übermittlung an SLT Technology Group." : "Planung serverseitig gespeichert; der ausgewählte Export wurde gestartet.");
    } catch (error) {
      setMessage(error instanceof Error ? `${error.message} Die aktuelle Planung und alle Eingaben bleiben erhalten.` : "Export nicht ausgeführt; Planung und Eingaben bleiben erhalten.");
    } finally { setBusy(false); }
  }

  return (
    <Layout>
      <SEOHead title="Interaktiver Konferenzraumplaner | SLT Technology Group" description="Konferenzraum online vorplanen: 3D-Raum, maßstäblicher 2D-Grundriss, Sitzplatzprüfung, Geräteketten und Exporte mit Herstellerdaten." />
      <div className="planner-page">
        <div className="planner-screen">
          <section className="border-b bg-background py-4 text-foreground">
            <div className="section-container relative z-10">
              <Breadcrumbs items={[{ label: "Konferenzraumplaner" }]} />
              <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="max-w-3xl"><h1 className="text-xl leading-snug sm:text-2xl">Konferenzraumplaner mit 3D, Grundriss und Sitzplatzprüfung</h1><p className="mt-2 text-sm text-muted-foreground">SLT AV · Raumplanung und Systemtechnik</p></div>
                <Button asChild size="sm" className="self-start rounded-sm"><a href="#planung-freischalten">Eigene Planung freischalten</a></Button>
              </div>

            </div>
          </section>

          <div id="arbeitsbereich" className="section-container grid scroll-mt-28 gap-6 py-5">
            <PlanFileImport plan={plan} csrf={csrf} dwgEnabled={capabilities?.dwgEnabled ?? false} onPreview={setImportPreview} onConfirm={setPlan} />
            <div className="planner-workspace"><PlannerControls plan={plan} readOnly={readOnly} onChange={updatePlan} /><RoomScene3D plan={scenePlan} readOnly={readOnly || !!importPreview} onChange={updatePlan} /></div>
            <Plan2D plan={scenePlan} readOnly={readOnly || !!importPreview} onChange={updatePlan} background={background} />
            <AssessmentPanel plan={scenePlan} />
            <HardwareAdvisor plan={plan} session={session} variants={variants} onChange={updatePlan} localTest={localTest} />
          </div>

          <section className="section-container pb-8" aria-label="Status der Planung">
            <div role="status" className="border-l-2 border-primary py-2 pl-4 text-xs text-muted-foreground">{message}</div>
          </section>

          {!session && !localTest ? <div className="section-container pb-8"><ContactGate plan={plan} csrf={csrf} capabilities={capabilities} onLocalTest={allowLocalTest ? (nextContact) => { saveLocalTestPlan(window.localStorage, plan, variants); setContact(nextContact); setLocalTest(true); setMessage("Lokale Testplanung aktiv. Bearbeitung, Varianten, JSON, DXF und Browserdruck sind freigeschaltet; keine Serveranlage oder E-Mail."); document.getElementById("arbeitsbereich")?.scrollIntoView({ behavior: "instant" }); } : undefined} onUnlocked={(nextSession, nextContact) => { setSession(nextSession); setCapabilities(nextSession.capabilities); setContact(nextContact); setMessage("Eigene Planung wurde serverseitig angelegt und bestätigt. Bearbeitung und Exporte sind jetzt freigeschaltet; es wurde keine E-Mail versendet."); }} /></div> : <div className="section-container grid gap-6 pb-8">
            <section className="border-y py-5" aria-labelledby="workspace-title"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{localTest ? "Lokale Testplanung · nicht übermittelt" : "Bestätigte eigene Planung"}</p><h2 id="workspace-title" className="text-xl">{contact?.company} · {contact?.location}</h2><p className="mt-1 text-xs text-muted-foreground">{localTest ? "Kontakt bleibt in dieser Sitzung. Nur Raummodell und Varianten werden lokal im Browser gespeichert." : "Plan-ID wird nicht als URL-Parameter verwendet. Bearbeitungsdatum und Kontakt bleiben in der geschützten Prüfliste."}</p></div><Button type="button" disabled={busy} onClick={() => runExport(async () => { if (localTest) { const snapshot = saveLocalTestPlan(window.localStorage, plan, variants); downloadBlob(new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }), "slt-testplanung.json"); return; } if (!session) return; downloadBlob(await downloadPlannerReport(session, "json"), "slt-konferenzraumplan.json"); })} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">Jetzt speichern + JSON</Button></div></section>
            {localTest && <Button variant="ghost" className="justify-self-start" onClick={() => { window.localStorage.removeItem(LOCAL_TEST_PLAN_KEY); setLocalTest(false); setContact(null); setShowReport(false); setReportPlan(null); setMessage("Lokale Testplanung beendet und Browserspeicher gelöscht. Keine Daten übermittelt."); }}>Lokale Testplanung beenden</Button>}
            <FloorPlanImport plan={plan} onPlanChange={updatePlan} onCalibration={setBackground} />
          </div>}

          <div className="section-container pb-8"><BomAndVariants plan={plan} variants={variants} readOnly={readOnly} onAddVariant={() => setVariants((current) => [...current, createVariant(plan, current.length + 1)])} onLoadVariant={(variant) => setPlan({ ...variant.plan, table: { ...variant.plan.table }, camera: { ...variant.plan.camera }, microphone: { ...variant.plan.microphone }, speakers: variant.plan.speakers.map((speaker) => ({ ...speaker })) })} /></div>

          <section className="section-container pb-10" aria-labelledby="export-title">
            <div className="border-t py-6"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Nach bestätigter Speicherung</p><h2 id="export-title" className="text-xl">Bericht und Austauschformate</h2>{localTest && <p className="mt-2 text-sm text-primary">Lokale Testausgabe: JSON, DXF und Browserdruck / als PDF speichern. PHP-PDF, LaTeX, DWG-Konverter und echte KI benötigen das verbundene Hosting.</p>}<p className="mt-2 max-w-4xl text-sm leading-relaxed text-muted-foreground">Jeder Export speichert zuerst den aktuellen Stand. Schlägt Speicherung oder Berichtserstellung fehl, wird kein Erfolg gemeldet und kein Export gestartet. Der Bericht enthält Grundriss und räumliche Modellansicht, aber keine private Hintergrunddatei.</p><div className="mt-5 flex flex-wrap gap-3"><Button type="button" disabled={readOnly || busy} onClick={() => runExport(async () => { if (localTest) { const snapshot = saveLocalTestPlan(window.localStorage, plan, variants); downloadBlob(new Blob([createDxf(snapshot.plan)], { type: "application/dxf" }), "slt-testplanung.dxf"); return; } if (!session) return; downloadBlob(await downloadPlannerReport(session, "dxf"), "slt-konferenzraumplan.dxf"); })} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40">DXF exportieren</Button><Button type="button" disabled={readOnly || localTest || busy} onClick={() => runExport(async () => { if (!session) return; downloadBlob(await downloadPlannerReport(session, "pdf"), "slt-konferenzraumbericht.pdf"); })} className="rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-40">{capabilities?.pdfEngine === "latex" ? "PDF mit LaTeX" : "PDF mit PHP-Fallback"}</Button><Button type="button" disabled={readOnly || localTest || busy} onClick={() => runExport(async () => { if (!session) return; downloadBlob(await downloadPlannerReport(session, "tex"), "slt-konferenzraumbericht.tex"); })} className="rounded-md border border-primary px-4 py-3 text-sm font-semibold text-primary disabled:opacity-40">LaTeX-Vorlage</Button><Button type="button" disabled={readOnly || busy} onClick={() => runExport(() => { setReportPlan(structuredClone(plan)); setShowReport(true); window.setTimeout(() => window.print(), 50); })} className="rounded-md border border-primary px-4 py-3 text-sm font-semibold text-primary disabled:opacity-40">Bericht anzeigen / drucken</Button><Button type="button" onClick={() => setMessage("DWG wird nicht erzeugt und nicht als unterstützt ausgegeben. Bitte DXF verwenden oder eine DWG-Fachprüfung mit einem CAD-Programm beauftragen.")} className="rounded-md border border-accent px-4 py-3 text-sm font-semibold text-accent">DWG-Fachprüfung · kein Export</Button></div></div>
          </section>

          <section className="bg-muted/45 py-10"><div className="section-container max-w-4xl"><h2 className="text-2xl">Vom ersten Raummodell zur Projektprüfung</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Starten Sie mit Raummaßen und Bestuhlung, vergleichen Sie Gerätepositionen und sichern Sie passende Varianten. Der Bericht bündelt Grundriss, räumliche Ansicht, Stückliste und offene Prüfpunkte für das weitere Projektgespräch.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Die geometrische Vorprüfung ersetzt keine Vor-Ort-, Audio- oder CAD-Fachprüfung. Ihre lokal importierte Grundrissdatei bleibt im Browser und wird weder gespeichert noch in Berichte übernommen.</p><Link to="/konferenzraum-ausstattung" className="mt-5 inline-flex font-semibold text-primary underline underline-offset-4">Konferenzraum-Ausstattung und Leistungen ansehen</Link></div></section>
        </div>
        {(session || localTest) && showReport && reportPlan ? <div className="planner-report-wrap section-container py-8 print:block">{localTest && <p className="border-b pb-3 text-sm font-semibold text-primary">Lokale Testplanung · nur im Browser gespeichert · nicht an SLT Technology Group übermittelt</p>}<PrintableReport plan={reportPlan} contact={contact} /></div> : null}
      </div>
    </Layout>
  );
}
