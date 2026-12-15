// Logik für den Aufgabentyp "komma".
// Im JSON steht der Satz mit Kommas: "Ich bleibe zu Hause, weil ich krank bin."
// "(,)" heißt: Komma erlaubt, aber nicht nötig.

export type Luecke = 'muss' | 'kann' | 'nein';
export type KommaWort = { wort: string; nachher: Luecke };

export function zerlegeKommaSatz(satz: string): KommaWort[] {
  const tokens = satz.trim().split(/\s+/);
  return tokens.map((t, i) => {
    let wort = t;
    let nachher: Luecke = 'nein';
    if (t.endsWith('(,)')) {
      wort = t.slice(0, -3);
      nachher = 'kann';
    } else if (t.endsWith(',')) {
      wort = t.slice(0, -1);
      nachher = 'muss';
    }
    if (i === tokens.length - 1) nachher = 'nein';
    return { wort, nachher };
  });
}

/** richtig = Komma gesetzt und nötig · falsch = gesetzt, gehört nicht hin · fehlt = nötig, nicht gesetzt */
export type LueckenErgebnis = 'richtig' | 'falsch' | 'fehlt' | 'frei' | 'leer';

export function bewerteLuecke(soll: Luecke, gesetzt: boolean): LueckenErgebnis {
  if (soll === 'muss') return gesetzt ? 'richtig' : 'fehlt';
  if (soll === 'nein') return gesetzt ? 'falsch' : 'leer';
  return gesetzt ? 'richtig' : 'frei';
}

export function istKommaSatzRichtig(woerter: KommaWort[], gesetzt: boolean[]): boolean {
  return woerter.every((w, i) => {
    const e = bewerteLuecke(w.nachher, gesetzt[i] ?? false);
    return e !== 'falsch' && e !== 'fehlt';
  });
}
