# Registrierte CV-Folgemigration – 29.11.2026

## Umfang und Projektkontext

Die befristete Einzelfreigabe gilt ausschließlich für das bestehende SLT-TG-Projekt. `supabase.project_info` bestätigte die Übereinstimmung von verbundenem Projekt, Sitzung und Client-Konfiguration mit dem in dieser Sitzung festgelegten Projektkontext. Keine anderen Projekte wurden angesprochen.

## Tatsächliche Migration und Nachweis

- Werkzeug: `lov_database.migration`, einmal ausgeführt.
- Tatsächliche Datei: `drizzle/migrations/0000_remove_legacy_cv_read_policy.sql`.
- Kennung / Journal-Tag: `0000_remove_legacy_cv_read_policy`.
- Journal-Index: `0`; Journal-Zeitkennung: `1795954191172`.
- Migrationscommit: `1a48cee`.
- Ergebnis: erfolgreich auf der verbundenen Projektdatenbank angewendet.
- Nach dem Speichern des Migrationscommits bestätigte `lov_database.migration_history(operation="inspect")` genau diesen Eintrag und `findings: []`; Historie konsistent, keine Reparatur ausgeführt.

Einziger ausgeführter Migrationsbefehl:

```sql
DROP POLICY IF EXISTS "Allow reading CVs" ON storage.objects;
```

Die Datei enthält ausschließlich diesen Befehl und stimmt mit dem dokumentierten Entwurf überein. Der Entwurf `docs/pending-migrations/20261129113800_remove_legacy_cv_read_policy.sql` bleibt unverändert erhalten; sein Dateiname ist nicht die Kennung der tatsächlich registrierten Migration.

## Prüfung ohne Bewerbungsdaten

Vorher und nachher wurde ausschließlich der Policy-Katalog gelesen:

```sql
SELECT policyname FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname = 'Allow reading CVs';
```

Beide Abfragen lieferten keine Zeilen. Die bereits entfernte Leseregel wurde nicht erneut verändert; die registrierte Folgeänderung entfernt sie auch bei einem Neuaufsetzen nach historischen Migrationen. Bewerbungsdateien und Bewerbungsdatensätze wurden nicht geöffnet oder gelesen.

## Begleitdateien und Grenzen

Das Migrationswerkzeug erzeugte sein Drizzle-Journal, Snapshot, Konfiguration und leere Schema-Platzhalterdatei und ergänzte die benötigten Entwicklungsabhängigkeiten einschließlich Bun-Lockfile automatisch. Generierte Vorschau-Auth-Dateien wurden nicht direkt bearbeitet. Das npm-Lockfile wurde lediglich mit diesen Werkzeugabhängigkeiten synchronisiert; keine weitere Datenbankänderung ist damit verbunden.

Ausgeführte Begleitprüfung: `npm install --package-lock-only --ignore-scripts --no-audit --no-fund` und `bunx vitest run src/test/install-locks.test.ts --maxWorkers=2`, beide Exit **0**, **1 Test bestanden**. Keine Anwendungstests oder Versandtests waren für diese reine Policy-Registrierung erforderlich. Die maßgeblichen Prüfungen sind die erfolgreiche Migration, die konsistente registrierte Historie und die weiterhin abwesende Policy.

Keine weiteren Datenbank-/Storage-Änderungen, keine Publikation, kein Funktionsdeployment, kein Versand und kein Produktionslauf. Frühere offene Produktions- und Zustellprüfungen bleiben durch diese Einzelfreigabe unverändert offen.