// Schriftlich subtrahieren in der Stellenwerttafel: Spalten, Überträge und Fehlersuche (reine Logik).
// Verfahren wie im Merkzettel: von der unteren zur oberen Ziffer ergänzen, der Übertrag („1 an“) kommt unten zur nächsten Stelle.

export const STELLEN_KURZ = ['E', 'Z', 'H', 'T', 'ZT', 'HT', 'M'];
export const STELLEN_NAMEN = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen'];

export type Spalte = {
  /** 0 = Einer, 1 = Zehner … */
  stelle: number;
  oben: number;
  /** null: Die untere Zahl hat hier keine Ziffer */
  unten: number | null;
  /** „1 an“ von der Stelle rechts daneben */
  uebertrag: 0 | 1;
  /** richtige Ziffer im Ergebnis */
  ziffer: number;
  /** Diese Stelle gibt einen Übertrag an die nächste weiter */
  weiter: 0 | 1;
};

/** Alle Spalten von rechts (Einer) nach links. Voraussetzung: a ≥ b ≥ 0. */
export function spalten(a: number, b: number): Spalte[] {
  const liste: Spalte[] = [];
  let uebertrag: 0 | 1 = 0;
  for (let s = 0; s < String(a).length; s++) {
    const oben = Math.floor(a / 10 ** s) % 10;
    const unten = s < String(b).length ? Math.floor(b / 10 ** s) % 10 : null;
    const summe: number = (unten ?? 0) + uebertrag;
    const weiter: 0 | 1 = summe > oben ? 1 : 0;
    liste.push({ stelle: s, oben, unten, uebertrag, ziffer: oben + 10 * weiter - summe, weiter });
    uebertrag = weiter;
  }
  return liste;
}

export const anzahlUebertraege = (a: number, b: number) => spalten(a, b).filter((s) => s.weiter).length;

/** Was in dieser Spalte zu rechnen ist, z. B. „Erst 5 + 1 = 6. Von 6 bis 8 – wie viel fehlt?“ */
export function spaltenFrage(s: Spalte): string {
  const start = (s.unten ?? 0) + s.uebertrag;
  const erst = s.uebertrag ? `Erst ${s.unten ?? 0} + 1 = ${start}. ` : '';
  if (!s.weiter) return `${erst}Von ${start} bis ${s.oben} – wie viel fehlt?`;
  return `${erst}Von ${start} bis ${s.oben} geht nicht. Rechne bis ${10 + s.oben} – wie viel fehlt?`;
}

/** Der gerechnete Schritt, z. B. „Erst 5 + 1 = 6. Von 6 bis 8 fehlen 2.“ */
export function spaltenLoesung(s: Spalte): string {
  const start = (s.unten ?? 0) + s.uebertrag;
  const erst = s.uebertrag ? `Erst ${s.unten ?? 0} + 1 = ${start}. ` : '';
  return `${erst}Von ${start} bis ${s.oben + 10 * s.weiter} ${s.ziffer === 1 ? 'fehlt' : 'fehlen'} ${s.ziffer}${s.weiter ? ', 1 an' : ''}.`;
}

export type Tafelfehler = { art: 'vergessen' | 'falsche-stelle' | 'vertauscht' | 'verrechnet'; stelle: number; text: string };

/** Sucht den typischen Fehler in einem falschen Ergebnis – der erste von rechts zählt. */
export function findeFehler(a: number, b: number, antwort: number): Tafelfehler | null {
  if (antwort === a - b) return null;
  for (const s of spalten(a, b)) {
    const ist = Math.floor(antwort / 10 ** s.stelle) % 10;
    if (ist === s.ziffer) continue;
    const { stelle } = s;
    const bei = `Bei den ${STELLEN_NAMEN[stelle]}n`;
    if (s.uebertrag && ist === (s.ziffer + 1) % 10) return { art: 'vergessen', stelle, text: `${bei} hast du den Übertrag vergessen. ${spaltenLoesung(s)}` };
    if (s.weiter && s.unten !== null && ist === s.unten - s.oben) return { art: 'vertauscht', stelle, text: `${bei} hast du oben und unten vertauscht. ${spaltenLoesung(s)}` };
    if (stelle > 0 && !s.uebertrag && (ist + 1) % 10 === s.ziffer) return { art: 'falsche-stelle', stelle, text: `${bei} hast du 1 zu viel abgezogen. Hier kommt kein Übertrag hin.` };
    return { art: 'verrechnet', stelle, text: `${bei} stimmt etwas nicht. ${spaltenLoesung(s)}` };
  }
  return null;
}

export type TafelArt = 'tafel-ein-uebertrag' | 'tafel-uebertraege' | 'tafel-nullen';

const RESERVE: Record<TafelArt, [number, number]> = {
  'tafel-ein-uebertrag': [827, 594],
  'tafel-uebertraege': [732, 458],
  'tafel-nullen': [503, 247],
};

/** Zieht zwei Zahlen, die genau zur Art passen (ein Übertrag, mehrere, Nullen oben). */
export function tafelZahlen(art: TafelArt, stufe: 1 | 2 | 3, zufall: () => number): [number, number] {
  const zahl = (min: number, max: number) => min + Math.floor(zufall() * (max - min + 1));
  for (let versuch = 0; versuch < 400; versuch++) {
    const stellen = stufe === 1 ? 3 : stufe === 2 ? zahl(3, 4) : zahl(4, 6);
    const klein = 10 ** (stellen - 1);
    const ziffern = Array.from({ length: stellen }, (_, i) => (i === 0 ? zahl(2, 9) : zahl(0, 9)));
    // Nullen oben: mindestens die Zehner, bei höheren Stufen öfter mehr
    if (art === 'tafel-nullen') for (let i = 1; i < stellen; i++) if (i === stellen - 2 || zufall() < 0.4) ziffern[i] = 0;
    const a = Number(ziffern.join(''));
    // ab Stufe 2 darf die untere Zahl eine Stelle kürzer sein
    const b = zahl(stufe === 1 ? klein : klein / 10, a - 1);
    if (a - b < klein) continue; // die vorderste Stelle im Ergebnis soll nicht 0 sein
    const n = anzahlUebertraege(a, b);
    if (art === 'tafel-ein-uebertrag' ? n === 1 : n >= 2) return [a, b];
  }
  return RESERVE[art];
}
