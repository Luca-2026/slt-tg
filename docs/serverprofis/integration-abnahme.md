# Serverprofis-Planer: Integrationsabnahme, 29.11.2026

## Umgesetzt

- Der vorhandene gemeinsame Cloud-KI-Schlüssel bleibt unverändert; Nutzer hat bestätigt, dass er ihn selbst auf Serverprofis eintragen kann. Kein Schlüssel gelesen, angezeigt, erzeugt oder ersetzt.
- PHP lädt Einstellungen aus Umgebungsvariablen oder einer privaten JSON-Datei außerhalb des öffentlichen Webroots. Umgebungswerte haben Vorrang; ungültige oder explizit fehlende Konfiguration wird abgewiesen.
- JSON- und SQLite-Speicher prüfen ihre tatsächliche Schreib-/Sperrfähigkeit. JSON prüft Lesen und atomaren Austausch mit einer temporären Testdatei ohne Kundendatensatz. Bestehende leere/kaputte Speicherdateien werden nicht als leerer gesunder Speicher interpretiert. Öffentliche Speicherpfade und Symlinks sind gesperrt; SQLite wird ohne PDO SQLite nicht still als JSON verwendet.
- JSON, DXF, LaTeX und PDF werden jetzt aus dem besitzgeprüften gespeicherten Datensatz heruntergeladen. Frontend speichert vorher. Kein Ersatzmodell im Exportaufruf, keine Kontakte oder Bearbeitungsschlüssel im JSON, kein privater Grundriss in Exporten oder KI.
- Fehler beim Speichern erzeugen JSON-Fehler statt PHP-HTML bzw. falschem Erfolg. Falsche Export-Inhaltstypen werden im Frontend abgewiesen.
- Hostinganleitung und leere Konfigurationsvorlage liegen in `public/api/README.md` und `docs/serverprofis/room-planner-config.example.json`. CLI-Prüfung: `scripts/check-room-planner-hosting.php`.

## Geprüft

- PHP 8.4: drei API-Abnahmen, alle bestanden, ohne übersprungene Tests. JSON und PDO SQLite: Kontaktvalidierung, CSRF, Besitzerprüfung, Änderung, Varianten, geschützte Prüfliste, JSON/DXF/TeX/PDF, Neustart und Wiederlesen. Zusätzliche Negativprüfung: öffentlicher Speicher, kaputtes JSON, fehlende konfigurierte Datei und kaputter Planungsspeicher.
- Vitest: 28 Testdateien, **167 Tests bestanden**, Exit 0.
- Gezielter Chromium-Lauf: reale lokale PHP-API mit privater JSON-Konfiguration über denselben Browser-API-Pfad; vollständiger synthetischer Kontakt bestätigt, Bearbeitung entsperrt, Breite auf 8 m geändert, JSON/DXF/PDF/TeX heruntergeladen und überprüft. Druckbericht angefordert und Screenshot geprüft. Keine Seitenfehler. Browsertransport lokal weitergeleitet, kein Serverprofis-Zugriff.
- PHP-PDF: gültiges zweitseitiges A4-PDF, Grundriss und räumliche Modellansicht per `pdfinfo` und `pdftotext` bestätigt.
- Cloud-Funktion erreichbar: unsignierter leerer POST wird korrekt mit HTTP 403 abgewiesen. Keine KI-Inferenz und keine echten Kontaktanfragen in diesem Auftrag.
- Letzter Vorschau-Build-Eintrag: `build OK`. Kein manueller Produktionsbuild, kein Upload, keine Veröffentlichung, keine DNS-Änderung.

## Grenzen / Betreiberaktion

1. Privates Verzeichnis neben dem öffentlichen Webroot anlegen; Konfigurationsvorlage nur dort befüllen. Vollständige Schritte in `public/api/README.md`.
2. Absoluten privaten Speicherpfad, vorhandenen gemeinsamen Schlüssel und HTTPS-Funktionsadresse setzen; PHP-Sessions, cURL/TLS und Laufzeit prüfen. Die Cloud-Funktionsadresse aus den bereitgestellten Funktionsdetails übernehmen, nicht aus der Vorschauadresse ableiten.
3. Prüfliste benötigt optional einen **separaten** Prüfschlüssel. Der KI-Schlüssel darf dafür nicht wiederverwendet werden. Kundenplanung und Exporte benötigen die Prüfliste nicht.
4. Alle freigegebenen Exportdateien samt `api/` auf PHP-Hosting bereitstellen und dort mit autorisierten synthetischen Daten Kontaktanlage, Exporte und KI-Verbindung prüfen. Das muss der Nutzer selbst vornehmen; Hostingzugang wurde nicht bereitgestellt.
5. Die normale Lovable-Vorschau kann weiterhin kein PHP ausführen. Die getestete lokale Weiterleitung ist ausschließlich Abnahmeinstrumentierung, kein eingebauter Produktiv-Ersatz und kein Cloud-Speicher.
6. Der umfassende ältere Desktop-/Touch-E2E-Lauf überschritt in dieser Umgebung das Zeitlimit. Die fokussierte Browserabnahme des angefragten Speicher-/Exportflusses bestand anschließend. Eine neue vollständige Touch-/Kalibrierungsabnahme oder Release-Abnahme wird daraus nicht behauptet.
7. Echte Serverprofis-KI-End-to-End-Abnahme, Backups, Aufbewahrung/Löschung und Hostingrechte bleiben Betreiberaufgaben. Keine Produktivfähigkeit allein aus dem lokalen Test abgeleitet.