// Schulbücher (nur Inhaltsverzeichnis: Kapitel, Themen, Seiten) und das Lesen von Seitenangaben aus dem Wochenplan.
// Reine Logik – die Bücher selbst liegen in src/buecher/*.json.

export type BuchThema = {
  kapitel: string;
  titel: string;
  /** Seitenbereich pro Kürzel, z. B. { MB: [52, 53], AH: [30, 31] } */
  seiten: Record<string, [number, number]>;
  /** Passende Module (ids) zum Üben */
  module: string[];
};

export type Buch = {
  id: string;
  fach: string;
  klasse: number;
  titel: string;
  /** Kürzel → Name, z. B. { MB: 'Schulbuch', AH: 'Arbeitsheft' } */
  kuerzel: Record<string, string>;
  themen: BuchThema[];
};

export type Seitenangabe = { kuerzel: string; von: number; bis: number };

/** Kürzel vereinheitlichen: „f&f“, „FF“, „F+F“ → „F&F“; „mb“ → „MB“. */
function normKuerzel(k: string): string {
  const g = k.toUpperCase().replace(/\s/g, '');
  return g === 'FF' || g === 'F+F' || g === 'F/F' ? 'F&F' : g;
}

/**
 * Liest Seitenangaben wie „MB S. 56–59, AH 33“ oder „F&F S. 52/53 und 55“.
 * Zahlen ohne eigenes Kürzel gehören zum Kürzel davor.
 */
export function leseSeiten(text: string): Seitenangabe[] {
  const t = text.replace(/[–—]/g, '-').replace(/\bS(eite[n]?)?\.?(?=\s*\d)/gi, ' ');
  const ergebnis: Seitenangabe[] = [];
  let kuerzel: string | null = null;
  const re = /([A-Za-zÄÖÜäöü]{1,4}(?:\s?[&+/]\s?[A-Za-z]{1,2})?)|(\d{1,3})(?:\s*[-/]\s*(\d{1,3}))?/g;
  for (const m of t.matchAll(re)) {
    if (m[1]) {
      const wort = m[1];
      // Füllwörter überspringen
      if (/^(und|bis|ab|seite|seiten|s|u)$/i.test(wort)) continue;
      kuerzel = normKuerzel(wort);
      continue;
    }
    if (!kuerzel) continue;
    const von = Number(m[2]);
    let bis = m[3] ? Number(m[3]) : von;
    // „56/7“ oder „112-13“ als Kurzform
    if (bis < von && m[3]!.length < m[2].length) bis = Number(m[2].slice(0, m[2].length - m[3]!.length) + m[3]);
    if (bis < von) bis = von;
    ergebnis.push({ kuerzel, von, bis });
  }
  return ergebnis;
}

export type Treffer = { buch: Buch; thema: BuchThema };

/** Themen, deren Seiten sich mit den Angaben überschneiden – in Buchreihenfolge, ohne Doppelte. */
export function themenFuerSeiten(buecher: Buch[], angaben: Seitenangabe[]): Treffer[] {
  const treffer: Treffer[] = [];
  for (const buch of buecher)
    for (const thema of buch.themen) {
      const passt = angaben.some((a) => {
        const s = thema.seiten[a.kuerzel];
        return !!s && a.kuerzel in buch.kuerzel && s[0] <= a.bis && a.von <= s[1];
      });
      if (passt) treffer.push({ buch, thema });
    }
  return treffer;
}

/** Kürzel aus den Angaben, die zu keinem Buch gehören – für einen Hinweis im Eltern-Bereich. */
export function unbekannteKuerzel(buecher: Buch[], angaben: Seitenangabe[]): string[] {
  const bekannt = new Set(buecher.flatMap((b) => Object.keys(b.kuerzel)));
  return [...new Set(angaben.map((a) => a.kuerzel).filter((k) => !bekannt.has(k)))];
}

/** Module zum Üben aus den Treffern (jedes nur einmal). */
export function moduleAusTreffern(treffer: Treffer[]): string[] {
  return [...new Set(treffer.flatMap((t) => t.thema.module))];
}

/** Ein Wochenplan gilt 7 Tage ab dem Eintragen (Datum "JJJJ-MM-TT"). */
export function wochenplanAktiv(datum: string | undefined, heute: string): boolean {
  if (!datum) return false;
  const tage = (Date.parse(heute) - Date.parse(datum)) / 86_400_000;
  return tage >= 0 && tage < 7;
}
