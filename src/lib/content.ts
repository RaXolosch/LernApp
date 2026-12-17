// Modul-Lader: findet automatisch jede JSON-Datei unter src/content/
// und jede Klassenarbeit unter material/klassenarbeiten/.
import { pruefeAlle, pruefeKlassenarbeiten } from './validate';
import type { Klassenarbeit, Modul } from './types';

const dateien = import.meta.glob('../content/**/*.json', { eager: true, import: 'default' });

const ergebnis = pruefeAlle(
  Object.entries(dateien).map(([pfad, roh]) => ({ datei: pfad.replace('../', 'src/'), roh })),
);

if (ergebnis.fehler.length > 0) {
  console.warn('Fehlerhafte Module wurden übersprungen:\n' + ergebnis.fehler.join('\n'));
}

const arbeitDateien = import.meta.glob('../../material/klassenarbeiten/*.json', { eager: true, import: 'default' });
const arbeitErgebnis = pruefeKlassenarbeiten(
  Object.entries(arbeitDateien).map(([pfad, roh]) => ({ datei: pfad.replace('../../', ''), roh })),
  ergebnis.module,
);
if (arbeitErgebnis.fehler.length > 0) {
  console.warn('Fehlerhafte Klassenarbeiten wurden übersprungen:\n' + arbeitErgebnis.fehler.join('\n'));
}

export const module: Modul[] = ergebnis.module;
/** Klassenarbeiten aus den JSON-Dateien (für alle Profile gleich) */
export const klassenarbeiten: Klassenarbeit[] = arbeitErgebnis.arbeiten;

// Im Kalender eingetragene Arbeiten des aktiven Profils (geladen aus der Datenbank, siehe db.ts)
let eigeneArbeiten: Klassenarbeit[] = [];

export function setzeEigeneArbeiten(liste: Klassenarbeit[]) {
  eigeneArbeiten = liste;
}

/** Noten des aktiven Profils für Arbeiten aus Dateien (arbeitId → Note). */
let notenDateiArbeiten = new Map<string, number>();
export function setzeNoten(noten: Map<string, number>) {
  notenDateiArbeiten = noten;
}

/** Alle Klassenarbeiten: JSON-Dateien und Kalender, nach Datum sortiert. */
export function alleArbeiten(): Klassenarbeit[] {
  const ausDateien = klassenarbeiten.map((a) => (notenDateiArbeiten.has(a.id) ? { ...a, note: notenDateiArbeiten.get(a.id) } : a));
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
  for (const m of module) map.set(m.fach, [...(map.get(m.fach) ?? []), m]);
  return [...map.entries()];
}
