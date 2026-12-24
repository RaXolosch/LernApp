// Prüft Modul-Dateien. Wird von der App (Modul-Lader) und vor jedem Build
// (scripts/check-content.ts) benutzt. Andere Dateien nur mit Endung „.ts“
// importieren, damit Node die Datei direkt ausführen kann.
import { KURS_BILDER, mitKarte } from './kursbilder.ts';
import { pruefeNotenbild } from './noten.ts';
import { GENERATOR_ARTEN } from './mathe/generatoren.ts';
import type { Aufgabe, AufgabenTyp, Klassenarbeit, Modul, Regel } from './types';

export const BEKANNTE_TYPEN: AufgabenTyp[] = [
  'komma',
  'auswahl',
  'richtigfalsch',
  'luecke',
  'zuordnen',
  'ordnen',
  'karteikarte',
  'generator',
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
  if (roh.check !== undefined && !(Number.isInteger(roh.check) && (roh.check as number) >= 5 && (roh.check as number) <= 40)) f('"check" muss eine ganze Zahl von 5 bis 40 sein.');
  if (roh.kapitel !== undefined && !(Number.isInteger(roh.kapitel) && (roh.kapitel as number) >= 1)) f('"kapitel" muss eine ganze Zahl ab 1 sein.');

  const regelIds = new Set<string>();
  const kartenZahl = new Map<string, number>();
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
      if (r.karten !== undefined) {
        if (roh.kapitel === undefined) f(`regeln[${i}]: "karten" gibt es nur in Modulen mit "kapitel".`);
        if (!Array.isArray(r.karten) || r.karten.length < 2 || r.karten.length > 7) f(`regeln[${i}]: "karten" muss eine Liste mit 2–7 Karten sein.`);
        else {
          r.karten.forEach((k: unknown, n) => {
            if (!istObj(k) || !istText(k.titel) || !istText(k.text)) return f(`regeln[${i}].karten[${n}]: "titel" und "text" fehlen.`);
            if (k.text.length > 320) f(`regeln[${i}].karten[${n}]: "text" ist zu lang (${k.text.length} von höchstens 320 Zeichen).`);
            if (k.bild !== undefined && !(KURS_BILDER as readonly unknown[]).includes(k.bild)) f(`regeln[${i}].karten[${n}]: Bild "${String(k.bild)}" gibt es nicht.`);
            if (k.orte !== undefined) {
              const gut = (o: unknown) => Array.isArray(o) && o.length === 3 && istText(o[0]) && typeof o[1] === 'number' && typeof o[2] === 'number' && o[1] >= -125 && o[1] <= -66 && o[2] >= 24 && o[2] <= 50;
              if (!Array.isArray(k.orte) || k.orte.length === 0 || !k.orte.every(gut)) f(`regeln[${i}].karten[${n}]: "orte" muss eine Liste aus [Name, Länge, Breite] innerhalb der Karte sein.`);
              else if (!istText(k.bild) || !mitKarte(k.bild)) f(`regeln[${i}].karten[${n}]: "orte" geht nur auf Karten-Bildern.`);
            }
            for (const feld of ['merke']) if (k[feld] !== undefined && !istText(k[feld])) f(`regeln[${i}].karten[${n}]: "${feld}" muss Text sein.`);
          });
          if (istText(r.id)) kartenZahl.set(r.id, r.karten.length);
        }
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
      if (a.typ !== 'karteikarte' && a.typ !== 'generator' && !istText(a.erklaerung)) f(`${wo}: Feld "erklaerung" fehlt.`);
      if (a.tipps !== undefined) {
        if (a.typ === 'karteikarte') f(`${wo}: Karteikarten haben keine Tipps.`);
        else if (!Array.isArray(a.tipps) || a.tipps.length < 1 || a.tipps.length > 2 || !a.tipps.every((t) => istText(t) && String(t).length <= 200))
          f(`${wo}: "tipps" muss eine Liste mit 1–2 Texten (je höchstens 200 Zeichen) sein.`);
      }
      if (a.noten !== undefined) {
        if (!['auswahl', 'richtigfalsch', 'luecke'].includes(String(a.typ))) f(`${wo}: "noten" geht nur bei auswahl, richtigfalsch und luecke.`);
        const nf = pruefeNotenbild(a.noten);
        if (nf) f(`${wo}: ${nf}`);
      }
      if (!istText(a.regel)) f(`${wo}: Feld "regel" fehlt.`);
      else if (!regelIds.has(a.regel)) f(`${wo}: Regel "${a.regel}" gibt es in "regeln" nicht.`);

      if (a.karte !== undefined && !(Number.isInteger(a.karte) && (a.karte as number) >= 0 && (a.karte as number) < (kartenZahl.get(String(a.regel)) ?? 0)))
        f(`${wo}: "karte" passt zu keiner Karte der Regel.`);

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
        case 'generator':
          if (!(GENERATOR_ARTEN as readonly unknown[]).includes(a.art)) {
            f(`${wo}: Unbekannte Generator-Art "${String(a.art)}". Bekannt: ${GENERATOR_ARTEN.join(', ')}.`);
          }
          if (a.nenner !== undefined) {
            const n = a.nenner;
            if (!Array.isArray(n) || n.length !== 2 || !n.every((x) => Number.isInteger(x)) || n[0] < 2 || n[1] > 100 || n[1] - n[0] < 2) {
              f(`${wo}: "nenner" muss ein Bereich wie [2, 12] sein (ganze Zahlen ab 2, mindestens 3 Werte).`);
            }
          }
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
      ...(roh.check !== undefined ? { check: roh.check as number } : {}),
      ...(roh.kapitel !== undefined ? { kapitel: roh.kapitel as number } : {}),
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

// ---------- Klassenarbeiten (material/klassenarbeiten/*.json) ----------

/** Spickzettel bleiben kurz: so viele Zeichen höchstens pro Stichpunkt. */
export const SPICK_MAX_ZEICHEN = 120;
export const SPICK_MAX_TITEL = 40;

export function pruefeKlassenarbeit(roh: unknown, datei: string, module: Modul[]): { arbeit: Klassenarbeit | null; fehler: string[] } {
  const fehler: string[] = [];
  const f = (msg: string) => fehler.push(`${datei}: ${msg}`);
  if (!istObj(roh)) {
    f('Die Datei muss ein JSON-Objekt { … } sein.');
    return { arbeit: null, fehler };
  }
  for (const feld of ['id', 'fach', 'titel']) if (!istText(roh[feld])) f(`Feld "${feld}" fehlt oder ist leer.`);

  const datum = roh.datum;
  const m = typeof datum === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(datum) : null;
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!m || !d || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) {
    f('"datum" muss ein gültiges Datum im Format JJJJ-MM-TT sein, z. B. "2026-12-16".');
  }

  const regelIds = new Set<string>();
  if (!Array.isArray(roh.module) || roh.module.length === 0) {
    f('"module" muss eine Liste mit mindestens einer Modul-id sein.');
  } else {
    for (const id of roh.module) {
      const modul = module.find((x) => x.id === id);
      if (!modul) f(`Modul "${String(id)}" gibt es nicht.`);
      else modul.regeln.forEach((r) => regelIds.add(r.id));
    }
  }

  if (!Array.isArray(roh.themen) || roh.themen.length === 0 || roh.themen.length > 12) {
    f('"themen" muss eine Liste mit 1 bis 12 Themen sein.');
  } else {
    roh.themen.forEach((t: unknown, i) => {
      const wo = `themen[${i}]`;
      if (!istObj(t)) return f(`${wo} ist kein Objekt.`);
      if (!istText(t.titel)) f(`${wo}: "titel" fehlt.`);
      else if (t.titel.length > SPICK_MAX_TITEL) f(`${wo}: "titel" ist zu lang (höchstens ${SPICK_MAX_TITEL} Zeichen).`);
      for (const feld of ['regel', 'beispiel', 'falle']) {
        const v = t[feld];
        if (!istText(v)) f(`${wo}: "${feld}" fehlt.`);
        else if (v.length > SPICK_MAX_ZEICHEN) f(`${wo}: "${feld}" ist zu lang (${v.length} von höchstens ${SPICK_MAX_ZEICHEN} Zeichen) – Spickzettel kurz halten.`);
      }
      if (!Array.isArray(t.regeln) || t.regeln.length === 0) f(`${wo}: "regeln" braucht mindestens eine Regel-id.`);
      else for (const r of t.regeln) if (!regelIds.has(r as string)) f(`${wo}: Regel "${String(r)}" gibt es in den Modulen der Arbeit nicht.`);
    });
  }
  return { arbeit: fehler.length === 0 ? (roh as unknown as Klassenarbeit) : null, fehler };
}

export function pruefeKlassenarbeiten(
  dateien: { datei: string; roh: unknown }[],
  module: Modul[],
): { arbeiten: Klassenarbeit[]; fehler: string[] } {
  const arbeiten: Klassenarbeit[] = [];
  const fehler: string[] = [];
  for (const { datei, roh } of dateien) {
    const erg = pruefeKlassenarbeit(roh, datei, module);
    fehler.push(...erg.fehler);
    if (!erg.arbeit) continue;
    if (arbeiten.some((a) => a.id === erg.arbeit!.id)) {
      fehler.push(`${datei}: Klassenarbeit-id "${erg.arbeit.id}" gibt es schon.`);
      continue;
    }
    arbeiten.push(erg.arbeit);
  }
  arbeiten.sort((a, b) => a.datum.localeCompare(b.datum));
  return { arbeiten, fehler };
}
