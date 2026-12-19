// Warteschlange für die Freischalt-Animation: Neu erreichte Abzeichen werden hier gemeldet, die App zeigt sie
// (nacheinander) und markiert jedes als gezeigt. Dazu der Schalter für die Klänge (Standard: aus).
import type { Freischaltung } from './abzeichen';

type Hoerer = (profilId: number, liste: Freischaltung[]) => void;

let hoerer: Hoerer | null = null;
const gemeldet = new Set<string>();
let wartend: { profilId: number; liste: Freischaltung[] } | null = null;

const schluessel = (profilId: number, f: Freischaltung) => `${profilId}:${f.id}:${f.stufeNr ?? ''}:${f.anzahl ?? ''}`;

/** Neue Abzeichen melden – schon gemeldete werden nicht doppelt gezeigt. */
export function meldeFreischaltungen(profilId: number, liste: Freischaltung[]) {
  const neu = liste.filter((f) => !gemeldet.has(schluessel(profilId, f)));
  if (!neu.length) return;
  neu.forEach((f) => gemeldet.add(schluessel(profilId, f)));
  if (hoerer) hoerer(profilId, neu);
  else wartend = { profilId, liste: [...(wartend?.profilId === profilId ? wartend.liste : []), ...neu] };
}

export function hoereFreischaltungen(fn: Hoerer): () => void {
  hoerer = fn;
  if (wartend) {
    const w = wartend;
    wartend = null;
    fn(w.profilId, w.liste);
  }
  return () => {
    if (hoerer === fn) hoerer = null;
  };
}

// ---------- Klänge ----------

const TON_KEY = 'lernapp.abzeichenTon';

/** Klänge bei Abzeichen – Standard aus, im Eltern-Bereich einschaltbar (gilt für dieses Gerät). */
export function tonAn(): boolean {
  try {
    return localStorage.getItem(TON_KEY) === '1';
  } catch {
    return false;
  }
}

export function setzeTon(an: boolean) {
  localStorage.setItem(TON_KEY, an ? '1' : '0');
}
