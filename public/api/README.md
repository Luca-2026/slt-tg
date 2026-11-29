# Selbsthostbarer Konferenzraumplaner für Serverprofis

Die Dateien in diesem Verzeichnis werden von Vite unverändert nach `dist/api/` kopiert. Der statische Prerender-/Postbuild-Server führt PHP **nicht** aus; dafür ist ein separater Hosting-Test mit PHP erforderlich.

## Voraussetzungen

- PHP 8.1 oder neuer, JSON und Session-Unterstützung.
- Optional `pdo_sqlite`; ohne SQLite arbeitet dieselbe Ablage mit einer exklusiv gesperrten JSON-Datei und atomarem Ersetzen.
- Schreibzugriff auf ein Verzeichnis **außerhalb des öffentlichen Webroot**.
- Optional LaTeX: `pdflatex`, `proc_open` und die Template-Pakete einschließlich TikZ/PGF, booktabs, geometry, xcolor und tools sowie T1-Schriften (z. B. cm-super). Das TeX-Binärverzeichnis muss im Prozess-PATH liegen. Ohne ausdrückliche Aktivierung wird LaTeX nie ausgeführt.

## Konfiguration über die Hosting-Umgebung

```text
SLT_PLANNER_STORAGE=/home/slt/private/room-planner.sqlite
SLT_PLANNER_REVIEW_TOKEN=<mindestens 24 Zeichen, als Hosting-Secret>
```

Für gewöhnliches PHP-Hosting ohne SQLite:

```text
SLT_PLANNER_STORAGE=/home/slt/private/room-planner.json
```

Ohne `SLT_PLANNER_STORAGE` wird ein `slt-private`-Ordner neben dem öffentlichen Webroot verwendet. Für den Produktivbetrieb ist ein ausdrücklich gewählter, geschützter Pfad zu setzen. Keine Zugangsdaten im Repository oder im Frontend hinterlegen.

## Einrichtung ohne Umgebungsvariablen (Shared Hosting)

Die API liest alternativ `slt-private/room-planner-config.json` **neben** dem öffentlichen Webroot, nicht darin. Beispiel: öffentliche Dateien unter `/home/konto/public_html`, private Konfiguration unter `/home/konto/slt-private/room-planner-config.json`. Bei abweichendem Verzeichnis über `SLT_PLANNER_CONFIG` den absoluten privaten Dateipfad setzen. Die mitgelieferte leere Vorlage liegt ausschließlich im Quellprojekt unter `docs/serverprofis/room-planner-config.example.json`; sie ist kein aktivierter Speicher und enthält keine Zugangsdaten.

1. Privates Verzeichnis anlegen (0700 bzw. 0750 für den PHP-Benutzer). Leere Vorlage dorthin kopieren und `room-planner-config.json` nennen (0600 bzw. 0640). Niemals ausgefüllte Dateien nach `public/`, `dist/`, Git oder in den Chat kopieren.
2. `SLT_PLANNER_STORAGE` auf den absoluten privaten Pfad `…/slt-private/room-planner.json` setzen; bei vorhandenem PDO SQLite optional `.sqlite`. Eine gewählte SQLite-Datei wird ohne SQLite-Unterstützung nicht als JSON umgedeutet.
3. Vorhandenen gemeinsamen Schlüssel in `SLT_PLANNER_AI_PROXY_SECRET` eintragen. Er bleibt in Lovable Cloud unverändert; keinen neuen abweichenden Schlüssel erzeugen. Ist er verloren, ausschließlich über den sicheren Änderungsdialog ersetzen und denselben neuen Wert auf Serverprofis setzen.
4. Die HTTPS-Aufrufadresse der bereitgestellten Cloud-Funktion `room-planner-advice` aus den Funktionsdetails in `SLT_PLANNER_AI_URL` eintragen. Keine Browseradresse und kein `/api/`-Pfad. Die Adresse gehört in die private Betriebskonfiguration.
5. `SLT_PLANNER_REVIEW_TOKEN` darf zunächst leer bleiben: Kundenplanung und Exporte funktionieren unabhängig davon, die interne Prüfliste bleibt gesperrt. Für die Prüfliste einen separat sicher hinterlegten Prüfschlüssel verwenden; niemals den KI-Schlüssel wiederverwenden. LaTeX bleibt mit `SLT_PLANNER_LATEX: "0"` optional; PHP liefert trotzdem ein PDF.
6. Die vollständigen freigegebenen Exportdateien inklusive **aller** `api/room-planner-*`-Dateien und `.htaccess` auf dem PHP-Hosting bereitstellen. PHP 8.1+, Sessions und HTTPS müssen aktiv sein. Keine statische Dateivorschau verwenden: sie kann PHP nicht ausführen. Umgebungsvariablen haben Vorrang vor gleichnamigen JSON-Werten.

Die API prüft den Speicher tatsächlich auf Sperren, Lesen, Schreiben und atomaren Dateiaustausch; reine Verzeichnisexistenz schaltet die eigene Planung nicht mehr frei. Öffentliche Pfade und Speicher-Symlinks werden abgewiesen. Fehler liefern keinen bestätigten Erfolg und keinen Download. Bestehende Datensätze werden bei der Bereitschaftsprüfung nicht verändert.

Optionaler lokaler CLI-Check (Datei aus `scripts/` im privaten Quellverzeichnis, nicht öffentlich installieren):

```sh
SLT_PLANNER_CONFIG=/absoluter/privater/pfad/room-planner-config.json php scripts/check-room-planner-hosting.php
```

Der Check gibt weder Schlüssel noch Pfade oder andere Konfigurationswerte aus. Exit 0 bestätigt lokale Speicher-/Konfigurationsvoraussetzungen, **nicht** die externe KI-Erreichbarkeit, Cookie-Auslieferung oder PHP-Ausführung im Web. Auf dem Hosting zuerst `/konferenzraumplaner` öffnen: Kontaktanlage darf erst nach echter Speicherbestätigung entsperren. Anschließend mit autorisierten synthetischen Angaben Speicherung, Wiederlesen in der Prüfliste und PDF/JSON/DXF/LaTeX prüfen. Keine echten Kundendaten für die Abnahme verwenden. Die Lovable-Vorschau bleibt ohne PHP erwartungsgemäß gesperrt.

## LaTeX-PDF optional

```text
SLT_PLANNER_LATEX=1
SLT_PLANNER_PDFLATEX=/absoluter/pfad/zu/pdflatex
```

Der Prozess wird ohne Shell, mit `-no-shell-escape`, Zeitlimit, privatem temporärem Verzeichnis und anschließender Bereinigung gestartet. Sämtliche Nutzertexte werden für LaTeX escaped. Schlägt die Ausführung fehl oder ist sie nicht freigeschaltet, erzeugt PHP ein eigenes PDF ohne externen Dienst; `X-Report-Engine` zeigt `latex` oder `php-fallback`.

Echter lokaler Abnahmetest mit installiertem Compiler und ausschließlich synthetischen Kontaktdaten:

```sh
PHP_BINARY=/pfad/zu/php SLT_PLANNER_PDFLATEX=/pfad/zu/pdflatex \
  node --test --test-concurrency=1 scripts/room-planner-latex.test.mjs
```

Der Test kompiliert den vom gespeicherten Modell erzeugten Bericht und verlangt anschließend `X-Report-Engine: latex` bei der API-PDF-Ausgabe; ein stiller PHP-Fallback besteht diesen Test nicht. Optional speichert `SLT_LATEX_TEST_OUTPUT` Beispiel-PDF, TeX-Quelle und Prüfprotokolle in einem lokalen Testverzeichnis.

## Sicherheit und Datenverhalten

- Alle Aktionen verwenden `POST` und JSON; keine Kontaktdaten in Query-Strings.
- Öffentliche Demo benötigt keinen Datensatz. Eigene Planung wird erst nach bestätigtem Speichern freigeschaltet.
- Neue Datensätze erhalten eine UUID und einen zufälligen Bearbeitungsnachweis; nur dessen SHA-256-Hash wird gespeichert.
- Sitzungs-CSRF ist für Speicherung, Bericht und Prüfliste erforderlich. Das Session-Cookie ist HttpOnly und SameSite=Lax.
- Die Prüfliste verlangt zusätzlich `Authorization: Bearer …`; der Schlüssel wird nicht im Browser dauerhaft gespeichert.
- Lokal importierte Grundrisse werden nicht hochgeladen und nicht gespeichert.
- Es werden keine E-Mails versendet. Planung und Berichte bleiben selbsthostbar; die optionale KI nutzt auf Nutzerwunsch Lovable Cloud.
- Aufbewahrung, Löschung, Backups, TLS, Berechtigungen und Datenschutzfreigabe sind vor Produktivbetrieb durch den Betreiber festzulegen.

## Lovable Cloud für KI-Empfehlungen

Die geometrische Katalog-Vorauswahl läuft ohne KI-Verbindung. Die ausdrücklich gewählte Lovable-Cloud-KI verwendet die serverseitige SDK-Funktion mit GPT-6.1 Terra. Der Planungsspeicher, die Kontaktanlage, Prüfliste und Berichte bleiben auf Serverprofis; es wird keine Cloud-Datenbank für Kundendaten angelegt.

Die bereitgestellte Funktion `room-planner-advice` verlangt einen HMAC-Nachweis des PHP-Planungsservers. Im sicheren Secret-Dialog `SLT_PLANNER_AI_PROXY_SECRET` erzeugen und denselben Wert in der Serverprofis-Hosting-Umgebung setzen. Der Schlüssel darf niemals ins Frontend oder Repository. Zusätzlich dort `SLT_PLANNER_AI_URL` auf die vollständige HTTPS-Funktionsadresse der Cloud-Integration setzen; die konkrete Adresse gehört in die geschützte Betriebskonfiguration, nicht in Kundenhinweise. Der Cloud-Modellschlüssel bleibt ausschließlich in Lovable Cloud.

Voraussetzungen: PHP-cURL, gültige TLS-Zertifikatsprüfung, ausgehendes HTTPS zur Cloud und mindestens 60 Sekunden erlaubte PHP-Laufzeit. HTTP ist ausschließlich für Loopback-Abnahmemocks zugelassen. Keine URL-Zugangsdaten oder Redirects. Ohne passenden gemeinsamen Schlüssel bleibt KI deaktiviert und die geometrische Vorauswahl nutzbar.

KI nur mit bestätigter Kontaktanlage, CSRF und Bearbeitungsnachweis. Vor der Bewertung wird der aktuelle Plan gespeichert und daraus serverseitig das Modell gelesen. Übermittelt werden ausschließlich Maße, Bestuhlung und Gerätepositionen; keine Kontakte, Raum-/Firmen-/Dateinamen, IDs, Bearbeitungsschlüssel oder importierten PDF-/Bilddateien. Die Cloud validiert das Modell erneut und berechnet die Katalogprüfung unabhängig. Die KI erkennt keine Wände/Türen aus Bildern, sondern bewertet das kalibrierte parametrische Modell. Nur feste Katalogkandidaten sind zulässig. Budget und Stückliste bleiben deterministisch, nie KI-generiert.

HMAC umfasst Zeitstempel, zufällige Nonce und den exakten Anfragetext. Zeitfenster 60 Sekunden; Nonce-Wiederholungen werden zusätzlich pro Cloud-Instanz abgewehrt (kein instanzübergreifender Replay-Speicher). TLS und Schutz des Hosting-Schlüssels sind verpflichtend. PHP begrenzt auf eine KI-Anfrage je Sitzung in 20 Sekunden; Antwortlimit 64 KiB, Transportlimit 60 Sekunden. Keine automatische Wiederholung unklarer Modellfehler; keine stille Geräteübernahme. Änderungen am Raum machen die sichtbare KI-Antwort ungültig. Der echte KI-End-to-End-Lauf mit synthetischem Modell und temporärem lokalem PHP-Speicher wurde nach Secret-Konfiguration bestätigt; die produktive Serverprofis-Verbindung wurde nicht verändert und muss vom Betreiber separat konfiguriert und abgenommen werden.

Vorauswahl-Heuristiken: externe Audiokette ab mehr als acht Plätzen oder vier Metern Kameradistanz bevorzugt, Display-Planansatz 75/86/98 Zoll nach maximaler Sitzdistanz (4/7 m). Dies sind keine Herstellergrenzen oder Akustik-/Lesbarkeitsnachweise. Bildwinkel und separate geometrische Audioflächen bleiben im bestehenden Katalog. KI-Ergebnisse sind unverbindliche Vorplanung, keine Ausführungsfreigabe.

## Austauschformate

- **DXF:** echte R12-artige ENTITIES mit Linien, Kreisen und Texten aus dem Raummodell.
- **JSON:** gespeicherter Raum und Varianten ohne Kontakt, Bearbeitungsschlüssel oder private Hintergrunddateien.
- **DWG:** nicht implementiert; ausdrücklich nur Fachprüfung/Konvertierung außerhalb des Planers.
- **PDF:** LaTeX optional, ansonsten PHP-PDF-Fallback; zusätzlich Browserdruck.
- **LaTeX:** herunterladbare, escaped `.tex`-Vorlage zur lokalen Weiterverarbeitung.

Alle vier Datei-Exporte kommen aus derselben besitzgeprüften PHP-Ablage; das Frontend speichert davor den aktuellen Stand. Vom Browser mitgesendete Ersatzmodelle werden für Exporte nicht verwendet. Browserdruck bleibt eine ausdrücklich angeforderte lokale Ansicht nach bestätigter Speicherung.

## PDF/DWG-Dateieinstieg und echte Raumkonturen

PDF.js rendert die gewählte Seite ausschließlich im Browser. Geschlossene gerade Vektorpfade werden übernommen; ansonsten segmentiert ein lokaler Worker geschlossene helle Rasterflächen. Keine PDF/Bilddatei wird zur Cloud geschickt. Seitenwahl, Raumwahl, Eckpunktkorrektur (Ziehen oder Koordinaten), Referenzstrecke in Metern und Höhe sind vor Übernahme verfügbar. Ohne bestätigten Maßstab ist die automatische 3D-Vorschau ausdrücklich nur eine angenommene Größe. Planung und Varianten sind frei nutzbar; Kontaktanlage und besitzgeprüfte Speicherung werden ausschließlich vor Export/Druck erforderlich. Eine bestätigte einfache Polygonkontur wird in Meterkoordinaten gespeichert, in Varianten kopiert und in 2D/3D, Sitzplatz-/Sichtbewertung, PHP-PDF, LaTeX und DXF verwendet; die Breite/Länge sind nur die Extents, kein Rechteckersatz.

**DWG ist eine zusätzliche Hostingvoraussetzung, keine aktivierte Cloud-Leistung.** `SLT_PLANNER_DWGREAD` bezeichnet einen absoluten privaten ausführbaren Konverter-/Wrapperpfad. Es wird kein GPL-Decoder/WASM im Websitepaket mitgeliefert und kein Kauf-/Cloud-Dienst eingeschaltet. Der getestete Decoder ist GNU LibreDWG 0.13.4.8200, GPL-3.0-or-later. Bei Weitergabe von LibreDWG gelten dessen Lizenz-, Copyright- und entsprechenden Quellcodepflichten; getrennte Ausführung hebt diese Pflichten nicht auf. Eigene Lizenzprüfung vor Installation/Weitergabe erforderlich. PDF-Libraries bleiben bei ihren bestehenden Lizenzen (PDF.js Apache-2.0, d3-contour ISC, simplify-js BSD-2-Clause).

Produktionsbetrieb: LibreDWG privat auf einem Linux-System installieren und **isoliert** ausführen. `scripts/dwgread-isolated.sh` ist eine private Beispielhülle für `/usr/bin/dwgread` und `/usr/bin/bwrap`: getrennte Netzwerk-/Prozess-/Dateisystem-Namespaces, kein Zugriff auf Betriebskonfiguration/Planungsspeicher, 512 MiB virtueller Speicher, CPU-/Dateigrößenlimits. Die PHP-API übergibt nur PATH/LANG, nie gemeinsame Schlüssel, Kontaktdaten oder den Originalnamen. Nur der zufällige 0700-Temporärordner wird beschreibbar eingebunden; die Hülle muss `exec` verwenden. Der API-Aufruf läuft maximal 20 Sekunden, das Ergebnis ist auf 20 MB und 30 Konturen/128 Punkte begrenzt, Dateien werden auch nach Fehlern gelöscht. PHP `post_max_size` muss mindestens `32M`, `display_errors=Off` und `proc_open` verfügbar sein; die tatsächliche Dateiobergrenze bleibt **25.000.000 Bytes**. Webserver-/Tariflimits dürfen strenger sein und ergeben keinen Importerfolg. Ohne Linux-Namespaces/isolierten Konverter auf dem Tarif DWG nicht aktivieren. Separates eigenes PHP-Hosting/Container ist möglich, benötigt aber eine gesonderte lokale Betreiberintegration; hier wird kein externer Uploaddienst eingerichtet.

Angenommene Header: AC1014 (R14), AC1015 (2000), AC1018 (2004), AC1021 (2007), AC1024 (2010), AC1027 (2013), AC1032 (2018). **Tatsächlich mit binärer Fixture geprüft: R2000/AC1015.** Andere Header sind Decoderkandidaten, keine garantierte Objektrekonstruktion. LibreDWG kann insbesondere neuere/proprietäre Objekte überspringen. Unterstützt sind gerade geschlossene LWPOLYLINE-Konturen und unzweideutige geschlossene LINE-Ketten im Modellbereich. Kurven/Bulges, Block-/XRef-Transformationen, 3D-Solids, mehrgeschossige Rauminterpretation und ältere POLYLINE-Objekte werden nicht als vollständige Räume behauptet. INSERT-Einheiten 4/5/6/7 entsprechen mm/cm/m/km; unbekannte Einheiten erzwingen eine Referenzstrecke. Fehlende/fehlerhafte Dekodierung liefert einen Fehler ohne Rechteckfallback.

PDF-Grenzen: maximal 1000 Pixel längste Analyseseite; Schrift/Möbel/Zeichnungsrahmen können als Kandidat erkannt werden, Scan-Wandstärken und Türöffnungen beeinflussen die Kontur. Keine semantische Architektur-KI, keine zuverlässige automatische PDF-Maßeinheit, keine Kurvenapproximation oder Polygone mit Innenlöchern. Solche Kandidaten werden ausgelassen bzw. müssen korrigiert werden; ausgewählte Konturen müssen einfach und mindestens 3×3 m, höchstens 20×25 m sein. Höhe 2,4–6 m ist eine bearbeitbare Annahme. Sitzplätze außerhalb eines verwinkelten Raums und Sichtlinien durch Wände werden negativ bewertet, nicht still in die Boundingbox hineingerechnet. Tischzentren liegen im Raum; vollständige Möbelgrundfläche/automatische Kollisionsfreiheit ist nicht zugesichert.

## Freie Planung, Kontakt erst beim Export

Die Oberfläche ist unabhängig von PHP/Speicherbereitschaft sofort bearbeitbar: Parameter, Import, 2D/3D, Kameraperspektiven, geometrische Empfehlungen und Varianten. Das Kontaktformular erscheint nur nach Auswahl einer Ausgabe. Auf Serverprofis bleibt die Erzeugung eines Kundendatensatzes plus besitzgeprüfte Speicherung Voraussetzung für jede Datei-/Druckausgabe; bei 4xx/5xx kein Download, Eingaben bleiben erhalten. In der Lovable-Entwicklungsvorschau werden Kontakte nur im Sitzungsspeicher der Seite gehalten, Raummodell/Varianten lokal mit Rückleseprüfung gespeichert und JSON/DXF/Browser-PDF ausgegeben. Keine PHP-Annahme wird simuliert; LaTeX benötigt PHP und ist in der Vorschau nicht aktiviert.

`recommend-open` prüft anonyme Geometrie mittels bestehendem CSRF-/HMAC-Pfad auch ohne Kundendatensatz. Private Daten und Name werden entfernt. Die Vorschau nutzt die öffentlich beabsichtigte Geometrie-Schnittstelle der bestehenden Cloud-Funktion (nur konkrete Projekt-Vorschau, localhost und SLT-Domain als Browserursprünge). Origin ist keine Authentifizierung; die Funktion ist ausdrücklich für öffentliche anonyme Planungsanfragen gedacht. Strikte Geometrievalidierung lehnt Bilder, Kontakte und Zusatzfelder ab; Modell/Budget bleiben unverändert. Der bestehende HMAC-Pfad und seine Replay-Prüfung bleiben für Serverprofis erhalten. Kein global verlässliches Cloud-Rate-Limit zugesichert; öffentliche KI-Aufrufe verbrauchen das bestehende KI-Kontingent.

Wände haben in allen Ansichten die gespeicherte volle Höhe; die Übersicht verwendet transparente Wände, damit die Einrichtung bedienbar bleibt. Keine Begrenzung auf 0,45 m mehr. Ein geänderter Höhenparameter aktualisiert Wände und Deckenhardware, ohne Teilnehmer-/Gerätekamerablick unaufgefordert zurückzusetzen.
