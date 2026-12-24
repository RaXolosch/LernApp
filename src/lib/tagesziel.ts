// Bildschirm „Tagesziel geschafft“: welche drei Vorschläge kommen, Trefferquote und letzte 7 Tage.
// Nur reine Logik, damit Node die Datei direkt testen kann. Geladen wird in useTagesziel.ts.

const TAG = 86_400_000;

/** Wohin ein Vorschlag führt – passt zu den Ansichten in App.tsx. */
export type Sprung =
  | { name: 'runde'; modulId: string; art: 'normal' | 'fehlerheft' }
  | { name: 'probe'; quelle: 'arbeit'; id: string }
  | { name: 'wochencheck' }
  | { name: 'lektion'; modulId: string; regelId: string };

export type VorschlagArt = 'fehler' | 'arbeit' | 'wochencheck' | 'lektion' | 'karten' | 'abzeichen' | 'woche' | 'schwach';

export type Vorschlag = { art: VorschlagArt; titel: string; text: string; marke: string; fach?: string; ziel: Sprung };

type ModulInfo = { modulId: string; titel: string; fach: string };

/** Was gerade ansteht; fehlt etwas, gibt es dafür keinen Vorschlag. */
export type Lage = {
  /** Offene Fehler im Thema der letzten Runde */
  fehler?: ModulInfo & { anzahl: number };
  /** Nächste Klassenarbeit; stand = Prozent sicher */
  arbeit?: { id: string; fach: string; wann: string; stand: number };
  /** Grundschule: Wochen-Check diese Woche noch offen */
  wochenCheck?: boolean;
  /** Nächste Lektion eines Kurses (z. B. USA) */
  lektion?: { modulId: string; regelId: string; titel: string; kurs: string; fach: string };
  /** Fällige Karten im Thema mit den meisten */
  karten?: ModulInfo & { anzahl: number };
  /** Abzeichen, das mit einer Runde zu holen ist */
  abzeichen?: { name: string; text: string; modulId: string };
  /** Thema aus „Diese Woche in der Schule“ */
  woche?: ModulInfo;
  /** Schwächstes schon geübtes Thema */
  schwach?: ModulInfo;
};

export const VORSCHLAEGE_MAX = 3;

/** Grobe Dauer: etwa 45 Sekunden pro Aufgabe. */
export function dauerMin(aufgaben: number): number {
  return Math.max(1, Math.round((aufgaben * 45) / 60));
}

/** Höchstens drei Vorschläge, das Wichtigste zuerst. Dieselbe Runde kommt nicht doppelt. */
export function vorschlaege(l: Lage): Vorschlag[] {
  const alle: Vorschlag[] = [];
  if (l.fehler && l.fehler.anzahl > 0) {
    alle.push({
      art: 'fehler',
      titel: l.fehler.anzahl === 1 ? '1 Fehler ausbügeln' : `${l.fehler.anzahl} Fehler ausbügeln`,
      text: 'Die Aufgaben von eben, solange sie frisch sind',
      marke: `ca. ${dauerMin(l.fehler.anzahl)} Min`,
      fach: l.fehler.fach,
      ziel: { name: 'runde', modulId: l.fehler.modulId, art: 'fehlerheft' },
    });
  }
  if (l.arbeit) {
    alle.push({
      art: 'arbeit',
      titel: `${l.arbeit.fach}-Arbeit ${l.arbeit.wann}`,
      text: l.arbeit.stand > 0 ? `Probearbeit machen – du stehst bei ${l.arbeit.stand} %` : 'Probearbeit machen und sehen, was schon klappt',
      marke: 'Vorbereitung',
      fach: l.arbeit.fach,
      ziel: { name: 'probe', quelle: 'arbeit', id: l.arbeit.id },
    });
  }
  if (l.wochenCheck) {
    alle.push({ art: 'wochencheck', titel: 'Wochen-Check', text: '8 Aufgaben – wie viele Sterne schaffst du?', marke: 'ca. 6 Min', ziel: { name: 'wochencheck' } });
  }
  if (l.lektion) {
    alle.push({
      art: 'lektion',
      titel: l.lektion.titel,
      text: `Etwas Neues entdecken: ${l.lektion.kurs}`,
      marke: 'ca. 4 Min',
      fach: l.lektion.fach,
      ziel: { name: 'lektion', modulId: l.lektion.modulId, regelId: l.lektion.regelId },
    });
  }
  if (l.karten && l.karten.anzahl > 0) {
    alle.push({
      art: 'karten',
      titel: l.karten.anzahl === 1 ? '1 Karte ist fällig' : `${l.karten.anzahl} Karten sind fällig`,
      text: `Kurz wiederholen: ${l.karten.titel}`,
      marke: 'Lernkartei',
      fach: l.karten.fach,
      ziel: { name: 'runde', modulId: l.karten.modulId, art: 'normal' },
    });
  }
  if (l.abzeichen) {
    alle.push({ art: 'abzeichen', titel: `${l.abzeichen.name} holen`, text: l.abzeichen.text, marke: 'Abzeichen', ziel: { name: 'runde', modulId: l.abzeichen.modulId, art: 'normal' } });
  }
  if (l.woche) {
    alle.push({
      art: 'woche',
      titel: l.woche.titel,
      text: 'Das ist diese Woche in der Schule dran',
      marke: 'Schule',
      fach: l.woche.fach,
      ziel: { name: 'runde', modulId: l.woche.modulId, art: 'normal' },
    });
  }
  if (l.schwach) {
    alle.push({
      art: 'schwach',
      titel: l.schwach.titel,
      text: 'Hier kannst du noch am meisten holen',
      marke: 'Üben',
      fach: l.schwach.fach,
      ziel: { name: 'runde', modulId: l.schwach.modulId, art: 'normal' },
    });
  }
  const schon = new Set<string>();
  return alle
    .filter((v) => {
      const s = JSON.stringify(v.ziel);
      if (schon.has(s)) return false;
      schon.add(s);
      return true;
    })
    .slice(0, VORSCHLAEGE_MAX);
}

/** Trefferquote eines Tages aus allen Antworten (ab `von`, vor `bis`). null = nichts beantwortet. */
export function quote(antworten: { zeit: number; richtig: boolean }[], von: number, bis: number): { richtig: number; gesamt: number; prozent: number } | null {
  const heute = antworten.filter((a) => a.zeit >= von && a.zeit < bis);
  if (heute.length === 0) return null;
  const richtig = heute.filter((a) => a.richtig).length;
  return { richtig, gesamt: heute.length, prozent: Math.round((richtig / heute.length) * 100) };
}

const KURZ = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

/** Die letzten 7 Tage bis `heute` (JJJJ-MM-TT), heute steht rechts. */
export function letzteSieben(zielTage: Set<string>, heute: string): { datum: string; kurz: string; geschafft: boolean }[] {
  const [j, m, t] = heute.split('-').map(Number);
  const mittag = new Date(j, m - 1, t, 12).getTime();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mittag - (6 - i) * TAG);
    const datum = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { datum, kurz: KURZ[d.getDay()], geschafft: zielTage.has(datum) };
  });
}

// ---------- einmal pro Tag ----------

const KEY = (profilId: number) => `lernapp.tageszielGezeigt.${profilId}`;

/** Ziel erreicht und heute noch nicht gefeiert? */
export function feierFaellig(heuteMs: number, zielMinuten: number, zuletztGezeigt: string | null, heute: string): boolean {
  return heuteMs >= zielMinuten * 60_000 && zuletztGezeigt !== heute;
}

export function zuletztGezeigt(profilId: number): string | null {
  return localStorage.getItem(KEY(profilId));
}

export function merkeGezeigt(profilId: number, heute: string) {
  localStorage.setItem(KEY(profilId), heute);
}
