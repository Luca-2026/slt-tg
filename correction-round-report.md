# SLT TG – erste Korrekturrunde, 29.11.2026

## Umfang und Grenzen

Nur das bestehende Projekt wurde geändert. Keine Veröffentlichung, kein FTP-Upload, keine Domain-/DNS-Änderung, keine Backend- oder Schema-Migration. Alle Versandantworten wurden lokal simuliert beziehungsweise im Chromium-Browser abgefangen; keine echten E-Mails, Uploads oder Produktivdatensätze.

## Korrekturen

- `src/pages/Projektanfrage.tsx`: Ein echtes Formular verbindet Weiter-Klick und Enter mit derselben Validierung. Schritt 1 verlangt Firma, Ansprechpartner und gültige E-Mail (Leerzeichen allein zählen nicht); Schritt 2 einen gültigen Raumtyp; vor Versand werden alle Pflichtfelder und die Datenschutz-Zustimmung nochmals geprüft. Optionale Anforderungen/Unterlagen bleiben überspringbar. Fehler sind feldbezogen per `aria-invalid`/`aria-describedby` verbunden; das erste ungültige Feld wird fokussiert und mittig gescrollt, damit Header/Schrittleiste es nicht verdecken. Zurücknavigation und fehlgeschlagener Versand erhalten Eingaben. Doppelte Übermittlung wird gesperrt. Dateikonvertierungsfehler führen nicht mehr zu stillschweigend fehlenden Anhängen. Das bestehende Versandformat bleibt erhalten; Kontaktdaten werden getrimmt. Erfolg verlangt ausdrücklich `{ success: true }`. Neuer Zeitrahmen-Platzhalter: „z. B. in den nächsten 3 Monaten“.
- `src/lib/project-request-validation.ts`: gemeinsame Zod-Regeln für Schritt- und Abschlussvalidierung und Prüfung der bestehenden Erfolgsantwort.
- `src/components/home/HeroSection.tsx`: genau eine sichtbare H1 „Medientechnik für Konferenzräume und hybride Zusammenarbeit“, einmaliger statischer untergeordneter Slogan, geschärfter Lead für IT/Einkauf/Projektverantwortliche, CTA „AV-Projekt planen“. Ziele `/projektanfrage`, `/projekte`, `/managed-services` bleiben erhalten; Managed Services auch mobil erreichbar. Bestehende Fotos, Hotspots und responsive Grundstruktur bleiben erhalten.
- `src/components/home/TypewriterText.tsx`: ungenutzte Typing-Komponente mit doppelter Slogan-Ebene entfernt.
- `index.html`: falscher globaler Preload auf `hero-konferenzraum.jpg` entfernt. Tatsächliches Homepage-picture (`.webp`/`-opt.jpg`) behält `fetchPriority="high"` und `loading="eager"`; keine globale Bildpriorisierung auf anderen Routen.
- `src/components/home/ClientLogosSlider.tsx`, `PartnersSection.tsx`: Klonlinks `aria-hidden` und `tabIndex=-1`; 8 Kunden-/15 Partneroriginale unverändert erreichbar. Tastaturfokus stoppt die Animation und erlaubt horizontales Scrollen, Reduced Motion stoppt ebenfalls; normale Laufanimation bleibt erhalten.
- `AGENTS.md`, `roadmap.md`: Architekturregeln und Arbeitsumfang dokumentiert.
- Regressionen: `src/test/project-request-validation.test.ts`, `src/test/project-request.test.tsx`, `src/test/separate-form-findings.test.tsx`, `scripts/correction-round.test.mjs`.

## Beobachtete Tests

- Abschließender Vitest-Lauf: 21 Dateien / 108 Tests bestanden, einschließlich 27 gezielter Projektanfrage-Tests (auch erhaltene Anhänge und Doppelversandschutz) und 3 ausschließlich gemockter Charakterisierungstests für separate Formulare.
- Chromium: 3 neue Tests bestanden. Projektanfrage mit Klick und Enter, Leerzeichen, ungültiger/gültiger E-Mail, fehlendem Raumtyp, Zurücknavigation und optionalen Schritten. Drei Versandantworten abgefangen: HTTP 500, HTTP 200 mit `success:false`, HTTP 200 mit `success:true`; erst die dritte zeigt Erfolg, null echte Versandaufrufe.
- Homepage: 390×844 und 1280×1800, Reduced Motion an/aus; einzelne sichtbare H1, funktionierende Zielnavigation, geladenes Desktop-WebP und keine Laufzeitfehler. Accessibility-Snapshot und Fokusprüfung zeigen genau 8/15 Original-Links, Klone nicht im Accessibility Tree oder Tab-Ablauf; Bewegung nach Fokusende wieder aktiv, außer bei Reduced Motion.
- Echte Chromium-Vorschau-Snapshots für Homepage und Projektanfrage erzeugt; Homepage bei 390px und Desktop mit/ohne JavaScript: 0,00 % sichtbare Textabweichung. www-Canonical unverändert.
- Gesamter bestehender 89-Routen-JS/no-JS-Test mit echten Chromium-Vorschau-Snapshots bestanden (Exit 0, 6m55s): keine Route über dem 2-%-Grenzwert, keine erfassten Laufzeitfehler. Dieser Test ist kein Produktions-Export.
- Mobile Sichtprüfung nach Schließen des Cookie-Hinweises: H1, beide CTAs, Managed-Service-Link, Foto und Endzähler sichtbar; kein horizontaler Überlauf bei 390×844.
- Aktuelle automatische Vorschau-Buildmeldungen: `build OK`. Produktions-Build/Produktions-Postbuild nicht ausgeführt; kein aktueller `dist` vorhanden. Die echten Chromium-Prüfungen verwenden ausdrücklich Vorschau-Snapshots, keinen Produktions-Build. Die bestehenden Produktions-Gates wurden nicht abgeschwächt.

## Separate Befunde – bewusst nicht umgebaut

### Kontakt und Bewerbung / Zustellung

1. `src/pages/Kontakt.tsx:29–51`: nach `functions.invoke` wird nur `error`, nicht `data.success`, geprüft. Eine lokal simulierte HTTP-200-Antwort mit `success:false` führt trotzdem zum Erfolgstoast und leert Eingaben (Charakterisierungstest reproduziert). Der aktuelle Funktionscode liefert Fehler zwar normalerweise als HTTP 400/500; der Befund betrifft fehlende Absicherung gegenüber unbestätigten Antworten.
2. `src/pages/Kontakt.tsx:128–145`: native `required`-Felder Name/Nachricht akzeptieren reine Leerzeichen; `handleSubmit` trimmt oder validiert diese nicht. Gemockter Test bestätigt den Aufruf mit `name: "   "`, `message: "   "`.
3. `src/components/karriere/JobApplicationForm.tsx:96–123`: das von `invoke` zurückgegebene `error` wird nicht ausgewertet; selbst bei Benachrichtigungsfehler wird nach erfolgreicher Speicherung „Bewerbung gesendet“ angezeigt und zurückgesetzt. Lokal mit vollständig gemockter Speicherung/Benachrichtigung reproduziert. Eine gespeicherte Bewerbung ist nicht automatisch eine zugestellte E-Mail.
4. `supabase/functions/send-contact-email/index.ts:365–378`: Fehler der Bestätigungsmail ändern den Gesamterfolg nicht; außerdem wird der zurückgegebene Fehlerwert der Bestätigung nicht geprüft. `{success:true}` bestätigt damit keine tatsächliche Posteingangszustellung beider Nachrichten. Keine Funktion geändert oder produktiv aufgerufen.
5. `src/pages/Projektanfrage.tsx`: Rückrufwunsch wird lokal erfasst, gehört aber weiterhin nicht zum bestehenden Versandkörper. Bewusst keine Vertragsänderung in dieser Runde; für eine gesonderte Runde vormerken.
6. `supabase/functions/send-contact-email/index.ts:90–98`: serverseitig nur einfache Truthiness-Prüfung von Name/E-Mail, keine gleichwertige Schrittvalidierung für Firma/Raumtyp. Direkte manipulierte Backend-Aufrufe sind durch die hier korrigierte Oberfläche nicht ausgeschlossen; Backend bleibt im ausdrücklich begrenzten Umfang unverändert.

Tatsächliche Posteingänge, produktive Zustellbarkeit, Speicherung und aktuell auf Serverprofis ausgelieferter Versionsstand sind nicht verifiziert. Die lokalen Tests sind ausdrücklich kein Deploy-Nachweis.

### Potenzielle Themenüberschneidung

- Homepage `src/components/home/HeroSection.tsx` und `/konferenzraum-ausstattung` (`src/pages/KonferenzraumAusstattung.tsx`) behandeln beide Konferenzräume/AV-Integration. Neue Homepage-H1 positioniert das Gesamtangebot; Fachseite bleibt die vertiefende Konferenzraum-Seite. Kein belegter Ranking-/Kannibalisierungsnachweis aus dieser Runde.
- `src/pages/LocalSEOPage.tsx`, `src/data/regionen/*.json` und der Regional-Loader behandeln dieselben Leistungen mit Stadtbezug (u. a. `/medientechnik/koeln`, `/konferenztechnik/koeln`). Originaltexte und Descriptions sind unverändert; keine regionalen Umschreibungen oder neuen Seiten. Suchintention/Ranking sollten separat mit Search-Console-Daten beurteilt werden.

### Redaktionell zu bestätigende öffentliche Fakten

- Pfeifer & Langen: `src/data/projects.ts:203–252`, `src/pages/Projekte.tsx:99–121`, `src/data/regionen/koeln.json:42–164` nennen Köln, über 20 Räume und 136 Zoll; `/projekte/pfeifer-langen` übernimmt diese Angaben. Die bekannte Elsdorf-/217-Zoll-Angabe kann ein anderes Projekt sein; ohne projektbezogene Belege, Fotos/Abnahme oder Kundenzuordnung keine Korrektur, keine Gleichsetzung. Alle Angaben unverändert.
- Öffnungszeiten `src/data/schemas.ts:25–30`: Mo–Fr 08:00–17:00 sind ausdrücklich vorläufig, noch zu bestätigen.
- `src/data/certifications.ts`: Herstellernamen bestätigt, konkrete Zertifizierungsbezeichnungen/Jahre noch nachzuliefern; Poly/Logitech nur „Erfahrung mit“. Keine zusätzlichen Zertifizierungsversprechen.
- `src/data/locationProfiles.ts`: Google-Profil ausschließlich Krefeld bestätigt; Bonn nicht damit gleichsetzen.
- `src/data/legalIdentity.ts` und `src/pages/Impressum.tsx`: USt-ID ist bestätigt; Aktualität bestehender Register-/Vertretungsangaben braucht gegebenenfalls redaktionelle Bestätigung.
- `src/data/regionen/*.json`: veröffentlichte Anfahrtszeiten (z. B. Bonn–Köln rund 40 Minuten), Verfügbarkeits-/Projektangaben nur anhand ihrer originalen Quellen bestätigen, keine neuen Zusagen ableiten.

## Vorschau und Reproduktion

- Vorschau: https://id-preview--c3003494-fd4e-47f4-a518-7393a6adc600.lovable.app
- `bunx vitest run --maxWorkers=2`
- `node --test scripts/correction-round.test.mjs` (lokales `http://localhost:8080`; benötigt passende Playwright-Chromium-Version und Systembibliotheken)
- `PRERENDER_TEST_SOURCE=http://localhost:8080 node --test scripts/prerender-parity.test.mjs` (ausdrücklich Vorschau-Fixture)
- Für spätere Produktionsfreigabe separat: bestehendes `build` mit verpflichtendem Chromium-Prerender/Postbuild und anschließend `test:prerender` auf frischem `dist`; kein SSR/TanStack- oder Hostingwechsel erforderlich.