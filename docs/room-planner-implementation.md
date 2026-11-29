# Konferenzraumplaner – Implementierungs- und Prüfbericht

Stand: 29.11.2026. Kein Deployment, keine Veröffentlichung, keine DNS-Änderung, keine echte Kundenanfrage und kein E-Mail-Versand.

## Umsetzung

- `/konferenzraumplaner`: öffentliche, schreibgeschützte Demo; eigene Planung erst nach vollständiger Kontaktangabe und bestätigter serverseitiger Anlage.
- Eigenständige SLT-Oberfläche mit interaktiver 3D-Szene, perspektivischer Kameravorschau, maßstäblichem SVG-Grundriss, direkter Objektverschiebung, Tastaturpositionierung, parametrischer Bestuhlung und bis zu vier Varianten.
- Getrennte geometrische Modelle für horizontale/vertikale Kamerasicht, MXA920-Standardfläche und nominelle VXC4-Projektion. Herstellerquellen öffnen extern mit neuem Tab und Kennzeichnung.
- Lokale PDF-/Bilddarstellung und Zwei-Punkte-Kalibrierung. Grundrissdaten werden nicht an die API übertragen.
- Tatsächlicher DXF-Export, JSON ohne Kontakt-PII, druckbarer Bericht, LaTeX-Quelle und serverseitiges PDF. DWG wird ausdrücklich nicht als implementierter Export ausgegeben.
- PHP-8.1-Endpunkt mit serverseitiger Validierung, CSRF-Sitzung, zufälligem Bearbeitungsnachweis und geschützter SLT-Prüfliste unter `/konferenzraumplaner/pruefliste`.
- Navigation, Footer, Konferenzraum-Leistungsseite, SEO-Katalog und Sitemap sind integriert; die Prüfliste ist `noindex` und nicht in der Sitemap.

## Drag-Ursache und Korrektur

Der ursprüngliche Test griff in der Raummitte auf die über dem Tisch liegende MXA920 statt auf eine freie Tischfläche. Der Ereignispfad wies `g:microphone` nach. Die Objektbewegung verwendet nun SVG-weite Pointer-Capture und eine synchrone aktive Objektreferenz. Der Test prüft vor Maus- und Touch-Eingabe zusätzlich das tatsächlich getroffene `data-object="table"` und anschließend die veränderte `data-x`-Position. Die temporäre Ereignisinstrumentierung wurde entfernt.

## Ausgeführte Prüfungen

### Frontend-Regression

```text
bunx vitest run --maxWorkers=2
Exit 0: 25 Dateien, 148 Tests bestanden.
```

Die gezielte Lockfile-/Planerprüfung umfasste 17 bestandene Tests. Nach der Playwright-Aktualisierung bestand `src/test/install-locks.test.ts` erneut.

### Browser-End-to-End

```text
nix shell nixpkgs#php83 -c bash -c 'export PHP_BINARY="$(command -v php)"; python3 scripts/room-planner-e2e.py'
Exit 0
```

Mit lokalem PHP, SQLite und ausschließlich synthetischen Kontaktdaten geprüft:

- Desktop: leere Kontaktvalidierung, bestätigte Freischaltung, reale Tischpositionsänderung per Maus, Kamera per Tastatur, 12/14 Sitzplätze, zwei Varianten, JSON-Inhalt ohne Kontakt-E-Mail, DXF-EOF, LaTeX-Inhalt, PDF-Signatur, Druckaufruf und PDF-Kalibrierung mit sichtbarem Grundriss.
- Mobile 390 px mit Touch und Reduced Motion: bestätigte Freischaltung, reale Tischpositionsänderung per Touch, DXF-Download und kein horizontaler Dokumentüberlauf.
- Geschützte Prüfliste: Datensatz sichtbar, Statusänderung serverseitig bestätigt, keine Kontakt-E-Mail in der URL.
- Kontakt-Transportfehler 503: Meldung sichtbar, Kontaktangaben erhalten, Planung weiterhin gesperrt.
- Update-Transportfehler 503: keine Exportdatei, geänderte Sitzplatzeingabe und Kontaktüberschrift erhalten; vollständiger gespeicherter Prüfdatensatz vor/nach dem Fehler identisch. Erfolgreiche Wiederholung exportiert und speichert zehn Sitzplätze.
- Zehn bestätigte Speicheraufrufe im Gesamtablauf; keine nicht abgefangenen Seiten-Laufzeitfehler.

### PHP-API

```text
node --test --test-concurrency=1 scripts/room-planner-api.test.mjs
Exit 0: 2 Tests bestanden, JSON- und SQLite-Ablage.
```

Beide Varianten prüfen Validierung, CSRF, bestätigte Erstellung/Änderung, Neustart-Persistenz, Prüfschlüssel, Statusänderung, escaped LaTeX, lesbares PHP-PDF, ungültigen Bearbeitungsnachweis und verweigertes DWG-Format. `pdfinfo` las den PHP-Fallback als einseitiges A4-PDF 1.4. `php -l` bestätigte zusätzlich alle drei PHP-Dateien ohne Syntaxfehler (Exit 0).

### Installation und Lockfiles

- `bun add -D playwright@1.59.0`: Exit 0; an die vorhandene Browserumgebung angeglichen.
- `npm install --package-lock-only --ignore-scripts`: Exit 0.
- `src/test/install-locks.test.ts`: npm- und Bun-Manifestwurzeln sowie aufgelöste Pakete konsistent.
- Die isolierte npm-Installation wurde mit `npm ci --ignore-scripts` ausgeführt.

### Produktions- und Serverprofis-Export

Der isolierte Lauf mit `npm ci` und `npm run build` war bei der ersten Berichtsfassung noch aktiv. Das abschließende Ergebnis einschließlich Exitcode, Prerender-/Postbuild-Zahlen und Exportdateien wird nach Beendigung hier ergänzt.

## Offene Hosting-Voraussetzungen und Grenzen

- Auf Serverprofis müssen PHP 8.1+, JSON und Sitzungen tatsächlich verfügbar sein. Der statische Vorschau-/Prerender-Server führt PHP nicht aus.
- Ein beschreibbarer Speicherpfad außerhalb des öffentlichen Webroot ist durch den Betreiber zu konfigurieren. `pdo_sqlite` ist optional; ohne SQLite funktioniert die gesperrte JSON-Ablage mit atomarem Ersetzen.
- `SLT_PLANNER_REVIEW_TOKEN` benötigt mindestens 24 Zeichen und muss als Hosting-Secret gesetzt werden. Keine Zugangsdaten stehen im Repository.
- TLS, Zugriffsberechtigungen, Backups, Aufbewahrung, Löschung und Datenschutzfreigabe sind vor Produktivbetrieb betriebenseitig festzulegen.
- LaTeX benötigt optional `pdflatex`, `proc_open`, die Template-Pakete und ausdrückliche Freischaltung. In dieser Umgebung war kein `pdflatex` vorhanden; geprüft wurden die LaTeX-Datei und der PHP-PDF-Fallback, nicht eine echte LaTeX-Ausführung.
- Ein echter Freigabetest auf dem gebuchten Tarif bleibt erforderlich: PHP-Ausführung, Schreibrechte, Session-Cookie unter HTTPS, Speicher-Neustart, geschützte Prüfliste und PDF-Ausgabe müssen dort ohne echte Kundenübermittlung mit Testdaten bestätigt werden.
- Netto-Budgetspannen sind vorläufige Planungsannahmen, keine Herstellerpreise oder Angebote. Geometrische Modellabdeckung ersetzt keine AV-, Akustik-, DSP-, CAD- oder Herstellerfachprüfung.
