// Notennamen (deutsch) → Position im Notensystem. Reine Logik, auch für die Prüfung vor dem Build.
// Schreibweise: c1, d1 … h1, c2 (eingestrichen usw.), c d e … h (kleine Oktave), C D … H (große Oktave).
// Vorzeichen deutsch: fis1, cis2 (♯), b1, es1, as (♭).

export type Schluessel = 'violin' | 'bass';
export type Notenbild = { schluessel: Schluessel; noten: string[] };
export type Note = { stufe: number; vorzeichen: '' | '♯' | '♭' };

const STAMM: Record<string, number> = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, h: 6 };

/** Diatonische Stufe (c1 = 28) und Vorzeichen, oder null bei unbekannter Schreibweise. */
export function leseNote(name: string): Note | null {
  const m = /^([a-hA-H])(is|es|s)?(\d?)$/.exec(name.trim());
  if (!m) return null;
  const [, buchstabe, endung = '', ziffer] = m;
  const klein = buchstabe === buchstabe.toLowerCase();
  let b = buchstabe.toLowerCase();
  let vorzeichen: Note['vorzeichen'] = '';
  if (b === 'b') {
    if (endung) return null;
    b = 'h';
    vorzeichen = '♭';
  } else if (endung === 'is') vorzeichen = '♯';
  else if (endung === 'es' || (endung === 's' && (b === 'a' || b === 'e'))) vorzeichen = '♭';
  else if (endung) return null;
  const n = ziffer ? Number(ziffer) : 0;
  const oktave = klein ? 3 + n : 2 - n;
  return { stufe: oktave * 7 + STAMM[b], vorzeichen };
}

/** Stufe der untersten Linie: e1 im Violinschlüssel, G im Bassschlüssel. */
export const UNTERSTE_LINIE: Record<Schluessel, number> = { violin: 4 * 7 + 2, bass: 2 * 7 + 4 };

/** Position über der untersten Linie in halben Linienabständen (0 = unterste Linie, 8 = oberste). */
export function position(note: Note, schluessel: Schluessel): number {
  return note.stufe - UNTERSTE_LINIE[schluessel];
}

/** Fehlermeldung für die Prüfung vor dem Build, sonst null. */
export function pruefeNotenbild(x: unknown): string | null {
  if (typeof x !== 'object' || x === null) return '"noten" muss { "schluessel": "violin"|"bass", "noten": [...] } sein.';
  const nb = x as Record<string, unknown>;
  if (nb.schluessel !== 'violin' && nb.schluessel !== 'bass') return '"noten.schluessel" muss "violin" oder "bass" sein.';
  if (!Array.isArray(nb.noten) || nb.noten.length < 1 || nb.noten.length > 10) return '"noten.noten" braucht 1 bis 10 Noten.';
  for (const n of nb.noten) {
    const note = typeof n === 'string' ? leseNote(n) : null;
    if (!note) return `Unbekannte Note "${String(n)}" (z. B. c1, fis1, b, G).`;
    const p = position(note, nb.schluessel);
    if (p < -6 || p > 14) return `Note "${n}" liegt zu weit außerhalb der Notenlinien.`;
  }
  return null;
}
