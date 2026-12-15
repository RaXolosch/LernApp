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

export function gruppenAusArbeit(arbeit: Klassenarbeit, module: Modul[]): ProbeGruppe[] {
  const dabei = module.filter((m) => arbeit.module.includes(m.id));
  return arbeit.themen.map((t) => ({
    titel: t.titel,
    aufgaben: dabei.flatMap((modul) =>
      sichtbar(modul).filter((a) => t.regeln.includes(a.regel) && passtInProbe(a)).map((aufgabe) => ({ modul, aufgabe })),
    ),
  }));
}

/**
 * Stellt die Probearbeit zusammen: reihum aus jedem Thema eine Aufgabe, damit alle Themen
 * drankommen. Feste Aufgaben höchstens einmal, Rechenaufgaben dürfen sich wiederholen
 * (sie bekommen jedes Mal neue Zahlen).
 */
export function waehleProbe(gruppen: ProbeGruppe[], laenge = PROBE_LAENGE, zufall: () => number = Math.random): ProbeAufgabe[] {
  const toepfe = gruppen
    .filter((g) => g.aufgaben.length > 0)
    .map((g) => ({ titel: g.titel, rest: mischen(g.aufgaben, zufall), generatoren: g.aufgaben.filter((x) => x.aufgabe.typ === 'generator') }));
  const gewaehlt: ProbeAufgabe[] = [];
  const schonDa = new Set<string>();
  let nochWas = true;
  while (gewaehlt.length < laenge && nochWas) {
    nochWas = false;
    for (const topf of mischen(toepfe, zufall)) {
      if (gewaehlt.length >= laenge) break;
      let x = topf.rest.shift();
      // dieselbe feste Aufgabe nicht doppelt (kann in zwei Themen einer Arbeit stecken)
      while (x && x.aufgabe.typ !== 'generator' && schonDa.has(`${x.modul.id}/${x.aufgabe.id}`)) x = topf.rest.shift();
      if (!x && topf.generatoren.length > 0) x = topf.generatoren[Math.floor(zufall() * topf.generatoren.length)];
      if (!x) continue;
      nochWas = true;
      schonDa.add(`${x.modul.id}/${x.aufgabe.id}`);
      const erzeugt = x.aufgabe.typ === 'generator' ? erzeuge(x.aufgabe, PROBE_STUFE, zufall) : undefined;
      gewaehlt.push({ ...x, gruppe: topf.titel, erzeugt });
    }
  }
  return mischen(gewaehlt, zufall);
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
