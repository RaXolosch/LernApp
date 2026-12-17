// Antworten prüfen – reine Logik ohne Oberfläche, damit die automatischen Tests sie direkt aufrufen können.
import type { OrdnenAufgabe } from './types';
import { zahlGleich } from './vergleich.ts';

const PRONOMEN = ['ich', 'du', 'er', 'sie', 'es', 'man', 'wir', 'ihr'];

function normal(s: string): string {
  return s.trim().toLowerCase().replace(/[’`´]/g, "'").replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
}

/** Lückentext: richtig, wenn es eine Lösung ist – auch mit vorangestelltem Pronomen ("wir hatten gegessen") oder als gleicher Zahlenwert. */
export function istLueckeRichtig(eingabe: string, loesungen: string[]): boolean {
  const e = normal(eingabe);
  if (!e) return false;
  return loesungen.some((l) => {
    const n = normal(l);
    if (e === n) return true;
    // Zahlen: 0,5 = 0.5 = 1/2, Einheit darf fehlen
    if (zahlGleich(eingabe, l)) return true;
    const [erstes, ...rest] = e.split(' ');
    return PRONOMEN.includes(erstes) && rest.join(' ') === n;
  });
}

const normOrdnen = (teile: string[]) => teile.map((t) => t.trim().toLowerCase()).join(' ');

/** Ordnen: richtig, wenn die Reihenfolge der Lösung oder einer erlaubten Alternative entspricht (Groß/klein egal). */
export function istOrdnungRichtig(aufgabe: OrdnenAufgabe, antwort: string[]): boolean {
  const a = normOrdnen(antwort);
  return [aufgabe.teile, ...(aufgabe.alternativen ?? [])].some((r) => normOrdnen(r) === a);
}
