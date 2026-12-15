export function mischen<T>(liste: T[], zufall: () => number = Math.random): T[] {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Mischt so, dass das Ergebnis (wenn möglich) nicht der Ausgangsreihenfolge entspricht. */
export function mischenAnders<T>(liste: T[]): T[] {
  if (liste.length < 2) return [...liste];
  for (let i = 0; i < 10; i++) {
    const m = mischen(liste);
    if (m.some((x, j) => x !== liste[j])) return m;
  }
  return [...liste.slice(1), liste[0]];
}
