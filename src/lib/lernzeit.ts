// Lernzeit-Messung: Es zählt nur aktive Zeit.
// - Nach 60 s ohne Eingabe hört die Uhr auf zu laufen (bis zur nächsten Eingabe).
// - Geht die App in den Hintergrund oder wird das iPad gesperrt, steht sie still.
// - Sitzungen unter 10 s werden nicht gespeichert.
// Nur reine Logik, damit Node die Datei direkt testen kann.

export const LEERLAUF_MS = 60_000;
export const MINDEST_MS = 10_000;
const TAG = 86_400_000;

/** letzte = Zeitpunkt der letzten Eingabe; null = Uhr steht (App im Hintergrund). */
export type Uhr = { letzte: number | null };

export function neueUhr(jetzt: number): Uhr {
  return { letzte: jetzt };
}

/** Zeit seit der letzten Eingabe, höchstens bis zur Leerlauf-Grenze. */
export function laufend(u: Uhr, jetzt: number): number {
  if (u.letzte === null) return 0;
  return Math.max(0, Math.min(jetzt - u.letzte, LEERLAUF_MS));
}

/** Eine Eingabe: gibt die seit der letzten Eingabe aktiv gelernte Zeit zurück. */
export function eingabe(u: Uhr, jetzt: number): number {
  const plus = laufend(u, jetzt);
  u.letzte = jetzt;
  return plus;
}

/** App geht in den Hintergrund: Rest gutschreiben, dann steht die Uhr. */
export function anhalten(u: Uhr, jetzt: number): number {
  const plus = laufend(u, jetzt);
  u.letzte = null;
  return plus;
}

export function weiter(u: Uhr, jetzt: number) {
  u.letzte = jetzt;
}

// ---------- Auswertung ----------

export type LernEintrag = {
  modulId: string;
  /** JJJJ-MM-TT */
  datum: string;
  aktivMs: number;
  aufgaben: number;
  richtig: number;
};

export function tagIso(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Die 7 Tage der laufenden Woche (Montag bis Sonntag) als JJJJ-MM-TT. */
export function wochenTage(jetzt: number): string[] {
  const d = new Date(jetzt);
  d.setHours(12, 0, 0, 0);
  const montag = d.getTime() - ((d.getDay() + 6) % 7) * TAG;
  return Array.from({ length: 7 }, (_, i) => tagIso(montag + i * TAG));
}

export type ModulZeit = { heute: number; woche: number; gesamt: number; aufgaben: number; msProAufgabe: number | null };

export type Zusammenfassung = {
  heute: number;
  woche: number;
  gesamt: number;
  /** Lernzeit pro Tag der laufenden Woche, Montag zuerst */
  balken: { datum: string; ms: number }[];
  proModul: Map<string, ModulZeit>;
};

export function zusammenfassen(eintraege: LernEintrag[], jetzt: number): Zusammenfassung {
  const heute = tagIso(jetzt);
  const tage = wochenTage(jetzt);
  const woche = new Set(tage);
  const proTag = new Map<string, number>();
  const proModul = new Map<string, ModulZeit>();
  let summeHeute = 0;
  let summeWoche = 0;
  let gesamt = 0;
  for (const e of eintraege) {
    gesamt += e.aktivMs;
    proTag.set(e.datum, (proTag.get(e.datum) ?? 0) + e.aktivMs);
    if (e.datum === heute) summeHeute += e.aktivMs;
    if (woche.has(e.datum)) summeWoche += e.aktivMs;
    const m = proModul.get(e.modulId) ?? { heute: 0, woche: 0, gesamt: 0, aufgaben: 0, msProAufgabe: null };
    m.gesamt += e.aktivMs;
    m.aufgaben += e.aufgaben;
    if (e.datum === heute) m.heute += e.aktivMs;
    if (woche.has(e.datum)) m.woche += e.aktivMs;
    proModul.set(e.modulId, m);
  }
  for (const m of proModul.values()) m.msProAufgabe = m.aufgaben > 0 ? m.gesamt / m.aufgaben : null;
  return {
    heute: summeHeute,
    woche: summeWoche,
    gesamt,
    balken: tage.map((datum) => ({ datum, ms: proTag.get(datum) ?? 0 })),
    proModul,
  };
}

/** Lernzeit für bestimmte Module ab einem Tag (z. B. für eine Klassenarbeit). */
export function zeitFuerModule(eintraege: LernEintrag[], modulIds: string[], abDatum = ''): number {
  const m = new Set(modulIds);
  return eintraege.filter((e) => m.has(e.modulId) && e.datum >= abDatum).reduce((s, e) => s + e.aktivMs, 0);
}

/** Live-Anzeige: „4:05“ oder „1:02:33“ */
export function uhrText(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const min = Math.floor((s % 3600) / 60);
  const sek = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(min).padStart(2, '0')}:${sek}` : `${min}:${sek}`;
}

/** Statistik: „1 Std. 20 Min.“, „12 Min.“, „unter 1 Min.“ */
export function dauerText(ms: number): string {
  const min = Math.round(ms / 60_000);
  if (ms > 0 && min === 0) return 'unter 1 Min.';
  const h = Math.floor(min / 60);
  if (h === 0) return `${min} Min.`;
  return min % 60 === 0 ? `${h} Std.` : `${h} Std. ${min % 60} Min.`;
}
