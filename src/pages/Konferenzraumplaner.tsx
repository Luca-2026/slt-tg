import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SEOHead } from "@/components/SEOHead";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { ROOM_PLANNER_URL } from "@/data/roomPlannerDestination";

export default function Konferenzraumplaner() {
  return <Layout>
    <SEOHead title="Konferenzraumplaner online | SLT Technology Group" description="Konferenzraum online in 3D vorplanen: Raummaße, Einrichtung, Display, Audio und Video abstimmen. Zum Raumplaner der SLT Technology Group." canonical="/konferenzraumplaner" />
    <section className="relative overflow-hidden bg-primary text-primary-foreground">
      <img src="/assets/hero-konferenzraum.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
      <div className="absolute inset-0 bg-primary/85" />
      <div className="section-container relative py-12 sm:py-16 lg:py-20">
        <div className="max-w-3xl">
          <div className="[&_ol]:text-primary-foreground/80 [&_span]:text-primary-foreground"><Breadcrumbs items={[{ label: "Konferenzraumplaner" }]} /></div>
          <h1 className="mt-6 text-3xl font-bold sm:text-4xl lg:text-5xl">Konferenzraumplaner</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed">Besprechungsräume in 3D vorplanen. Raummaße, Einrichtung und Medientechnik als Grundlage für Ihr nächstes Projekt.</p>
          <Button asChild size="lg" variant="secondary" className="mt-7"><a href={ROOM_PLANNER_URL} target="_blank" rel="noopener noreferrer">Raumplaner öffnen ↗</a></Button>
        </div>
      </div>
    </section>
    <section className="py-10 lg:py-14">
      <div className="section-container grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="text-2xl font-semibold">Vom Raum zur passenden Ausstattung</h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">Ein guter Konferenzraum beginnt nicht mit einer Geräteliste, sondern mit den Anforderungen der Menschen, die ihn nutzen. Wie viele Teilnehmende sitzen am Tisch? Welche Inhalte sollen auf dem Display lesbar sein? Welche Besprechungen finden hybrid statt? Unser Raumplaner hilft Ihnen, Raum und Ausstattung gemeinsam zu betrachten und eine erste räumliche Vorstellung zu entwickeln.</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">Tragen Sie Länge, Breite und Höhe ein und stimmen Sie die Einrichtung auf Ihre Nutzung ab. Anschließend betrachten Sie Screen, Audio, Video und Zubehör im Zusammenhang. Die räumliche Darstellung macht Positionen und Sichtbeziehungen nachvollziehbar. Unterschiedliche Ansichten unterstützen die Beurteilung des Entwurfs, bevor Sie mit der konkreten Projektplanung beginnen.</p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold">Ein gemeinsamer Ausgangspunkt für AV und IT</h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">Für Unternehmen ist die Vorplanung besonders hilfreich, wenn Fachabteilung, Facility Management und IT unterschiedliche Anforderungen zusammenführen. Ein abgestimmtes Raumkonzept erleichtert das Gespräch über Bestuhlung, Bilddarstellung, Mikrofonierung und Bedienung. Bei mehreren Standorten können Sie typische Raumgrößen und Nutzungsszenarien als Grundlage für standardisierte Konferenzräume betrachten.</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">Der Planer bietet eine akustische Vorprüfung und schematische Erfassungs-, Abstrahl- und Sichtbereiche. Diese Darstellungen sind Orientierungshilfen, keine zugesicherte technische Abdeckung. Tatsächliche Verständlichkeit, Kamerabild und Displaylesbarkeit hängen unter anderem von Raumoberflächen, Licht, Montagehöhe und Sitzpositionen ab. Die endgültige Dimensionierung erfordert eine fachliche Bewertung der konkreten Situation.</p>
        </div>
      </div>
    </section>
    <section className="bg-muted/40 py-10 lg:py-14">
      <div className="section-container max-w-4xl">
        <h2 className="text-2xl font-semibold">Von der Vorplanung zur Umsetzung</h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">Nutzen Sie den Entwurf als Gesprächsgrundlage für Ihre Konferenzraum-Ausstattung. Die SLT Technology Group prüft gemeinsam mit Ihnen bauliche Randbedingungen, Plattformanforderungen und die Einbindung in Ihre IT. Dazu gehören passende Kamera- und Audiotechnik, Signalwege, Netzwerkanschlüsse, Montage und ein auf Ihre Nutzenden abgestimmtes Bedienkonzept.</p>
        <p className="mt-4 leading-relaxed text-muted-foreground">Der Raumplaner ersetzt weder eine Vor-Ort-Aufnahme noch ein akustisches Gutachten oder eine verbindliche Ausführungsplanung. Maße, Tragfähigkeit und technische Kompatibilitäten müssen vor der Installation geprüft werden. Für den anschließenden Betrieb unterstützen wir Sie mit Managed Services und abgestimmten Servicekonzepten. So bleibt die Vorplanung mit Installation, Integration und langfristigem Betrieb verbunden.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild><a href={ROOM_PLANNER_URL} target="_blank" rel="noopener noreferrer">Konferenzraum jetzt planen ↗</a></Button>
          <Button asChild variant="outline"><Link to="/projektanfrage">Projekt besprechen</Link></Button>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-primary">
          <Link to="/konferenzraum-ausstattung" className="underline underline-offset-4">Konferenzraum-Ausstattung</Link>
          <Link to="/videokonferenzanlage" className="underline underline-offset-4">Videokonferenzanlagen</Link>
          <Link to="/managed-services" className="underline underline-offset-4">Managed Services</Link>
        </div>
      </div>
    </section>
  </Layout>;
}
