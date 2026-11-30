# Raumplaner: SEO-Gegenprüfung und Grenzen

Öffentliche Prüfung am 30.11.2026. Ziel: https://raumplaner.slt-tg.de/.

## Direkt verlinken statt iframe

Die Hauptwebsite verlinkt den eigenständigen Planer direkt. Das erhält seine volle Arbeitsfläche, vermeidet iframe-Scrollprobleme und macht das Ziel als normalen Link für Crawler erreichbar. Die Hauptwebsite besitzt weiterhin eine ausführliche statische Einführungsseite `/konferenzraumplaner` mit eigenem Canonical und Rückverbindungen zu den Leistungsseiten. Ein iframe würde dessen Inhalt nicht zu indexierbarem Hauptwebsite-Inhalt machen.

## Ergebnisse auf der Subdomain

| Prüfung | Beobachtung | Bewertung |
|---|---|---|
| HTTPS | 200, gültige Browserverbindung | Erreichbar |
| HTTP | 200 statt Weiterleitung auf HTTPS | Offen: 301 ergänzen |
| Titel | „Raumplaner Medientechnik \| SLT Technology Group“ | App-spezifisch |
| Description | Inhaltlich passende Beschreibung von 3D-Raumplanung | Vorhanden; keine Rankingzusage |
| H1 | „Planen Sie Ihren Besprechungsraum.“ | Vorhanden; auf 390 px per CSS verborgen |
| Canonical | Keiner im HTML oder nach Darstellung | Offen |
| Open Graph / Twitter | Keine entsprechenden Tags gefunden | Offen: Vorschau-Metadaten |
| robots.txt | `User-agent: *`, `Disallow: /api/` | Hauptseite nicht gesperrt; Sitemap-Verweis fehlt |
| sitemap.xml | HTTP 404 | Offen |
| Statischer Inhalt | Rohes main enthält nur 57 Wörter; große Teile entstehen nach JavaScript-Ausführung | Indexierbare Beschreibung statisch ausliefern |
| JSON-LD | Kein Schema im gelesenen HTML | Optionale Ergänzung; kein Indexierungsbeweis |
| Desktop / Tablet / Mobil | 1440, 927 und 390 px geprüft; 3D sichtbar, keine horizontale Überbreite | Bestanden; mobil zunächst Drehhinweis |
| Echte Interaktion | Raum auf 9 × 7 m geändert, Anzeige 63 m² und Szene aktualisiert | Bestanden |
| Datenblatt | Ohne Kontakt geöffnet, Raumdaten und Druck-Schaltfläche sichtbar | Erreichbar; eigenständiges Verhalten, keine Änderung vorgenommen |
| Anfrage | Formular sichtbar; Name/E-Mail Pflicht, Firmenname/Ort freiwillig | Keine Übermittlung getestet |

Keine aktuelle Google-Indexierung, Rankings oder Suchanfragen über Search Console geprüft. Gespeicherte Lovable-SEO-Scannerstände waren veraltet und wurden nicht als aktuelle Bewertung oder „behoben“ ausgegeben. Der Datenblatt-/Druck-/KI-/Versandablauf ist nicht vollständig bis zum serverseitigen Abschluss geprüft; ein echtes Datenblatt wurde angezeigt, aber kein Kontakt versendet, keine privaten Pläne hochgeladen und kein KI-Auftrag ausgeführt.

## Konkreter Auftrag für Claude Code

Die folgenden Änderungen gehören **in das eigenständige Raumplaner-Projekt**, nicht in die `.htaccess` der Hauptwebsite:

1. Im statischen `<head>` genau einen Canonical setzen:

```html
<link rel="canonical" href="https://raumplaner.slt-tg.de/">
<meta property="og:title" content="Raumplaner Medientechnik | SLT Technology Group">
<meta property="og:description" content="Besprechungs- und Konferenzräume online in 3D vorplanen: Raummaße, Einrichtung, Display, Audio und Video gemeinsam abstimmen.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://raumplaner.slt-tg.de/">
<meta name="twitter:card" content="summary">
```

2. Auf **der Subdomain** vor bestehende Dateiauslieferungsregeln eine hostgebundene HTTP-Weiterleitung ergänzen, ohne deren bestehende `.htaccess` zu ersetzen:

```apache
RewriteEngine On
RewriteCond %{HTTP_HOST} ^raumplaner\.slt-tg\.de$ [NC]
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://raumplaner.slt-tg.de%{REQUEST_URI} [R=301,L]
```

3. Eine `sitemap.xml` für die tatsächlich öffentlichen indexierbaren Seiten anlegen. Bekannt ist hier nur die Startseite; keine API-, Freigabe-, persönlichen Plan- oder Kontakt-URLs aufnehmen und keine Änderungsdaten erfinden:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://raumplaner.slt-tg.de/</loc></url>
</urlset>
```

4. `robots.txt` um `Sitemap: https://raumplaner.slt-tg.de/sitemap.xml` ergänzen. Bei vorhandenen speziellen persönlichen Freigaben zuerst deren Indexierungsregeln klären.
5. Eine kurze, echte Raumplanerbeschreibung mit sichtbarer H1 auch ohne JavaScript und auf Mobilgeräten bereitstellen. Keine versteckten Suchworttexte, keine pauschalen Produkt-/Abdeckungsversprechen. Das eigentliche Tool weiter als erster Nutzungsbereich.
6. Danach HTTP → HTTPS, Canonical, Sitemap, ohne-JavaScript-HTML und mobile H1 erneut prüfen. Eine bestätigte Domain-Property in Google Search Console und deren Live-Prüfung können die Indexierung klären; eine reine Seitenprüfung kann dies nicht.

Diese Änderungen wurden **nicht** auf der Subdomain ausgeführt: kein Zugriff auf deren Claude-Code-Quellcode oder Hostingverwaltung vorhanden. Der Hauptwebsite-Upload behebt sie nicht.
