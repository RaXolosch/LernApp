// Modul-Lader: findet automatisch jede JSON-Datei unter src/content/
// und jede Klassenarbeit unter material/klassenarbeiten/.
import { pruefeAlle, pruefeKlassenarbeiten } from './validate';
import type { Buch } from './buecher';
import type { Kurs } from './lektionen';
import type { Klassenarbeit, Modul } from './types';
import { moduleFuerKlasse } from './profil';

const dateien = import.meta.glob('../content/**/*.json', { eager: true, import: 'default' });

const ergebnis = pruefeAlle(
  Object.entries(dateien).map(([pfad, roh]) => ({ datei: pfad.replace('../', 'src/'), roh })),
);

if (ergebnis.fehler.length > 0) {
  console.warn('Fehlerhafte Module wurden übersprungen:\n' + ergebnis.fehler.join('\n'));
}

// Schulbücher: nur Inhaltsverzeichnisse (Kapitel, Themen, Seiten) für die Zuordnung „Wochenplan-Seiten → Thema“
const buchDateien = import.meta.glob('../buecher/*.json', { eager: true, import: 'default' });
export const buecher = Object.values(buchDateien).flat() as Buch[];
/** Bücher für eine Klasse */
export function buecherFuer(klasse: number | undefined): Buch[] {
  return buecher.filter((b) => b.klasse === klasse);
}

/** Kurse: Fächer mit Kapiteln, Lektionen und Stempeln (src/kurse/<fach>.json) */
export const kurse = Object.values(import.meta.glob('../kurse/*.json', { eager: true, import: 'default' })) as Kurs[];
export function kursFuer(fach: string): Kurs | undefined {
  return kurse.find((k) => k.fach === fach);
}

const arbeitDateien = import.meta.glob('../../material/klassenarbeiten/*.json', { eager: true, import: 'default' });
const arbeitErgebnis = pruefeKlassenarbeiten(
  Object.entries(arbeitDateien).map(([pfad, roh]) => ({ datei: pfad.replace('../../', ''), roh })),
  ergebnis.module,
);
if (arbeitErgebnis.fehler.length > 0) {
  console.warn('Fehlerhafte Klassenarbeiten wurden übersprungen:\n' + arbeitErgebnis.fehler.join('\n'));
}

/** Module der App (Dateien). */
export const dateiModule: Modul[] = ergebnis.module;
/** Alle Module: die der App plus die eigenen des aktiven Profils. Wird beim Profilwechsel neu gesetzt (live). */
export let module: Modul[] = dateiModule;

/** Eigene Module des aktiven Profils (geladen aus der Datenbank, siehe db.ts). */
export function setzeEigeneModule(liste: Modul[]) {
  const eigene = liste.map((m) => ({ ...m, eigen: true }));
  module = [...dateiModule, ...eigene].sort((a, b) => a.fach.localeCompare(b.fach, 'de') || a.titel.localeCompare(b.titel, 'de'));
}
/** Klassenarbeiten aus den JSON-Dateien. Neue Arbeiten trägt jedes Kind im Kalender ein; diese hier
 *  sieht nur ein Profil, dem sie zugeordnet sind (Tabelle noten, siehe ordneDateiArbeitenZu in db.ts). */
export const klassenarbeiten: Klassenarbeit[] = arbeitErgebnis.arbeiten;

// Im Kalender eingetragene Arbeiten des aktiven Profils (geladen aus der Datenbank, siehe db.ts)
let eigeneArbeiten: Klassenarbeit[] = [];

export function setzeEigeneArbeiten(liste: Klassenarbeit[]) {
  eigeneArbeiten = liste;
}

/** Datei-Arbeiten, die zum aktiven Profil gehören (arbeitId → Note, falls schon eingetragen). */
let notenDateiArbeiten = new Map<string, number | undefined>();
export function setzeNoten(noten: Map<string, number | undefined>) {
  notenDateiArbeiten = noten;
}

/** Klasse des aktiven Profils – bestimmt, welcher Stoff angezeigt wird. */
let aktiveKlasse: number | null = null;
export function setzeKlasse(klasse: number | null) {
  aktiveKlasse = klasse;
}

/** Module für die Klasse des aktiven Profils. */
export function sichtbareModule(): Modul[] {
  return moduleFuerKlasse(module, aktiveKlasse);
}

/** Alle Klassenarbeiten des aktiven Profils: zugeordnete JSON-Dateien und Kalender, nach Datum sortiert. */
export function alleArbeiten(): Klassenarbeit[] {
  const ausDateien = klassenarbeiten.filter((a) => notenDateiArbeiten.has(a.id)).map((a) => ({ ...a, note: notenDateiArbeiten.get(a.id) }));
  return [...ausDateien, ...eigeneArbeiten].sort((a, b) => a.datum.localeCompare(b.datum));
}
export const modulFehler: string[] = [...ergebnis.fehler, ...arbeitErgebnis.fehler];

export function findeKlassenarbeit(id: string): Klassenarbeit | undefined {
  return alleArbeiten().find((a) => a.id === id);
}

export function findeModul(id: string): Modul | undefined {
  return module.find((m) => m.id === id);
}

export function nachFach(): [string, Modul[]][] {
  const map = new Map<string, Modul[]>();
  for (const m of sichtbareModule()) map.set(m.fach, [...(map.get(m.fach) ?? []), m]);
  return [...map.entries()];
}
