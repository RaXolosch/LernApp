// Datensicherung: alles, was die App auf diesem Gerät gespeichert hat, als eine JSON-Datei.
// Reine Logik (prüfen, zusammenfassen), das Lesen und Schreiben der Datenbank steht in db.ts.

/** Dateiformat. Nur erhöhen, wenn sich der Aufbau der Datei so ändert, dass alte Apps sie nicht lesen können. */
export const SICHERUNG_FORMAT = 1;
const APP = 'lern-app';

export type Sicherung = {
  app: typeof APP;
  format: number;
  /** App-Version, mit der gesichert wurde (nur zur Info) */
  version: string;
  erstellt: number;
  /** Tabellen der Datenbank: Name → alle Zeilen */
  tabellen: Record<string, Record<string, unknown>[]>;
  /** Einstellungen aus dem localStorage (alle Schlüssel "lernapp.…") */
  einstellungen: Record<string, string>;
};

export function baueSicherung(
  tabellen: Record<string, Record<string, unknown>[]>,
  einstellungen: Record<string, string>,
  version: string,
  jetzt: number,
): Sicherung {
  return { app: APP, format: SICHERUNG_FORMAT, version, erstellt: jetzt, tabellen, einstellungen };
}

export type PruefErgebnis = { ok: true; sicherung: Sicherung } | { ok: false; fehler: string };

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Prüft eine eingelesene Datei. Unbekannte Tabellen werden ignoriert, fehlende bleiben leer. */
export function pruefeSicherung(roh: unknown, bekannteTabellen: string[]): PruefErgebnis {
  if (!istObjekt(roh) || roh.app !== APP) return { ok: false, fehler: 'Das ist keine Sicherung von Questlog.' };
  if (typeof roh.format !== 'number' || roh.format > SICHERUNG_FORMAT)
    return { ok: false, fehler: 'Diese Sicherung stammt von einer neueren App-Version. Bitte zuerst die App aktualisieren.' };
  if (typeof roh.erstellt !== 'number' || !istObjekt(roh.tabellen)) return { ok: false, fehler: 'Die Sicherung ist unvollständig oder beschädigt.' };

  const tabellen: Record<string, Record<string, unknown>[]> = {};
  for (const name of bekannteTabellen) {
    const zeilen = roh.tabellen[name];
    if (zeilen === undefined) continue;
    if (!Array.isArray(zeilen) || !zeilen.every(istObjekt)) return { ok: false, fehler: `Die Sicherung ist beschädigt (Teil „${name}“).` };
    tabellen[name] = zeilen;
  }
  if (!tabellen.profile?.length) return { ok: false, fehler: 'In der Sicherung ist kein Profil.' };

  const einstellungen: Record<string, string> = {};
  if (istObjekt(roh.einstellungen))
    for (const [k, v] of Object.entries(roh.einstellungen)) if (k.startsWith('lernapp.') && typeof v === 'string') einstellungen[k] = v;

  return {
    ok: true,
    sicherung: { app: APP, format: roh.format, version: String(roh.version ?? ''), erstellt: roh.erstellt, tabellen, einstellungen },
  };
}

export type Inhalt = { profile: string[]; antworten: number; probearbeiten: number; arbeiten: number; lernMinuten: number };

/** Was steckt drin? Für die Anzeige vor dem Speichern und vor dem Wiederherstellen. */
export function inhaltVon(s: Sicherung): Inhalt {
  const t = s.tabellen;
  const noten = (t.noten ?? []).length;
  return {
    profile: (t.profile ?? []).map((p) => `${p.avatar ?? ''} ${p.name ?? ''}`.trim()),
    antworten: (t.antworten ?? []).length,
    probearbeiten: (t.probearbeiten ?? []).length,
    arbeiten: (t.arbeiten ?? []).length + noten,
    lernMinuten: Math.round((t.lernzeit ?? []).reduce((s, z) => s + (typeof z.aktivMs === 'number' ? z.aktivMs : 0), 0) / 60_000),
  };
}

/** lernapp-sicherung-2026-12-17.json */
export function dateiname(jetzt: number): string {
  const d = new Date(jetzt);
  const p = (n: number) => String(n).padStart(2, '0');
  return `lernapp-sicherung-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

/** Ab so vielen Tagen ohne Sicherung erinnert die App (dezent) daran. */
export const ERINNERN_NACH_TAGEN = 14;

export function sicherungFaellig(letzte: number | null, jetzt: number): boolean {
  return letzte === null || jetzt - letzte > ERINNERN_NACH_TAGEN * 86_400_000;
}
