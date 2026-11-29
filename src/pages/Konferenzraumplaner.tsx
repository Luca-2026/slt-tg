import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEOHead } from "@/components/SEOHead";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AssessmentPanel } from "@/features/room-planner/AssessmentPanel";
import { HardwareAdvisor } from "@/features/room-planner/HardwareAdvisor";
import { BomAndVariants } from "@/features/room-planner/BomAndVariants";
import { CablingRequirements } from "@/features/room-planner/CablingRequirements";
import { ContactGate } from "@/features/room-planner/ContactGate";
import { FloorPlanImport } from "@/features/room-planner/FloorPlanImport";
import { PlanFileImport } from "@/features/room-planner/PlanFileImport";
import { Plan2D } from "@/features/room-planner/Plan2D";
import { PlannerControls } from "@/features/room-planner/PlannerControls";
import { PrintableReport } from "@/features/room-planner/PrintableReport";
import { RoomScene3D } from "@/features/room-planner/RoomScene3D";
import { downloadPlannerReport, getPlannerCapabilities, savePlannerSession, requestOpenPlannerAdvice } from "@/features/room-planner/planner-api";
import { createVariant, DEFAULT_PLAN } from "@/features/room-planner/planner-engine";
import { saveLocalTestPlan } from "@/features/room-planner/local-test-plan";
import { createDxf, downloadBlob } from "@/features/room-planner/planner-export";
import type { FloorPlanCalibration, PlannerCapabilities, PlannerContact, PlannerSession, PlannerVariant, RoomPlan } from "@/features/room-planner/planner-types";

type ExportFormat = "json" | "dxf" | "pdf" | "tex" | "print";
export default function Konferenzraumplaner() {
  const [coverage,setCoverage] = useState({camera:true,microphone:true});
  const [plan,setPlan] = useState<RoomPlan>(()=>structuredClone(DEFAULT_PLAN));
  const [importPreview,setImportPreview] = useState<RoomPlan|null>(null);
  const [variants,setVariants] = useState<PlannerVariant[]>([]);
  const [session,setSession] = useState<PlannerSession|null>(null);
  const [contact,setContact] = useState<PlannerContact|null>(null);
  const [csrf,setCsrf] = useState<string|null>(null);
  const [capabilities,setCapabilities] = useState<PlannerCapabilities|null>(null);
  const [background,setBackground] = useState<FloorPlanCalibration|null>(null);
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [pending,setPending] = useState<ExportFormat|null>(null);
  const [reportPlan,setReportPlan] = useState<RoomPlan|null>(null);
  const preview = import.meta.env.DEV;
  const scenePlan=importPreview??plan;

  useEffect(()=>{
    let active=true;
    getPlannerCapabilities().then(result=>{if(active){setCsrf(result.csrf);setCapabilities(result.capabilities);}}).catch(()=>{if(active)setCapabilities(null);});
    return()=>{active=false;};
  },[]);

  async function performExport(format:ExportFormat, accepted:PlannerContact, owned:PlannerSession|null) {
    if(busy)return;
    setBusy(true);setMessage("");
    try {
      const snapshot=structuredClone(plan);
      if(owned) await savePlannerSession(owned,snapshot,variants);
      else if(preview) saveLocalTestPlan(window.localStorage,snapshot,variants);
      else throw new Error("Der Planungsspeicher ist nicht erreichbar. Ihre Planung bleibt erhalten; kein Export gestartet.");
      if(format==="print" || (format==="pdf"&&!owned)) {
        setContact(accepted);setReportPlan(snapshot);
        window.setTimeout(()=>window.print(),100);
      } else if(owned) {
        downloadBlob(await downloadPlannerReport(owned,format),`slt-konferenzraumplan.${format}`);
      } else if(format==="json") {
        const saved=saveLocalTestPlan(window.localStorage,snapshot,variants);
        downloadBlob(new Blob([JSON.stringify(saved,null,2)],{type:"application/json"}),"slt-konferenzraumplan.json");
      } else if(format==="dxf") {
        downloadBlob(new Blob([createDxf(snapshot)],{type:"application/dxf"}),"slt-konferenzraumplan.dxf");
      } else throw new Error("Die LaTeX-Vorlage benötigt den PHP-Berichtsdienst auf Serverprofis.");
      setMessage(owned?"Aktueller Plan gespeichert und Ausgabe gestartet. Keine E-Mail versendet.":"Lokale Ausgabe gestartet. In dieser Vorschau wurden keine Kontaktdaten übermittelt.");
    } catch(error) {setMessage(error instanceof Error?error.message:"Ausgabe nicht gestartet. Ihre Planung bleibt erhalten.");}
    finally {setBusy(false);}
  }
  function startExport(format:ExportFormat) {
    if(importPreview){setMessage("Bitte zuerst die importierte Kontur und den Maßstab bestätigen.");return;}
    if(contact&&(session||preview)) void performExport(format,contact,session);
    else setPending(format);
  }
  function acceptExport(nextContact:PlannerContact,nextSession:PlannerSession|null) {
    const format=pending;if(!format)return;
    setContact(nextContact);setSession(nextSession);setPending(null);
    void performExport(format,nextContact,nextSession);
  }

  return <Layout>
    <SEOHead title="Interaktiver Konferenzraumplaner | SLT Technology Group" description="Konferenzraum online vorplanen: 3D-Raum, maßstäblicher 2D-Grundriss, Sitzplatzprüfung, Geräteketten und Exporte mit Herstellerdaten."/>
    <div className="planner-page"><div className="planner-screen">
      <section className="border-b bg-background py-4"><div className="section-container"><Breadcrumbs items={[{label:"Konferenzraumplaner"}]}/><div className="mt-3 flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-xl leading-snug sm:text-2xl">Konferenzraumplaner</h1><p className="mt-2 text-sm text-muted-foreground">SLT AV · Raumplanung und Systemtechnik</p></div><Button asChild size="sm"><a href="#export-title">Planung exportieren</a></Button></div></div></section>
      <div id="arbeitsbereich" className="section-container grid grid-cols-[minmax(0,1fr)] scroll-mt-28 gap-6 py-5">
        <PlanFileImport plan={plan} csrf={csrf} dwgEnabled={capabilities?.dwgEnabled??false} onPreview={setImportPreview} onConfirm={setPlan}/>
        <div className="planner-workspace"><PlannerControls plan={plan} readOnly={false} onChange={setPlan}/><RoomScene3D coverage={coverage} onCoverageChange={setCoverage} plan={scenePlan} readOnly={Boolean(importPreview)} onChange={setPlan}/></div>
        <Plan2D coverage={coverage} plan={scenePlan} readOnly={Boolean(importPreview)} onChange={setPlan} background={background}/>
        <FloorPlanImport plan={plan} onPlanChange={setPlan} onCalibration={setBackground}/>
        <AssessmentPanel plan={scenePlan}/>
        <HardwareAdvisor plan={plan} session={session} variants={variants} onChange={setPlan} freePlanning requestOpenAdvice={preview || capabilities?.aiEnabled ? (next)=>requestOpenPlannerAdvice(next,capabilities?.aiEnabled?csrf:null) : undefined}/>
        <CablingRequirements plan={scenePlan}/>
        <BomAndVariants plan={plan} variants={variants} readOnly={false} onAddVariant={()=>setVariants(current=>[...current,createVariant(plan,current.length+1)])} onLoadVariant={variant=>setPlan(structuredClone(variant.plan))}/>
      </div>
      {message&&<section className="section-container pb-6"><p role="status" className="border-l-2 border-primary py-2 pl-4 text-sm">{message}</p></section>}
      <section className="section-container pb-10" aria-labelledby="export-title"><div className="border-t py-6"><h2 id="export-title" className="text-xl">Bericht und Austauschformate</h2><p className="mt-2 text-sm text-muted-foreground">Planen und vergleichen Sie ohne Anmeldung. Nur für Export und Druck sind Ihre Kontaktdaten erforderlich. Der Bericht enthält Grundriss, räumliche Ansicht, Geräte und offene Prüfpunkte; private Hintergrunddateien bleiben außen vor.</p><div className="mt-5 flex flex-wrap gap-3">
        <Button disabled={busy} onClick={()=>startExport("json")}>JSON exportieren</Button>
        <Button disabled={busy} onClick={()=>startExport("dxf")}>DXF exportieren</Button>
        <Button disabled={busy} onClick={()=>startExport("pdf")}>PDF-Bericht</Button>
        <Button variant="outline" disabled={busy||preview} title={preview?"LaTeX benötigt den PHP-Berichtsdienst auf Serverprofis":undefined} onClick={()=>startExport("tex")}>LaTeX-Vorlage</Button>
        <Button variant="outline" disabled={busy} onClick={()=>startExport("print")}>Bericht anzeigen / drucken</Button>
      </div>{preview&&<p className="mt-3 text-xs text-muted-foreground">Vorschau: lokale JSON-/DXF-Ausgabe und PDF über den Browserdruck; keine Kontaktübermittlung. Auf Serverprofis erstellt der PHP-Berichtsdienst PDF und LaTeX.</p>}</div></section>
      <section className="bg-muted/45 py-10"><div className="section-container max-w-4xl"><h2 className="text-2xl">Vom Raummodell zur Projektprüfung</h2><p className="mt-4 text-sm leading-relaxed text-muted-foreground">Beginnen Sie mit Raummaßen oder einem Grundriss, passen Sie Wandhöhe und Bestuhlung an und positionieren Sie die Geräte im Raum. Vergleichen Sie Varianten und prüfen Sie die Sichtbeziehungen für jeden Sitzplatz. Die Geräteauswahl nutzt bekannte Herstellerdaten und getrennte geometrische Kamera- und Audiobewertungen.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Die Vorplanung ersetzt keine Vor-Ort-, Audio- oder CAD-Fachprüfung. Maßstab, Raumkonturen, Akustik, Montage und Plattformkompatibilität müssen fachlich bestätigt werden. Importierte PDF- und Bilddateien werden lokal verarbeitet; eine DWG-Dekodierung benötigt den privaten Konverter auf Ihrem Hosting. Nur die abgeleitete Raumgeometrie fließt in die Planung und Empfehlungen ein.</p><Link to="/konferenzraum-ausstattung" className="mt-5 inline-flex font-semibold text-primary underline underline-offset-4">Konferenzraum-Ausstattung und Leistungen ansehen</Link></div></section>
    </div>
    {contact&&reportPlan&&<div className="planner-report-wrap section-container py-8 print:block">{!session&&<p className="text-sm text-primary">Lokale Ausgabe · keine Kontaktübermittlung</p>}<PrintableReport plan={reportPlan} contact={contact}/></div>}
    <Dialog open={pending!==null} onOpenChange={open=>{if(!open)setPending(null);}}><DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto"><DialogTitle>Ihr Planungsexport</DialogTitle><DialogDescription>Die Planung bleibt ohne Anmeldung nutzbar. Bestätigen Sie Ihre Kontaktdaten für die gewählte Ausgabe.</DialogDescription><ContactGate exportOnly plan={plan} csrf={csrf} capabilities={capabilities} onUnlocked={(owned,nextContact)=>acceptExport(nextContact,owned)} onLocalTest={preview&&!capabilities?.persistence?(nextContact)=>{saveLocalTestPlan(window.localStorage,plan,variants);acceptExport(nextContact,null);}:undefined}/></DialogContent></Dialog>
  </div></Layout>;
}
