// Farbe und Symbol pro Fach. Die Farben entsprechen den fach-*-Tokens (src/styles/tokens.css). Ein neues Fach in einem Modul bekommt automatisch
// eine Farbe aus der Ersatz-Palette; für ein eigenes Symbol hier eintragen.
import type { CSSProperties } from 'react';

export type FachStil = { icon: string; hell: string; dunkel: string };

const FAECHER: Record<string, FachStil> = {
  deutsch: { icon: '📘', hell: '#2f6fdf', dunkel: '#7ea6ff' },
  mathe: { icon: '📐', hell: '#14905a', dunkel: '#5fd59a' },
  englisch: { icon: '🇬🇧', hell: '#d6453d', dunkel: '#ff8a80' },
  spanisch: { icon: '🇪🇸', hell: '#b45309', dunkel: '#ffab5c' },
  geschichte: { icon: '🏛️', hell: '#a8770f', dunkel: '#f0c15a' },
  erdkunde: { icon: '🌍', hell: '#0f8a8a', dunkel: '#5fd3d3' },
  biologie: { icon: '🌱', hell: '#4c8f1d', dunkel: '#9bd96a' },
  physik: { icon: '⚡', hell: '#c25e00', dunkel: '#ffab5c' },
  chemie: { icon: '🧪', hell: '#b8327a', dunkel: '#ff8cc6' },
  informatik: { icon: '💻', hell: '#4659c9', dunkel: '#98a6ff' },
  musik: { icon: '🎵', hell: '#c23c8f', dunkel: '#ff8fd0' },
  kunst: { icon: '🎨', hell: '#d0531f', dunkel: '#ff9c6e' },
  religion: { icon: '🕊️', hell: '#5a6b8c', dunkel: '#a9b8d6' },
  powi: { icon: '⚖️', hell: '#0f6f99', dunkel: '#8fd3ff' },
  arbeitslehre: { icon: '🔧', hell: '#6b7a2a', dunkel: '#bccb6a' },
  sport: { icon: '🏃', hell: '#c2410c', dunkel: '#fb923c' },
  franzoesisch: { icon: '🇫🇷', hell: '#2563a8', dunkel: '#7fb2ec' },
  latein: { icon: '🏺', hell: '#8a5a2b', dunkel: '#d9a46c' },
  sachunterricht: { icon: '🔬', hell: '#0f766e', dunkel: '#5eead4' },
};
const ALIAS: Record<string, string> = {
  mathematik: 'mathe',
  geographie: 'erdkunde',
  geografie: 'erdkunde',
  bio: 'biologie',
  ethik: 'religion',
  politikundwirtschaft: 'powi',
  politik: 'powi',
  politikwirtschaft: 'powi',
  al: 'arbeitslehre',
};
const ERSATZ: Omit<FachStil, 'icon'>[] = [
  { hell: '#2f6fdf', dunkel: '#7ea6ff' },
  { hell: '#14905a', dunkel: '#5fd59a' },
  { hell: '#7b4fd6', dunkel: '#b79cff' },
  { hell: '#c25e00', dunkel: '#ffab5c' },
  { hell: '#0f8a8a', dunkel: '#5fd3d3' },
  { hell: '#b8327a', dunkel: '#ff8cc6' },
];

/** Vergleichsschlüssel: "Mathematik" und "Mathe" sind dasselbe Fach. */
export function fachSchluessel(fach: string): string {
  return schluessel(fach);
}

function schluessel(fach: string): string {
  const s = fach
    .toLowerCase()
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replaceAll('ß', 'ss')
    .replace(/[^a-z]/g, '');
  return ALIAS[s] ?? s;
}

export function fachStil(fach: string): FachStil {
  const k = schluessel(fach);
  if (FAECHER[k]) return FAECHER[k];
  let h = 0;
  for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { icon: '📚', ...ERSATZ[h % ERSATZ.length] };
}

/** CSS-Variablen für ein Element mit der Klasse "fach-thema". */
export function fachVars(fach: string): CSSProperties {
  const s = fachStil(fach);
  return { '--fach-hell': s.hell, '--fach-dunkel': s.dunkel } as CSSProperties;
}
