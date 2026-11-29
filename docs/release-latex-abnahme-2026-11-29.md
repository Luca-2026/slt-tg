# Abschlussprüfung Serverprofis und LaTeX

Prüfgrundlage: `8b8febe328446376ee7c70a1dc10c62176c4b4af`, 29.11.2026. Keine Veröffentlichung, kein Upload, keine DNS-Änderung, keine Live-E-Mail, keine echte Kundenanfrage und keine Änderung an verbundenen Backenddiensten.

## Vollständiger Serverprofis-Release

Saubere isolierte Arbeitskopie aus `git archive 8b8febe`, ohne Repository-Metadaten unter `/tmp/slt-final-8b8febe`:

```sh
npm ci --ignore-scripts
npm run build
```

- Installation: **Exit 0**, npm-Lockfile unverändert.
- Erster vollständiger Lauf auf unverändertem 8b8febe: Vite und Chromium-Prerender erfolgreich (**91 Seiten**), anschließender automatischer Postbuild **Exit 1**: ausschließlich `/konferenzraumplaner/pruefliste`, 289 sichtbare Wörter statt mindestens 300. Insgesamt 92 geprüfte HTML-Routen.
- Gezielte Korrektur: bestehende Freigabedokumentation der Prüfliste um den tatsächlichen Unterschied zwischen lokalem Hintergrund und gespeichertem parametrischem Berichtsmodell ergänzt; keine Gate-Ausnahme, kein neues Feature.
- Erneuter vollständiger `npm run build` nach Kopieren ausschließlich der gezielten Korrekturen in dieselbe isolierte Kopie: **Exit 0**, Vite → Chromium-Prerender → automatisch ausgeführter Postbuild vollständig bestanden.
- Ergebnis: **91 vorgerenderte Seiten, 92 bestandene Postbuild-Routen einschließlich 404, 92 HTML-Dateien, 250 dist-Dateien, 87 Sitemap-URLs**. Prüfliste weiterhin `noindex`, nicht in Sitemap; 321 sichtbare Wörter im Postbuild. Beide Auditdateien: null Verstöße. Getestete korrigierte Quelldateien bytegleich mit dem Projektstand.

Die Zahlen stammen aus `release-corrected.log`, `.prerender-audit.json`, `.postbuild-audit.json`, tatsächlichem dist-Dateibaum und `dist/sitemap.xml`, nicht aus einer Vorschauprüfung. Der Export bleibt ausschließlich in der isolierten lokalen Arbeitskopie; kein Uploadpaket und keine Veröffentlichung.

## Echter LaTeX-Test

Die Nix-Paketkombinationen scheiterten mit Exit 1 (`unexpected EOF reading a line` beim Aufbau von TeXLive). Stattdessen wurde ausschließlich unter `/tmp/slt-latex-check` TinyTeX v2026.11 für Linux bereitgestellt: pdfTeX 1.40.29, TeX Live 2026. TikZ/PGF und cm-super wurden in dieser temporären Umgebung ergänzt. Fehlende Pakete/Schriften wurden nicht als Anwendungsfehler umgedeutet.

Nach vollständiger Paketbereitstellung reproduziert: `Misplaced \\noalign` an `\\midrule`, Compiler Exit 1, kein PDF. Ursache: `\\raggedright` überschreibt den Tabellen-Zeilenabschluss; beide entsprechenden Spalten benötigen `\\arraybackslash`. Außerdem meldete der Compiler eine zu breite räumliche Ansicht (25,8027 pt). Die gemeinsame geometrische Projektion berücksichtigt nun die gesamte projizierte Breite und begrenzt sie auf 160 mm. Keine Zusatzfeatures.

```sh
export PATH=/tmp/slt-latex-check/.TinyTeX/bin/x86_64-linux:$PATH
nix shell nixpkgs#php83 -c bash -c '
  export PHP_BINARY="$(command -v php)"
  export SLT_PLANNER_PDFLATEX=/tmp/slt-latex-check/.TinyTeX/bin/x86_64-linux/pdflatex
  export SLT_LATEX_TEST_OUTPUT=/tmp/slt-latex-check/results-final
  node --test --test-concurrency=1 scripts/room-planner-latex.test.mjs
'
```

Ergebnis: **Exit 0, 1 Test bestanden, nicht übersprungen**. Der Test erstellt ausschließlich lokal einen synthetischen gespeicherten Datensatz, lädt dessen erzeugte TeX-Quelle, führt `pdflatex -no-shell-escape -interaction=nonstopmode -halt-on-error` aus und verlangt bei der anschließenden API-PDF-Ausgabe ausdrücklich `X-Report-Engine: latex` (kein PHP-Fallback). Sonderzeichen, beide Modellansichten, Stückliste und Prüfpunkte sind im extrahierten PDF-Text enthalten.

Beispiel: `/tmp/slt-latex-check/results-final/api-report.pdf`, **3 Seiten A4, PDF 1.7, 171.643 Bytes**, `pdfinfo` und `pdftotext` jeweils Exit 0. Alle drei mit `pdftoppm` gerenderten Seiten visuell geprüft: Grundriss und räumliche Ansicht vorhanden, Tabelle lesbar, nichts rechts abgeschnitten. Keine `Overfull`-Warnung mehr; eine harmlose `Underfull`-Warnung in einer umbrochenen Tabellenzelle bleibt. Private importierte Hintergrunddateien sind nicht Teil des Berichttransports.

Weitere Regression: `node --test --test-concurrency=1 scripts/room-planner-api.test.mjs` unter PHP 8.3.36: **Exit 0, 2 Tests**, JSON und SQLite; PHP-PDF-Fallback, Persistenz, CSRF, Eigentumsnachweis und geschützte Prüfliste. `php -l public/api/room-planner-visuals.php`: **Exit 0**.

Vollständige abschließende Regression: `bunx vitest run --maxWorkers=2`: **Exit 0, 25 Testdateien, 148 Tests bestanden**, einschließlich Lockfile- und Planerregressionen. Vorschauprotokoll zuletzt `build OK`; keine manuelle Vorschauproduktion als Release ausgegeben.

## Chromium und Browserdruck

```sh
nix shell nixpkgs#php83 -c bash -c 'export PHP_BINARY="$(command -v php)"; python3 scripts/room-planner-e2e.py'
```

**Exit 0**: Desktop-/Touchverschiebung mit tatsächlicher Positionsänderung, Varianten, Kalibrierung, JSON/DXF/TeX/PHP-PDF, geschützte Prüfliste sowie Kontakt-/Transferfehler 503 mit erhaltenem Stand und erfolgreicher Wiederholung bestanden. Ausschließlich lokale synthetische Datensätze (zehn bestätigte Speicheraufrufe), externe Ziele blockiert, keine Seiten-Laufzeitfehler. Native Druckdarstellung vor bestätigtem Kontakt ohne Bericht; danach beide Modellansichten sichtbar und globale Navigation verborgen. Der Druckbericht wurde unter `/tmp/browser/slt-room-planner-e2e/browser-print-report.png` erfasst und visuell geprüft; dies ist eine Chromium-Druckmedienprüfung, kein Test eines physischen Druckers.

## Hosting-Voraussetzungen

Die lokale Prüfung ersetzt keinen Test des gebuchten Serverprofis-Tarifs: PHP 8.1+, Sessions, geschützter beschreibbarer Speicherpfad außerhalb des Webroot, HTTPS und Betreiberkonfiguration bleiben erforderlich. LaTeX ist optional und benötigt ausdrücklich aktiviertes `proc_open`, einen ausführbaren `pdflatex`, dessen Binärverzeichnis im PATH sowie die dokumentierten Pakete/T1-Schriften. Ohne diese Voraussetzungen bleibt der gewöhnliche PHP-PDF-Fallback verfügbar. Kein Cloud-Zwang und kein Versand.