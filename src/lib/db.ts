// Speicher auf dem Gerät (IndexedDB über Dexie). Nur Spitzname + Avatar, keine echten Namen.
import { Dexie, type EntityTable, type Table } from 'dexie';
import { merkeAusgeblendet, setzeAusgeblendet, vergissAusgeblendet } from './ausgeblendet';
import { merkeGelernt, setzeGelernt, vergissGelernt } from './lektionen';
import { naechsterZustand, type KartenZustand } from './lernkartei';
import { klassenarbeiten, module as alleModule, setzeEigeneArbeiten, setzeEigeneModule, setzeKlasse, setzeNoten } from './content';
import { themenAusRegeln } from './kalender';
import type { SchulAngaben } from './profil';
import type { LernEintrag } from './lernzeit';
import type { Aufgabe, Klassenarbeit, Modul } from './types';
import type { Notenbild } from './noten';
import { baueSicherung, type Sicherung } from './sicherung';
import type { ZielAenderung } from './belohnung';
import type { AbzeichenStand } from './abzeichen';
import type { Stundenplan } from './stundenplan';
import type { Packliste } from './abendcheck';
import type { Ticket, TicketEinstellung } from './ticket';
import { nachAntwort, type FragenStand } from './wissen';

export interface Profil extends SchulAngaben {
  id: number;
  name: string;
  avatar: string;
  erstellt: number;
  /** Tagesziel in Minuten aktiver Lernzeit, mit Datum ab wann (fehlt = Standard) */
  tageszielVerlauf?: ZielAenderung[];
  /** Fächer pro Wochentag (Mo–Fr), nur auf dem Gerät */
  stundenplan?: Stundenplan;
  /** Was pro Fach eingepackt wird (Abend-Check); fehlt ein Fach, gelten die Vorschläge */
  packliste?: Packliste;
  /** Geburtstag nur als Tag und Monat ("MM-TT"), freiwillig – für ein geheimes Abzeichen */
  geburtstag?: string;
  /** Seiten aus dem Wochenplan der Schule („MB S. 56–59, F&F 52“), von den Eltern eingetragen; nur auf dem Gerät */
  wochenplan?: { text: string; datum: string };
  /** Fokus-Timer: Lernminuten bis zur Pause, 0 = aus (fehlt = Standard, siehe fokus.ts) */
  fokusMinuten?: number;
  /** YouTube-Ticket, von den Eltern eingeschaltet (fehlt = aus, siehe ticket.ts) */
  ticket?: TicketEinstellung;
}

export interface Antwort {
  id: number;
  profilId: number;
  modulId: string;
  aufgabeId: string;
  regelId: string;
  richtig: boolean;
  zeit: number;
  /** Tipp-Stufe (1–2 = Tipp genutzt, 3 = Lösung angesehen); fehlt = ohne Hilfe */
  tipp?: number;
}

/** Lernkartei-Karte: eine pro Profil und Aufgabe. */
export interface Karte extends KartenZustand {
  profilId: number;
  modulId: string;
  aufgabeId: string;
  regelId: string;
  zuletzt: number;
}

/** Ergebnis einer Probearbeit. ziel = "modul:<id>" oder "arbeit:<id>". */
export interface ProbeErgebnis {
  id: number;
  profilId: number;
  ziel: string;
  zeit: number;
  richtig: number;
  gesamt: number;
  note: number;
  /** Welche Aufgaben drankamen ("modulId/aufgabeId") – damit die nächsten Probearbeiten andere nehmen */
  aufgaben?: string[];
  /** Für die Rückschau (ab Dezember 2026 gespeichert): Titel, Dauer, jede Aufgabe mit Antwort und Lösung */
  titel?: string;
  minuten?: number;
  uebersprungen?: number;
  zeilen?: ProbeZeile[];
}

/** Eine Aufgabe in der gespeicherten Auswertung – als fertiger Text, damit sie auch später noch so aussieht. */
export interface ProbeZeile {
  gruppe: string;
  frage: string;
  loesung: string;
  antwort?: string;
  richtig: boolean;
  erklaerung?: string;
  noten?: Notenbild;
}

/** Aufgabe, die das Kind mit „Hatten wir noch nicht“ ausgeblendet hat. */
export interface Ausgeblendet {
  profilId: number;
  modulId: string;
  aufgabeId: string;
  zeit: number;
}

/** Im Kalender eingetragene Klassenarbeit – gehört zu einem Profil. */
export interface EigeneArbeit extends Klassenarbeit {
  profilId: number;
}

/** Aktive Lernzeit einer Runde in einem Modul. id = "<start>-<modulId>", damit Zwischenstände dieselbe Zeile überschreiben. */
export interface LernZeile extends LernEintrag {
  id: string;
  profilId: number;
  start: number;
}

export const db = new Dexie('lernapp') as Dexie & {
  profile: EntityTable<Profil, 'id'>;
  antworten: EntityTable<Antwort, 'id'>;
  karten: Table<Karte, [number, string, string]>;
  probearbeiten: EntityTable<ProbeErgebnis, 'id'>;
  ausgeblendet: Table<Ausgeblendet, [number, string, string]>;
  arbeiten: EntityTable<EigeneArbeit, 'id'>;
  lernzeit: EntityTable<LernZeile, 'id'>;
  noten: Table<ArbeitsNote, [number, string]>;
  eigeneModule: Table<EigenesModul, [number, string]>;
  abendChecks: Table<AbendCheck, [number, string]>;
  runden: EntityTable<RundenEintrag, 'id'>;
  tickets: Table<Ticket, [number, string, number]>;
  lektionen: Table<LektionEintrag, [number, string, string]>;
  wissen: Table<WissenEintrag, [number, string]>;
  tagesfragen: Table<TagesfrageEintrag, [number, string]>;
  leitern: Table<LeiterEintrag, [number, number]>;
  duelle: Table<DuellEintrag, [number, number]>;
  schaetzspiele: Table<SchaetzEintrag, [number, number]>;
};

/** Eine beendete Lernrunde (ab Version 1.4 gespeichert) – für die Abzeichen. */
export interface RundenEintrag {
  id: number;
  profilId: number;
  /** Beginn und Ende der Runde (ms) */
  start: number;
  ende: number;
  /** normal, fehlerheft, regel, tagesplan, thema */
  art: string;
  fach: string;
  modulIds: string[];
  gesamt: number;
  /** richtig ohne Hilfe */
  richtig: number;
  /** richtig mit Tipp */
  mitTipp: number;
  falsch: number;
  /** Aufgaben, bei denen die Lösung angezeigt wurde */
  loesung: number;
  /** längste Folge falscher Antworten hintereinander */
  fehlerFolge: number;
  /** Punkte wie in der Runde (mit Tipp halb) */
  punkte: number;
}

/** Eigenes Modul eines Profils – z. B. aus einem Lernzettel-Foto erstellt und als Datei eingelesen. Nie im Git. */
/** Abend-Check eines Abends (datum = der Abend, JJJJ-MM-TT). */
export interface AbendCheck {
  profilId: number;
  datum: string;
  /** ids der abgehakten Punkte */
  abgehakt: string[];
  /** Wann alles abgehakt war (fehlt = noch nicht fertig) */
  fertig?: number;
}

export interface EigenesModul {
  profilId: number;
  modulId: string;
  modul: Modul;
  erstellt: number;
}

/** Klassenarbeit aus einer Datei, die zu einem Profil gehört – mit Note, sobald eingetragen.
 *  (Bei Kalender-Arbeiten steht die Note in der Arbeit selbst.) */
export interface ArbeitsNote {
  profilId: number;
  arbeitId: string;
  note?: number;
}

db.version(1).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
});

// Version 2: Lernkartei. Bisherige Antworten werden nachgespielt, damit nichts verloren geht.
db.version(2)
  .stores({
    profile: '++id, name',
    antworten: '++id, profilId, [profilId+modulId], zeit',
    karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  })
  .upgrade(async (tx) => {
    const antworten = (await tx.table('antworten').orderBy('zeit').toArray()) as Antwort[];
    const karten = new Map<string, Karte>();
    for (const a of antworten) {
      const key = `${a.profilId}|${a.modulId}|${a.aufgabeId}`;
      const alt = karten.get(key);
      karten.set(key, {
        profilId: a.profilId,
        modulId: a.modulId,
        aufgabeId: a.aufgabeId,
        regelId: a.regelId,
        zuletzt: a.zeit,
        ...naechsterZustand(alt, a.richtig, a.zeit),
      });
    }
    await tx.table('karten').bulkPut([...karten.values()]);
  });

// Version 3: Ergebnisse der Probearbeiten
db.version(3).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
});

// Version 4: Aufgaben, die noch nicht im Unterricht dran waren
db.version(4).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
});

// Version 5: Klassenarbeiten aus dem Kalender
db.version(5).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  arbeiten: 'id, profilId',
});

// Version 6: Lernzeit (nur aktive Zeit, pro Runde und Modul)
db.version(6).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  arbeiten: 'id, profilId',
  lernzeit: 'id, profilId, [profilId+modulId], [profilId+datum]',
});

// Version 7: Noten für Klassenarbeiten aus Dateien
db.version(7).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  arbeiten: 'id, profilId',
  lernzeit: 'id, profilId, [profilId+modulId], [profilId+datum]',
  noten: '[profilId+arbeitId], profilId',
});

// Version 8: eigene Module pro Profil (Fotofunktion)
db.version(8).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  arbeiten: 'id, profilId',
  lernzeit: 'id, profilId, [profilId+modulId], [profilId+datum]',
  noten: '[profilId+arbeitId], profilId',
  eigeneModule: '[profilId+modulId], profilId',
});

// Version 9: Abend-Check pro Profil und Abend
db.version(9).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  arbeiten: 'id, profilId',
  lernzeit: 'id, profilId, [profilId+modulId], [profilId+datum]',
  noten: '[profilId+arbeitId], profilId',
  eigeneModule: '[profilId+modulId], profilId',
  abendChecks: '[profilId+datum], profilId',
});

// Version 10: beendete Runden (für die Abzeichen)
db.version(10).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
  karten: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  probearbeiten: '++id, profilId, [profilId+ziel]',
  ausgeblendet: '[profilId+modulId+aufgabeId], profilId, [profilId+modulId]',
  arbeiten: 'id, profilId',
  lernzeit: 'id, profilId, [profilId+modulId], [profilId+datum]',
  noten: '[profilId+arbeitId], profilId',
  eigeneModule: '[profilId+modulId], profilId',
  abendChecks: '[profilId+datum], profilId',
  runden: '++id, profilId',
});

// Version 11: YouTube-Tickets (nicht genannte Tabellen bleiben unverändert)
db.version(11).stores({ tickets: '[profilId+datum+nr], profilId' });

// Version 12: geschaffte Lektionen der Kurse (z. B. USA)
db.version(12).stores({ lektionen: '[profilId+modulId+regelId], profilId, [profilId+modulId]' });

// Version 13: Allgemeinwissen (Stand pro Frage, Frage des Tages, Spiele der Wissens-Leiter)
db.version(13).stores({ wissen: '[profilId+frageId], profilId', tagesfragen: '[profilId+datum], profilId', leitern: '[profilId+start], profilId' });

// Version 14: Duelle und Spiele des Schätz-Profis
db.version(14).stores({ duelle: '[profilId+start], profilId', schaetzspiele: '[profilId+start], profilId' });

/** Ein beendetes Duell aus Sicht eines Profils (spielen zwei Profile, gibt es zwei Zeilen). */
export interface DuellEintrag {
  profilId: number;
  start: number;
  /** Spitzname des anderen oder „Gast“ */
  gegner: string;
  punkte: number;
  gegnerPunkte: number;
  gewonnen: boolean;
}
/** Ein Spiel des Schätz-Profis (0–500 Punkte). */
export interface SchaetzEintrag {
  profilId: number;
  start: number;
  punkte: number;
}

export async function schaetzRekord(profilId: number): Promise<number> {
  return (await db.schaetzspiele.where('profilId').equals(profilId).toArray()).reduce((m, s) => Math.max(m, s.punkte), 0);
}

export interface WissenEintrag extends FragenStand {
  profilId: number;
  frageId: string;
}
/** Beantwortete Frage des Tages. */
export interface TagesfrageEintrag {
  profilId: number;
  datum: string;
  frageId: string;
  antwort: string;
  richtig: boolean;
}
/** Ein Spiel der Wissens-Leiter: wie viele Sprossen geschafft. */
export interface LeiterEintrag {
  profilId: number;
  start: number;
  geschafft: number;
}

export async function wissenStand(profilId: number): Promise<Map<string, FragenStand>> {
  return new Map((await db.wissen.where('profilId').equals(profilId).toArray()).map((w) => [w.frageId, w]));
}

export async function speichereWissen(profilId: number, frageId: string, richtig: boolean) {
  await db.transaction('rw', db.wissen, async () => {
    await db.wissen.put({ ...nachAntwort(await db.wissen.get([profilId, frageId]), richtig, Date.now()), profilId, frageId });
  });
}

export async function leiterRekord(profilId: number): Promise<number> {
  return (await db.leitern.where('profilId').equals(profilId).toArray()).reduce((m, l) => Math.max(m, l.geschafft), 0);
}

/** Eine geschaffte Lektion (= Regel eines Kurs-Moduls). */
export interface LektionEintrag {
  profilId: number;
  modulId: string;
  regelId: string;
  zeit: number;
}

export async function ladeLektionen(profilId: number) {
  setzeGelernt(await db.lektionen.where('profilId').equals(profilId).toArray());
}

/** Beim ersten Mal wird der Tag gemerkt (steht im Stempel); Wiederholen ändert ihn nicht. */
export async function speichereLektion(profilId: number, modulId: string, regelId: string) {
  const alt = await db.lektionen.get([profilId, modulId, regelId]);
  const eintrag = alt ?? { profilId, modulId, regelId, zeit: Date.now() };
  if (!alt) await db.lektionen.put(eintrag);
  merkeGelernt(eintrag);
}

/** Alle Tickets eines Profils, neueste zuerst. */
export async function ticketsVon(profilId: number): Promise<Ticket[]> {
  return (await db.tickets.where('profilId').equals(profilId).toArray()).sort((a, b) => b.verdient - a.verdient);
}

/** Eltern: Ticket einlösen oder (vertippt) wieder öffnen. */
export async function setzeTicketEingeloest(t: Ticket, eingeloest: boolean) {
  const { eingeloest: _, ...rest } = t;
  await db.tickets.put(eingeloest ? { ...rest, eingeloest: Date.now() } : rest);
}

export async function speichereRunde(r: Omit<RundenEintrag, 'id'>) {
  await db.runden.add(r as RundenEintrag);
}

/** Alle Abend-Checks eines Profils. */
export async function abendChecksVon(profilId: number): Promise<AbendCheck[]> {
  return db.abendChecks.where('profilId').equals(profilId).toArray();
}

/** Der erste Abend, an dem der Abend-Check erschienen ist (fehlt = noch nie). */
export async function ersterAbend(profilId: number): Promise<string | undefined> {
  return (await abendChecksVon(profilId)).map((c) => c.datum).sort()[0];
}

/** Abende, an denen der Abend-Check fertig war. */
export async function erledigteAbende(profilId: number): Promise<Set<string>> {
  return new Set((await abendChecksVon(profilId)).filter((c) => c.fertig).map((c) => c.datum));
}

export async function speichereAbendCheck(c: AbendCheck) {
  await db.abendChecks.put(c);
}

/** Lädt die eigenen Module eines Profils in den Speicher. */
export async function ladeEigeneModule(profilId: number) {
  const liste = await db.eigeneModule.where('profilId').equals(profilId).toArray();
  setzeEigeneModule(liste.map((e) => e.modul));
}

/** Eigene Module eines Profils, neueste zuerst. */
export async function eigeneModuleVon(profilId: number): Promise<EigenesModul[]> {
  return (await db.eigeneModule.where('profilId').equals(profilId).toArray()).sort((a, b) => b.erstellt - a.erstellt);
}

/** Speichert ein eigenes Modul. Mit arbeitId wird es zusätzlich mit allen Regeln an diese Kalender-Arbeit gehängt. */
export async function speichereEigenesModul(profilId: number, modul: Modul, arbeitId?: string) {
  const { eigen: _, ...rein } = modul;
  await db.eigeneModule.put({ profilId, modulId: rein.id, modul: rein, erstellt: Date.now() });
  await ladeEigeneModule(profilId);
  if (!arbeitId) return;
  const arbeit = await db.arbeiten.get(arbeitId);
  if (!arbeit || arbeit.profilId !== profilId || arbeit.module.includes(rein.id)) return;
  const neu = themenAusRegeln([rein], new Set(rein.regeln.map((r) => `${rein.id}/${r.id}`)));
  await db.arbeiten.put({ ...arbeit, module: [...arbeit.module, rein.id], themen: [...arbeit.themen, ...neu] });
  await ladeArbeiten(profilId);
}

/** Löscht ein eigenes Modul samt Lernstand und nimmt es aus den Kalender-Arbeiten wieder heraus. */
export async function loescheEigenesModul(profilId: number, modulId: string) {
  const weg = (await db.eigeneModule.get([profilId, modulId]))?.modul;
  await setzeModulZurueck(profilId, modulId);
  await db.ausgeblendet.where('[profilId+modulId]').equals([profilId, modulId]).delete();
  await db.eigeneModule.delete([profilId, modulId]);
  for (const a of await db.arbeiten.where('profilId').equals(profilId).toArray()) {
    if (!a.module.includes(modulId)) continue;
    const rest = a.module.filter((m) => m !== modulId);
    // Themen dieses Moduls herausnehmen – außer die Regel gehört auch zu einem anderen Modul der Arbeit
    const nochDa = new Set(alleModule.filter((m) => rest.includes(m.id)).flatMap((m) => m.regeln.map((r) => r.id)));
    const wegRegeln = new Set(weg?.regeln.map((r) => r.id) ?? []);
    const themen = a.themen.filter((t) => !t.regeln.every((r) => wegRegeln.has(r) && !nochDa.has(r)));
    await db.arbeiten.put({ ...a, module: rest, themen });
  }
  await Promise.all([ladeEigeneModule(profilId), ladeArbeiten(profilId)]);
}

/** Lädt die Noten der Datei-Arbeiten eines Profils in den Speicher. */
export async function ladeNoten(profilId: number) {
  const liste = await db.noten.where('profilId').equals(profilId).toArray();
  setzeNoten(new Map(liste.map((n) => [n.arbeitId, n.note])));
}

/** Note setzen (oder mit undefined löschen) – für Arbeiten aus Dateien. Die Arbeit bleibt dem Profil zugeordnet. */
export async function speichereNote(profilId: number, arbeitId: string, note: number | undefined) {
  await db.noten.put(note === undefined ? { profilId, arbeitId } : { profilId, arbeitId, note });
  await ladeNoten(profilId);
}

const ZUGEORDNET = 'lernapp.arbeitenZugeordnet';

/** Einmalig beim Umstieg: Früher sah jedes Profil alle Arbeiten aus Dateien. Jetzt behält ein Profil nur die,
 *  mit denen es schon gelernt hat (Antworten in ihren Modulen, Probearbeit oder Note). */
export async function ordneDateiArbeitenZu() {
  if (localStorage.getItem(ZUGEORDNET)) return;
  const profile = await db.profile.toArray();
  for (const p of profile)
    for (const a of klassenarbeiten) {
      if (await db.noten.get([p.id, a.id])) continue;
      const geuebt =
        (await db.probearbeiten.where('[profilId+ziel]').equals([p.id, `arbeit:${a.id}`]).count()) > 0 ||
        (a.module.length > 0 && (await db.antworten.where('[profilId+modulId]').anyOf(a.module.map((m) => [p.id, m])).count()) > 0);
      if (geuebt) await db.noten.put({ profilId: p.id, arbeitId: a.id });
    }
  localStorage.setItem(ZUGEORDNET, '1');
}

/** Profil-Angaben ändern (Name, Avatar, Klasse …). */
export async function aendereProfil(p: Profil) {
  await db.profile.put(p);
}

/** Löscht ein Profil mit allem, was dazugehört. */
export async function loescheProfil(profilId: number) {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      if (t.name === 'profile') await t.delete(profilId);
      else await t.where('profilId').equals(profilId).delete();
    }
  });
  const weg: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(`lernapp.tagesplan.${profilId}.`) || [abzeichenKey(profilId), `lernapp.thema.${profilId}`, `lernapp.fokus.${profilId}`, `lernapp.tageszielGezeigt.${profilId}`].includes(k ?? '')) weg.push(k!);
  }
  for (const k of weg) localStorage.removeItem(k);
  if (aktivesProfilId() === profilId) setzeAktivesProfil(null);
}

// ---------- Belohnung ----------

const abzeichenKey = (profilId: number) => `lernapp.abzeichen.${profilId}`;

export function leseAbzeichen(profilId: number): AbzeichenStand {
  try {
    return JSON.parse(localStorage.getItem(abzeichenKey(profilId)) ?? '{}') as AbzeichenStand;
  } catch {
    return {};
  }
}

export function speichereAbzeichen(profilId: number, stand: AbzeichenStand) {
  localStorage.setItem(abzeichenKey(profilId), JSON.stringify(stand));
}

export async function probeNoten(profilId: number): Promise<number[]> {
  return (await db.probearbeiten.where('profilId').equals(profilId).toArray()).map((p) => p.note);
}

export async function speichereLernzeit(zeile: LernZeile) {
  await db.lernzeit.put(zeile);
}

export async function lernzeitEintraege(profilId: number): Promise<LernZeile[]> {
  return db.lernzeit.where('profilId').equals(profilId).toArray();
}

/** Mit modulId nur die Zeit in diesem Modul. */
export async function lernzeitAm(profilId: number, datum: string, modulId?: string): Promise<number> {
  const liste = await db.lernzeit.where('[profilId+datum]').equals([profilId, datum]).toArray();
  return liste.reduce((s, z) => s + (modulId === undefined || z.modulId === modulId ? z.aktivMs : 0), 0);
}

/** Lädt die Kalender-Arbeiten eines Profils in den Speicher. */
export async function ladeArbeiten(profilId: number) {
  const liste = await db.arbeiten.where('profilId').equals(profilId).toArray();
  setzeEigeneArbeiten(liste.map(({ profilId: _, ...a }) => ({ ...a, eigen: true })));
}

export async function speichereArbeit(profilId: number, arbeit: Klassenarbeit) {
  await db.arbeiten.put({ ...arbeit, eigen: true, profilId });
  await ladeArbeiten(profilId);
}

export async function loescheArbeit(profilId: number, id: string) {
  await db.arbeiten.delete(id);
  await ladeArbeiten(profilId);
}

/** Alles, was ein Profil vor dem ersten Anzeigen braucht. */
export async function ladeProfilDaten(profilId: number) {
  setzeKlasse((await db.profile.get(profilId))?.klasse ?? null);
  await Promise.all([ladeAusgeblendet(profilId), ladeArbeiten(profilId), ladeNoten(profilId), ladeEigeneModule(profilId), ladeLektionen(profilId)]);
}

/** Tage (JJJJ-MM-TT), an denen das Profil geübt hat – für die Punkte im Kalender. */
export async function lerntage(profilId: number): Promise<Set<string>> {
  const tage = new Set<string>();
  await db.antworten.where('profilId').equals(profilId).each((a) => {
    const d = new Date(a.zeit);
    tage.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  });
  return tage;
}

/** Lädt die ausgeblendeten Aufgaben eines Profils in den Speicher (vor dem ersten Anzeigen). */
export async function ladeAusgeblendet(profilId: number) {
  setzeAusgeblendet(await db.ausgeblendet.where('profilId').equals(profilId).toArray());
}

export async function blendeAus(profilId: number, modulId: string, aufgabeId: string) {
  merkeAusgeblendet(modulId, aufgabeId);
  await db.ausgeblendet.put({ profilId, modulId, aufgabeId, zeit: Date.now() });
}

/** Holt alle ausgeblendeten Aufgaben eines Moduls zurück. */
export async function blendeEin(profilId: number, modulId: string) {
  vergissAusgeblendet(modulId);
  await db.ausgeblendet.where('[profilId+modulId]').equals([profilId, modulId]).delete();
}

export async function speichereProbe(e: Omit<ProbeErgebnis, 'id'>): Promise<number> {
  return (await db.probearbeiten.add(e as ProbeErgebnis)) as number;
}

/** Die letzte Probearbeit zu einem Ziel (Modul oder Klassenarbeit), falls es eine gibt. */
export async function letzteProbe(profilId: number, ziel: string): Promise<ProbeErgebnis | undefined> {
  const alle = await db.probearbeiten.where('[profilId+ziel]').equals([profilId, ziel]).sortBy('zeit');
  return alle.at(-1);
}

/** Aufgaben der letzten n Probearbeiten zu einem Ziel. */
/** Alle gespeicherten Probearbeiten zu einem Ziel mit Rückschau, neueste zuerst. */
export async function fruehereProben(profilId: number, ziel: string): Promise<ProbeErgebnis[]> {
  const alle = await db.probearbeiten.where('[profilId+ziel]').equals([profilId, ziel]).sortBy('zeit');
  return alle.filter((p) => p.zeilen && p.zeilen.length > 0).reverse();
}

export async function letzteProbenAufgaben(profilId: number, ziel: string, n = 3): Promise<Set<string>> {
  const alle = await db.probearbeiten.where('[profilId+ziel]').equals([profilId, ziel]).sortBy('zeit');
  return new Set(alle.slice(-n).flatMap((p) => p.aufgaben ?? []));
}

/** Speichert eine Antwort und schiebt die Karte in der Lernkartei weiter. */
export async function speichereAntwort(profilId: number, modul: Modul, aufgabe: Aufgabe, richtig: boolean, tipp = 0) {
  const jetzt = Date.now();
  await db.transaction('rw', db.antworten, db.karten, async () => {
    await db.antworten.add({
      profilId,
      modulId: modul.id,
      aufgabeId: aufgabe.id,
      regelId: aufgabe.regel,
      richtig,
      zeit: jetzt,
      ...(tipp > 0 ? { tipp } : {}),
    } as Antwort);
    const alt = await db.karten.get([profilId, modul.id, aufgabe.id]);
    await db.karten.put({
      profilId,
      modulId: modul.id,
      aufgabeId: aufgabe.id,
      regelId: aufgabe.regel,
      zuletzt: jetzt,
      ...naechsterZustand(alt, richtig, jetzt, tipp > 0),
    });
  });
}

/** Karten eines Moduls als Map aufgabeId → Karte. */
export async function kartenFuerModul(profilId: number, modulId: string): Promise<Map<string, Karte>> {
  const liste = await db.karten.where('[profilId+modulId]').equals([profilId, modulId]).toArray();
  return new Map(liste.map((k) => [k.aufgabeId, k]));
}

/**
 * Setzt ein Modul für ein Profil auf null zurück: Lernkartei (Fortschritt, Fehlerheft)
 * und Antworten (Statistik) dieses Moduls werden gelöscht. Andere Module bleiben.
 */
export async function setzeModulZurueck(profilId: number, modulId: string) {
  await db.transaction('rw', [db.antworten, db.karten, db.probearbeiten, db.lernzeit, db.lektionen], async () => {
    vergissGelernt(modulId);
    await db.lektionen.where('[profilId+modulId]').equals([profilId, modulId]).delete();
    await db.lernzeit.where('[profilId+modulId]').equals([profilId, modulId]).delete();
    await db.karten.where('[profilId+modulId]').equals([profilId, modulId]).delete();
    await db.antworten.where('[profilId+modulId]').equals([profilId, modulId]).delete();
    await db.probearbeiten.where('[profilId+ziel]').anyOf([profilId, `modul:${modulId}`], [profilId, `check:${modulId}`]).delete();
  });
}

/** Alle Antworten eines Profils (Eltern-Bereich). */
export async function alleAntworten(profilId: number): Promise<Antwort[]> {
  return db.antworten.where('profilId').equals(profilId).toArray();
}

/** Klassenarbeiten eines beliebigen Profils mit Note – ohne den Speicher des aktiven Profils zu ändern (Eltern-Bereich). */
export async function arbeitenVon(profilId: number): Promise<Klassenarbeit[]> {
  const [eigene, noten] = await Promise.all([db.arbeiten.where('profilId').equals(profilId).toArray(), db.noten.where('profilId').equals(profilId).toArray()]);
  const ausDateien = noten.flatMap((n) => {
    const a = klassenarbeiten.find((k) => k.id === n.arbeitId);
    return a ? [{ ...a, note: n.note }] : [];
  });
  return [...ausDateien, ...eigene.map(({ profilId: _, ...a }) => ({ ...a, eigen: true }))].sort((a, b) => a.datum.localeCompare(b.datum));
}

/** Alle Probearbeiten eines Profils, neueste zuerst. */
export async function probearbeitenVon(profilId: number): Promise<ProbeErgebnis[]> {
  return (await db.probearbeiten.where('profilId').equals(profilId).toArray()).sort((a, b) => b.zeit - a.zeit);
}

/** Alle Antworten eines Profils in den angegebenen Modulen (für Statistiken). */
export async function antwortenFuerModule(profilId: number, modulIds: string[]): Promise<Antwort[]> {
  return db.antworten
    .where('[profilId+modulId]')
    .anyOf(modulIds.map((m) => [profilId, m]))
    .toArray();
}

export async function alleKarten(profilId: number): Promise<Karte[]> {
  return db.karten.where('profilId').equals(profilId).toArray();
}

const AKTIV_KEY = 'lernapp.aktivesProfil';

export function aktivesProfilId(): number | null {
  const v = localStorage.getItem(AKTIV_KEY);
  return v ? Number(v) : null;
}

export function setzeAktivesProfil(id: number | null) {
  if (id === null) localStorage.removeItem(AKTIV_KEY);
  else localStorage.setItem(AKTIV_KEY, String(id));
}

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export function speicherSichern() {
  navigator.storage?.persist?.().catch(() => {});
}

// ---------- Datensicherung ----------

const LETZTE_SICHERUNG = 'lernapp.letzteSicherung';

/** Alles auf diesem Gerät: alle Tabellen und alle Einstellungen "lernapp.…". */
export async function erstelleSicherung(version: string): Promise<Sicherung> {
  const tabellen: Record<string, Record<string, unknown>[]> = {};
  for (const t of db.tables) tabellen[t.name] = (await t.toArray()) as Record<string, unknown>[];
  const einstellungen: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith('lernapp.') && k !== LETZTE_SICHERUNG) einstellungen[k] = localStorage.getItem(k) ?? '';
  }
  return baueSicherung(tabellen, einstellungen, version, Date.now());
}

export const sicherungsTabellen = () => db.tables.map((t) => t.name);

/** Ersetzt ALLES auf diesem Gerät durch die Sicherung. Danach die Seite neu laden. */
export async function spieleSicherungEin(s: Sicherung) {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear();
      const zeilen = s.tabellen[t.name];
      if (zeilen?.length) await t.bulkPut(zeilen);
    }
  });
  const alt: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith('lernapp.') && k !== LETZTE_SICHERUNG) alt.push(k);
  }
  for (const k of alt) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(s.einstellungen)) localStorage.setItem(k, v);
  // Aktives Profil nur behalten, wenn es in der Sicherung vorkommt
  const aktiv = aktivesProfilId();
  if (aktiv !== null && !s.tabellen.profile?.some((p) => p.id === aktiv)) setzeAktivesProfil(null);
}

export function letzteSicherung(): number | null {
  const v = localStorage.getItem(LETZTE_SICHERUNG);
  return v ? Number(v) : null;
}

export function merkeSicherung(zeit: number) {
  localStorage.setItem(LETZTE_SICHERUNG, String(zeit));
}

/** Hat der Browser zugesagt, die Daten nicht von sich aus zu löschen? (null = unbekannt) */
export async function speicherDauerhaft(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persisted) return null;
    return (await navigator.storage.persisted()) || ((await navigator.storage.persist?.()) ?? false);
  } catch {
    return null;
  }
}

/** Note für ein beliebiges Kind setzen (Eltern-Bereich). Lädt danach die Arbeiten des angemeldeten Kindes neu,
 *  damit die App nicht die Arbeiten des anderen Kindes zeigt. */
export async function setzeNoteFuer(profilId: number, aktivId: number, arbeit: Klassenarbeit, note: number | undefined) {
  if (arbeit.eigen) {
    const { eigen: _, ...rest } = arbeit;
    await db.arbeiten.put({ ...rest, note, eigen: true, profilId });
  } else await db.noten.put(note === undefined ? { profilId, arbeitId: arbeit.id } : { profilId, arbeitId: arbeit.id, note });
  await Promise.all([ladeArbeiten(aktivId), ladeNoten(aktivId)]);
}
