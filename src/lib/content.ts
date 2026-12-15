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
export const klassenarbeiten: Klassenarbeit[] = arbeitErgebnis.arbeiten;
export const modulFehler: string[] = [...ergebnis.fehler, ...arbeitErgebnis.fehler];

export function findeKlassenarbeit(id: string): Klassenarbeit | undefined {
  return klassenarbeiten.find((a) => a.id === id);
}

export function findeModul(id: string): Modul | undefined {
  return module.find((m) => m.id === id);
}

export function nachFach(): [string, Modul[]][] {
  const map = new Map<string, Modul[]>();
  for (const m of module) map.set(m.fach, [...(map.get(m.fach) ?? []), m]);
  return [...map.entries()];
}
