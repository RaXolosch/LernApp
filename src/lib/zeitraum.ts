// Statistik: Woche, Monat oder Schuljahr in Säulen aufteilen. Reine Logik.
import { MONATE, WOCHENTAGE } from './kalender.ts';
import { tagIso, wochenTage } from './lernzeit.ts';

export type Zeitraum = 'woche' | 'monat' | 'schuljahr';
export const ZEITRAEUME: { id: Zeitraum; name: string; label: string; imText: string }[] = [
  { id: 'woche', name: 'Woche', label: 'Diese Woche', imText: 'diese Woche' },
  { id: 'monat', name: 'Monat', label: 'Dieser Monat', imText: 'diesen Monat' },
  { id: 'schuljahr', name: 'Schuljahr', label: 'Dieses Schuljahr', imText: 'dieses Schuljahr' },
];

/** Eine Säule: von/bis als JJJJ-MM-TT (beide eingeschlossen), kurz = Text darunter, lang = Text in der Auswahl. */
export type Abschnitt = { von: string; bis: string; kurz: string; lang: string };

const iso = (j: number, m: number, t: number) => tagIso(new Date(j, m, t, 12).getTime());

export function abschnitte(z: Zeitraum, jetzt: number): Abschnitt[] {
  const d = new Date(jetzt);
  const j = d.getFullYear();
  const m = d.getMonth();
  if (z === 'woche')
    return wochenTage(jetzt).map((tag, i) => {
      const [, mo, t] = tag.split('-').map(Number);
      return { von: tag, bis: tag, kurz: WOCHENTAGE[i], lang: `${WOCHENTAGE[i]}, ${t}. ${MONATE[mo - 1]}` };
    });
  if (z === 'schuljahr') {
    const start = m >= 7 ? j : j - 1;
    return Array.from({ length: 12 }, (_, i) => {
      const erster = new Date(start, 7 + i, 1);
      const mo = erster.getMonth();
      return { von: iso(start, 7 + i, 1), bis: iso(start, 8 + i, 0), kurz: MONATE[mo].slice(0, 3), lang: `${MONATE[mo]} ${erster.getFullYear()}` };
    });
  }
  // Monat: Kalenderwochen, am Rand abgeschnitten
  const letzter = new Date(j, m + 1, 0).getDate();
  const wochen: Abschnitt[] = [];
  for (let t = 1; t <= letzter; ) {
    const bisSonntag = (7 - new Date(j, m, t).getDay()) % 7;
    const ende = Math.min(letzter, t + bisSonntag);
    wochen.push({ von: iso(j, m, t), bis: iso(j, m, ende), kurz: t === ende ? `${t}.` : `${t}.–${ende}.`, lang: `${t === ende ? '' : `${t}. bis `}${ende}. ${MONATE[m]}` });
    t = ende + 1;
  }
  return wochen;
}
