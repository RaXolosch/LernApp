// YouTube-Ticket: Extra-Lernzeit nach dem Tagesziel wird zu YouTube-Zeit (20 Min lernen = 20 Min YouTube).
// Eltern schalten es pro Kind ein (Standard aus) und lösen es von Hand ein. Es gilt nur an dem Tag, an dem es verdient wurde.
// Nur reine Logik, damit Node die Datei direkt testen kann. Geladen wird in useTicket.ts.

export type TicketEinstellung = {
  an: boolean;
  /** So viele Minuten extra lernen – und so viele Minuten YouTube */
  minuten: number;
  /** Höchstens so viele Tickets pro Tag */
  proTag: number;
  /** An welchen Wochentagen: 0 = Montag … 6 = Sonntag */
  tage: number[];
};

export const TICKET_STANDARD: TicketEinstellung = { an: false, minuten: 20, proTag: 1, tage: [0, 1, 2, 3, 4, 5, 6] };
export const TICKET_MINUTEN = [10, 15, 20, 30];
export const TICKET_PRO_TAG = [1, 2, 3];
/** Runden mit weniger richtigen Antworten zählen nicht. */
export const TICKET_MINDEST_QUOTE = 0.6;

/** Ein verdientes Ticket. datum = Tag, an dem es gilt (JJJJ-MM-TT), nr = 1, 2, 3 … an diesem Tag. */
export interface Ticket {
  profilId: number;
  datum: string;
  nr: number;
  minuten: number;
  /** Wann verdient (ms) */
  verdient: number;
  /** Wann eingelöst (ms); fehlt = noch offen oder verfallen */
  eingeloest?: number;
}

export function ticketEinstellung(p: { ticket?: TicketEinstellung }): TicketEinstellung {
  return { ...TICKET_STANDARD, ...p.ticket };
}

/** 0 = Montag … 6 = Sonntag */
export function wochentagNr(datum: string): number {
  const [j, m, t] = datum.split('-').map(Number);
  return (new Date(j, m - 1, t, 12).getDay() + 6) % 7;
}

export function ticketTag(e: TicketEinstellung, datum: string): boolean {
  return e.an && e.tage.includes(wochentagNr(datum));
}

/** Lernzeit-Zeile: eine Runde hat pro Modul eine Zeile, alle mit demselben Beginn. */
export type Zeile = { start: number; aktivMs: number; aufgaben: number; richtig: number };

/** Lernzeit nach dem Tagesziel, nur aus Runden mit genug richtigen Antworten. Zum Tagesziel selbst zählt jede Runde. */
export function bonusZeit(zeilen: Zeile[], zielMs: number): number {
  const runden = new Map<number, Zeile>();
  for (const z of zeilen) {
    const r = runden.get(z.start) ?? { start: z.start, aktivMs: 0, aufgaben: 0, richtig: 0 };
    r.aktivMs += z.aktivMs;
    r.aufgaben += z.aufgaben;
    r.richtig += z.richtig;
    runden.set(z.start, r);
  }
  let bisher = 0;
  let bonus = 0;
  for (const r of [...runden.values()].sort((a, b) => a.start - b.start)) {
    const vorher = bisher;
    bisher += r.aktivMs;
    if (r.aufgaben === 0 || r.richtig / r.aufgaben < TICKET_MINDEST_QUOTE) continue;
    bonus += Math.max(0, bisher - Math.max(vorher, zielMs));
  }
  return bonus;
}

/** Bonuszeit, die noch nicht in Tickets steckt. */
export function restZeit(bonusMs: number, tickets: Pick<Ticket, 'minuten'>[]): number {
  return Math.max(0, bonusMs - tickets.reduce((s, t) => s + t.minuten * 60_000, 0));
}

/** Wie viele neue Tickets sind jetzt verdient? Schon verdiente bleiben, auch wenn die Eltern etwas umstellen. */
export function neueTickets(e: TicketEinstellung, bonusMs: number, schon: Pick<Ticket, 'minuten'>[]): number {
  const platz = Math.max(0, e.proTag - schon.length);
  return Math.min(platz, Math.floor(restZeit(bonusMs, schon) / (e.minuten * 60_000)));
}

/** Zustand eines Tickets: Gestrige, nicht eingelöste Tickets sind verfallen. */
export function ticketStatus(t: Ticket, heute: string): 'eingeloest' | 'offen' | 'verfallen' {
  if (t.eingeloest) return 'eingeloest';
  return t.datum === heute ? 'offen' : 'verfallen';
}
