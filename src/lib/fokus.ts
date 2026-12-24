// Fokus-Timer: nach einer Lernzeit gibt es eine kurze Pause.
// Die Lernzeit bis zur Pause stellen die Eltern pro Profil ein (0 = keine Pausen).
export const FOKUS = {
  lernMinuten: 25,
  pauseMinuten: 2,
  /** Wer so lange nichts beantwortet hat, hatte schon eine Pause – die Lernzeit beginnt neu. */
  ruheMinuten: 5,
};

const MIN = 60_000;

export type FokusStand = { start: number; letzte: number };

/** Neuer Stand nach einer Aktivität (Runde gestartet, Aufgabe beantwortet). */
export function naechsterFokus(alt: FokusStand | null, jetzt: number): FokusStand {
  if (!alt || jetzt - alt.letzte > FOKUS.ruheMinuten * MIN) return { start: jetzt, letzte: jetzt };
  return { start: alt.start, letzte: jetzt };
}

/** Gelernte Minuten seit der letzten Pause (0, wenn zu lange nichts passiert ist). */
export function gelernteMinuten(stand: FokusStand | null, jetzt: number): number {
  if (!stand || jetzt - stand.letzte > FOKUS.ruheMinuten * MIN) return 0;
  return (jetzt - stand.start) / MIN;
}

export function istPauseFaellig(stand: FokusStand | null, jetzt: number, lernMinuten: number): boolean {
  return lernMinuten > 0 && gelernteMinuten(stand, jetzt) >= lernMinuten;
}

/** Auswahl im Eltern-Bereich; 0 = Fokus-Timer aus. */
export const FOKUS_AUSWAHL = [0, 15, 20, 25, 30, 45, 60];
/** Bis Version 1.5 galt die Einstellung für das ganze Gerät – sie gilt weiter, bis pro Profil etwas gewählt wird. */
const ALTER_KEY = 'lernapp.fokusMinuten';

/** Lernminuten bis zur Pause für ein Profil. Die früheren 10 Minuten gibt es nicht mehr, daraus werden 15. */
export function fokusMinuten(p: { fokusMinuten?: number }, alt = typeof localStorage === 'undefined' ? null : localStorage.getItem(ALTER_KEY)): number {
  if (p.fokusMinuten !== undefined && FOKUS_AUSWAHL.includes(p.fokusMinuten)) return p.fokusMinuten;
  if (alt === '10') return 15;
  const n = alt === null ? NaN : Number(alt);
  return FOKUS_AUSWAHL.includes(n) ? n : FOKUS.lernMinuten;
}

// Laufende Zeit pro Profil (localStorage), damit sie über mehrere Runden weiterläuft.
const KEY = (profilId: number) => `lernapp.fokus.${profilId}`;

export function fokusLesen(profilId: number): FokusStand | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(profilId)) ?? 'null');
    return v && typeof v.start === 'number' && typeof v.letzte === 'number' ? v : null;
  } catch {
    return null;
  }
}

export function fokusAktivitaet(profilId: number, jetzt = Date.now()): FokusStand {
  const neu = naechsterFokus(fokusLesen(profilId), jetzt);
  localStorage.setItem(KEY(profilId), JSON.stringify(neu));
  return neu;
}

export function pauseGemacht(profilId: number) {
  localStorage.removeItem(KEY(profilId));
}
