# Rechnungs-App

Offline-Rechnungs-App für den Eigengebrauch (optimiert für iPad). **Kein Backend, keine Cloud, keine
Accounts, keine Telemetrie** – alle Daten liegen ausschließlich lokal im Browser (`localStorage`).

Tech-Stack: Vite + React + TypeScript, PWA (Manifest + Service Worker) für die Installation auf dem
Home-Bildschirm und Offline-Nutzung. Unit-Tests mit Vitest.

## Lokaler Start

```bash
npm install
npm run dev        # Entwicklungsserver (http://localhost:5173)
```

## Build & Tests

```bash
npm test           # Unit-Tests (Vitest): Berechnung, Rechnungsnummern, EPC-Payload, QR-Encoder, Storage
npm run build      # TypeScript-Check + Produktions-Build nach dist/
npm run preview    # Produktions-Build lokal testen
```

## Installation auf dem iPad

1. App deployen oder lokal bauen (`npm run build`) und `dist/` auf einem HTTPS-Host bereitstellen
   (lokal: `npm run preview`, im Heimnetz erreichbar machen).
2. Im Safari auf dem iPad die URL öffnen.
3. Teilen-Symbol → **„Zum Home-Bildschirm"**. Die App läuft danach offline (Service Worker cached
   die App; Rechnungsdaten liegen in `localStorage`).

## Bedienung

- **Rechnung**: Empfänger aus der Empfängerliste wählen oder frei eingeben; Rechnungsnummer im Format
  `JJMMTT/Tageszähler` (z. B. `261218/1`, Zähler resettet täglich, manuell überschreibbar);
  Rechnungs-/Lieferdatum; Positionen mit Menge, Einheit, Einzelpreis und USt-Satz (19 % oder 7 %)
  pro Position. Live-Vorschau rechts, Summen gruppiert nach USt-Satz (netto / USt je Satz / brutto).
- **Empfänger**: Empfängerliste pflegen (CRUD).
- **Archiv**: gespeicherte Rechnungen öffnen, bearbeiten, löschen, „Als Vorlage" (Kopie mit neuer
  Tagesnummer + heutigem Datum) und als eigenständige Offline-HTML exportieren.
- **Einstellungen**: Absender-Stammdaten, Bankverbindung, Textbausteine (Anreden mit `%NAME%`,
  Grußformeln, Schlusssatz, Fußzeile mit `{NAME}`), JSON-Backup exportieren/importieren.

Zahlungsziel: 14 Tage. Verwendungszweck: `RG {Rechnungsnummer}`. Der SEPA-QR-Code (EPC/GiroCode)
wird komplett lokal erzeugt und ist als „GiroCode" beschriftet.

## Export / PDF

- **Als PDF speichern**: In der Rechnungsansicht „🖨 Als PDF drucken" → im Druckdialog „Als PDF
  speichern" (Druck-CSS mit `@page A4`).
- **Offline-HTML**: Exportiert die Rechnung als eigenständige HTML-Datei (inkl. eingebettetem
  GiroCode), z. B. zur Ablage oder zum Versand.

## Backup / Restore

Einstellungen → Backup: kompletter Datenstand (Stammdaten, Empfänger, Textbausteine, Archiv) als
JSON exportieren und wieder importieren. Das `localStorage`-Schema ist versioniert; defekte
Datenstände werden nicht still überschrieben, sondern unter einem Quarantäne-Schlüssel abgelegt
und eine Fehlermeldung erscheint.

## Datenschutz & Aufbewahrung

Keine externen Requests zur Laufzeit, kein Analytics, keine Third-Party-CDNs. Die App speichert
sensible Finanzdaten ausschließlich lokal auf deinem Gerät.

**Hinweis:** Bewahre erstellte Rechnungen zusätzlich als PDF-Export auf – gesetzliche
Aufbewahrungspflicht **10 Jahre** (§ 147 AO).

## Projektstruktur

```
src/types.ts               Typen & Defaults (Stammdaten, Textbausteine, Rechnung)
src/lib/invoice.ts         Berechnungen (Netto/USt/Brutto, gruppiert nach Sätzen, §19 UStG)
src/lib/invoiceNumber.ts   Rechnungsnummern JJMMTT/Tageszähler
src/lib/epc.ts             SEPA-EPC-Payload (GiroCode)
src/lib/qr.ts              QR-Encoder (Byte-Modus, ECC M, UTF-8, lokal)
src/lib/storage.ts         localStorage mit Schema-Versionierung, Quarantäne, Backup
src/lib/renderInvoice.ts   Gemeinsamer HTML-Renderer (Vorschau + Export)
src/lib/exportHtml.ts      Standalone-HTML-Export mit Druck-CSS
src/lib/format.ts          Deutsches Dezimalformat, Datumsformat, HTML-Escaping
src/components/            Editor, Preview, Settings, Recipients, Archive
```

Der QR-Encoder ist gegen die Referenz-Implementierung (`qrcode`) bitgenau abgeglichen und
zusätzlich per ZXing-Dekodierung auf Scanbarkeit geprüft (siehe `src/lib/qr.test.ts`).
