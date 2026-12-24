// Farbe und Symbol pro Fach. Die Farben entsprechen den Fachfarben --f-* der Design-Vorlage (docs/design/design.css). Ein neues Fach in einem Modul bekommt automatisch
// eine Farbe aus der Ersatz-Palette; für ein eigenes Symbol hier eintragen.
import type { CSSProperties } from 'react';

export type FachStil = { icon: string; hell: string; dunkel: string };

const FAECHER: Record<string, FachStil> = {
  deutsch: { icon: '📘', hell: '#3e6cdb', dunkel: '#7ea6ff' },
  mathe: { icon: '📐', hell: '#17945a', dunkel: '#5fd59a' },
  englisch: { icon: '🇬🇧', hell: '#db4f45', dunkel: '#ff8a80' },
  spanisch: { icon: '🇪🇸', hell: '#b08a00', dunkel: '#f4d35e' },
  geschichte: { icon: '🏛️', hell: '#a0672a', dunkel: '#d9a46a' },
  erdkunde: { icon: '🌍', hell: '#0f8676', dunkel: '#4fc3b0' },
  biologie: { icon: '🌱', hell: '#4f9324', dunkel: '#9bd96a' },
  physik: { icon: '⚡', hell: '#1a88bd', dunkel: '#7fd3ff' },
  chemie: { icon: '🧪', hell: '#b8327a', dunkel: '#ff8cc6' },
  informatik: { icon: '💻', hell: '#4659c9', dunkel: '#98a6ff' },
  musik: { icon: '🎵', hell: '#cc3f96', dunkel: '#ff8fd0' },
  kunst: { icon: '🎨', hell: '#d65e35', dunkel: '#ff9e7a' },
  religion: { icon: '🕊️', hell: '#5e6f96', dunkel: '#a9b8d6' },
  powi: { icon: '⚖️', hell: '#7d52cc', dunkel: '#c9a2ff' },
  arbeitslehre: { icon: '🔧', hell: '#9a7d0a', dunkel: '#e0c45c' },
  sport: { icon: '🏃', hell: '#5f6a7e', dunkel: '#b8c2d6' },
  franzoesisch: { icon: '🇫🇷', hell: '#2563a8', dunkel: '#7fb2ec' },
  latein: { icon: '🏺', hell: '#8a5a2b', dunkel: '#d9a46c' },
  usa: { icon: '🇺🇸', hell: '#a8324a', dunkel: '#ff9db0' },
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
