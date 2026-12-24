// Schätzfragen und Duell (zwei spielen abwechselnd auf einem Gerät). Reine Logik, Fragen: src/wissen/schaetzen.json.
import { tagIso } from './lernzeit.ts';

export type SchaetzFrage = {
  id: string;
  /** 1 = für alle, 2 = nur Sekundarstufe */
  stufe: 1 | 2;
  frage: string;
  antwort: number;
  einheit: string;
  fakt: string;
};

export const SCHAETZ_RUNDE = 5;
export const SCHAETZ_MAX = SCHAETZ_RUNDE * 100;

/** „384 400“, „384.400“ und „5,5“ werden verstanden; null = keine Zahl. */
export function leseSchaetzung(text: string): number | null {
  const t = text
    .trim()
    .replace(/[\s\u00a0']/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

/** 0–100 Punkte nach Nähe: höchstens 2 % daneben = 100, doppelt so viel (oder null) = 0. */
export function schaetzPunkte(antwort: number, schaetzung: number): number {
  const daneben = Math.abs(schaetzung - antwort) / antwort;
  return daneben <= 0.02 ? 100 : Math.max(0, Math.min(99, Math.round(100 * (1 - daneben))));
}

export function schaetzLob(punkte: number): string {
  if (punkte === 100) return 'Volltreffer!';
  if (punkte >= 85) return 'Ganz nah dran!';
  if (punkte >= 60) return 'Gut geschätzt!';
  return punkte >= 25 ? 'Nicht schlecht' : 'Ganz schön daneben';
}

/** `anzahl` verschiedene Fragen für diese Stufe. */
export function schaetzFragen(pool: SchaetzFrage[], grundschule: boolean, anzahl: number, zufall: () => number = Math.random): SchaetzFrage[] {
  const rest = pool.filter((f) => !grundschule || f.stufe === 1);
  const gewaehlt: SchaetzFrage[] = [];
  while (gewaehlt.length < anzahl && rest.length > 0) gewaehlt.push(rest.splice(Math.floor(zufall() * rest.length), 1)[0]);
  return gewaehlt;
}

export function pruefeSchaetzen(roh: unknown): string[] {
  if (!Array.isArray(roh)) return ['schaetzen.json: muss eine Liste sein.'];
  const fehler: string[] = [];
  const ids = new Set<string>();
  for (const f of roh as Partial<SchaetzFrage>[]) {
    const wo = `schaetzen.json [${f.id}]`;
    if (typeof f.id !== 'string' || ids.has(f.id)) fehler.push(`${wo}: "id" fehlt oder ist doppelt.`);
    ids.add(f.id ?? '');
    if (f.stufe !== 1 && f.stufe !== 2) fehler.push(`${wo}: "stufe" muss 1 oder 2 sein.`);
    if (typeof f.antwort !== 'number' || !(f.antwort > 0)) fehler.push(`${wo}: "antwort" muss eine Zahl über 0 sein.`);
    for (const [feld, max] of [['frage', 120], ['einheit', 20], ['fakt', 220]] as const) {
      const t = f[feld];
      if (typeof t !== 'string' || !t || t.length > max) fehler.push(`${wo}: "${feld}" fehlt oder ist länger als ${max} Zeichen.`);
    }
  }
  return fehler;
}

// ---------- Duell ----------

/** Schwierigkeit der fünf Fragen, die jeder bekommt (jeder auf seiner Stufe). */
export const DUELL_SCHWER = [1, 1, 2, 2, 3] as const;
/** So viele Punkte bringt das Schätz-Finale */
export const FINALE_PUNKTE = 2;
/** Mehr Siege pro Tag zählen nicht für das Abzeichen. */
export const SIEGE_PRO_TAG = 2;

export type Seite = 0 | 1;
export type Punkte = [number, number];

/** Zug 0–9: wer ist dran? In jeder Runde fängt der andere an. */
export function amZug(zug: number): Seite {
  return ((Math.floor(zug / 2) + zug) % 2) as Seite;
}

/** Wer näher dran ist, bekommt die Punkte; gleich nah = beide. */
export function finale(antwort: number, a: number, b: number): Punkte {
  const da = Math.abs(a - antwort);
  const db = Math.abs(b - antwort);
  return [da <= db ? FINALE_PUNKTE : 0, db <= da ? FINALE_PUNKTE : 0];
}

export type DuellErgebnis = { start: number; gewonnen: boolean };

/** Gewonnene Duelle für das Abzeichen, höchstens SIEGE_PRO_TAG pro Tag. */
export function zaehlbareSiege(duelle: DuellErgebnis[]): number {
  const proTag = new Map<string, number>();
  for (const d of duelle) if (d.gewonnen) proTag.set(tagIso(d.start), (proTag.get(tagIso(d.start)) ?? 0) + 1);
  return [...proTag.values()].reduce((s, n) => s + Math.min(n, SIEGE_PRO_TAG), 0);
}
