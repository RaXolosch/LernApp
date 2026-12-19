// Schulfreie Tage: Wochenende, gesetzliche Feiertage und Schulferien (Hessen, Niedersachsen).
// Reine Logik, damit Node die Datei direkt testen kann. Tage immer als JJJJ-MM-TT.
//
// Quellen der Ferientermine: Hessisches Kultusministerium (kultus.hessen.de → Ferientermine),
// Niedersächsisches Kultusministerium (Ferienordnung, mk.niedersachsen.de). Erster und letzter Ferientag.
// Neue Schuljahre hier nachtragen.

type Zeitraum = [string, string];

const SCHULFERIEN: Record<string, Zeitraum[]> = {
  Hessen: [
    ['2025-10-06', '2025-10-18'],
    ['2025-12-22', '2026-01-10'],
    ['2026-03-30', '2026-04-10'],
    ['2026-06-29', '2026-08-07'],
    ['2026-10-05', '2026-10-17'],
    ['2026-12-23', '2027-01-12'],
    ['2027-03-22', '2027-04-02'],
    ['2027-06-28', '2027-08-06'],
    ['2027-10-04', '2027-10-16'],
  ],
  Niedersachsen: [
    ['2025-10-13', '2025-10-25'],
    ['2025-12-22', '2026-01-05'],
    ['2026-02-02', '2026-02-03'],
    ['2026-03-23', '2026-04-07'],
    ['2026-07-02', '2026-08-12'],
    ['2026-10-12', '2026-10-24'],
    ['2026-12-23', '2027-01-09'],
    ['2027-02-01', '2027-02-02'],
    ['2027-03-22', '2027-04-03'],
    ['2027-05-18', '2027-05-18'],
    ['2027-07-08', '2027-08-18'],
    ['2027-10-16', '2027-10-30'],
  ],
};

const TAG = 86_400_000;

function datum(tag: string): Date {
  const [j, m, t] = tag.split('-').map(Number);
  return new Date(j, m - 1, t, 12);
}

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Ostersonntag (Gauß/Anonymer gregorianischer Algorithmus). */
export function ostersonntag(jahr: number): string {
  const a = jahr % 19;
  const b = Math.floor(jahr / 100);
  const c = jahr % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const monat = Math.floor((h + l - 7 * m + 114) / 31);
  const tag = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(new Date(jahr, monat - 1, tag, 12));
}

/** Gesetzliche Feiertage eines Jahres im Bundesland (bundesweit + Fronleichnam in Hessen, Reformationstag in Niedersachsen). */
export function feiertage(jahr: number, bundesland?: string): Set<string> {
  const ostern = datum(ostersonntag(jahr)).getTime();
  const plus = (n: number) => iso(new Date(ostern + n * TAG));
  const s = new Set([`${jahr}-01-01`, plus(-2), plus(1), `${jahr}-05-01`, plus(39), plus(50), `${jahr}-10-03`, `${jahr}-12-25`, `${jahr}-12-26`]);
  if (bundesland === 'Hessen') s.add(plus(60));
  if (bundesland === 'Niedersachsen') s.add(`${jahr}-10-31`);
  return s;
}

/** Liegt der Tag in den Schulferien des Bundeslandes? (Unbekannte Bundesländer: nie.) */
export function istFerien(tag: string, bundesland?: string): boolean {
  return (SCHULFERIEN[bundesland ?? ''] ?? []).some(([von, bis]) => tag >= von && tag <= bis);
}

export function istFeiertag(tag: string, bundesland?: string): boolean {
  return feiertage(Number(tag.slice(0, 4)), bundesland).has(tag);
}

export function istWochenende(tag: string): boolean {
  const w = datum(tag).getDay();
  return w === 0 || w === 6;
}

/** Wochenende, Feiertag oder Ferien – an solchen Tagen reißt keine Serie. */
export function istSchulfrei(tag: string, bundesland?: string): boolean {
  return istWochenende(tag) || istFeiertag(tag, bundesland) || istFerien(tag, bundesland);
}
