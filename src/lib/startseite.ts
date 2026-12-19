// Kleine Helfer für die Startseite (Vorlage docs/design/seiten/01-startseite.html).

/** Begrüßung nach Uhrzeit: bis 5 und ab 22 Uhr „Noch wach?“ */
export function begruessung(stunde: number): string {
  if (stunde < 5) return 'Noch wach?';
  if (stunde < 11) return 'Guten Morgen';
  if (stunde < 17) return 'Hallo';
  if (stunde < 22) return 'Guten Abend';
  return 'Noch wach?';
}

/** Neue Spitznamen haben höchstens so viele Zeichen. */
export const NAME_MAX = 12;

/** Schriftgröße des Namens: lange Namen werden kleiner (leer = Standardgröße). */
export function nameGroesse(name: string): '' | 'mittel' | 'klein' {
  const n = [...name.trim()].length;
  return n > 13 ? 'klein' : n > 9 ? 'mittel' : '';
}

/** Liste auf höchstens `max` Einträge kürzen; `mehr` = Zahl der weggelassenen (für „+N“). */
export function begrenze<T>(liste: T[], max: number): { sichtbar: T[]; mehr: number } {
  return liste.length > max ? { sichtbar: liste.slice(0, max), mehr: liste.length - max } : { sichtbar: liste, mehr: 0 };
}

/** Kalenderwoche nach ISO 8601 (Woche mit dem ersten Donnerstag ist KW 1). */
export function kalenderwoche(jetzt: number): number {
  const d = new Date(jetzt);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wtag = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - wtag);
  const jahresAnfang = Date.UTC(t.getUTCFullYear(), 0, 1);
  return Math.ceil(((t.getTime() - jahresAnfang) / 86_400_000 + 1) / 7);
}
