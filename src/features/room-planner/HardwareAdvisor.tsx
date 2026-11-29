import { useState } from "react";
import { BrainCircuit, Check, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CAMERAS, MXA920, VXC4 } from "./device-catalog";
import { hardwareCandidates, recommendationModelKey, type AiAdvice } from "./planner-recommendations";
import { requestPlannerAdvice, savePlannerSession } from "./planner-api";
import type { PlannerSession, PlannerVariant, RoomPlan } from "./planner-types";

const money = (value: number) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);

export function HardwareAdvisor({ plan, session, variants, onChange, localTest = false, freePlanning = false, requestOpenAdvice }: { freePlanning?: boolean; requestOpenAdvice?: (plan:RoomPlan)=>Promise<AiAdvice>; localTest?: boolean; plan: RoomPlan; session: PlannerSession | null; variants: PlannerVariant[]; onChange: (plan: RoomPlan) => void }) {
  const candidates = hardwareCandidates(plan);
  const [result, setResult] = useState<{ key: string; advice: AiAdvice } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const currentKey = recommendationModelKey(plan);
  const advice = result?.key === currentKey ? result.advice : null;
  const selected = candidates.find((candidate) => candidate.id === advice?.candidateId) ?? candidates[0];

  async function analyze() {
    if (busy || (!requestOpenAdvice && (!session || !session.capabilities.aiEnabled))) return;
    setBusy(true); setError(""); setResult(null);
    try {
      let next:AiAdvice;
      if(requestOpenAdvice) next=await requestOpenAdvice(plan);
      else { if(!session)return; await savePlannerSession(session,plan,variants); next=await requestPlannerAdvice(session,plan); }
      setResult({ key: currentKey, advice: next });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Die KI-Prüfung ist nicht erreichbar. Ihre Planung bleibt erhalten.");
    } finally { setBusy(false); }
  }

  return <section className="border-y border-primary/20 py-6" aria-labelledby="hardware-advisor-title">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <h2 id="hardware-advisor-title" className="text-lg">Hardware und Systemtechnik</h2>
      <Button disabled={busy || (!requestOpenAdvice && (!session || !session.capabilities.aiEnabled))} onClick={analyze}>{busy ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <BrainCircuit />}{busy ? "KI prüft Raummodell …" : "Mit KI bewerten"}</Button>
    </div>
    <p className="mt-3 text-sm text-muted-foreground">{freePlanning ? (requestOpenAdvice ? "Die KI bewertet nur die anonyme Raumgeometrie. Private Grundrissdateien und Kontaktdaten werden nicht übermittelt." : "Geometrische Geräteauswahl verfügbar. Die KI-Verbindung ist auf diesem Hosting noch nicht eingerichtet.") : localTest ? "Lokale geometrische Vorauswahl. Die echte KI-Prüfung benötigt den verbundenen Planungsspeicher und wird hier nicht simuliert." : !session ? "Demo-Vorauswahl. Eigene Empfehlungen nach bestätigtem Kontakt." : !session.capabilities.aiEnabled ? "Geometrische Vorauswahl aktiv. Die Cloud-KI-Verbindung ist noch nicht eingerichtet." : "Die KI bewertet das gespeicherte Raummodell. Ihre private Grundrissdatei und Kontaktdaten bleiben außen vor."}</p>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    {result && !advice && <p role="status" className="mt-3 text-sm text-muted-foreground">Raummodell geändert. Die bisherige KI-Bewertung ist nicht mehr aktuell; bitte erneut prüfen.</p>}
    <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div><p className="text-xs font-semibold text-primary">{advice ? "KI-Vorschlag · fachlich zu bestätigen" : "Geometrische Vorauswahl · keine KI-Antwort"}</p><h3 className="mt-2 text-lg">{selected.label}</h3>
        <p className="mt-2 text-sm">{selected.plan.displaySize}″ Display{selected.plan.microphoneId === "shure-mxa920" ? ` · Shure MXA920 → DSP/AEC → UC · ${selected.plan.speakers.length} Yamaha VXC4 → Verstärker` : " · Videobar → UC → Display"}</p>
        <p className="mt-3 text-sm font-semibold">Netto-Planungsbudget: {money(selected.budget[0])} – {money(selected.budget[1])}</p>
        <p className="mt-2 text-sm text-muted-foreground">Kamera: {selected.cameraCovered}/{plan.seatCount} Plätze im Sichtmodell. {selected.audioCovered === null ? "Integriertes Audio: Reichweite und Raumakustik offen." : `Decken-Audio: ${selected.audioCovered}/${plan.seatCount} Plätze in geometrischen Bereichen; kein Akustiknachweis.`}</p>
        {selected.seatsOutside > 0 && <p role="alert" className="mt-2 text-sm text-destructive">{selected.seatsOutside} Stühle überschreiten mit ihrer Sitzfläche den Raum. Tischposition oder Bestuhlung zuerst korrigieren.</p>}
        {advice ? <><p className="mt-3 text-sm">{advice.summary}</p><ul className="mt-3 space-y-2 text-sm">{advice.reasons.map((reason, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{reason}</li>)}</ul></> : <p className="mt-3 text-sm text-muted-foreground">Vorauswahl nach Kamera-Sichtwinkeln, Sitzpositionen und Budget. Separate Audiokette bei mehr als acht Plätzen oder über vier Metern Kameradistanz bevorzugt; dies ist eine Planungsheuristik, keine Herstellergrenze. Displaygröße ist ein Distanz-Planansatz, kein Lesbarkeitsnachweis.</p>}
        <Button className="mt-4" variant="outline" disabled={(!session && !localTest && !freePlanning) || busy} onClick={() => onChange(selected.plan)}><ArrowRight />{advice ? "KI-Vorschlag übernehmen" : "Vorauswahl übernehmen"}</Button>
      </div>
      <div><h3 className="text-sm font-semibold">{advice ? "Offene Punkte aus der KI-Prüfung" : "Alternativen im Gerätekatalog"}</h3>{advice ? <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">{advice.checks.map((check, i) => <li key={i}>{check}</li>)}</ul> : <ul className="mt-3 divide-y text-sm">{candidates.slice(1, 4).map((candidate) => <li className="py-3" key={candidate.id}><p className="font-medium">{candidate.label}</p><p className="mt-1 text-muted-foreground">Kamera {candidate.cameraCovered}/{plan.seatCount} · ab {money(candidate.budget[0])} netto</p></li>)}</ul>}
        <p className="mt-4 text-xs text-muted-foreground">Bestätigte Raumkonturen fließen in die Sichtbewertung ein. Türen, Möbel und weitere Hindernisse werden nicht zuverlässig automatisch erkannt. Sichtbeziehungen, Akustik, Plattformkompatibilität und Montage bleiben fachlich zu prüfen; die KI erteilt keine Ausführungsfreigabe.</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">{[...CAMERAS, MXA920, VXC4].map((device) => <a key={device.model} href={device.source} target="_blank" rel="noopener noreferrer" className="text-primary underline">{device.manufacturer} {device.model} ↗</a>)}</div>
      </div>
    </div>
  </section>;
}