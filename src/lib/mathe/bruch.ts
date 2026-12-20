// Exaktes Rechnen mit Brüchen (keine Rundungsfehler) und Lesen der eingetippten Antwort.

/** Immer gekürzt, Nenner > 0. */
export type Bruch = { z: number; n: number };

export function ggt(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function kgv(a: number, b: number): number {
  return Math.abs(a * b) / ggt(a, b);
}

export function bruch(z: number, n = 1): Bruch {
  if (n === 0) throw new Error('Nenner 0');
  if (n < 0) {
    z = -z;
    n = -n;
  }
  const g = ggt(z, n);
  return { z: z / g + 0, n: n / g };
}

export const plus = (a: Bruch, b: Bruch) => bruch(a.z * b.n + b.z * a.n, a.n * b.n);
export const minus = (a: Bruch, b: Bruch) => bruch(a.z * b.n - b.z * a.n, a.n * b.n);
export const mal = (a: Bruch, b: Bruch) => bruch(a.z * b.z, a.n * b.n);
export const durch = (a: Bruch, b: Bruch) => bruch(a.z * b.n, a.n * b.z);
export const gleich = (a: Bruch, b: Bruch) => a.z === b.z && a.n === b.n;

/** Als Kommazahl, wenn das ohne Rundung geht (Nenner nur aus 2 und 5), sonst null. */
export function alsDezimal(b: Bruch): string | null {
  let n = b.n;
  let stellen = 0;
  while (n % 10 === 0) [n, stellen] = [n / 10, stellen + 1];
  while (n % 2 === 0 || n % 5 === 0) {
    n = n % 2 === 0 ? n / 2 : n / 5;
    stellen++;
  }
  if (n !== 1) return null;
  const s = (Math.abs(b.z) * 10 ** stellen) / b.n;
  const text = stellen === 0 ? String(s) : (s / 10 ** stellen).toFixed(stellen).replace('.', ',');
  return (b.z < 0 ? '−' : '') + text;
}

/** Text zum Anzeigen: ganze Zahl, Kommazahl oder Bruch. */
export function zahlText(b: Bruch, alsBruch = false): string {
  if (b.n === 1) return (b.z < 0 ? '−' : '') + Math.abs(b.z);
  if (!alsBruch) {
    const d = alsDezimal(b);
    if (d) return d;
  }
  return (b.z < 0 ? '−' : '') + `${Math.abs(b.z)}/${b.n}`;
}

export type GeleseneAntwort = { wert: Bruch; gekuerzt: boolean };

/**
 * Liest eine eingetippte Antwort: "3/4", "-3/4", "1 1/2", "0,5", "-12", "x = 3", "20 %", "12,50 €".
 * Gibt null zurück, wenn es keine Zahl ist.
 */
export function leseAntwort(text: string): GeleseneAntwort | null {
  const t = text
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/^x\s*=\s*/i, '')
    .replace(/\s*(%|€|euro)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  let m = /^(-?)(\d+) (\d+) ?\/ ?(\d+)$/.exec(t);
  if (m) {
    const [g, z, n] = [Number(m[2]), Number(m[3]), Number(m[4])];
    if (n === 0) return null;
    const w = bruch(g * n + z, n);
    return { wert: m[1] ? bruch(-w.z, w.n) : w, gekuerzt: ggt(z, n) === 1 && z < n };
  }
  m = /^(-?\d+) ?\/ ?(-?\d+)$/.exec(t);
  if (m) {
    const [z, n] = [Number(m[1]), Number(m[2])];
    if (n === 0) return null;
    return { wert: bruch(z, n), gekuerzt: ggt(z, n) === 1 && n > 0 };
  }
  // Große Zahlen mit Leerzeichen (537 000) oder mehreren Punkten (1.250.000)
  if (/^-?\d{1,3}( \d{3})+$/.test(t) || /^-?\d{1,3}(\.\d{3}){2,}$/.test(t)) return { wert: bruch(Number(t.replace(/[ .]/g, ''))), gekuerzt: true };
  m = /^(-?)(\d*)[.,]?(\d*)$/.exec(t);
  if (m && (m[2] || m[3]) && /\d/.test(t)) {
    const nachkomma = m[3] ?? '';
    const z = Number((m[2] || '0') + nachkomma);
    const w = bruch(z, 10 ** nachkomma.length);
    return { wert: m[1] ? bruch(-w.z, w.n) : w, gekuerzt: true };
  }
  return null;
}
