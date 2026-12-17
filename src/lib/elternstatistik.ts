// Auswertungen für den Eltern-Bereich: Lernzeit der letzten Tage, Trefferquote pro Fach, Regeln mit vielen Fehlern.
// „Richtig“ heißt hier: ohne Hilfe richtig. Antworten mit Tipp oder angesehener Lösung zählen nicht als richtig.

export type Quote = { richtig: number; gesamt: number };

type AntwortKurz = { modulId: string; regelId: string; richtig: boolean; zeit: number; tipp?: number };

const ohneHilfe = (a: AntwortKurz) => a.richtig && !a.tipp;

/** Trefferquote pro Fach (nur Antworten ab Zeitpunkt `ab`). */
export function quoteProFach(antworten: AntwortKurz[], fachVon: (modulId: string) => string | undefined, ab = 0): Map<string, Quote> {
  const m = new Map<string, Quote>();
  for (const a of antworten) {
    if (a.zeit < ab) continue;
    const fach = fachVon(a.modulId);
    if (!fach) continue;
    const q = m.get(fach) ?? { richtig: 0, gesamt: 0 };
    q.gesamt++;
    if (ohneHilfe(a)) q.richtig++;
    m.set(fach, q);
  }
  return m;
}

export type SchwereRegel = { modulId: string; regelId: string; richtig: number; gesamt: number; quote: number; tipps: number };

/** Regeln mit der schlechtesten Trefferquote (mind. `minAnzahl` Antworten, unter 80 %), schlechteste zuerst. */
export function schwierigeRegeln(antworten: AntwortKurz[], ab = 0, minAnzahl = 4, max = 5): SchwereRegel[] {
  const m = new Map<string, SchwereRegel>();
  for (const a of antworten) {
    if (a.zeit < ab) continue;
    const key = `${a.modulId}|${a.regelId}`;
    const r = m.get(key) ?? { modulId: a.modulId, regelId: a.regelId, richtig: 0, gesamt: 0, quote: 0, tipps: 0 };
    r.gesamt++;
    if (ohneHilfe(a)) r.richtig++;
    if (a.tipp) r.tipps++;
    m.set(key, r);
  }
  return [...m.values()]
    .map((r) => ({ ...r, quote: r.richtig / r.gesamt }))
    .filter((r) => r.gesamt >= minAnzahl && r.quote < 0.8)
    .sort((a, b) => a.quote - b.quote || b.gesamt - a.gesamt)
    .slice(0, max);
}

/** Die letzten `anzahl` Tage bis einschließlich `bis` (JJJJ-MM-TT), ältester zuerst, mit Lernzeit (0 = nicht geübt). */
export function letzteTage(proTag: Map<string, number>, bis: string, anzahl: number): { datum: string; ms: number }[] {
  const [j, mo, t] = bis.split('-').map(Number);
  const tage: { datum: string; ms: number }[] = [];
  for (let i = anzahl - 1; i >= 0; i--) {
    const d = new Date(j, mo - 1, t - i);
    const datum = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    tage.push({ datum, ms: proTag.get(datum) ?? 0 });
  }
  return tage;
}

export function prozent(q: Quote): number {
  return q.gesamt ? Math.round((q.richtig / q.gesamt) * 100) : 0;
}
