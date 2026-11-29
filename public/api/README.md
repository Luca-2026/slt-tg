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
- Es werden keine E-Mails versendet und keine Cloud-Dienste benötigt.
- Aufbewahrung, Löschung, Backups, TLS, Berechtigungen und Datenschutzfreigabe sind vor Produktivbetrieb durch den Betreiber festzulegen.

## Formate

- **DXF:** echte R12-artige ENTITIES mit Linien, Kreisen und Texten aus dem Raummodell.
- **DWG:** nicht implementiert; ausdrücklich nur Fachprüfung/Konvertierung außerhalb des Planers.
- **PDF:** LaTeX optional, ansonsten PHP-PDF-Fallback; zusätzlich Browserdruck.
- **LaTeX:** herunterladbare, escaped `.tex`-Vorlage zur lokalen Weiterverarbeitung.
