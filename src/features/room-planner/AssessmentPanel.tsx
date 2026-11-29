import { Button } from "@/components/ui/button";
import { useState } from "react";
import { CAMERAS, MXA920, VXC4 } from "./device-catalog";
import { assessSeats } from "./planner-engine";
import type { RoomPlan } from "./planner-types";

function ExternalSource({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">{children} ↗</a>;
}

export function AssessmentPanel({ plan }: { plan: RoomPlan }) {
  const [open, setOpen] = useState(false);
  const assessments = assessSeats(plan);
  const cameraCount = assessments.filter((assessment) => assessment.camera).length;
  const micCount = assessments.filter((assessment) => assessment.microphone === true).length;
  const speakerCount = assessments.filter((assessment) => assessment.speakerNominal === true).length;
  return (
    <section className="border-t py-6" aria-labelledby="assessment-title">
      <h2 id="assessment-title" className="text-lg">Sitzplätze fachlich getrennt bewerten</h2>
      <div className="mt-4 grid grid-cols-3 divide-x border-y py-4 text-center">
        <div className="px-2"><strong className="block text-xl text-primary">{cameraCount}/{assessments.length}</strong><span className="text-xs">Kamerasicht</span></div>
        <div className="px-2"><strong className="block text-xl text-primary">{plan.microphoneId === "shure-mxa920" ? `${micCount}/${assessments.length}` : "–"}</strong><span className="text-xs">MXA920-Fläche</span></div>
        <div className="px-2"><strong className="block text-xl text-primary">{plan.speakerId === "yamaha-vxc4" ? `${speakerCount}/${assessments.length}` : "–"}</strong><span className="text-xs">VXC4 nominell</span></div>
      </div>
      <Button variant="outline" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="seat-assessment-list" className="mt-4 w-full rounded-md border border-primary px-4 py-2 text-sm font-semibold text-primary">{open ? "Sitzplatzdetails ausblenden" : "Sitzplatzdetails anzeigen"}</Button>
      <div id="seat-assessment-list" hidden={!open} className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] border-collapse text-left text-xs"><thead><tr className="border-b"><th className="py-2">Platz</th><th>Kamera H+V</th><th>Mikrofon</th><th>Lautsprecher nominal</th><th>Distanz</th></tr></thead><tbody>{assessments.map((assessment) => <tr key={assessment.seat.id} className="border-b last:border-0"><th className="py-2">{assessment.seat.label}</th><td className={assessment.camera ? "text-primary" : "font-semibold text-accent"}>{assessment.camera ? "Im Winkel" : "Prüfen"}</td><td>{assessment.microphone === null ? "Nicht modelliert" : assessment.microphone ? "In Standardfläche" : "Außerhalb"}</td><td>{assessment.speakerNominal === null ? "Nicht modelliert" : assessment.speakerNominal ? "Im Nominalkreis" : "Außerhalb"}</td><td>{assessment.distanceToCamera.toFixed(2).replace(".", ",")} m</td></tr>)}</tbody></table></div>
      {(plan.speakerId === "front-column" || plan.speakerId === "front-point") && <p className="mt-3 text-xs text-muted-foreground">Frontlautsprecher: Montagekategorie ohne festgelegtes Gerätemodell. Richtwirkung, Pegel, Verstärkung und Preis sind noch auszulegen; keine berechnete Audioabdeckung.</p>}
      <div className="mt-6 grid gap-5 border-t pt-5 text-sm leading-relaxed text-muted-foreground">
        <details><summary className="cursor-pointer font-semibold text-foreground">Herstellerquellen und Modellgrenzen</summary><ul className="grid gap-3">{CAMERAS.map((camera) => <li key={camera.id}><strong className="text-foreground">{camera.manufacturer} {camera.model}:</strong> {camera.horizontalFov}° H / {camera.verticalFov}° V. {camera.note} <ExternalSource href={camera.source}>{camera.sourceLabel}</ExternalSource></li>)}<li><strong className="text-foreground">Shure MXA920:</strong> 9,14 × 9,14 m Standardbereich als Quadrat, nicht als Radius oder Kreis. {MXA920.note} <ExternalSource href={MXA920.source}>{MXA920.sourceLabel}</ExternalSource></li><li><strong className="text-foreground">Yamaha VXC4:</strong> 130° konisch nominell. {VXC4.note} <ExternalSource href={VXC4.source}>{VXC4.sourceLabel}</ExternalSource></li></ul></details>
        <p className="rounded-lg bg-muted p-3 text-xs">Die Anzeige „im Modell“ bedeutet ausschließlich: Der Sitzpunkt liegt innerhalb der gewählten geometrischen Bereiche. Sie ersetzt weder Kamera-Presets noch DSP-Konfiguration, akustische Simulation oder einen Vor-Ort-Test.</p>
      </div>
    </section>
  );
}
