# Freier Konferenzraumplaner – Abnahme 29.11.2026

## Ergebnis
Planungsparameter, PDF-/Bildimport und kalibrierte Konturen, 2D-/3D-Objektbearbeitung, Kameraperspektiven, geometrische Geräteauswahl, explizite Übernahme und vier Varianten stehen ohne Kontakt frei zur Verfügung. Kontaktformular wird nur nach JSON/DXF/PDF/Druck-Auswahl geöffnet; alle vier bisherigen Pflichtfelder bleiben verbindlich. Serverprofis speichert erst dann einen besitzgeprüften Kundendatensatz, vor jedem Export den vollständigen aktuellen Stand inklusive Varianten. Native Druckansicht enthält ohne Export-Kontaktbestätigung keinen Bericht.

Wände verwenden volle `plan.height`, auch bei Polygonräumen. Übersicht mit transparenten Wänden, Kameraperspektiven mit opaken Wänden. Übersicht wird bei Höhenänderung neu eingerahmt; Geräte-/Teilnehmerblick wird dadurch nicht zurückgesetzt. 2,4 m und 5 m visuell gegengeprüft, sechs L-Wände mit 4,2 m durch konkrete Geometrietests bestätigt. Kein 0,45-m-Schnitt mehr.

## Nachweis
- 186 Vitest-Tests in 31 Dateien bestanden; vier neue konkrete Regeln zu freier Bearbeitung, anonymer Empfehlung, voller Wandhöhe und L-Raum-Wänden. Export-Kontaktvalidierung und lokale Schreib-/Rücklesefehler bestehen.
- Zwei Deno-Tests: HMAC/Replay/ablaufende Signatur unverändert; öffentliche Browseranfragen mit privaten Zusatzfeldern werden abgewiesen, fremder Origin nicht akzeptiert. Funktion bereitgestellt, Quellhash `2fb0878c6804ff871ae6f5bd9d285ca21a7d27f34406e37eb3cf4c1edf0a749e`.
- Chromium 927×841: freie Bearbeitung ohne Kontakt, Wände 2,4→5 m, Tischposition verändert, Variante, Vorauswahl; **echte GPT-6.1-Terra-Antwort ohne Kontakt**, keine automatische Übernahme. Erst JSON öffnet Kontaktformular, unvollständig kein Download. Nach vollständigem synthetischem Kontakt tatsächliche JSON/DXF und dreiseitiges Browser-PDF. Kein Kontakt an PHP/Cloud in der Vorschau übertragen.
- Chromium 390×844 Touch: echter Touch-Drag verändert Tischkoordinate, Varianten/Exportdialog/JSON/DXF/PDF funktionieren ohne vorherige Freischaltung, keine horizontale Seitenüberbreite. Tabellen scrollen im eigenen Bereich. Kein weiterer KI-Inferenzlauf im Mobiltest.
- Drei PHP-API-Tests (JSON, SQLite, negative Konfiguration) bestanden. Lokaler Chromium mit realem PHP: vor Export kein Kundendatensatz, erst bestätigter Export erstellt ihn; JSON/DXF/PHP-PDF/Browserdruck aus gespeichertem Modell, Variante erhalten. Erzwungene 503-Speicherantwort stoppt weiteren Export, kein lokaler Ersatz für fehlgeschlagene echte Speicherung.
- Automatische Vorschau meldet `build OK`; kein manueller Produktionsbuild oder Upload ausgeführt.

## Betriebsgrenzen
Die Vorschau erzeugt JSON/DXF lokal und PDF über echten Browserdruck; LaTeX benötigt den PHP-Berichtsdienst und ist dort nicht vorgetäuscht. Mit erreichbarem PHP wird auch in der Vorschau der echte Datensatz-/Exportpfad benutzt. Serverprofis benötigt weiterhin private Speicher-/KI-Konfiguration, PHP/HTTPS und für DWG den privaten isolierten Decoder. Keine Hostingzugangsdaten vorhanden: tatsächliche Serverprofis-Konfiguration, DWG-Isolation und vollständiger Release/Postbuild bleiben separat offen. Keine Veröffentlichung/DNS-Änderung und keine echte E-Mail.

Anonyme KI: Vorschau sendet nur validierte Geometrie ohne Projektname, Kontakte oder Hintergrunddateien. Produktion `recommend-open` nutzt bestehende CSRF/HMAC-Verbindung ohne Kundendatensatz. Öffentlicher Cloud-Browserzugang ist auf konkrete Projektvorschau/localhost/SLT-Origin eingegrenzt; Origin ist ausdrücklich keine Authentifizierung. Kein global garantiertes Cloud-Rate-Limit. Öffentliche Modellanfragen verbrauchen das bestehende KI-Kontingent. Modell und 2200-Ausgabetokenbudget unverändert.

Reproduktion: `scripts/room-planner-free-{free,mobile,php}-e2e.py`; PHP_BINARY für PHP-Test setzen. Screenshots/PDFs im temporären Browserordner, keine privaten Pläne. Vor Freigabe vollständigen CI-Release mit Prerender/Postbuild und die bestehende Hostingabnahme ausführen.
