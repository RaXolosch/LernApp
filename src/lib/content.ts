// Modul-Lader: findet automatisch jede JSON-Datei unter src/content/.
import { pruefeAlle } from './validate';
import type { Modul } from './types';

const dateien = import.meta.glob('../content/**/*.json', { eager: true, import: 'default' });

const ergebnis = pruefeAlle(
  Object.entries(dateien).map(([pfad, roh]) => ({ datei: pfad.replace('../', 'src/'), roh })),
);

if (ergebnis.fehler.length > 0) {
  console.warn('Fehlerhafte Module wurden übersprungen:\n' + ergebnis.fehler.join('\n'));
}

export const module: Modul[] = ergebnis.module;
export const modulFehler: string[] = ergebnis.fehler;

export function findeModul(id: string): Modul | undefined {
  return module.find((m) => m.id === id);
}

export function nachFach(): [string, Modul[]][] {
  const map = new Map<string, Modul[]>();
  for (const m of module) map.set(m.fach, [...(map.get(m.fach) ?? []), m]);
  return [...map.entries()];
}
