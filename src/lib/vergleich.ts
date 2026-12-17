// Toleranter Vergleich für Lückentext-Antworten mit Zahlen: 0,5 = 0.5 = 1/2, "3,5 €" = "3,50€".
import { gleich, leseAntwort } from './mathe/bruch.ts';

/** Zahl und Einheit trennen: "3,50 €" → { zahl: "3,50", einheit: "€" }. Null, wenn keine Zahl vorne steht. */
function zerlege(text: string): { zahl: string; einheit: string } | null {
  const t = text
    .trim()
    .toLowerCase()
    .replace(/[−–—]/g, '-')
    .replace(/[.!?]+$/, '')
    // Tausenderpunkt: 1.200 → 1200, 12.500,50 → 12500,50. Nicht bei 0.125 – das ist eine Kommazahl mit Punkt.
    .replace(/(?<![\d.,])[1-9]\d{0,2}(?:\.\d{3})+(?![\d.])/g, (z) => z.replace(/\./g, ''));
  const m = /^(-?\d[\d.,/ ]*?)\s*([^\d\s.,/-][^\d]*)?$/.exec(t);
  if (!m) return null;
  const einheit = (m[2] ?? '').trim().replace(/^euro$/, '€');
  return { zahl: m[1].trim(), einheit };
}

/**
 * Gleicher Zahlenwert? Die Einheit darf beim Kind fehlen, muss sonst aber passen.
 * Beispiele: "0.5" = "0,5" = "1/2"; "3,5€" = "3,50 €"; "3,5" = "3,50 €"; "3,5 %" ≠ "3,50 €".
 */
export function zahlGleich(eingabe: string, loesung: string): boolean {
  const e = zerlege(eingabe);
  const l = zerlege(loesung);
  if (!e || !l) return false;
  if (e.einheit && e.einheit !== l.einheit) return false;
  const we = leseAntwort(e.zahl);
  const wl = leseAntwort(l.zahl);
  return !!we && !!wl && gleich(we.wert, wl.wert);
}
