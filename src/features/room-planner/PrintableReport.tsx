import { assessSeats, budgetTotal, buildBom, deviceChains, OPEN_CHECKS, summarizePlan } from "./planner-engine";
import { CablingRequirements } from "./CablingRequirements";
import { ReportModelViews } from "./ReportModelViews";
import { formatEuro } from "./planner-export";
import type { PlannerContact, RoomPlan } from "./planner-types";

export function PrintableReport({ plan, contact }: { plan: RoomPlan; contact: PlannerContact | null }) {
  const summary = summarizePlan(plan);
  const [low, high] = budgetTotal(plan);
  return (
    <article id="planner-print-report" className="rounded-xl border bg-background p-6 text-foreground shadow-card print:border-0 print:p-0 print:shadow-none" aria-labelledby="report-title">
      <header className="border-b-4 border-primary pb-5"><p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">SLT Technology Group · AV-Fachplanung</p><h2 id="report-title" className="mt-2 text-3xl">Konferenzraum-Vorplanung</h2><p className="mt-2 text-sm text-muted-foreground">Technische Arbeitsgrundlage · kein Angebot · keine verbindliche Auslegung</p></header>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><div><h3 className="text-sm">Projekt</h3><p className="mt-2 text-sm">{plan.name}</p>{contact && <p className="text-sm text-muted-foreground">{contact.company} · {contact.contactName}<br />{contact.location} · {contact.email}</p>}</div><div><h3 className="text-sm">Raummodell</h3><p className="mt-2 text-sm">{plan.width.toFixed(2)} × {plan.length.toFixed(2)} × {plan.height.toFixed(2)} m<br />{plan.seatCount} Sitzplätze · {summary.area.toFixed(1)} m²<br />Kamerasicht im Modell: {summary.cameraCovered}/{summary.total}</p></div></div>
      <ReportModelViews plan={plan} />
      <section className="mt-6 break-inside-avoid"><h3 className="text-lg">Geräteketten</h3>{deviceChains(plan).map((chain) => <p key={chain.title} className="mt-2 text-sm"><strong>{chain.title}:</strong> {chain.chain.join(" → ")}</p>)}</section>
      <section className="mt-6 break-inside-avoid"><h3 className="text-lg">Stückliste und Netto-Planwerte</h3><table className="mt-3 w-full border-collapse text-left text-xs"><thead><tr className="border-y"><th className="py-2">Position</th><th>Menge</th><th>von</th><th>bis</th></tr></thead><tbody>{buildBom(plan).map((line) => <tr key={line.key} className="border-b"><th className="py-2 pr-2">{line.label}</th><td>{line.quantity} {line.unit}</td><td>{line.low ? formatEuro(line.low * line.quantity) : "Offen"}</td><td>{line.high ? formatEuro(line.high * line.quantity) : "Offen"}</td></tr>)}</tbody></table><p className="mt-3 text-sm font-bold">Summe unverbindlicher Planungsannahmen netto: {formatEuro(low)} – {formatEuro(high)}</p><p className="mt-1 text-xs text-muted-foreground">Keine Herstellerpreise, kein SLT-Angebot. Offene Positionen sind nicht mit null Kosten gleichzusetzen. Kaufmännische Freigabe erforderlich.</p></section>
      <section className="mt-6 break-inside-avoid"><h3 className="text-lg">Sitzplatz-Vorprüfung</h3><div className="mt-2 grid grid-cols-3 gap-2 text-xs">{assessSeats(plan).map((assessment) => <div key={assessment.seat.id} className="rounded border p-2"><strong>{assessment.seat.label}</strong><br />Kamera: {assessment.camera ? "im Winkel" : "prüfen"}<br />Mikrofon: {assessment.microphone === null ? "nicht modelliert" : assessment.microphone ? "Standardfläche" : "außerhalb"}<br />VXC4: {assessment.speakerNominal === null ? "nicht modelliert" : assessment.speakerNominal ? "nomineller Kreis" : "außerhalb"}</div>)}</div></section>
      <CablingRequirements plan={plan} report/>
      <section className="mt-6 break-inside-avoid"><h3 className="text-lg">Offene Prüfpunkte</h3><ul className="mt-2 list-disc pl-5 text-xs leading-relaxed">{OPEN_CHECKS.map((check) => <li key={check}>{check}</li>)}</ul></section>
      <footer className="mt-8 border-t pt-3 text-xs text-muted-foreground">Die grafische Grundrissvorlage bleibt aus Datenschutz- und Dateigründen lokal und ist nicht Bestandteil dieses Serverberichts. DXF enthält das parametrisierte Modell; DWG erfordert eine gesonderte Fachprüfung und wird nicht erzeugt.</footer>
    </article>
  );
}
