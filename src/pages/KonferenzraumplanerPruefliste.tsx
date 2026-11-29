import { useEffect, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { SEOHead } from "@/components/SEOHead";
import { fetchReviewList, getPlannerCapabilities, updateReviewStatus } from "@/features/room-planner/planner-api";

type ReviewEntry = {
  id: string;
  status: "neu" | "in-pruefung" | "fertig";
  createdAt: string;
  updatedAt: string;
  contact: { company: string; contactName: string; email: string; location: string };
  plan: { name: string; width: number; length: number; seatCount: number; cameraId: string };
};

export default function KonferenzraumplanerPruefliste() {
  const [csrf, setCsrf] = useState("");
  const [token, setToken] = useState("");
  const [entries, setEntries] = useState<ReviewEntry[]>([]);
  const [message, setMessage] = useState("Zugangsdaten werden nicht in der URL gespeichert.");
  const [busy, setBusy] = useState(false);

  useEffect(() => { getPlannerCapabilities().then((result) => setCsrf(result.csrf)).catch((error) => setMessage(error instanceof Error ? error.message : "Prüfliste nicht erreichbar")); }, []);

  async function load(event?: React.FormEvent) {
    event?.preventDefault();
    if (!token || !csrf) { setMessage("Bitte SLT-Prüfschlüssel eingeben; die Serververbindung muss verfügbar sein."); return; }
    setBusy(true);
    try {
      const result = await fetchReviewList(token, csrf);
      setEntries(result.entries as unknown as ReviewEntry[]);
      setMessage("Prüfliste erst nach erfolgreicher serverseitiger Berechtigungsprüfung geladen.");
    } catch (error) { setEntries([]); setMessage(error instanceof Error ? error.message : "Zugriff verweigert"); }
    finally { setBusy(false); }
  }

  return <Layout><SEOHead title="SLT-Prüfliste Konferenzraumplanung" description="Geschützte interne Prüfliste für bestätigt gespeicherte Konferenzraumplanungen; kein öffentlicher Zugriff auf Kontakt- oder Projektdaten." /><div className="section-container py-12 sm:py-16"><p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Intern · geschützter Bereich</p><h1 className="mt-3 text-3xl sm:text-4xl">SLT-Prüfliste für Konferenzraumplanungen</h1><p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">Diese Seite zeigt gespeicherte Kontakt- und Plandaten erst nach einer serverseitigen Berechtigungsprüfung. Der Prüfschlüssel wird ausschließlich als Berechtigungszeichen im Anfragekopf übertragen und nicht als Adressparameter, in Browser-Speichern oder in einer dauerhaften Clientdatei abgelegt.</p>
    <form onSubmit={load} className="mt-6 max-w-xl rounded-xl border bg-card p-5"><label className="grid gap-2 text-sm font-semibold">SLT-Prüfschlüssel<input type="password" autoComplete="off" value={token} onChange={(event) => setToken(event.target.value)} className="rounded-md border bg-background px-3 py-3 font-normal" /></label><button disabled={busy} className="mt-4 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Berechtigung wird geprüft …" : "Prüfliste geschützt laden"}</button><p role="status" className="mt-3 text-xs text-muted-foreground">{message}</p></form>
    <section className="mt-8" aria-labelledby="review-list-title"><h2 id="review-list-title" className="text-2xl">Eingegangene Planungsstände</h2>{entries.length === 0 ? <p className="mt-4 rounded-lg bg-muted p-4 text-sm text-muted-foreground">Noch keine Datensätze geladen oder keine bestätigten Planungen vorhanden. Ein leerer Bereich ist kein Hinweis auf einen erfolgreichen Zugriff; der Status oberhalb zeigt das tatsächliche Ergebnis.</p> : <div className="mt-4 grid gap-4">{entries.map((entry) => <article key={entry.id} className="rounded-xl border bg-card p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h3 className="text-lg">{entry.contact.company}</h3><p className="text-sm text-muted-foreground">{entry.contact.contactName} · {entry.contact.email} · {entry.contact.location}</p></div><select aria-label={`Prüfstatus für ${entry.contact.company}`} value={entry.status} onChange={async (event) => { const status = event.target.value as ReviewEntry["status"]; try { await updateReviewStatus(token, csrf, entry.id, status); setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status } : item)); setMessage("Prüfstatus wurde vom Server bestätigt."); } catch (error) { setMessage(error instanceof Error ? error.message : "Status nicht gespeichert"); } }} className="rounded-md border bg-background px-3 py-2 text-sm"><option value="neu">Neu</option><option value="in-pruefung">In Prüfung</option><option value="fertig">Fertig</option></select></div><dl className="mt-4 grid gap-2 text-sm sm:grid-cols-4"><div><dt className="text-xs text-muted-foreground">Plan</dt><dd>{entry.plan.name}</dd></div><div><dt className="text-xs text-muted-foreground">Raum</dt><dd>{entry.plan.width} × {entry.plan.length} m</dd></div><div><dt className="text-xs text-muted-foreground">Sitzplätze</dt><dd>{entry.plan.seatCount}</dd></div><div><dt className="text-xs text-muted-foreground">Aktualisiert</dt><dd>{entry.updatedAt}</dd></div></dl></article>)}</div>}</section>
    <section className="mt-10 grid gap-6 border-t pt-8 lg:grid-cols-2"><div><h2 className="text-xl">Prüfschritte für die fachliche Bearbeitung</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Vor einer Kundenverwendung sind Raummaße und Kalibrierung mit den vorliegenden Plänen zu vergleichen. Anschließend folgen Sichtbeziehungen, Kamerapresets, Montagehöhen und Blenden. Bei Audio sind Mikrofonbereiche, DSP, AEC-Referenz, Netzwerk und Plattform gemeinsam zu prüfen. Die nominelle Lautsprecherangabe ersetzt keine Berechnung der Schallpegel, Nachhallzeit oder Sprachverständlichkeit. Die Stückliste bleibt eine Arbeitsgrundlage und wird erst nach technischer und kaufmännischer Kontrolle zu einem Angebot.</p></div><div><h2 className="text-xl">Datenschutz und Betrieb</h2><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Die Ablage ist außerhalb des öffentlichen Webverzeichnisses vorzusehen. Zugriffe, Aufbewahrung, Löschung und Berechtigungen gehören in den betrieblichen Datenschutzprozess. Diese Oberfläche versendet keine Nachrichten und erzeugt keine Kundenmitteilung. Statusänderungen werden nur nach positiver Serverantwort übernommen. Ohne gültigen Schlüssel bleibt die Liste leer; Fehler werden nicht als Erfolg dargestellt. Die öffentliche Demo enthält ausschließlich synthetische Beispieldaten.</p></div></section>
    <section className="mt-8 border-t pt-8" aria-labelledby="review-documentation-title"><h2 id="review-documentation-title" className="text-xl">Dokumentation und Freigabe</h2><p className="mt-3 max-w-4xl text-sm leading-relaxed text-muted-foreground">Vor dem Status „Fertig“ sollten der geprüfte Raumstand, die gewählte Variante und die verwendeten Herstellerdaten eindeutig zugeordnet sein. Abweichungen vom Modell gehören in die Projektakte, insbesondere geänderte Montagehöhen, zusätzliche Sitzplätze oder andere Gerätepositionen. Bericht und Stückliste werden mit dem gespeicherten Stand verglichen, bevor sie weitergegeben werden. Offene Positionen bleiben ausdrücklich offen und dürfen nicht als kostenfreie Bestandteile interpretiert werden. Eine kaufmännische Freigabe erfolgt getrennt von der technischen Prüfung. Erst wenn beide Entscheidungen dokumentiert sind, kann der Planungsstand als bearbeitet abgeschlossen werden. Importierte Hintergrunddateien bleiben lokal und sind im gespeicherten Bericht nicht enthalten. Maßstäblicher Grundriss und räumliche Ansicht zeigen ausschließlich das parametrische Modell. Für die Fachprüfung müssen deshalb die ursprünglichen Planunterlagen gesondert berücksichtigt werden.</p></section>
  </div></Layout>;
}
