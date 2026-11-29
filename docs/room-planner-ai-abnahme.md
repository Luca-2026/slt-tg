# Konferenzraumplaner: Stühle, CI und Cloud-KI

## Umgesetzt
- Beide Stuhlreihen blicken zum Tisch: SVG-Winkel und entgegengesetzte Three.js-Y-Drehung sind mathematisch getestet und die 3D-Ansicht visuell geprüft.
- Planer-spezifische semantische Farben nutzen exakt `#00507D`; Browserprüfung bestätigt `rgb(0, 80, 125)` für die Raumszene. Globale Websitefarben bleiben unverändert.
- Geometrische Katalogvorauswahl plus echte KI-Empfehlung mit dem ausdrücklich gewählten `openai/gpt-6.1-terra` über Responses und das Lovable SDK.
- Empfehlungen erklären Geräteketten und offene Prüfpunkte; Budgetspannen kommen aus der bestehenden Stückliste, nicht aus Modellschätzungen. Kamera-/Mikrofon-/Lautsprecherbereiche bleiben fachlich getrennt.
- Öffentliche Demo kann keine KI-Anfrage auslösen oder Hardware übernehmen. Vollständiger Kontakt, bestätigte PHP-Persistenz, CSRF und Bearbeitungsnachweis sind erforderlich.
- Der aktuelle Raumstand wird vor der KI-Prüfung gespeichert. Nur dessen anonymisierte Geometrie geht an die Cloud; Kontakte, Namen, Planungs-IDs, Bearbeitungstokens und private PDF-/Bildhintergründe nicht. Cloud und PHP validieren unabhängig.
- Ungültige Gerätekandidaten/Antworten werden verworfen; Speicher- oder Transportfehler zeigen keinen Erfolg. Übernahme nur per Button, Änderung am Modell macht alte Antworten ungültig.

## Tatsächliche Prüfungen (29.11.2026)
| Befehl / Prüfung | Ergebnis |
|---|---|
| `bunx vitest run --maxWorkers=2` | Exit 0; 26 Dateien, 159 Tests |
| Gezielte Vitest-Tests: Advisor, Engine, Seite, Lockfiles | Exit 0; 4 Dateien, 28 Tests (in den 159 enthalten) |
| `deno check --no-lock --node-modules-dir=none supabase/functions/room-planner-advice/index.ts` | Exit 0; die frühe lokale node_modules-Auflösung scheiterte zuvor am CORS-Subpath, Deno-native Paketauflösung erfolgreich |
| `deno test --no-lock --node-modules-dir=none --allow-env supabase/functions/room-planner-advice/handler_test.ts` | Exit 0; 1 Test mit konkreten unsigned/expired/PII/invalid-geometry/replay-Prüfungen; keine Modellaufrufe |
| `PHP_BINARY=<Nix PHP 8.4.27> node scripts/room-planner-api.test.mjs` | Exit 0; 2 API-Tests (JSON und SQLite) |
| `PHP_BINARY=<Nix PHP 8.4.27> python3 scripts/room-planner-advisor-e2e.py` | Exit 0; echte Cloud-KI mit synthetischem Raummodell und temporärer lokaler Kontaktanlage; Übernahme, Variante, gespeicherter JSON-Export bestätigt; Mobilantwort gemockt, echte Touch-Positionsänderung und Verwerfen veralteter Empfehlung bestätigt; keine Laufzeitfehler oder Mobilüberbreite |
| `PHP_BINARY=<Nix PHP 8.4.27> python3 scripts/room-planner-e2e.py` | Exit 0; Desktop/Mobil, Maus/Touch/Tastatur, Varianten, PDF-Kalibrierung, JSON/DXF/LaTeX/PHP-PDF/Druck, geschützte Prüfliste sowie Kontakt-/Transfer-503 mit Retry; 10 Speicherungen, keine Laufzeitfehler |
| Vorschau-Harness | Neuester Eintrag `build OK`; kein manuell gestarteter Vite-Build |

Neue Regressionen liegen in `src/test/room-planner-advisor.test.tsx`, Cloud-Verarbeitung ist separat testbar in `handler.ts`. Browseraufnahmen befinden sich temporär unter `/tmp/browser/room-planner-advisor/`; die Desktop-3D-, echte KI- und Mobilansicht wurden visuell geprüft. Frühe Browserläufe scheiterten an instabiler Screenshot-Wartebedingung bzw. nicht-exaktem Überschriftselektor; korrigierte Abnahme Exit 0.

## Bereitstellung und offene Grenzen
- Cloud-Funktion `room-planner-advice` wurde tatsächlich bereitgestellt, zuletzt bestätigter Quellhash `4f98f51f6a00b3399382bce1c93e80d5154010cf2eff77ca059d13bd29d7a269`; gemeinsamer Schlüssel sicher hinterlegt. Keine Website-Veröffentlichung, DNS-Änderung, Serverprofis-Upload, echten Kundendatensätze oder E-Mails.
- **Serverprofis noch offen:** Betreiber muss `SLT_PLANNER_AI_PROXY_SECRET` und `SLT_PLANNER_AI_URL` in der geschützten Hosting-Umgebung setzen. PHP-cURL, ausgehendes HTTPS mit Zertifikatsprüfung und mindestens 60 Sekunden PHP-Laufzeit erforderlich. Der temporäre lokale PHP-Cloud-Test ist keine Abnahme des tatsächlichen Tarifs.
- Ohne Verbindung bleibt die geometrische Vorauswahl nutzbar und der KI-Button deaktiviert. Die reine Lovable-Vorschau hat keine persistente PHP-Laufzeit; eigene Kontaktanlage erfordert den bestehenden Serverprofis-PHP-Pfad.
- **Keine automatische Bildinterpretation:** hochgeladene Hintergründe bleiben privat/lokal. KI nutzt die kalibrierten Maße und das eingegebene/verschobene parametrische Modell; Türen, Hindernisse und komplexe Polygonräume werden nicht aus der Datei erkannt. Kein Akustik-, Lesbarkeits- oder Ausführungsnachweis.
- HMAC-Nachweis ist 60 Sekunden gültig; Nonce-Replayabwehr nur je Cloud-Isolate, nicht dauerhaft instanzübergreifend. PHP-Drosselung je Sitzung, keine globale Nutzerquote; Hosting-Schlüssel und TLS müssen geschützt bleiben.
- Kein erneuter vollständiger Serverprofis-Release/Postbuild in diesem Auftrag: Vorschau-Harness und Regressionen erfolgreich, letzter vollständiger Release-Nachweis bleibt `fdeab6e` und gilt nicht als Release-Nachweis der neuen KI-Änderungen.
- Lockfile-Metadatenprüfung erfolgreich; SDK-Installation und npm-Lock-Synchronisierung erfolgreich. Keine erneute vollständige npm-ci/Bun-frozen-Installation dieses Abschlussstands. Vorhandene Auditmeldungen (30) nicht als behoben ausgegeben.