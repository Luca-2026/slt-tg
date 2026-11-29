# Displayposition, Tischgeräte und Verkabelung – 29.11.2026

## Ergebnis
- Breiten-/Längenänderungen erhalten relative Gerätepositionen; 7,2 → 12 m Breite hält das ursprüngliche Display in der Mitte bei x = 6 m. Bewusst seitliche Positionen bleiben proportional erhalten.
- Display erhält unabhängige gespeicherte Meterkoordinaten. Drag in 2D/3D oder numerische Eingabe verschiebt die Frontgruppe mit Kamera und optionalen Frontlautsprechern unter Erhalt ihrer Abstände. Tisch und Deckenlautsprecher bleiben unabhängig. Bewegung stoppt an Raumgrenzen, auch bei L-Konturen. Die Ausrichtung bleibt auf der bisherigen Frontachse; freie Displaydrehung wurde nicht beauftragt.
- Höhenbasierte Drag-Ebene mit Startoffset verhindert Sprünge beim Greifen höher montierter Geräte. Maus und echtes CDP-Touch in 3D bestätigten x 3,600 → 4,913 m (Desktop) bzw. 4,836 m (Mobil).
- Touchpanel und Tischanschlussfeld sind getrennte optionale Schalter; beide erscheinen auf der Tischoberfläche in 2D/3D und folgen dem Tisch. Ohne Auswahl werden keine Geräte oder Anschlussanforderungen behauptet.
- Verkabelungsanforderungen passen zu Kamera, Mikrofon, Wiedergabe und Tischoptionen: Strom, LAN/PoE, Bildsignal, USB/BYOM, DSP/AEC, Verstärkerleitungen, Infrastruktur und fachliche Freigaben. Keine erfundenen Trassen, Kabellängen oder Produktkompatibilitäten.
- Varianten und lokaler/PHP-Export erhalten Displaykoordinaten und boolesche Tischoptionen. Legacy-Pläne ohne neue Felder bleiben lesbar. PHP validiert Positionen und boolesche Werte. JSON, DXF, Browserbericht, PHP-PDF und TeX enthalten die ausgewählten Geräte; Kabelanforderungen stehen in den Berichten.
- Anonyme KI erhält weiterhin nur ihren bestehenden geometrischen Vertrag; neue Display-/Tischoptionen werden vor Cloud-Aufruf explizit entfernt. Frischeprüfung berücksichtigt sie dennoch, damit keine veraltete Empfehlung den aktuellen Modellstand überschreibt. Keine Cloud-Funktion geändert.

## Abnahme
- Vollständiges Vitest: Exit 0, 33 Dateien, 203 Tests. Zehn neue Regressionen für Breitenwechsel, bewusste Position, Displaygruppe, Grenzen, optionale Geräte, Tischbewegung, Snapshot/DXF, L-Import und Verkabelung.
- PHP API: Exit 0, JSON-/SQLite-Persistenz und negative Konfiguration bestanden. Neue Position/Optionen tatsächlich gespeichert und als Variante/JSON/DXF/TeX/PDF gelesen; falscher boolean und Display außerhalb L-Kontur mit 422 abgewiesen.
- `scripts/room-planner-devices-e2e.py`: Desktop 927×841 und Touch 390×844 bestanden, einschließlich 2D-Drag, Kamera-Nachführung, Tischgeräte, Varianten und JSON/DXF/dreiseitigem A4-Browser-PDF. Keine Laufzeitfehler und keine horizontale Überbreite.
- `scripts/room-planner-display-drag-e2e.py`: direkte 3D-Maus-/Touchbewegung auf dem tatsächlich projizierten Display, Positionsänderungen aus dem 2D-Modell zurückgelesen.
- Sichtprüfung bestätigte Logo, Displayposition, Tischgeräte und lesbare Verkabelungsanforderungen. Automatischer Vorschaubuild zuletzt erfolgreich.

## Grenzen
- Tischgeräte sind generische Planobjekte ohne festgelegtes Produkt, Anschlussmodule, Preis oder Plattformfreigabe. Produktwahl und Kabelauslegung bleiben fachlich offen.
- Keine neue echte LaTeX-Kompilierung oder Produktions-Release-Abnahme in diesem Auftrag. PHP-Fallback-PDF und TeX-Quelle geprüft. Browsergrafik via Chromium-Softwaregrafik, nicht reale Kundengrafikkarte.
- Kein Website-Publishing, Serverprofis-Upload, DNS-Wechsel oder E-Mail-Versand. Bereits offene Serverprofis-Hosting-/DWG-Isolationsabnahmen bleiben unverändert.
