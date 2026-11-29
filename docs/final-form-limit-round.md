# Abschließende Korrektur – 29.11.2026

## Geänderte Quellen
- `src/pages/Datenschutz.tsx`: lokale Auslieferung war in Runde 2 bereits beschrieben. Nur den Google-Fonts-Abschnitt präzisiert: Montserrat wird lokal mit der Website geladen; dadurch keine Verbindung zu Google. Pauschale Rechtsgrundlagen im selben Abschnitt entfernt; Google Maps und alle anderen Abschnitte unverändert.
- `src/lib/project-request-validation.ts`: gemeinsamer dezimaler Gesamtgrenzwert 25.000.000 Bytes mit Summenprüfung.
- `src/pages/Projektanfrage.tsx`: Anzeige als **Formularlimit**, Gesamtanzeige in dezimalen MB, Hinweis zur Abstimmung größerer Unterlagen. Neue Auswahl bei Überschreitung vollständig und ausdrücklich ausgeschlossen; bereits akzeptierte Dateien bleiben erhalten. Entfernen ermöglicht Korrektur. Prüfung erneut unmittelbar vor Dateilesen/Versand. Bestehender Dateilesefehler-Abbruch, Eingabeerhalt und Transportvertrag bleiben erhalten.
- `src/test/project-request.test.tsx`: fünf zusätzliche Regressionen.
- `AGENTS.md`, `roadmap.md`, dieser Bericht: Regeln und Nachweise.

## Tatsächlich ausgeführte Tests
`bunx vitest run --maxWorkers=2`: **22 Dateien, 125 Tests bestanden**.

Neue konkrete Regeln:
1. Genau 25.000.000 Bytes; 12.000.000 + 13.000.000 akzeptiert, ein Byte mehr abgelehnt.
2. Mehrfachauswahl bis zum Grenzwert; komplette neue Auswahl bei Überschreitung ausgeschlossen, akzeptierte Dateien bleiben erhalten; nach Entfernen wieder Ergänzung möglich.
3. Einzeldatei mit 25.000.001 Bytes ausgeschlossen, bestehende Datei erhalten.
4. Erneute Prüfung vor Versand (im Test nach Auswahl geänderte Dateigröße): kein Lesen/Versand, Auswahl erhalten.
5. Mock-Transportfehler bei zwei akzeptierten Dateien: beide Dateien und Kontaktwerte erhalten; erneuter Versuch versendet beide mit unverändertem Vertrag und zeigt erst bei success:true Erfolg.

Vorhandene fünf FileReader-Fehlerregressionen bleiben grün: kein Teilversand bei error, abort, ungültigem/leerem Ergebnis oder synchroner Ausnahme.

## Chromium und statisches HTML
Projekt-Chromium mit bestehendem Prerender-Script gegen localhost: zwei echte **Vorschau-Snapshots**, kein Produktionsbuild.

| Route | Sichtbare Wörter ohne JS | H1 | Hero | Postbuild-Regelverstöße | JS-/No-JS-Abweichung |
|---|---:|---:|---:|---:|---:|
| /datenschutz | 2826 | 1 | 1 | 0 | 0 % |
| /projektanfrage | 345 | 1 | 1 | 0 | 1,45 % |

Die vorhandenen 300-Wörter-, Canonical-, H1-, Hero- und FAQ-Regeln wurden auf diese Snapshots mit ausgeschaltetem JavaScript angewandt und nicht geändert. Die Abweichung der Projektanfrage liegt unter der bestehenden 2-%-Grenze.

Chromium bei 390 px: echte lokale Dateiauswahl mit 12 MB + 13 MB, Ausschluss eines weiteren Bytes, Entfernen, kleinere Mehrdateiauswahl und abgefangene negative Versandantwort geprüft. Beide Anhänge danach weiterhin in der Oberfläche vorhanden. Externe Verbindungen blockiert beziehungsweise die Versandantwort lokal abgefangen; keine echte Übermittlung, keine Cloud-Uploads oder Datensätze. Mobile Fehlermeldung auf Screenshot sichtbar.

Python-Playwright konnte wegen einer abweichenden fehlenden Browser-Version nicht starten; die Prüfung wurde erfolgreich mit der bereits vorhandenen Node-/Projekt-Chromium-Version wiederholt.

## Verbleibende Grenzen
- Die vom Nutzer benannte offizielle Grenze: höchstens 40 MB Anhänge nach Base64-Kodierung pro E-Mail, Quelle: https://resend.com/docs/api-reference/emails/send-email.
- 25.000.000 rohe Bytes benötigen ungefähr 33.333.336 Base64-Bytes (bei mehreren Dateien zusätzliche Rundung). Das Formularlimit lässt Spielraum, garantiert aber keine Zustellung und berücksichtigt keine unbekannten engeren Gateway-Grenzen.
- Tatsächliche Zustellung, mögliche engere Transportgrenzen und große reale Anfragen benötigen einen **separat autorisierten echten Freigabetest**; hier bewusst nicht ausgeführt.
- Vollständiger Produktionsbuild/Postbuild über alle Routen und Serverprofis-Deploy nicht durchgeführt; kein Upload-Paket erstellt. Diese Runde ändert ausschließlich Quellcode.
- Die aus Runde 2 ausstehende Registrierung der SQL-Folgemigration bleibt außerhalb dieser Aufgabe und durch das schreibgeschützte Migrationsverzeichnis blockiert.