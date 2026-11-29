# Zweite Korrekturrunde – SLT TG, 29.11.2026

## Grenzen und aktueller Stand

Nur Quellcode geändert; keine Datenbankabfragen, Lebenslaufzugriffe, echten Uploads, E-Mails, Funktionsdeployments, Veröffentlichung oder DNS-Änderungen. Die Live-Entfernung der CV-SELECT-Policy wurde vom Projektkoordinator bestätigt, hier nicht erneut geprüft.

### A. Policy-Verlauf und spätere Härtung

Die Plattform verweigert Schreibzugriffe auf `supabase/migrations`, auch für neue, ausdrücklich nicht auszuführende Dateien. Die vorgeschriebene Migrationsfunktion würde SQL unmittelbar live ausführen; das ist in dieser Runde untersagt und wurde nicht versucht. Deshalb ist die identische Anweisung **nur als nicht ausgeführter SQL-Entwurf** in `docs/pending-migrations/20261129113800_remove_legacy_cv_read_policy.sql` gesichert:

```sql
DROP POLICY IF EXISTS "Allow reading CVs" ON storage.objects;
```

Der historische Stand `supabase/migrations/20260308165748_ad2da262-703f-4524-a9e0-8a6ac50b3a1a.sql` bleibt unverändert. **Einschränkung:** Der Entwurf ist noch keine registrierte Folgemigration; er muss bei späterer autorisierter Migrationspflege unverändert übernommen werden. Es wurde keine Umgehung des Verzeichnisschutzes versucht. INSERT-/Upload-Code und Service-Role-Zuständigkeit unverändert.

Lesender Quellcodebefund (kein Nachweis fortbestehender Live-SELECT-Freigabe):

- `supabase/functions/send-contact-email/index.ts:89–97`: nur einfache Name-/E-Mail-Prüfung; `:112–129` lädt einen vom Aufrufer gelieferten `cvFilePath` privilegiert, vor der Typverzweigung. Keine Bindung an den bereits gespeicherten Bewerbungsdatensatz oder verifizierten Absender. UUID-Schlüssel reduzieren Erratbarkeit, ersetzen keine Autorisierung.
- Die internen Empfänger sind fest (`:148`, `:218`, `:300`); Bestätigungen haben keine Anhänge (`:366–371`). Deshalb keine belegte Behauptung, dass ein CV direkt an eine beliebige fremde Adresse geschickt wird. Die ungebundene privilegierte Referenz bleibt dennoch ein Risiko.
- `:90` protokolliert Name/E-Mail vor Validierung; `:364` Empfängeradresse; `:358`, `:372` Providerantworten; Fehlerlogs `:125–128`, `:383`. Keine Live-Logs gelesen, Speicherung/Retention unbekannt. Kontakt-Frontend protokolliert in dieser Runde keine vollständigen Versandfehler mehr.
- `src/components/karriere/JobApplicationForm.tsx:70–94` speichert Upload und Bewerbung vor Benachrichtigung; `:96–124` ignoriert zurückgegebenen Benachrichtigungsfehler und zeigt Erfolg. Reines Wiederholen der gesamten Bewerbung kann deshalb Duplikate erzeugen. Kein Umbau oder realer Datensatz in dieser Runde.
- Funktion `:347–360` prüft interne Versandannahme; Bestätigung `:365–375` prüft den zurückgegebenen Fehlerwert nicht und `:378` meldet trotzdem Gesamterfolg. Annahme ist nicht gleich tatsächliche Posteingangszustellung.

**Spätere, gesondert autorisierte Härtung:** CV-Download nur für Bewerbungsbenachrichtigung, Pfad anhand eines gespeicherten Datensatzes binden und privilegierte Verarbeitung auf diesen geprüften Datensatz begrenzen; keine frei gelieferte Dateireferenz akzeptieren. Payload-/Typ-/Dateigrößenvalidierung serverseitig ergänzen, personenbezogene Logs entfernen/redigieren, Benachrichtigung separat und idempotent wiederholbar behandeln; gespeicherte Bewerbung von Benachrichtigungsstatus unterscheiden. Das braucht abgestimmte Function-Deployments und gegebenenfalls gesonderte Datenbankpflege – **nur Frontendcode oder die entfernte SELECT-Policy ersetzen diese Härtung nicht**. Keine neue Backendarchitektur implementiert.

### B. Regionale Navigation

- `src/data/regionalNavigation.ts`: fünf vorhandene Fachhubs aus bestehendem Leistungs-/Routenkatalog: Lösungen → Medientechnik; Konferenzraum-Ausstattung → Konferenztechnik einschließlich NRW; Videokonferenzanlage → Videokonferenz; Digital Signage → Digital Signage; IT-Infrastruktur & Netzwerk → IT-Netzwerk.
- `src/components/RegionalNavigation.tsx`/`src/components/layout/Layout.tsx`: jeweils ein schlichter beschrifteter Linkabschnitt innerhalb von `main`, nur auf passenden Hubs und Regionalrouten; kein Footer-Massenblock.
- Jede Stadtseite verlinkt die anderen vier vorhandenen Leistungen derselben Stadt. NRW verlinkt Konferenztechnik-Städte. Selbstlinks/duplizierte Ziele ausgeschlossen; Breadcrumbs der Regionalseiten zeigen auf den passenden zentralen Hub statt auf die teilweise eigene Krefeld-Seite.
- `src/test/regional-navigation.test.ts`: genau 36 vorhandene Regionalziele, vollständige Hub-Abdeckung, gültige bestehende Pfade und vier gleiche-Stadt-Links geprüft.
- Redaktionelle JSONs, Supplements, URLs, Metadatenkatalog, Canonicals und Sitemap unverändert. Keine Ranking-/Indexierungszusage; Search Console nicht abgefragt.

### C. Lokale Schrift

`@fontsource-variable/montserrat` Version 5.3.0, Metadaten v31, Quelle google/fonts / Montserrat Project Authors, SIL OFL 1.1. Zwei lokale WOFF2-Dateien (Latin normal/kursiv, variable Gewichte 100–900) über `src/index.css` gebündelt; bisheriger Familienname Montserrat bleibt erhalten. Lizenz unverändert unter `public/licenses/Montserrat-OFL.txt`, im statischen Export automatisch enthalten. `index.html` lädt keine Google-Font-Stylesheets oder Preconnects mehr.

Die Datenschutzerklärung enthielt neben der Überschrift „lokales Hosting“ tatsächlich noch den gegenteiligen CDN-Satz (`src/pages/Datenschutz.tsx:374–379`). Nur dieser belegbar widersprüchliche Tatsachensatz wurde an die nun lokale Auslieferung angepasst; Rechtsgrundlagen nicht neu bewertet oder umgeschrieben.

### D. Anhänge und Kontaktantwort

- `src/pages/Projektanfrage.tsx`: bereits seit Runde 1 kein stilles Weiterlaufen bei Lesefehler. Jetzt zusätzlich Fehler-/Abbruch-/ungültiges Ergebnis-/synchronen FileReader-Fehler behandeln; konkrete Anhangfehlermeldung, vollständigen Versand verhindern, Dateien/Eingaben behalten. Alle Anhänge werden gelesen, bevor der Versandaufruf erfolgt.
- `src/pages/Kontakt.tsx`: nur explizites `{success:true}` gilt zusätzlich zum fehlerfreien Transport als Erfolg. HTTP 200 mit `success:false`/fehlender positiver Annahme behält Werte und meldet Fehler. Bestehender Versandvertrag bleibt gleich.
- Bewerbungszustellung nur auditiert, nicht verändert; Datensatz kann bei Mailfehler schon gespeichert sein.
- Kontakt hat keine Dateianhänge; Projektanfrage akzeptiert derzeit `50 * 1024 * 1024` Bytes je Datei und mehrere Dateien ohne Summengrenze. Funktion reicht Base64-Anhänge weitgehend ungeprüft weiter (`:132–139`). Bewerbung hat clientseitig 10 MiB PDF/Word; keine Live-Bucketlimits geprüft.

**Belegte Grenze:** Resend dokumentiert **40 MB für die gesamte E-Mail einschließlich Anhängen nach Base64-Kodierung**, nicht 40 MB pro Datei:

- https://resend.com/docs/dashboard/emails/attachments
- https://resend.com/docs/api-reference/emails/send-email

Eine derzeit akzeptierte 50-MiB-Datei benötigt rechnerisch 69.905.068 Base64-Zeichen (etwa 66,67 MiB), vor JSON-/Mail-Overhead. Bereits eine solche Datei überschreitet die dokumentierte Mailgrenze; mehrere kleinere Dateien können ebenfalls zu groß sein. Eine separate numerische HTTP-Body-/Gateway-Grenze wurde durch die geprüften öffentlichen Quellen nicht belegt und wird nicht erfunden.

**Folgerunde:** ein konservatives gemeinsames Gesamtbudget für Anhänge mit Reserve für Mailinhalt/Overhead und tatsächliche Transportgrenzen abstimmen, client- und serverseitig identisch prüfen und den 50-MB-Hinweis entsprechend korrigieren. Bis dahin keine zuverlässige Zustellung großer Anhänge versprechen. In dieser Runde kein neues unbestätigtes Zahlenlimit festgeschrieben.

## Tests und Reproduktion

- Vollständiges Vitest: **22 Dateien / 120 Tests bestanden**; umfasst vier neue Navigation-/SQL-Entwurfsprüfungen, fünf FileReader-Fehlerfälle (zweiter Anhang nach bereits erfolgreichem ersten) und explizite Kontaktannahme. Backend/Dateilesen ausschließlich simuliert.
- `scripts/second-round.test.mjs`: **2 Chromium-Tests bestanden**, 42 echte Vorschau-Snapshots für Homepage, fünf Hubs und 36 Regionalrouten; **36/36 ab Startseite im statischen main-Linkgraphen erreichbar, 0,00 % JS/no-JS-Textabweichung**, vorhandene www-Canonicals identisch. Laufzeit 4m19s. Lokale normale/kursive Schrift und zwei abgefangene Kontaktantworten bestanden, keine Google-Font-Anfragen. Zusätzliche Wiederholung der sichtbaren Kursiv-/Mobil-/Kontaktprüfung bestanden.
- Mobile Screenshots geprüft: sichtbare H1/CTAs/Foto/Zähler ohne horizontalen Überlauf bei 390×844, vier beschriftete regionale Links und echte Kursivdarstellung auf der vorhandenen AGB-Seite; keine erfassten Browserfehler.
- `bunx vitest run --maxWorkers=2`
- `node --test scripts/second-round.test.mjs` (lokales localhost:8080, passende Chromium-Version/Systembibliotheken notwendig).
- Pfadnachweis: `rg -c '^# \[regional-reachable\]' /tmp/slt-second-round-tests.log` ergibt **36**; strukturierter Linkgraph unter `/tmp/browser/slt-second-round/regional-linkgraph.json` (temporäres Prüfmaterial). Alle 36 Pfadketten dauerhaft unter `docs/regional-reachability.tsv`; `rg -c '^/' docs/regional-reachability.tsv` ergibt **36**.
- Echte Chromium-Vorschau-Prerenderprüfung ist kein Produktionsbuild. Produktions-Vite-Build/Postbuild nicht manuell ausgeführt; kein dist-Upload, Deployment oder Serverprofis-Nachweis. Bestehende Produktions-Gates unverändert.
- Vorschau: https://id-preview--c3003494-fd4e-47f4-a518-7393a6adc600.lovable.app