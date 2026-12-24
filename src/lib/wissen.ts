// Allgemeinwissen: Frage des Tages und Wissens-Leiter (15 Sprossen, 3 Leben, 3 Joker).
// Ein Spiel neben dem Schulstoff: Falsche Antworten kosten höchstens ein Leben und kommen an einem anderen Tag wieder.
// Nur reine Logik, damit Node die Datei direkt testen kann. Fragen: src/wissen/*.json, Laden: useWissen.ts.
import { tagIso } from './lernzeit.ts';

export const KATEGORIEN = {
  natur: 'Natur & Tiere',
  weltall: 'Weltall',
  laender: 'Erde & Länder',
  geschichte: 'Geschichte',
  technik: 'Technik',
  sport: 'Sport',
  kunst: 'Kunst, Musik & Sprache',
  alltag: 'Alltag',
} as const;
export type Kategorie = keyof typeof KATEGORIEN;

export type WissensFrage = {
  id: string;
  kat: Kategorie;
  /** 1 = leicht (Sprosse 1–5), 2 = mittel (6–10), 3 = schwer (11–15) */
  schwer: 1 | 2 | 3;
  frage: string;
  /** Vier Antworten, die erste ist richtig (die App mischt) */
  optionen: string[];
  /** „Wusstest du schon?“ – kommt nach jeder Antwort */
  fakt: string;
  tipp: string;
};

export const SPROSSEN = 15;
export const LEBEN = 3;
/** Die Leiter zählt am Tag höchstens so lange als Lernzeit – sie soll das Üben nicht ersetzen. */
export const WISSEN_LERNZEIT_MS = 5 * 60_000;
/** modulId der Lernzeit-Zeilen */
export const WISSEN_ID = 'wissen';

export function schwereFuer(sprosse: number): 1 | 2 | 3 {
  return sprosse <= 5 ? 1 : sprosse <= 10 ? 2 : 3;
}

/** Was ein Kind mit einer Frage schon gemacht hat. */
export type FragenStand = { richtig: number; falsch: number; zuletzt: number; zuletztRichtig: boolean };

export function nachAntwort(alt: FragenStand | undefined, richtig: boolean, jetzt: number): FragenStand {
  return { richtig: (alt?.richtig ?? 0) + (richtig ? 1 : 0), falsch: (alt?.falsch ?? 0) + (richtig ? 0 : 1), zuletzt: jetzt, zuletztRichtig: richtig };
}

/** 0 = war an einem früheren Tag falsch, 1 = neu, 2 = schon gewusst, 3 = heute schon dran */
function rang(s: FragenStand | undefined, heute: string): number {
  if (!s) return 1;
  if (tagIso(s.zuletzt) === heute) return 3;
  return s.zuletztRichtig ? 2 : 0;
}

/** Nächste Frage: erst frühere Fehler, dann neue, dann lange nicht gesehene. Möglichst nicht zweimal dieselbe Kategorie. */
export function waehleFrage(
  pool: WissensFrage[],
  stand: ReadonlyMap<string, FragenStand>,
  schwer: number,
  benutzt: ReadonlySet<string>,
  letzteKat: string | undefined,
  jetzt: number,
  zufall: () => number = Math.random,
): WissensFrage | undefined {
  const heute = tagIso(jetzt);
  let liste = pool.filter((f) => f.schwer === schwer && !benutzt.has(f.id));
  const andere = liste.filter((f) => f.kat !== letzteKat);
  if (andere.length > 0) liste = andere;
  if (liste.length === 0) return undefined;
  const r = Math.min(...liste.map((f) => rang(stand.get(f.id), heute)));
  let beste = liste.filter((f) => rang(stand.get(f.id), heute) === r);
  if (r >= 2) beste = beste.sort((a, b) => stand.get(a.id)!.zuletzt - stand.get(b.id)!.zuletzt).slice(0, Math.max(1, Math.ceil(beste.length / 3)));
  return beste[Math.floor(zufall() * beste.length)];
}

/** Jeden Tag eine andere Frage; erst wenn alle dran waren, geht es von vorn los. */
export function tagesFrage(pool: WissensFrage[], datum: string): WissensFrage {
  const [j, m, t] = datum.split('-').map(Number);
  const tag = Math.round(Date.UTC(j, m - 1, t) / 86_400_000);
  // Schrittweite ohne gemeinsamen Teiler: springt durch Kategorien und Schwierigkeiten
  let schritt = Math.max(1, Math.floor(pool.length * 0.38));
  const ggt = (a: number, b: number): number => (b === 0 ? a : ggt(b, a % b));
  while (ggt(schritt, pool.length) !== 1) schritt++;
  return pool[(tag * schritt) % pool.length];
}

/** 50:50 – zwei falsche Antworten (Index in optionen) verschwinden. */
export function halbiere(frage: WissensFrage, zufall: () => number = Math.random): number[] {
  const falsche = frage.optionen.map((_, i) => i).slice(1);
  falsche.splice(Math.floor(zufall() * falsche.length), 1);
  return falsche;
}

export type Joker = 'halb' | 'tipp' | 'weiter';
export type Spiel = { geschafft: number; leben: number; benutzt: Joker[] };
export const NEUES_SPIEL: Spiel = { geschafft: 0, leben: LEBEN, benutzt: [] };

export function antworte(s: Spiel, richtig: boolean): Spiel {
  return richtig ? { ...s, geschafft: Math.min(SPROSSEN, s.geschafft + 1) } : { ...s, leben: Math.max(0, s.leben - 1) };
}
export function vorbei(s: Spiel): boolean {
  return s.leben === 0 || s.geschafft >= SPROSSEN;
}

/** So viele Fragen dieser Sammlung wusste das Kind beim letzten Mal. */
export function gewusst(pool: WissensFrage[], stand: ReadonlyMap<string, FragenStand>): number {
  return pool.filter((f) => stand.get(f.id)?.zuletztRichtig).length;
}

/** Prüft eine Fragen-Datei; leere Liste = alles in Ordnung. */
export function pruefeWissen(roh: unknown, datei: string): string[] {
  if (!Array.isArray(roh)) return [`${datei}: muss eine Liste sein.`];
  const fehler: string[] = [];
  const ids = new Set<string>();
  const fragen = new Set<string>();
  roh.forEach((f: Partial<WissensFrage>, i) => {
    const wo = `${datei} [${f?.id ?? i}]`;
    if (typeof f?.id !== 'string' || ids.has(f.id)) fehler.push(`${wo}: "id" fehlt oder ist doppelt.`);
    ids.add(f?.id ?? '');
    if (!f?.kat || !(f.kat in KATEGORIEN)) fehler.push(`${wo}: unbekannte Kategorie.`);
    if (![1, 2, 3].includes(f?.schwer as number)) fehler.push(`${wo}: "schwer" muss 1, 2 oder 3 sein.`);
    for (const [feld, max] of [['frage', 120], ['fakt', 220], ['tipp', 120]] as const) {
      const t = f?.[feld];
      if (typeof t !== 'string' || !t.trim() || t.length > max) fehler.push(`${wo}: "${feld}" fehlt oder ist länger als ${max} Zeichen.`);
    }
    if (fragen.has(f?.frage ?? '')) fehler.push(`${wo}: Frage doppelt.`);
    fragen.add(f?.frage ?? '');
    const o = f?.optionen;
    if (!Array.isArray(o) || o.length !== 4 || new Set(o).size !== 4 || !o.every((x) => typeof x === 'string' && x && x.length <= 60)) fehler.push(`${wo}: braucht 4 verschiedene Antworten (je höchstens 60 Zeichen).`);
  });
  return fehler;
}
