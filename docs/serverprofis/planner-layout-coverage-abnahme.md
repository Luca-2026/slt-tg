# Layout, Abdeckung und Frontlautsprecher – 29.11.2026

## Umsetzung
- Kürzerer sichtbarer Titel, größere Raumansicht und einklappbare Herstellerquellen; CI unverändert.
- Kamera: transparente H/V-Flächen und Kanten bis zur tatsächlichen Raumwand, zusätzlich Kamerasicht auf Sitzhöhe (1,15 m). Gemeinsame 2D-/3D-Geometrie berücksichtigt vertikalen Nahbereich und Sichtunterbrechung durch L-Wände. Vertikale Bewertung nutzt optische Tiefe statt schräger Entfernung; Advisor und PHP verwenden dieselbe Regel.
- Mikrofon: MXA920-Standardquadrat 9,14 × 9,14 m auf Sitzhöhe, an realer Raumkontur beschnitten. Keine erfundenen Loben oder integrierten Audioreichweiten. Kamera und Mikrofon separat schaltbar, synchron in 2D/3D.
- Front-Zeilenlautsprecher und Front-Wandlautsprecher als zusätzliche generische Montagekategorien, initial links/rechts neben dem Display; verschiebbar, mit Stückzahl, Varianten, PHP-Persistenz und JSON/DXF/PDF/TeX-Ausgabe. Keine Hersteller-, Preis-, Richtwirkungs- oder Kompatibilitätsbehauptung; offene Kosten ausdrücklich nicht kostenlos.
- Vorhandenes Firmenlogo auf einer eigenen Displaytextur, transparente Quellränder entfernt. Textureinblendung nach Bildladen benötigt einen Materialneustart; Browserprüfung bestätigte lesbares Logo in Übersicht und Teilnehmerblick.
- Bestehende Kamera-/Teilnehmersteuerung, freier Zugang und Kontaktpflicht erst bei Export erhalten.

## Abnahme
- Vollständiges Vitest: Exit 0, 32 Dateien, 193 Tests; sieben neue Regeln für L-Kontur, MXA920-Fläche, unbekannte Reichweiten, vertikale Sicht, Advisor-Parität und Frontlautsprecher.
- `scripts/room-planner-api.test.mjs`: Exit 0, drei Abnahmen (JSON, SQLite, negative Konfiguration). Beide Fronttypen tatsächlich gespeichert und aus gespeichertem Stand als JSON/DXF/TeX/PHP-PDF gelesen.
- `scripts/room-planner-layout-e2e.py`: Exit 0 bei 927×841 Desktop und 390×844 Touch. Tatsächliche Positionsänderung eines Frontlautsprechers, Abdeckungsschalter, Variante wieder laden, Kontaktpflicht, lokale JSON/DXF und dreiseitiges A4-Browser-PDF. Keine Kontaktübermittlung, keine Kundenanlage, keine Laufzeitfehler oder horizontale Überbreite.
- Sichtprüfung der Browserbilder bestätigte Flächen, Stühle, Displaylogo und Frontzeilen. Grafik läuft im Test über Chromium-Softwaregrafik; reale Kunden-GPU nicht separat geprüft.
- Echte anonyme GPT-6.1-Terra-Bewertung mit Frontauswahl erfolgreich; Auswahl wurde nicht automatisch überschrieben. Cloud-Funktion nur zur Vertrags-/Geometrieparität aktualisiert, Quellhash 3fc1238f1fc5338769e512133600e760495c2645b0c49034d219254bff63a2f7.
- Vorschau: letzter beobachteter automatischer Build erfolgreich. Kein manueller Produktionsbuild, kein Website-Upload oder Publishing.

## Grenzen
- Fronttypen bleiben generische Kategorien ohne verifiziertes Produkt; daher keine nominelle Abdeckungsfläche und keine automatische KI-Produktempfehlung dafür. Die KI wählt weiterhin ausschließlich vorhandene verifizierte Katalogketten, Übernahme bleibt ausdrücklich.
- MXA920-Fläche und VXC4-Projektion sind geometrische Planungshinweise, keine Schallfeld-/Sprachverständlichkeitsberechnung. Raumakustik und tatsächliche Herstellerkonfiguration erfordern Fachprüfung.
- PHP-Fallback-PDF und TeX-Quelle geprüft; keine neue echte LaTeX-Kompilierung in diesem Auftrag.
- Serverprofis-Hosting, DWG-Isolation und vollständiger Produktionsrelease bleiben die bereits dokumentierten separaten Hosting-/CI-Abnahmen. Keine reale E-Mail, keine DNS-Änderung.
