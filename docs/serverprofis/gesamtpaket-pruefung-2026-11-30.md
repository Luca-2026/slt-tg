# Serverprofis-Gesamtpaket – Prüfbericht, 30.11.2026

## Umfang

Vollständige statische Hauptwebsite für https://www.slt-tg.de, einschließlich aktuellem Konferenzraum-Abo, Yealink-Produkten/Bildern, Regional-, Partner-, Referenz-, News-, Karriere- und Rechtsseiten. Der eigenständig veröffentlichte Raumplaner auf https://raumplaner.slt-tg.de/ wird direkt verlinkt, nicht überschrieben oder eingebettet.

Die Hauptwebsite enthält unter `/konferenzraumplaner` eine statische, indexierbare Einführung mit Selbst-Canonical. Die bisherige Lovable-Planeroberfläche und deren interne Prüfliste werden nicht mehr öffentlich angeboten. Das Upload-ZIP enthält keine alten PHP-Planerfunktionen. Die Konfiguration liefert für deren frühere Hauptwebsite-Adressen 410; der alte Prüflisten-Link wird dauerhaft auf den Einstieg umgeleitet.

## Prüfungen

- Gesamte vorhandene Vitest-Suite: **35 Dateien, 217 Tests bestanden**.
- Isolierte Upload-Arbeitskopie mit frischer `npm ci`-Installation; keine Repository-Metadaten und keine Abhängigkeiten im Upload-ZIP.
- Produktionslauf: Vite, vollständiges Chromium-Prerendering und zwingender Postbuild. Das Paket enthält keine reine leere SPA-Ausgabe.
- Statische Seitenkontrolle ohne JavaScript: exakt eine H1, mindestens 300 sichtbare Wörter je Inhaltsseite, keine doppelten Heroes, FAQ-Schema und korrektes selbstreferenzierendes www-Canonical. Die 404 wird gesondert auf 404/noindex geprüft.
- Separater Vergleich der tatsächlich exportierten Seiten mit und ohne JavaScript: höchstens 2 % Wortabweichung erlaubt.
- Statische Medienreferenzen auf Existenz überprüft: 698 Verweise, keine fehlende lokale Datei. Ein bereits vorhandenes Mux-Video bleibt extern und benötigt Internet; lokale Bild-/Font-Auslieferung wird beibehalten.
- Echter lokaler Apache-HTTPS-Test mit unveränderter `.htaccess`: Einstieg, Weiterleitungen, Crawlerdateien und 404/410. Alle 87 Sitemap-Seiten separat auf HTTP 200, H1 und Selbst-Canonical geprüft.
- Chromium-End-to-End: bei 1440, 927 und 390 px von der Hauptwebsite per neuem Tab zur veröffentlichten Subdomain. Raummaße dort tatsächlich auf 9 × 7 m geändert, 63 m² und aktualisierte Szene sichtbar. Kein horizontales Überlaufen, keine beobachteten Website-Laufzeitfehler.
- Desktop-/Mobilabbildungen des Einstiegs und der echten externen Planung visuell kontrolliert.
- ZIP auf Integrität, versteckte `.htaccess`, ungewollte Quellen/Abhängigkeiten und bytegleiche Inhalte geprüft. SHA256SUMS.txt enthält die Prüfsummen der hochzuladenden Dateien.

## Finale Exportwerte

- Finaler Produktionslauf: Exit 0; **90 vollständig vorgerenderte Seiten**.
- Postbuild: Exit 0; **91 statische Routen einschließlich 404 bestanden**.
- Sitemap: **87 indexierbare Hauptwebsite-URLs**, keine Prüflisten- oder API-URLs.
- Planer-Einstieg: **327 sichtbare Hauptinhalt-Wörter** im Postbuild.
- 698 lokale Medien-/Skript-/Fontverweise, keine fehlende Datei.
- Apache: 87 Sitemap-Seiten HTTP 200; 301-Weiterleitungen, echte 404 und stillgelegte API 410 bestätigt.

- Finale JS/no-JS-Paritätsprüfung: Exit 0; **90 Seiten**, maximale Wortabweichung **0.00 %**, keine Laufzeitfehler.
- Bereinigter Uploadbaum: **248 Website-Dateien**, bytegleich zum finalen Produktionsexport; keine alten PHP-Planerdateien, keine privaten Whitepaper, keine Repository-Metadaten oder Abhängigkeiten.
- ZIP: **252 Einträge**, rund **119,5 MB**; Integritätsprüfung und Prüfsummen bestanden.
- Das tatsächlich gepackte Website-Verzeichnis wurde zusätzlich bei 1440 und 390 px geöffnet: Planer-Link, vier Yealink-Bilder und Abo-Bild geladen, keine beobachteten Laufzeitfehler.

## Offene externe Punkte und Grenzen

Auf **raumplaner.slt-tg.de** fehlen aktuell Canonical, Open-Graph-/Twitter-Angaben und Sitemap; HTTP liefert 200 statt auf HTTPS weiterzuleiten. Große Teile des Planerinhalts entstehen erst mit JavaScript; die H1 ist auf 390 px verborgen. Konkrete Claude-Code-Korrekturen stehen in `RAUMPLANER-SEO-PRUEFUNG.md`. Ohne Quellcode-/Hostingzugriff konnte die Subdomain nicht geändert werden. Diese Punkte werden nicht durch das Hauptwebsite-Paket behoben.

Das unabhängige Datenblatt öffnet aktuell ohne Kontakt; Firma und Ort sind im dortigen Anfrageformular freiwillig. Keine Änderungen an diesem selbstgebauten Tool vorgenommen. Keine echte Anfrage/Bewerbung versendet, keine privaten Pläne hochgeladen, kein KI-Auftrag ausgeführt. Ein serverseitiger KI-/Mail-/PDF-Abschluss auf der Subdomain wurde nicht vollständig geprüft.

Google-Indexierung und Rankings sind nicht nachgewiesen; vorhandene Lovable-SEO-Scannerstände waren veraltet. Kein FTP-/SFTP-Upload, kein Deployment, keine DNS-Änderung, keine Datenbankmigration. Bestehende Bewerbungs-Sicherheitsbefunde sind außerhalb dieses Auftrags unverändert; das Paket ist keine umfassende Sicherheitsfreigabe.
