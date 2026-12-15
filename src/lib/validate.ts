// Prüft Modul-Dateien. Wird von der App (Modul-Lader) und vor jedem Build
// (scripts/check-content.ts) benutzt. Nur `import type` hier, damit Node die
// Datei direkt ausführen kann.
import type { Aufgabe, AufgabenTyp, Modul, Regel } from './types';

export const BEKANNTE_TYPEN: AufgabenTyp[] = [
  'komma',
  'auswahl',
  'richtigfalsch',
  'luecke',
  'zuordnen',
  'ordnen',
  'karteikarte',
];

type Obj = Record<string, unknown>;
const istObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const istText = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;

export type PruefErgebnis = { modul: Modul | null; fehler: string[] };

export function pruefeModul(roh: unknown, datei: string): PruefErgebnis {
  const fehler: string[] = [];
  const f = (msg: string) => fehler.push(`${datei}: ${msg}`);

  if (!istObj(roh)) {
    f('Die Datei muss ein JSON-Objekt { … } sein.');
    return { modul: null, fehler };
  }
  for (const feld of ['id', 'fach', 'titel', 'merkzettel']) {
    if (!istText(roh[feld])) f(`Feld "${feld}" fehlt oder ist leer.`);
  }
  if (typeof roh.klasse !== 'number') f('Feld "klasse" muss eine Zahl sein.');

  const regelIds = new Set<string>();
  if (!Array.isArray(roh.regeln) || roh.regeln.length === 0) {
    f('"regeln" muss eine Liste mit mindestens einer Regel sein.');
  } else {
    roh.regeln.forEach((r: unknown, i) => {
      if (!istObj(r)) return f(`regeln[${i}] ist kein Objekt.`);
      for (const feld of ['id', 'titel', 'text', 'beispiel']) {
        if (!istText(r[feld])) f(`regeln[${i}]: Feld "${feld}" fehlt.`);
      }
      for (const feld of ['merkspruch', 'anders']) {
        if (r[feld] !== undefined && !istText(r[feld])) f(`regeln[${i}]: "${feld}" muss Text sein.`);
      }
      if (istText(r.id)) {
        if (regelIds.has(r.id)) f(`Regel-id "${r.id}" kommt doppelt vor.`);
        regelIds.add(r.id);
      }
    });
  }

  const aufgabenIds = new Set<string>();
  if (!Array.isArray(roh.aufgaben) || roh.aufgaben.length === 0) {
    f('"aufgaben" muss eine Liste mit mindestens einer Aufgabe sein.');
  } else {
    roh.aufgaben.forEach((a: unknown, i) => {
      if (!istObj(a)) return f(`aufgaben[${i}] ist kein Objekt.`);
      const wo = `aufgaben[${i}]${istText(a.id) ? ` (${a.id})` : ''}`;
      if (!istText(a.id)) f(`${wo}: Feld "id" fehlt.`);
      else if (aufgabenIds.has(a.id)) f(`${wo}: id kommt doppelt vor.`);
      else aufgabenIds.add(a.id);
      if (a.typ !== 'karteikarte' && !istText(a.erklaerung)) f(`${wo}: Feld "erklaerung" fehlt.`);
      if (!istText(a.regel)) f(`${wo}: Feld "regel" fehlt.`);
      else if (!regelIds.has(a.regel)) f(`${wo}: Regel "${a.regel}" gibt es in "regeln" nicht.`);

      switch (a.typ) {
        case 'komma': {
          if (!istText(a.satz)) { f(`${wo}: Feld "satz" fehlt.`); break; }
          const woerter = a.satz.trim().split(/\s+/);
          if (woerter.length < 2) f(`${wo}: "satz" braucht mindestens zwei Wörter.`);
          const letztes = woerter[woerter.length - 1];
          if (letztes.endsWith(',') || letztes.endsWith('(,)')) f(`${wo}: Der Satz darf nicht mit einem Komma enden.`);
          break;
        }
        case 'auswahl': {
          if (!istText(a.frage)) f(`${wo}: Feld "frage" fehlt.`);
          const opt = a.optionen;
          if (!Array.isArray(opt) || opt.length < 2 || opt.length > 4 || !opt.every(istText)) {
            f(`${wo}: "optionen" muss 2 bis 4 Texte enthalten.`);
          } else if (typeof a.richtig !== 'number' || !Number.isInteger(a.richtig) || a.richtig < 0 || a.richtig >= opt.length) {
            f(`${wo}: "richtig" muss die Nummer einer Option sein (0 bis ${opt.length - 1}).`);
          }
          break;
        }
        case 'luecke':
          if (!istText(a.frage)) f(`${wo}: Feld "frage" fehlt.`);
          if (!Array.isArray(a.loesungen) || a.loesungen.length === 0 || !a.loesungen.every(istText)) {
            f(`${wo}: "loesungen" muss mindestens eine richtige Antwort enthalten.`);
          }
          break;
        case 'zuordnen': {
          if (!istText(a.frage)) f(`${wo}: Feld "frage" fehlt.`);
          const p = a.paare;
          if (
            !Array.isArray(p) || p.length < 2 || p.length > 6 ||
            !p.every((x) => Array.isArray(x) && x.length === 2 && istText(x[0]) && istText(x[1]))
          ) {
            f(`${wo}: "paare" muss 2 bis 6 Paare der Form ["links", "rechts"] enthalten.`);
          } else if (new Set(p.map((x: string[]) => x[1])).size !== p.length) {
            f(`${wo}: Die rechten Seiten der Paare müssen verschieden sein.`);
          }
          break;
        }
        case 'ordnen': {
          if (!istText(a.frage)) f(`${wo}: Feld "frage" fehlt.`);
          const t = a.teile;
          if (!Array.isArray(t) || t.length < 2 || t.length > 10 || !t.every(istText)) {
            f(`${wo}: "teile" muss 2 bis 10 Texte enthalten.`);
          } else if (a.alternativen !== undefined) {
            const sortiert = (x: string[]) => [...x].map((s) => s.toLowerCase()).sort().join('|');
            const ok =
              Array.isArray(a.alternativen) &&
              a.alternativen.every((alt: unknown) => Array.isArray(alt) && alt.every(istText) && sortiert(alt) === sortiert(t));
            if (!ok) f(`${wo}: Jede Alternative muss genau dieselben Teile enthalten wie "teile".`);
          }
          break;
        }
        case 'karteikarte':
          if (!istText(a.vorne)) f(`${wo}: Feld "vorne" fehlt.`);
          if (!istText(a.hinten)) f(`${wo}: Feld "hinten" fehlt.`);
          if (a.sprache !== undefined && !istText(a.sprache)) f(`${wo}: "sprache" muss Text sein, z. B. "en-GB".`);
          break;
        case 'richtigfalsch':
          if (!istText(a.aussage)) f(`${wo}: Feld "aussage" fehlt.`);
          if (typeof a.richtig !== 'boolean') f(`${wo}: "richtig" muss true oder false sein.`);
          break;
        default:
          f(`${wo}: Unbekannter Typ "${String(a.typ)}". Bekannt: ${BEKANNTE_TYPEN.join(', ')}.`);
      }
    });
  }

  if (fehler.length > 0) return { modul: null, fehler };
  return {
    modul: {
      id: roh.id as string,
      fach: roh.fach as string,
      titel: roh.titel as string,
      klasse: roh.klasse as number,
      merkzettel: roh.merkzettel as string,
      regeln: roh.regeln as Regel[],
      aufgaben: roh.aufgaben as Aufgabe[],
    },
    fehler,
  };
}

export function pruefeAlle(dateien: { datei: string; roh: unknown }[]): { module: Modul[]; fehler: string[] } {
  const module: Modul[] = [];
  const fehler: string[] = [];
  const ids = new Map<string, string>();
  for (const { datei, roh } of dateien) {
    const erg = pruefeModul(roh, datei);
    fehler.push(...erg.fehler);
    if (!erg.modul) continue;
    const vorher = ids.get(erg.modul.id);
    if (vorher) {
      fehler.push(`${datei}: Modul-id "${erg.modul.id}" gibt es schon in ${vorher}.`);
      continue;
    }
    ids.set(erg.modul.id, datei);
    module.push(erg.modul);
  }
  module.sort((a, b) => a.fach.localeCompare(b.fach, 'de') || a.titel.localeCompare(b.titel, 'de'));
  return { module, fehler };
}
