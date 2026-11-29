# PDF-/DWG-Importabnahme – 29.11.2026

## Umgesetzt und tatsächlich geprüft

- Lokaler PDF-Dateieinstieg mit automatischer 3D-Vorschau, Seitenwahl, mehreren Raumkonturen, Vektorerkennung und lokalem Scan-Worker. Echte zweitseitige Vektor-PDF und reine Scan-PDF erzeugt; L-Form plus rechteckiger Nachbarraum erkannt. Ohne Referenzstrecke nur als angenommene Vorschaugröße gekennzeichnet; Bestätigung mit Meterreferenz und editierbarer Höhe erforderlich.
- Echte binäre DWG-Fixture `tests/fixtures/room-import/multi-room-r2000.dwg`, AC1015, mittels LibreDWG dwgwrite erzeugt und dwgread 0.13.4.8200 dekodiert; keine umbenannte DXF. Zwei geschlossene Räume, sechs L-Eckpunkte, INSUNITS 4 (mm). L-Raum 8×8 m Extents, **48 m²** statt 64 m² Rechteckersatz.
- Desktop-Chromium und 390×844-Touch-Chromium: Auswahl jeder echten Datei, automatische Vorschau, Seiten-/Raumwahl, Meterkalibrierung, tatsächlich veränderte Eckpunkte per Maus bzw. CDP-Touch, numerische Korrektur, Höhe 3,2 m, Kontaktbarriere, synthetische Kontaktanlage im lokalen PHP-Backend, Variante sichern und vier echte Downloads (JSON/DXF/PHP-PDF/TeX). JSON-Raum und Variante behalten dieselben sechs Punkte; DXF enthält sechs Raumwände. Beschädigte PDF/DWG erhält bestehenden Plan. Keine Client-Laufzeitfehler; keine horizontale mobile Überbreite.
- Der echte Browserablauf leitet nur lokale `/api/room-planner*.php`-Anfragen zum lokalen PHP-Testserver. Kein Produktivdatensatz/echte E-Mail. PDF-Inhalte verlassen den Browser nicht; DWG geht ausschließlich zum eigenen PHP-Konverter. Kamera-Steuerung/CI unverändert, Teilnehmerposition für konkave Räume innen gewählt.
- 178 Vitest-Tests (29 Dateien) bestanden, davon sieben neue Import-/Polygonregeln. Drei bestehende PHP-Abnahmen (JSON, SQLite, negative Betriebskonfiguration) bestehen mit zusätzlichen Polygon-/Speicher-/Reportregressionen. Echte DWG-HTTP-Abnahme besteht einschließlich CSRF, 25.000.001-Byte-Abweisung, falschem Content-Type, beschädigter DWG, umbenannter DXF und temporärer Dateibereinigung. Import legt keinen Kontakt/Plan an.
- PHP-Fallback-PDF: gültige zwei A4-Seiten. Echte aus demselben gespeicherten DWG-Modell erzeugte TeX-Datei mit TinyTeX v2026.11/TikZ kompiliert, **Exit 0, drei Seiten**, Grundriss und räumliche Ansicht. Beispielberichte/Quell-TeX und Bildschirmnachweise unter `import-evidence/`, nicht im öffentlichen Exportverzeichnis.
- Lovable-Cloud-Advisor akzeptiert optional Polygongeometrie und bewertet Sicht durch Wände/Plätze außerhalb negativ; Modellwahl GPT-6.1 Terra und HMAC-/Kontakt-/explizite Übernahmeregel unverändert. Funktion `room-planner-advice` mit Polygonerweiterung bereitgestellt (Quellhash `7dc48928632110157c04d4f66c6c7e7bcfc872e8fcbeffbde5d31fec45b9f0ed`). Kein neuer echter KI-Inferenzlauf in dieser Runde, keine privaten Pläne an KI übermittelt.

## Verbleibende Abnahmegrenzen (kein Upload-Grünlicht)

1. **Vollständiger Produktions-Release/Prerender/Postbuild nicht ausgeführt:** die Arbeitsumgebung untersagt manuelle Projektbuilds. Aktuelles automatisches Vorschau-Buildsignal ist `build OK`; das ersetzt keinen Release. Eigenständiger vorhandener Paritätstest endet **Exit 1**, weil `dist/.htaccess` ohne Produktionsexport fehlt. Keine Seitenzahl oder Release Exit 0 für diesen Stand behauptet; CI muss `npm run build` einschließlich Postbuild und anschließend `npm run test:prerender` ausführen.
2. **DWG-Produktionsisolation/Serverprofis offen:** lokale echte Dekodierung ist geprüft, die Produktionshülle `scripts/dwgread-isolated.sh` benötigt Linux/bubblewrap/Namespaces. Der Isolationstest hier scheitert mit `loopback: Failed RTM_NEWADDR`; die Hülle wird nicht als erfolgreich sandbox-geprüft behauptet. Vor privaten Kundendateien auf dem Hosting bestätigen. Ohne Isolation/Tarifunterstützung DWG nicht aktivieren; PDF bleibt lokal nutzbar. Kein Hostingzugang vorhanden, kein Serverprofis-Upload.
3. **DWG-Versionen:** nur R2000/AC1015 mit binärer Fixture end-to-end nachgewiesen. Zugelassene R14–2018-Header sind Decoderkandidaten, keine Garantie für beliebige Objekttypen. GPL-3.0-or-later-Lizenzpflichten bestehen; kein Decoderbinary/WASM im Websitebundle, keine stillen Gebühren/Cloud-Abos. Grenzen und Installation in `public/api/README.md`.
4. Rastersegmentierung ist keine semantische Architektur-KI; komplexe Scans, Türlücken/Möbel, Kurven, Innenlöcher und DWG-Blocks/XRefs werden nicht vollständig interpretiert. Kein Boundingbox-Fallback für verwinkelte Räume. Höhenannahme, Maßstab und Konturprüfung bleiben explizit; bestehende Raumgrößenlimits gelten. Auto-Möbelplatzierung garantiert nicht kollisionsfreie gesamte Tisch-/Stuhlflächen.
5. `npm install --package-lock-only --ignore-scripts` meldete 30 Dependency-Auditbefunde; keine ungefragten Auditfixes. Bestehender Lockfile-Test besteht. Keine Änderungen an Sicherheitsbefunden/Datenbankrollen.

## Reproduktion

- `bunx vitest run --maxWorkers=2`
- `PHP_BINARY=/pfad/php node --test --test-concurrency=1 scripts/room-planner-api.test.mjs`
- `PHP_BINARY=/pfad/php SLT_TEST_DWGREAD=/pfad/dwgread node --test scripts/room-planner-import.test.mjs`
- `PHP_BINARY=/pfad/php SLT_TEST_DWGREAD=/pfad/dwgread python3 scripts/room-planner-import-e2e.py`
- Gleiche Umgebung: `python3 scripts/room-planner-import-touch-e2e.py`
- Fixtureerzeugung: `DWGWRITE=/pfad/dwgwrite python3 scripts/generate-room-import-fixtures.py` (ReportLab/Pillow erforderlich).
- `pdflatex -no-shell-escape -interaction=nonstopmode -halt-on-error docs/serverprofis/import-evidence/l-room.tex` in einem temporären Ausgabeordner mit TikZ/booktabs/tools/cm-super.

Nicht veröffentlicht; keine DNS-Änderung, kein produktiver Kundenplan und keine echte Anfrage/E-Mail.
