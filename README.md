# Trainingsapp – Muskel-Dashboard

Trainings-Tracking mit interaktivem Körpermodell (Umsetzung von Issue #1).
Die App analysiert die Trainingsbelastung einzelner Muskelgruppen, färbt
Defizite auf einem Körpermodell farblich ein und vergleicht die eigenen Werte
mit wissenschaftlich belegten Referenzprofilen.

**Plattformen:** Als Progressive Web App (PWA) läuft sie auf iPhone, iPad und
Windows – installierbar direkt aus dem Browser, ohne App Store.

## Features

- **Interaktives Körpermodell** (Vorder- und Rückansicht) mit 19 anklickbaren
  Muskelgruppen, eingefärbt nach wählbarer Kennzahl (Rot = Defizit … Dunkelgrün = stark)
- **11 umschaltbare Kennzahlen**: Defizitwert, Volumen, Arbeitssätze, Häufigkeit,
  Wiederholungen, Ø/Max-Gewicht, geschätztes 1RM, Intensität (RPE), Zeit seit
  Belastung, Fortschritt – Standardzeitraum 30 Tage
- **Trainingserfassung**: Übungen, Sätze, Wiederholungen, Gewicht, RPE,
  Satzart (Aufwärm-/Arbeits-/Dropsatz), Dauer, Notizen
- **Übungsdatenbank** mit 52 Übungen und gewichteter Muskelzuordnung
  (z. B. Bankdrücken → Brust 50 %, Trizeps 25 %, vordere Schulter 25 %);
  eigene Übungen anlegbar
- **Detail-Dashboard pro Muskelgruppe**: Volumen-/Satz-/1RM-/RPE-Verläufe,
  Bestleistungen, verwendete Übungen, Anteil am Gesamtvolumen
- **Referenzprofile mit Quellen**: Vergleich mit durchschnittlichen und
  leistungsorientierten Profilen (Frau/Mann); jede Kennzahl mit Quelle,
  Stichprobe und Methode – fehlende Daten werden transparent gekennzeichnet
- **Local-first + optionaler Cloud-Sync**: Daten liegen lokal im Browser;
  mit Supabase-Keys synchronisieren alle Geräte automatisch

## Entwicklung

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Unit-Tests der Kennzahlen-Engine (Vitest)
npm run build      # Produktions-Build (inkl. PWA-Service-Worker)
npm run preview    # Build lokal testen
```

Stack: React 19 + TypeScript + Vite, Tailwind CSS 4, Recharts, Zustand,
vite-plugin-pwa, Supabase (optional).

## Deployment (Vercel, kostenlos)

1. Auf [vercel.com](https://vercel.com) mit GitHub anmelden und dieses
   Repository importieren – Framework „Vite" wird automatisch erkannt,
   `vercel.json` regelt das SPA-Routing.
2. Deploy klicken. Fertig – die App ist unter `https://<projekt>.vercel.app`
   erreichbar.

### Auf den Geräten installieren

- **iPhone/iPad (Safari):** URL öffnen → Teilen-Symbol → „Zum Home-Bildschirm".
- **Windows (Edge/Chrome):** URL öffnen → Installations-Symbol in der
  Adressleiste („App installieren").

## Cloud-Sync einrichten (optional, kostenlos)

Ohne Konfiguration läuft die App rein lokal pro Gerät (Export/Import als JSON
ist im Profil-Tab möglich). Für automatischen Sync zwischen iPhone, iPad und
Laptop:

1. Kostenloses Projekt auf [supabase.com](https://supabase.com) anlegen.
2. Im Supabase **SQL-Editor** den Inhalt von
   [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
   ausführen (legt Tabellen + Row Level Security an).
3. In Vercel unter *Project → Settings → Environment Variables* eintragen
   (Werte aus Supabase *Project Settings → API*):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Neu deployen. Danach im Profil-Tab registrieren/anmelden – auf jedem Gerät
   mit demselben Konto.

## Projektstruktur

```
src/
  data/            Muskelgruppen, Übungsdatenbank, Referenzdaten mit Quellen
  lib/metrics/     Kennzahlen-Engine (reine Funktionen, getestet)
  lib/store.ts     Local-first-Store (Zustand) + Supabase-Sync
  lib/supabase.ts  Supabase-Client (aktiv nur mit env-Keys)
  components/      Körpermodell (SVG-Pfade), Layout, Quellenangaben
  pages/           Dashboard, Erfassung, Historie, Muskel-Detail, Vergleich, Profil
supabase/          SQL-Migrationen für den Cloud-Sync
```

## Roadmap (spätere Ausbaustufen)

- Drehbares 3D-Körpermodell (Three.js) als Alternative zu den 2D-Ansichten
- Apple-Health-Import (zunächst über „Health Auto Export"/XML-Export,
  langfristig als Capacitor-App mit direktem HealthKit-Zugriff)
- Markdown-Export der Trainingslogs (z. B. in einen Obsidian-Vault)
