// Probearbeit: gemischte Aufgaben aus allen Themen, Ergebnis erst am Ende, mit Note.
// Reine Logik ohne Datenbank, damit sie sich leicht testen lässt.
import { erzeuge, type ErzeugteAufgabe } from './mathe/generatoren.ts';
import type { Aufgabe, Klassenarbeit, Modul } from './types.ts';
import { mischen } from './zufall.ts';
import { sichtbar } from './ausgeblendet.ts';

export const PROBE_LAENGE = 15;

/** Stufe der Rechenaufgaben in der Probearbeit: mittleres Niveau, wie in einer Klassenarbeit. */
export const PROBE_STUFE = 2;

/** Ein Thema der Probearbeit: eine Regel (Modul) oder ein Thema der Klassenarbeit. */
export type ProbeGruppe = { titel: string; aufgaben: { modul: Modul; aufgabe: Aufgabe }[] };

export type ProbeAufgabe = {
  modul: Modul;
  aufgabe: Aufgabe;
  gruppe: string;
  /** Bei Rechenaufgaben: die schon gezogenen Zahlen, damit die Lösung im Ergebnis passt. */
  erzeugt?: ErzeugteAufgabe;
};

/** Karteikarten bewertet man selbst – das passt nicht in eine Arbeit mit Note. */
const passtInProbe = (a: Aufgabe) => a.typ !== 'karteikarte';

export function gruppenAusModul(modul: Modul): ProbeGruppe[] {
  return modul.regeln.map((r) => ({
    titel: r.titel,
    aufgaben: sichtbar(modul).filter((a) => a.regel === r.id && passtInProbe(a)).map((aufgabe) => ({ modul, aufgabe })),
  }));
}

/** Wochen-Check: ein Thema pro Modul. */
export function gruppenAusModulen(module: Modul[]): ProbeGruppe[] {
  return module.map((modul) => ({ titel: modul.titel, aufgaben: sichtbar(modul).filter(passtInProbe).map((aufgabe) => ({ modul, aufgabe })) }));
}

export function gruppenAusArbeit(arbeit: Klassenarbeit, module: Modul[]): ProbeGruppe[] {
  const dabei = module.filter((m) => arbeit.module.includes(m.id));
  return arbeit.themen.map((t) => ({
    titel: t.titel,
    aufgaben: dabei.flatMap((modul) =>
      sichtbar(modul).filter((a) => t.regeln.includes(a.regel) && passtInProbe(a)).map((aufgabe) => ({ modul, aufgabe })),
    ),
  }));
}

export type ProbeOptionen = {
  /** Aufgaben der letzten Probearbeiten ("modulId/aufgabeId") – kommen nur dran, wenn sonst nichts mehr übrig ist */
  kuerzlich?: Set<string>;
  /** Fehlerquote 0..1 pro Thema (Titel der Gruppe) – schwache Themen bekommen Extra-Aufgaben */
  schwach?: Map<string, number>;
};

/** Höchstens so viel der Probearbeit geht extra an schwache Themen. */
export const SCHWAECHEN_ANTEIL = 0.3;
/** Ab dieser Fehlerquote gilt ein Thema als schwach. */
export const SCHWACH_AB = 0.25;

const schluessel = (x: { modul: Modul; aufgabe: Aufgabe }) => `${x.modul.id}/${x.aufgabe.id}`;

/**
 * Stellt die Probearbeit zusammen – jedes Mal anders:
 * 1. Abdeckung: aus jedem Thema mindestens eine Aufgabe.
 * 2. Schwächen: bis zu 30 % Extra-Aufgaben aus Themen mit vielen Fehlern.
 * 3. Rest reihum aus allen Themen.
 * Aufgaben der letzten Probearbeiten kommen nach hinten (nur wenn der Vorrat nicht reicht).
 * Feste Aufgaben höchstens einmal, Rechenaufgaben dürfen sich wiederholen (neue Zahlen).
 */
export function waehleProbe(
  gruppen: ProbeGruppe[],
  laenge = PROBE_LAENGE,
  zufall: () => number = Math.random,
  optionen: ProbeOptionen = {},
): ProbeAufgabe[] {
  const kuerzlich = optionen.kuerzlich ?? new Set<string>();
  const toepfe = mischen(
    gruppen
      .filter((g) => g.aufgaben.length > 0)
      .map((g) => {
        const gemischt = mischen(g.aufgaben.filter((x) => x.aufgabe.typ !== 'generator'), zufall);
        // Frische Aufgaben zuerst, die aus den letzten Probearbeiten ans Ende
        const rest = [...gemischt.filter((x) => !kuerzlich.has(schluessel(x))), ...gemischt.filter((x) => kuerzlich.has(schluessel(x)))];
        return { titel: g.titel, rest, generatoren: g.aufgaben.filter((x) => x.aufgabe.typ === 'generator') };
      }),
    zufall,
  );
  const gewaehlt: ProbeAufgabe[] = [];
  const schonDa = new Set<string>();

  const ziehe = (topf: (typeof toepfe)[number]): boolean => {
    let x = topf.rest.shift();
    // dieselbe feste Aufgabe nicht doppelt (kann in zwei Themen einer Arbeit stecken)
    while (x && schonDa.has(schluessel(x))) x = topf.rest.shift();
    // Rechenaufgaben gleichmäßig unter die festen mischen, sonst wenn nichts Festes mehr da ist
    if (topf.generatoren.length > 0 && (!x || zufall() < topf.generatoren.length / (topf.generatoren.length + topf.rest.length + 1))) {
      if (x) topf.rest.unshift(x);
      x = topf.generatoren[Math.floor(zufall() * topf.generatoren.length)];
    }
    if (!x) return false;
    schonDa.add(schluessel(x));
    const erzeugt = x.aufgabe.typ === 'generator' ? erzeuge(x.aufgabe, PROBE_STUFE, zufall) : undefined;
    gewaehlt.push({ ...x, gruppe: topf.titel, erzeugt });
    return true;
  };

  // 1. Abdeckung
  for (const topf of toepfe) if (gewaehlt.length < laenge) ziehe(topf);

  // 2. Schwächen: Extra-Plätze reihum an die schwächsten Themen
  const schwach = toepfe
    .map((t) => ({ t, quote: optionen.schwach?.get(t.titel) ?? 0 }))
    .filter((x) => x.quote >= SCHWACH_AB)
    .sort((a, b) => b.quote - a.quote)
    .map((x) => x.t);
  let extra = Math.min(Math.floor(laenge * SCHWAECHEN_ANTEIL), laenge - gewaehlt.length);
  let weiterSchwach = schwach.length > 0;
  while (extra > 0 && weiterSchwach) {
    weiterSchwach = false;
    for (const topf of schwach) {
      if (extra <= 0) break;
      if (ziehe(topf)) {
        extra--;
        weiterSchwach = true;
      }
    }
  }

  // 3. Rest reihum
  let nochWas = true;
  while (gewaehlt.length < laenge && nochWas) {
    nochWas = false;
    for (const topf of mischen(toepfe, zufall)) {
      if (gewaehlt.length >= laenge) break;
      if (ziehe(topf)) nochWas = true;
    }
  }
  return mischen(gewaehlt, zufall);
}

/** Fehlerquote pro Thema aus den bisherigen Antworten (nur Themen mit Antworten). */
export function schwaecheJeGruppe(
  gruppen: ProbeGruppe[],
  antworten: { modulId: string; aufgabeId: string; richtig: boolean }[],
): Map<string, number> {
  const ergebnis = new Map<string, number>();
  for (const g of gruppen) {
    const dabei = new Set(g.aufgaben.map(schluessel));
    let gesamt = 0;
    let falsch = 0;
    for (const a of antworten) {
      if (!dabei.has(`${a.modulId}/${a.aufgabeId}`)) continue;
      gesamt++;
      if (!a.richtig) falsch++;
    }
    if (gesamt > 0) ergebnis.set(g.titel, falsch / gesamt);
  }
  return ergebnis;
}

/** Reicht der Vorrat für Abwechslung? Faustregel: mindestens 3× so viele feste Aufgaben wie eine Probearbeit hat. */
export function vorratReicht(gruppen: ProbeGruppe[], laenge = PROBE_LAENGE): { reicht: boolean; feste: number } {
  const feste = new Set(gruppen.flatMap((g) => g.aufgaben.filter((x) => x.aufgabe.typ !== 'generator').map(schluessel))).size;
  const generatoren = gruppen.some((g) => g.aufgaben.some((x) => x.aufgabe.typ === 'generator'));
  return { reicht: generatoren || feste >= 3 * laenge, feste };
}

/** Üblicher Notenschlüssel (Prozent der Punkte). Lehrkräfte weichen teils etwas ab. */
export const NOTEN_SCHLUESSEL: [ab: number, note: number][] = [
  [92, 1],
  [81, 2],
  [67, 3],
  [50, 4],
  [30, 5],
  [0, 6],
];

/** Auf ganze Prozent gerundet, wie in der Schule üblich. */
export function prozentFuer(richtig: number, gesamt: number): number {
  return gesamt > 0 ? Math.round((richtig / gesamt) * 100) : 0;
}

export function noteFuer(richtig: number, gesamt: number): number {
  const prozent = prozentFuer(richtig, gesamt);
  return NOTEN_SCHLUESSEL.find(([ab]) => prozent >= ab)![1];
}

export const NOTEN_TEXT: Record<number, string> = {
  1: 'Sehr gut! Du bist bestens vorbereitet. 🏆',
  2: 'Gut! Nur noch ein paar Kleinigkeiten.',
  3: 'Befriedigend. Die wackeligen Themen unten noch üben!',
  4: 'Ausreichend. Da geht noch was – übe die Themen unten.',
  5: 'Noch nicht sicher. Übe die Themen unten und versuch es dann noch mal.',
  6: 'Das wird schon! Fang mit dem ersten Thema unten an.',
};

export type ThemaErgebnis = { titel: string; richtig: number; gesamt: number };

/** Ergebnis pro Thema; die schwächsten zuerst. "Wackelt" heißt: weniger als 3/4 richtig. */
export function themenErgebnis(aufgaben: ProbeAufgabe[], ergebnisse: boolean[]): ThemaErgebnis[] {
  const map = new Map<string, ThemaErgebnis>();
  aufgaben.forEach((a, i) => {
    const t = map.get(a.gruppe) ?? { titel: a.gruppe, richtig: 0, gesamt: 0 };
    t.gesamt++;
    if (ergebnisse[i]) t.richtig++;
    map.set(a.gruppe, t);
  });
  return [...map.values()].sort((a, b) => a.richtig / a.gesamt - b.richtig / b.gesamt || b.gesamt - a.gesamt);
}

export const wackelt = (t: ThemaErgebnis) => t.richtig / t.gesamt < 0.75;
