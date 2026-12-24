// Eltern-PIN: 4 Ziffern, nur als Hash gespeichert, mit Ersatz-Code fürs Vergessen und kurzer Sperre nach Fehlversuchen.
// Kein Hochsicherheits-Schloss – es soll nur verhindern, dass Kinder Einstellungen ändern oder Fortschritt löschen.

export const PIN_LAENGE = 4;
export const MAX_FEHLVERSUCHE = 5;
export const SPERRE_MS = 60_000;

export type ElternSchutz = {
  salz: string;
  pin: string;
  ersatz: string;
  fehl: number;
  gesperrtBis: number;
};

export function pinGueltig(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LAENGE}}$`).test(pin);
}

/** Zu leicht zu erraten: lauter gleiche Ziffern (0000) oder auf-/absteigend (1234, 9876). */
export function pinZuEinfach(pin: string): boolean {
  const z = [...pin].map(Number);
  const diff = z.slice(1).map((n, i) => n - z[i]);
  return diff.every((d) => d === 0) || diff.every((d) => d === 1) || diff.every((d) => d === -1);
}

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function streuwert(salz: string, text: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salz}|${text}`)));
}

const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // ohne 0/O und 1/I

function zufall(n: number): string {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return [...b].map((x) => ZEICHEN[x % ZEICHEN.length]).join('');
}

/** Ersatz-Code zum Aufschreiben, z. B. "K7QM-3XWD". */
export function neuerErsatzCode(): string {
  const c = zufall(8);
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}

/** Groß/klein, Leerzeichen und Bindestriche sind beim Ersatz-Code egal. */
export function ersatzNormal(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export async function schutzAnlegen(pin: string, ersatzCode: string): Promise<ElternSchutz> {
  const salz = zufall(16);
  return {
    salz,
    pin: await streuwert(salz, pin),
    ersatz: await streuwert(salz, ersatzNormal(ersatzCode)),
    fehl: 0,
    gesperrtBis: 0,
  };
}

/** Neue PIN, Ersatz-Code bleibt. */
export async function pinAendern(s: ElternSchutz, pin: string): Promise<ElternSchutz> {
  return { ...s, pin: await streuwert(s.salz, pin), fehl: 0, gesperrtBis: 0 };
}

export type Pruefung = { ok: boolean; schutz: ElternSchutz };

async function pruefe(s: ElternSchutz, wert: string, soll: string, jetzt: number): Promise<Pruefung> {
  if (jetzt < s.gesperrtBis) return { ok: false, schutz: s };
  if ((await streuwert(s.salz, wert)) === soll) return { ok: true, schutz: { ...s, fehl: 0, gesperrtBis: 0 } };
  const fehl = s.fehl + 1;
  if (fehl >= MAX_FEHLVERSUCHE) return { ok: false, schutz: { ...s, fehl: 0, gesperrtBis: jetzt + SPERRE_MS } };
  return { ok: false, schutz: { ...s, fehl } };
}

export function pruefePin(s: ElternSchutz, pin: string, jetzt: number): Promise<Pruefung> {
  return pruefe(s, pin, s.pin, jetzt);
}

export function pruefeErsatz(s: ElternSchutz, code: string, jetzt: number): Promise<Pruefung> {
  return pruefe(s, ersatzNormal(code), s.ersatz, jetzt);
}

// ---------- Speicher (pro Gerät) ----------

const KEY = 'lernapp.elternSchutz';

export function leseSchutz(): ElternSchutz | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && typeof v.pin === 'string' && typeof v.salz === 'string' ? v : null;
  } catch {
    return null;
  }
}

export function speichereSchutz(s: ElternSchutz) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** So lange ohne Eingabe bleibt der Eltern-Bereich offen. */
export const ELTERN_PAUSE_MS = 5 * 60_000;

export function elternPauseVorbei(letzteEingabe: number, jetzt: number): boolean {
  return jetzt - letzteEingabe >= ELTERN_PAUSE_MS;
}
