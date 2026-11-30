# Roadmap: SEO-Metadaten & Regionalseiten (08.11.2026)

## Externer Raumplaner und Gesamtpaket (30.11.2026)
- [x] Veröffentlichten Raumplaner auf HTTPS, Darstellung und SEO geprüft; externe Grenzen und konkrete Claude-Code-Korrekturen dokumentiert.
- [x] Eigenständigen Raumplaner direkt aus Services, Footer und Konferenzraum-Ausstattung verlinkt; alte Oberfläche durch statischen SEO-Einstieg ersetzt, keine iframe-Dopplung. Desktop/Mobil bis 9 × 7 m / 63 m² auf der echten Subdomain bestätigt.
- [x] 217 Tests, isolierter vollständiger Produktionsexport (90 Seiten / 91 Postbuild-Routen), 87 Sitemap-Seiten über Apache und 698 lokale Dateiverweise bestanden.
- [x] Gesamtwebsite-ZIP mit 248 Website-Dateien / 252 Einträgen, Anleitung und Prüfbericht in Files bereitgestellt; finaler Export und 90-Seiten-Parität mit 0 % Abweichung bestanden. Kein Upload.
- [ ] Externe Raumplaner-SEO-Korrekturen: Canonical, HTTPS-301, Sitemap, Vorschau-Metadaten und statisch sichtbare H1/Inhalte im Claude-Code-Projekt ergänzen; blockiert durch fehlenden Subdomain-Quellcode-/Hostingzugriff, konkrete Hinweise im Paket.

## Yealink-Bilder und Gegenprüfung (30.11.2026)
- [x] Homepage-Hinweis auf derselben linken Achse wie Überschrift und übrige Inhalte; bei 1440/927 Pixeln im Browser bestätigt.
- [x] Vier Nutzerbilder optimiert mit beschreibenden Alt-Texten, Asset-Provenienz und statischen Serverprofis-Kopien eingebunden; MeetingBoard-Abbildungen nicht als Pro-Generation ausgegeben.
- [x] Herstellerseiten und Semrush-DE-SERP-Stichprobe geprüft; optionalen PTZ-Zoom, Mikrofonanzahl, Latenz und pauschale Raum-/Plattformversprechen korrigiert. 32 Tests und Browserabnahme bei 1440/927/390 Pixeln mit vier dekodierten Bildern, Canonical, FAQ und Anfrageweg bestanden; kein Rankingnachweis und keine Veröffentlichung.

## Banner und Yealink-Produkte (30.11.2026)
- [x] Desktop-Banner im Textbereich zentriert; bei 1440 und 927 Pixeln Abstand zum Menü und Mittelachse im Browser geprüft.
- [x] Semrush-DE-Suchdaten und Herstellerquellen recherchiert; dokumentiert in docs/yealink-recherche-2026-11-30.md.
- [x] Bestehende Yealink-Seite um A40, A40/A50-Vergleich und Zubehör-Kompatibilitäten erweitert; RoomPanel-Verwechslung im Ratgeber korrigiert. 30 Tests und Browserprüfung bei 1440/927/390 Pixeln bis Projektanfrage bestanden; keine Veröffentlichung.

## Konferenzräume im Abo (30.11.2026)
- [x] Full-Service-Angebot ab 99 Euro/Monat prominent unter Managed Services und mit Einstieg auf der Startseite ergänzt; 15 Preis-/Leistungs-/CARE-Tests bestanden, Navigation mobil/desktop bis Projektanfrage ohne Versand geprüft.
- [x] Abo-Grafik eingebunden: Techniker-Foto zur Inbetriebnahme als optimierte statische Kopie unter /assets/services, zusätzlich CDN-Provenienz-Zeiger.
- [x] Einstiegspreis als netto zzgl. gesetzlicher Umsatzsteuer gekennzeichnet; Bestätigung des Nutzers übernommen.

## Konferenzraumplaner (29.11.2026)
- [x] Display bei Maßänderung relativ positioniert und in 2D/3D per Maus/Touch verschiebbar; optionale Tischgeräte, Verkabelungsanforderungen, Varianten/PHP-Persistenz/JSON/DXF/PDF/TeX geprüft. 203 Tests und drei PHP-Abnahmen bestanden; vier Desktop/Touch-Durchläufe. Nachweis docs/serverprofis/planner-devices-abnahme.md.
- [x] Aktuelle Abnahme: kompakteres Layout, raumbegrenzte Kamera-/Mikrofonflächen, Front-Zeilen-/Wandlautsprecher und Firmenlogo auf dem Display; 193 Tests, PHP JSON/SQLite/Negativabnahme, Desktop/Touch bis JSON/DXF/PDF und echte anonyme KI mit Frontauswahl bestanden. Nachweis docs/serverprofis/planner-layout-coverage-abnahme.md.
- [x] Freie Planung ohne Kontakt, Export-Kontaktdialog, anonyme echte KI und volle dynamische Wände umgesetzt; 186 Tests, zwei Cloud-Sicherheitstests und drei PHP-Abnahmen bestanden. Desktop-/Touch-Vorschau sowie echter lokaler PHP-Export mit Speicherfehler geprüft. Hosting-Freigabe weiterhin separat offen.
- [x] Vorschau ohne PHP testbar: ausdrückliche lokale Testplanung nach vollständigem Kontakt, echte Browserspeicherung ohne Kontaktdaten/Grundrissbilder und lokale JSON/DXF/Druckausgabe. 18 gezielte Tests und Chromium auf 927×841 bestanden; kein Server-Save/Versand, KI/PHP-PDF/LaTeX nicht simuliert.
- [x] Dateieinstieg: Vektor-/Raster-PDF und echte binäre DWG lokal bzw. isoliert selbsthostbar dekodieren; Seiten, mehrere Räume, L-Konturen, Maßstab, korrigierbare Vorschau und editierbare Höhe.
- [x] Polygongeometrie konsistent in AV-Szene, 2D, Serverprofis-Persistenz, Varianten, Berichten und DXF verwenden; Kontaktbarriere und vorhandene Kamera-/Advisor-Funktionen erhalten.
- [x] Echte binäre DWG-/Vektor-/Scan-PDF-Fixtures, Desktop-/Touch-Import bis PHP-Persistenz/Varianten/vier Exporte; 178 Vitest-Tests, vier PHP-Abnahmen und echtes dreiseitiges LaTeX-PDF bestanden. Nachweis docs/serverprofis/room-import-abnahme.md.
- [x] Importstand: vollständiger Release-/Prerender-/Postbuild-Nachweis wartet auf erlaubten CI-Produktionslauf; manuelle Builds hier untersagt, Paritätstest ohne dist Exit 1. — Eingestellt: eigenständiger Claude-Code-Planer auf eigener Subdomain ersetzt diesen früheren Implementierungsauftrag.
- [x] DWG-Hostingabnahme: Betreiber muss privaten isolierten LibreDWG-Wrapper installieren und Namespace-/Tarifunterstützung prüfen; lokale Sandbox hier nicht ausführbar, kein Hostingzugang. Nur AC1015 binär end-to-end geprüft. — Eingestellt: eigenständiger Claude-Code-Planer auf eigener Subdomain ersetzt diesen früheren Implementierungsauftrag.
- [x] Kamera unter Display ohne Überlagerung positioniert; Geräte-/Teilnehmeransicht per Maus und Touch steuerbar, ohne Nachlauf und mit stabiler Größe. 32 gezielte Tests und vier Chromium-Maus/Touch-Prüfungen bestanden; Zurücksetzen erhält gewählte Perspektive. Keine Veröffentlichung.
- [x] Serverprofis-Quellintegration vervollständigt: private JSON-Konfiguration, vorhandener gemeinsamer KI-Schlüssel unverändert, echte Speicherbereitschaftsprüfung und besitzgeprüfte PHP-Exporte für JSON/DXF/TeX/PDF. 167 Vitest-Tests und drei PHP-Abnahmen bestanden; echte lokale Browser-Kontaktanlage, Speicherung und vier Downloads bestätigt. Anleitung public/api/README.md, Nachweis docs/serverprofis/integration-abnahme.md.
- [x] Serverprofis-Konfiguration und Freigabetest vor Ort: Betreiber hinterlegt privaten Speicherpfad, vorhandenen gemeinsamen Schlüssel und Cloud-Funktionsadresse selbst; Hostingzugang liegt hier nicht vor. Kein Upload und keine Veröffentlichung ausgeführt. — Eingestellt: eigenständiger Claude-Code-Planer auf eigener Subdomain ersetzt diesen früheren Implementierungsauftrag.
- [x] Design nach NiQUiS-Referenz als ruhige SLT-Arbeitsoberfläche straffen; Gerätekamera ohne Eigenverdeckung und mit konsistentem Sichtmodell prüfen. — Eingestellt: eigenständiger Claude-Code-Planer auf eigener Subdomain ersetzt diesen früheren Implementierungsauftrag.
- [x] Stuhlausrichtung in 3D und 2D korrigiert; CI-Blau #00507D im Browser bestätigt.
- [x] Katalogbasierte Vorauswahl und echte GPT-6.1-Terra-Empfehlung über Lovable Cloud ergänzt; Kontaktbarriere, gespeicherter Modellstand und explizite Geräteübernahme getestet, private Hintergrunddateien bleiben lokal.
- [x] 159 Vitest-Tests, Cloud-Sicherheitstest, PHP JSON/SQLite sowie Desktop-/Mobil-E2E bestanden; echter Cloud-KI-Lauf mit synthetischem Modell bestätigt. Nachweis docs/room-planner-ai-abnahme.md.
- [x] Serverprofis-KI-Verbindung produktiv aktivieren: Betreiber muss gemeinsamen Schlüssel und Cloud-Funktionsadresse setzen; PHP-cURL/TLS/HTTPS/Laufzeit prüfen. Kein Serverprofis-Upload in diesem Auftrag. — Eingestellt: eigenständiger Claude-Code-Planer auf eigener Subdomain ersetzt diesen früheren Implementierungsauftrag.
- [x] Abschlussprüfung auf 8b8febe: ursprünglicher Release Exit 1 (Prüfliste 289 Wörter), gezielt korrigierter vollständiger Release Exit 0; 91 Prerender-Seiten, 92 Postbuild-Routen, 87 Sitemap-URLs. Echter LaTeX-Test Exit 0 mit dreiseitigem Beispiel-PDF; Tabellenabschluss und Projektionsbreite korrigiert. Bericht docs/release-latex-abnahme-2026-11-29.md; keine Veröffentlichung.
- [x] Zusätzliche Abnahme: nativen Druck ohne bestätigte Kontaktanlage vollständig ohne SLT-Bericht sperren; Chromium geprüft.
- [x] Zusätzliche Abnahme: maßstäblichen 2D-Grundriss und räumliche Ansicht aus demselben gespeicherten Modell in LaTeX und PHP-PDF ausgeben; echte PDFs geprüft, private Grundrissdatei nicht übertragen.
- [x] Zusätzliche Abnahme: Kundenoberfläche zuerst auf nutzbare Raumansicht und kurze Projektinhalte ausrichten; technische Hosting-Erklärungen nur in Betriebsdoku (Stand 8b8febe).
- [x] Zusätzliche Abnahme: Beispiel-PDF, Browserdruck und Release-/Postbuild-Ergebnis abschließen; Abschlussnachweis docs/release-latex-abnahme-2026-11-29.md.
- [x] Bestand, Herstellerdaten und Serverprofis-Integrationspunkte geprüft; keinen vorhandenen Planer überschrieben.
- [x] Öffentliche schreibgeschützte Demo, 3D-/2D-Planung, bestätigte Maus-/Touch-Verschiebung, parametrische Bestuhlung, getrennte Sitzplatzbewertung und Varianten umgesetzt.
- [x] Lokale PDF-/Bildkalibrierung, echtes DXF, ausdrücklich offene DWG-Fachprüfung, Druckbericht und LaTeX-/PHP-PDF-Optionen umgesetzt und im Browser geprüft.
- [x] Kontaktbarriere mit vollständiger Kontaktangabe, POST ohne PII in URLs, selbsthostbarer PHP-Persistenz und geschützter SLT-Prüfliste umgesetzt; Kontakt-/Transferfehler und Wiederholung geprüft.
- [x] SEO, Navigation, Konferenzraum-Leistungsseite, Sitemap und Serverprofis-Export integriert.
- [x] API beide Speicherarten und Desktop-/Mobil-E2E erneut bestanden; isolierter Release-Build/Postbuild Exit 0 und Abschlussbericht mit tatsächlichen Zahlen vervollständigt.

## Drei ausgewählte Sicherheitsbefunde (29.11.2026)
- [x] Schutz gegen bekannt kompromittierte Passwörter in Lovable Cloud aktiviert; Werkzeug bestätigte erfolgreiche Konfiguration, ausgewählten Befund als behoben markiert.
- [ ] Unbeschränkte direkte Bewerbungs-Inserts absichern: bestehendes öffentliches Formular schreibt ohne Anmeldung direkt; Umstellung auf geprüfte serverseitige Annahme wartet auf ausdrückliche Freigabe einschließlich erforderlicher Funktionsbereitstellung, damit Bewerbungen nicht gesperrt werden.
- [ ] Nicht nutzergebundene direkte CV-Uploads absichern: bestehende anonyme Uploads sind Teil desselben Ablaufs; Umstellung gemeinsam mit Bewerbungsannahme wartet auf dieselbe Freigabe. Keine Dateien geöffnet, keine Uploads/Versandtests, keine weiteren Befunde geändert oder ignoriert.

## Abschließende Gegenprüfung (29.11.2026)
- [x] Eindeutige Radiogruppen, unabhängige Auswahl per Label/Tastatur und Fehlerfokus geprüft.
- [x] Rückrufwunsch im bestehenden Freitextvertrag erhalten, Telefon bedingt verpflichtend; Kontakt-Leerzeichen und Annahme mit Mocks geprüft.
- [x] Reduced-Motion-Laufbänder horizontal per Maus/Touch ohne Fokus erreichbar, Klone verborgen; Home-H1 mit Katalog abgeglichen.
- [x] Bun frozen und npm ci isoliert geprüft; npm-Lockfile korrigiert; 132 Vitest-Tests im Projekt und isolierter npm-Kopie sowie 6 Chromium-Tests bestanden. Produktionsvorbedingungen mit Exit 1 wegen fehlendem dist geprüft; Bericht docs/final-countercheck.md, kein Rollout.
- [x] Vollständiger Produktions-Vite-/Prerender-/Postbuild-Lauf am 29.11. in isolierter Quellkopie abschließend bestanden: Exit 0, 91 vorgerenderte Seiten und 92 Postbuild-Routen; kein Upload.

## Abschließendes Formularlimit (29.11.2026)
- [x] Ausschließlich Google-Fonts-Abschnitt sachlich präzisiert, übriger Datenschutz und Prerender-Gates erhalten.
- [x] Gemeinsames Formularlimit 25.000.000 Bytes beim Hinzufügen und vor Versand geprüft; Auswahl/Eingaben erhalten, Ausschluss klar gemeldet.
- [x] 125 Tests bestanden; zwei echte Vorschau-Snapshots mit Postbuild-Regeln und JS/no-JS-Abgleich geprüft; mobile Chromium-Interaktion ausschließlich mit Mock-Transport. Bericht: docs/final-form-limit-round.md. Kein Produktionsbuild oder Rollout.

## Zweite Korrekturrunde (29.11.2026, nur Quellcode)
- [x] Bereits entfernte CV-Lesepolicy exakt als nicht ausgeführten SQL-Entwurf in docs/pending-migrations sichern; historische Migration, Upload/Insert und Service-Role-Code unverändert; Datenschutz-/Zustellaudit dokumentiert.
- [x] SQL-Entwurf mit befristeter Einzelfreigabe vom 29.11. registriert: drizzle/migrations/0000_remove_legacy_cv_read_policy.sql, Kennung 0000_remove_legacy_cv_read_policy; ausschließlich DROP POLICY IF EXISTS ausgeführt, Historienprüfung ohne Befund, Policy vorher/nachher abwesend. Entwurf bleibt als Nachweis erhalten; Bericht docs/cv-policy-migration-registration.md.
- [x] Katalogbasierte Navigation für alle 36 Regionalrouten; Chromium-Snapshot-Linkgraph ab Startseite 36/36 erreichbar, keine neuen/selbstbezogenen Ziele; Redaktion/Sitemap unverändert. Pfadketten in docs/regional-reachability.tsv.
- [x] Montserrat normal/kursiv lokal mit OFL-Lizenz bereitgestellt; null Google-Font-Anfragen, mobile Darstellung/Kursiv in Chromium geprüft; widersprüchlichen CDN-Tatsachensatz an lokale Auslieferung angepasst.
- [x] Kontakt nur bei success:true erfolgreich; fünf Dateilesefehlerfälle ohne Teilversand mit erhaltenen Dateien/Werten geprüft; dokumentierte 40-MB-Mailgrenze und Folgeempfehlung ohne neues Zahlenlimit.
- [x] 120 Tests, 2 Chromium-Tests und 42 echte Vorschau-Snapshots mit 0 % JS/no-JS-Abweichung bestanden; Einschränkungen in docs/second-correction-round.md dokumentiert; kein Produktionsbuild, Live-Zugriff oder Rollout.

## Erste Korrekturrunde (29.11.2026, nur Lovable)
- [x] Projektanfrage: schrittweise und abschließende Validierung, zugängliche Fehler, erhaltene Anhänge, Doppelversandschutz und ausschließlich abgefangene Versandtests; 27 gezielte Tests bestanden.
- [x] Homepage: sichtbare einzelne H1, statischer untergeordneter Slogan, falscher globaler Preload entfernt; Desktop/390px/Reduced Motion/JS-Parität geprüft.
- [x] Kunden-/Partnerlaufbänder: Klone aus Tastatur und Accessibility Tree genommen, 8/15 Originale und Animation mit Fokus-/Reduced-Motion-Stopp geprüft.
- [x] Separate belegte Befunde in correction-round-report.md dokumentiert; 108 Tests und 3 Chromium-Regressionen bestanden, alle 89 Vorschau-Snapshots innerhalb 2 % JS/no-JS-Textabweichung; Vorschau geprüft. Kein Produktionsbuild/Deploy-Nachweis in dieser Runde.
- Keine Veröffentlichung, DNS-/Domainänderungen, Migrationen, echten E-Mails oder Produktivdatensätze in dieser Runde.

## Post-Build & Serverprofis-Upload
- [x] Geführte Fertigstellung planen: jeweils ein Arbeitspaket, konkrete Entwürfe und nur dazu nötige Rückfragen; keine Sammelfreigabe für unveränderliche Regionaltexte.
- [x] Paket 1: /kontakt auf 353 und /projektanfrage auf 345 sichtbare Wörter erweitert; Vorschau-Snapshots mit/ohne JavaScript identisch, H1/Canonical/Hero geprüft, Desktop und 393px mobil geprüft, Anfrage-Navigation mit Eingaben ohne Versand getestet.
- [x] Paket 1: „innerhalb von 24 Stunden“-Rückmeldezusage am 08.11. ausdrücklich bestätigt; vollständiger Produktions-/Versandtest erst in der Abschlussprüfung.
- [x] Paket 2: Ratgeber 318 Wörter, Huddly-News 367, Technik/Chaos 301, Audio 312; praktische Fachabsätze ergänzt, absolute Huddly-Abdeckungsbehauptung eingegrenzt, Vorschau-Snapshots mit/ohne JavaScript identisch und Desktop/Mobil geprüft.
- [x] Paket 3: Crestron 358, Sennheiser 315, Shure 344, Barco 355, Cisco 377 Wörter; projektbezogene Ergänzungen ohne neue Zertifizierungen, Herstellerquellen gegengeprüft, FAQ/Canonical/H1 und Vorschau-Snapshot-Parität geprüft.
- [x] Paket 4: Bewerbungsablauf „sichten und zurückmelden“ bestätigt; Karriere 324, Büromanagement 336, Veranstaltungstechnik 316, Medientechniker 324 Wörter; Vorschau-Snapshots JS/no-JS identisch, Desktop/Mobil geprüft. Alte 2026-Beispielangabe im Ausbildungsformular an den zentralen Ausbildungsbeginn gekoppelt.
- [x] Paket 5: separate Zusätze ausdrücklich freigegeben und auf allen 24 betroffenen Seiten ergänzt; Original-JSON/Descriptions unverändert. Alle Seiten mit/ohne JS sowie Desktop/Mobil geprüft, mindestens 321 Wörter; 20-%-Regeltests bestanden.
- [x] Paket 6 NRW: auf 324 sichtbare Wörter erweitert; unbelegte pauschale 90-Minuten-Zusage und pauschale Rollout-/Branchenversprechen entfernt, FAQ-Daten bleiben gemeinsam. Desktop/Mobil und Vorschau-Snapshot-Parität geprüft.
- [x] Impressum: gelieferte USt-ID DE340481717 aufgenommen, DDG-Verweis und EU-OS-Einstellung aktualisiert, vorhandene Standort-/Kontaktangaben ergänzt; 336 sichtbare Wörter, Desktop/Mobil und statische Textparität geprüft. Bestehende Register-/Vertretungsangaben unverändert, keine neue Bestätigung behauptet.
- [x] Verbindlichen Post-Build-Check für H1, 300 sichtbare Wörter, Hero, FAQ-Schema und www-Canonical ergänzen; 70 Tests bestanden.
- [x] Sitemap auf 86 indexierbare Routen aktualisiert; .htaccess mit Apache getestet; robots.txt geprüft, llms.txt ergänzt. 89 gespeicherte Vorschau-Snapshots plus 404 ohne JavaScript geprüft.
- [x] Entscheidung 08.11.: 300 Wörter für Inhaltsseiten beibehalten; 404 separat mit HTTP 404 und noindex prüfen, ohne Wortzahl-/Canonical-Pflicht.
- [x] Inhaltsarbeit anhand des Prüfberichts gebündelt: 24 finale Stadttexte benötigen jeweils 6–53 zusätzliche Wörter; 17 weitere Seiten umfassen Kontakt/Anfrage (2), Karriere (4), Ratgeberübersicht (1), News (3), Partner (5), NRW (1), Impressum (1).
- [x] Inhaltserweiterung: alle 89 Vorschaurouten bestehen die 300-Wörter-/H1-/Hero-/FAQ-/Canonical-Prüfung; JS/no-JS-Textvergleich identisch; 73 Tests bestanden.
- [x] Produktions-Upload-Paket 08.11.: Chromium 1194 installiert, `npm run build` mit Pre-Rendering (89 statische Seiten) und Postbuild (90 Routen bestanden) erfolgreich; Paritätstest JS/no-JS bestanden, 73 Tests grün. dist in drei verifizierte ZIP-Teile gepackt (SLT-Upload-2026-11-08-Teil1/2/3 in /mnt/documents), Entpacken identisch mit dist geprüft.
- [x] Erneute Vorschau-Prüfung aller 89 Inhaltsrouten: einzig /impressum unter 300 Wörtern; diese Vorschauprüfung ist kein Produktionsbuild oder Upload-Grünlicht.

## JSON-LD (08.11.2026)
- [x] Wiederverwendbare Ausgabe für globale Organisation, Standorte und route-spezifische Schemas ohne Duplikate.
- [x] FAQ-Daten gemeinsam nutzen; Artikel, Referenzen und Unterseiten-Breadcrumbs prüfen.
- [x] 64 Tests bestanden; 89 Browserseiten und 89 Vorschau-Snapshots geprüft (0 % Textabweichung); beide JSON-LD-Beispiele bereitgestellt. Kein Produktionsbuild oder Upload.

## Neue Regionalredaktion (hochgeladene finale JSON-Dateien)
- [x] Sieben Dateien unverändert übernehmen und 35 redaktionelle Seiten rendern.
- [x] Satz-/Komma-Metadaten, Standort-/Service-/FAQ-/Breadcrumb-Schemas aktualisieren.
- [x] Export bei fehlenden Inhalten, unfreigegebenen Referenzen oder mehr als 20 % identischen Sätzen blockieren.
- [x] 35 Vorschau-Snapshots ohne JavaScript geprüft, identischer sichtbarer Text; FAQ, Referenzlink und mobile Seite geprüft; Bericht je Route erstellt.
- [x] Alle 35 gelieferten Descriptions aus leistungen.<key>.description wortgetreu verwenden; fehlende oder ungültige Felder blockieren den Build, keine Ableitung mehr.

## A. Metadaten
- [x] A1 Routentabelle um Spalte "robots" (index/noindex) für alle 89 Routen ergänzt → /mnt/documents/SEO-Routentabelle-2026-11-08.md + .csv
- [x] A2 Titles max. 60 Zeichen, Suffix " | SLT Technology Group" / " | SLT TG"; kein "| SLT AV" mehr; Regionalseiten "<Leistung> <Stadt> | SLT Technology Group" (Test: seo-title-description.test.ts)
- [x] A3 Descriptions 120–155 Zeichen, keine abgeschnittenen Wörter, kein "!" (Test prüft alle 89 Routen)
- [x] A4 E.ON/Henkel/Japan-Zentralen/Bundesministerien entfernt (alte Overrides gelöscht); "zertifiziert für Microsoft Teams, Zoom und Webex" ersetzt; src/data/certifications.ts mit 12 bestätigten Herstellern auf /technologien, Partnerseiten, Startseite; Poly/Logitech = "Erfahrung mit"; Cisco neutral "Hersteller-Partner"
- [x] A5 "Luca Sandhoff": keine Fundstelle in src/, public/, index.html, scripts (Impressum nennt nur Benedikt Nöchel als Geschäftsführer)
- [x] A6 Ausbildungsseiten: Start 01.08.2027, 2027 in Title/Description, dateModified 2026-11-08, validThrough 2027-07-31, Sitemap-lastmod via route.lastmod
- [x] A7 /service-wartung: 301 in .htaccess + Navigate in App.tsx; alle 17 internen Links auf /managed-services umgestellt

## B. Regionalseiten (35 Routen, alle index)
- [x] B8 Datengetriebenes Template: src/data/regionen/<stadt>.json + Loader (freigabe-Filter, Leistungs-Matching, Platzhalter-Erkennung); LocalBusiness je zuständigem Standort, FAQPage aus faq[]; 30-%-Test (5-Gramm-Containment) in regionen.test.ts
- [x] B9 JSON für koeln, duesseldorf, bonn, krefeld, essen, duisburg, moenchengladbach exakt mit Vorgabe befüllt
- [x] B10 Eigene Einleitung pro Stadt (max. 3 Sätze, nur Stadtfelder, keine identischen Sätze)
- [x] B11 Offene Felder: gbpUrl (7 Städte) + Bonner Reaktionszeit – nicht gerendert, im Report gelistet; Routentabelle vollständig ausgegeben

## Offen (Kunde liefert nach)
- GBP Krefeld (Platzhalter in Krefeld, Essen, Duisburg, Mönchengladbach), Zertifizierungs-Bezeichnungen + Jahre, Poly/Logitech-Bestätigung

## Teamname und Bewerbungsupload (08.11.2026)
- [x] Maibrit Breuer in Maibrit Sandhoff geändert; bestehende E-Mail unverändert, Vorschau geprüft.
- [x] Lebenslauf-Upload mit UUID/MIME-Endung unabhängig von Umlauten und Sonderzeichen; 5 Tests bestanden. Alle drei Bewerbungsformulare in der Vorschau mit Jörg/Müller und Umlaut-PDF geprüft: Upload 200, Speicherung 201, E-Mail-Annahme 200, Bestätigung sichtbar. Kein neuer Produktionsexport/FTP-Upload; tatsächlicher Posteingang nicht geprüft.
- [x] Neues einzelnes Upload-ZIP v2: separate Produktionskopie gebaut, 89 Seiten vorgerendert, 90 Exportseiten bestanden, 0 % JS/no-JS-Abweichung, 78 Tests bestanden. 238 ZIP-Einträge bytegleich zur finalen Uploadfassung; bestehende optimierte Bilder unverändert wiederverwendet. Google-Profil Krefeld und Maibrit Sandhoff enthalten; Desktop/Mobil ohne fehlende Dateien oder Laufzeitfehler geprüft. Kein FTP-Upload durchgeführt.
