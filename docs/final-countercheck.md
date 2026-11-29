# Abschließende Gegenprüfung SLT TG – 29.11.2026

Ausgangsstand: `1ce5701`, nach `4ea1fa4`, `31672b4` und `921eb89`. Nur Quellcode und Tests; keine Veröffentlichung, keine Backendänderung, kein Function-Deployment, keine echten Mails oder Datei-Uploads.

## Korrekturen und geänderte Pfade

### Projektanfrage
- `src/pages/Projektanfrage.tsx`: Raumtyp-IDs `room-type-*`, Plattform-IDs `uc-platform-*`; die Formularnamen bleiben unabhängig `roomType` und `platform`, die Gruppen sind mit „Raumtyp *“ und „UC-Plattform“ beschriftet. Fehlerfokus zeigt auf `room-type-boardroom`.
- Der Rückrufwunsch wird als `Rückruf zur Terminvereinbarung: Ja.` beziehungsweise `Nein.` im vorhandenen `additionalInfo` übermittelt. Vorhandener Freitext bleibt unverändert vor dieser Zeile erhalten; keine neuen Backendfelder.
- `src/lib/project-request-validation.ts`: gemeinsame Schritt-/Finalprüfung verlangt bei Rückruf eine nicht leere Telefonnummer. Sonst bleibt Telefon optional. Fehler verweist auf das Telefonfeld in Schritt 1, fokussiert es und ist mit ihm verbunden; der Rückrufbereich bietet zusätzlich direkten Zugang zum Feld. Eingaben bleiben bei Rücknavigation erhalten.
- `src/test/project-request.test.tsx`, `src/test/project-request-validation.test.ts`: unabhängige „other“-Auswahl, Rückruf Ja/Nein, Freitexterhalt, optionale Telefonnummer und Pflichtprüfung für leere/Leerzeichen-Telefonnummer ergänzt.

### Kontakt
- `src/pages/Kontakt.tsx`: Name/Nachricht aus reinen Leerzeichen werden vor jedem Versand abgefangen, nicht an den Transport übergeben. Feldbezogene Fehlermeldung und Fokus; gültige Werte werden getrimmt. Die bereits vorhandene positive Annahmeprüfung `success === true` bleibt erhalten.
- `src/test/separate-form-findings.test.tsx`: bisherige Charakterisierung der fehlenden Leerzeichenprüfung in Regression des jetzt korrigierten Verhaltens umgewandelt. Tests für `false`, fehlendes und textliches `success` sowie echtes `true` bleiben bestehen; Bewerbungscharakterisierung unverändert.

### Laufbänder und H1
- `src/components/home/ClientLogosSlider.tsx`, `src/components/home/PartnersSection.tsx`: `motion-reduce:overflow-x-auto` macht die Originale ohne Tastaturfokus horizontal erreichbar. Loop-Klone sind bei Reduced Motion mit `display:none` verborgen; weiterhin `aria-hidden` und `tabIndex=-1`. Ohne Reduced Motion bleiben Animation und sichtbare Klone erhalten; Fokus stoppt die Animation wie zuvor.
- `src/data/seo-routes.ts`: ausschließlich Home-H1 an die bereits sichtbare H1 angeglichen. Home-Titel und Canonical unverändert. Keine Textänderung am Hero selbst.
- `scripts/final-countercheck.test.mjs`: neue sichere lokale Browserregressionen, alle externen Anfragen blockiert; Versandantworten lokal abgefangen.
- `scripts/correction-round.test.mjs`: bestehende Selektoren auf namespaced Radio-IDs und die eindeutige Inline-Fehlermeldung aktualisiert; rein synthetische Testbezeichnung statt Personenname; externe Schriftserver nicht mehr freigegeben.

### Installationsnachweis
- `package-lock.json`: an das bestehende `package.json` angepasst; kein neues Feature-/Runtime-Paket hinzugefügt. Es fehlten sieben direkte Manifest-Einträge, darunter Montserrat, Playwright und beide Vorschauwerkzeuge; es gab außerdem esbuild-Konflikte.
- `src/test/install-locks.test.ts`: Manifest-Übereinstimmung beider unterstützten Lockfile-Wurzeln (`bun.lock`, `package-lock.json`) und vorhandene Paketauflösungen geprüft. Unterschiedliche zulässige transitive Auflösungen der Paketmanager werden nicht als identische Abhängigkeitsgraphen ausgegeben.
- Bun nutzt hier das aktuelle Text-Lockfile `bun.lock`; das historische `bun.lockb` und das nicht für den Frontend-Installationspfad verwendete `deno.lock` wurden nicht geändert.
- `git show --stat 31672b4` zeigt **nur `package.json` und `bun.lock`**, keine Auth-Quelldatei in diesem Commit. Generierte Auth-/Client-Dateien wurden in dieser Runde nicht direkt geändert; `git diff HEAD -- src/integrations/supabase/previewAuthStorage.ts src/integrations/supabase/client.ts` blieb leer.
- `AGENTS.md`, `roadmap.md`, dieser Bericht dokumentieren Regeln und Nachweise.

## Tatsächlich ausgeführte Befehle und Ergebnisse

| Befehl / Ort | Ergebnis | Exit |
|---|---|---:|
| `npm ci --ignore-scripts --no-audit --no-fund`, isolierter Installationsordner, vor Korrektur | EUSAGE, Manifest/Lockfile nicht synchron, fehlende Pakete und esbuild-Konflikt | 1 |
| `bun install --frozen-lockfile --ignore-scripts`, isolierter Installationsordner | 504 Pakete installiert | 0 |
| `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`, isoliert | Lockfile aktualisiert | 0 |
| `npm ci --ignore-scripts --no-audit --no-fund`, isoliert, nach Korrektur | 512 Pakete sauber installiert | 0 |
| `bunx vitest run --maxWorkers=2`, bestehendes Projekt | 23 Dateien, 132 Tests bestanden | 0 |
| `/tmp/slt-final-production/node_modules/.bin/vitest run --root /tmp/slt-final-production --maxWorkers=2` | Saubere npm-Installation in isolierter Quellkopie: 23 Dateien, 132 Tests bestanden | 0 |
| `node --test scripts/final-countercheck.test.mjs` mit vorhandenen Chromium-Systembibliotheken | 3 Browsertests bestanden | 0 |
| `node --test scripts/correction-round.test.mjs` mit vorhandenen Chromium-Systembibliotheken | 3 bestehende Browsertests bestanden | 0 |
| `lovable-exec --dry-run build`, isolierte Kopie | Aufgelöster Befehl `bun run build`; **nur Dry-run**, kein Vite-Lauf | 0 |
| `node scripts/prerender.mjs`, isolierte Kopie ohne dist | `ENOENT: ... open '/tmp/slt-final-production/dist/index.html'`, Vorbedingung schlägt fehl | 1 |
| `node scripts/postbuild.mjs`, isolierte Kopie ohne dist | `ENOENT: ... scandir '/tmp/slt-final-production/dist'`, Vorbedingung schlägt fehl | 1 |

Chromium wurde mit `LD_LIBRARY_PATH="$(printf '%s:' /nix/store/*/lib)"` ausgeführt. Warnungen: bestehende React-Router-Future-Flags und bestehende deaktivierte Host-Anforderungsprüfung; keine beobachteten Homepage-Laufzeitfehler.

Die ersten Browserversuche scheiterten an Testsynchronisation (Pfeiltaste bereits losgelassen, bevor Radix den Fokuswechsel ausführt) sowie an einem mehrdeutigen Textselektor (Toast plus Inline-Fehler). Tests auf getrennte Keydown/Keyup-Ereignisse mit abgewartetem Auswahlwechsel und Inline-Selektor angepasst; vollständige Wiederholungen bestanden. Keine fehlgeschlagenen Versuche als erfolgreich gezählt.

## Beobachtete Browserzustände
- Beide „other“-Werte per Label ausgewählt; keine doppelten DOM-IDs; tatsächliche benannte Formulargruppen und getrennte übermittelte Werte geprüft.
- Pfeiltasten wechseln jede Gruppe unabhängig; Raumtypwechsel verändert nicht die Plattform.
- Rückruf Ja: fehlende/Leerzeichen-Telefonnummer blockiert; Feld fokussiert; nach Korrektur positive Mock-Annahme mit Freitext und Rückrufzeile. Rückruf Nein: keine Telefonnummer erforderlich, ebenfalls positive Mock-Annahme.
- Kontakt: Leerzeichen-Name/-Nachricht lösen keinen Transportaufruf aus; HTTP 200 mit `success:false` erhält Eingaben, `success:true` leert sie.
- Reduced Motion bei 390 px: beide Laufbänder per horizontalem Mausrad und CDP-Touch-Swipe ohne Fokus scrollbar; letzte Original-Logos geladen und sichtbar. Je 8/15 originale zugängliche Links, je 8/15 Klone aus Tab-Reihenfolge/Accessibility Tree entfernt und im reduzierten Modus verborgen.
- Homepage bei 390 und 1280 px, Bewegung normal/reduziert: H1 sichtbar, vorhandene Ziele erreichbar, Fotografiepriorisierung erhalten.
- Zwei echte **Vorschau-Snapshots** (`/`, `/projektanfrage`); Homepage mit und ohne JavaScript bei 390 und 1280 px: 0 % sichtbare Textabweichung. Das ist **kein Produktions-Vite-/Exportnachweis**.

## Produktionsstatus – ausdrücklich offen

**Ein vollständiger Vite → Chromium-Prerender → Postbuild-Produktionslauf wurde nicht ausgeführt.** Die verwaltete Arbeitsumgebung untersagt manuelle Projekt-Vite-Builds und erstellt Vorschau-Builds automatisch; diese dürfen nicht zum Produktionsnachweis umgedeutet werden. Deshalb wurde kein manueller Vite-Lauf gestartet und dafür gibt es keinen erfundenen Exitcode. Chromium funktioniert, die Installationen bestehen; kein technischer Vite-/Chromium-Defekt wurde belegt.

Die isolierte Quellkopie liegt unter `/tmp/slt-final-production`, ohne Repository-Metadaten. Sie verwendet die separat geprüfte npm-Installation. Die tatsächlich gestarteten Export-/Postbuild-Vorprüfungen scheiterten korrekt an fehlendem `dist`. Das beweist die fehlende Exportvorbedingung, **nicht** einen Fehler des vollständigen Produktionsbuilds.

| Kennzahl | Nachweis |
|---|---:|
| Vorhandene Katalogrouten | 89 |
| Davon indexierbar (`!noindex`) | 86 |
| Regionalrouten | 36 |
| `<loc>`-Einträge im unveränderten `public/sitemap.xml` | 86 |
| Aktuelle Produktions-dist-Dateien / exportierte Produktionsrouten | 0 / 0; dist fehlt |
| Produktions-dist-Sitemap | nicht vorhanden |

`rg -c '^/' docs/regional-reachability.tsv` ergibt weiterhin 36; Navigation und Regionalredaktion wurden nicht geändert. Keine Aussage zu Google-Indexierung oder Rankings.

**Keine Produktions-/Upload-Freigabe aus dieser Runde.** Dafür bleibt ein autorisierter echter Produktionslauf mit anschließendem gesamten dist-Postbuild-/Paritätsnachweis erforderlich. Serverprofis bleibt statisches Hosting mit React 18/Vite 5 und Build-Time-Chromium, ohne Runtime-SSR; keine TanStack-/SSR-Migration.

Tatsächliche Mailzustellung und engere Transport-/Gateway-Grenzen bleiben ohne separat autorisierten Freigabetest ungeprüft; die 25-MB-Gesamtprüfung und Dateilesefehlerregressionen bleiben bestanden. Die frühere, noch nicht registrierte SQL-Folgemigration gehört nicht zu dieser Quellcodeaufgabe und wurde nicht live ausgeführt.