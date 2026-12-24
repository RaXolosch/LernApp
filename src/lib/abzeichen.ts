// Abzeichen (44 Stück + Organisation), Stand 19.12.2026 – Liste in docs/design/abzeichen/README.md.
// Reine Logik ohne Datenbank, damit Node sie direkt testen kann:
//   Rohdaten → berechneWerte() → Werte (Zahlen) → jedes Abzeichen hat ein Ziel und liest seinen Wert.
import { besteSerie } from './belohnung.ts';
import { istFerien, istSchulfrei } from './ferien.ts';
import { naechsterZustand, type KartenZustand } from './lernkartei.ts';
import { tagIso } from './lernzeit.ts';

const TAG = 86_400_000;

export type Stufe = 'bronze' | 'silber' | 'gold' | 'legendaer';
export const STUFEN: Stufe[] = ['bronze', 'silber', 'gold', 'legendaer'];
export const STUFE_NAME: Record<Stufe, string> = { bronze: 'Bronze', silber: 'Silber', gold: 'Gold', legendaer: 'Legendär' };

export type Gruppe = 'Start' | 'Serie' | 'Fach' | 'Leistung' | 'Fehler' | 'Fortschritt' | 'Klassenarbeit' | 'Lernzeit' | 'Legendär' | 'Geheim' | 'Organisation';

// ---------- Rohdaten und Werte ----------

export type RundeRoh = { start: number; ende: number; art: string; gesamt: number; richtig: number; mitTipp: number; falsch: number; loesung: number; fehlerFolge: number; punkte: number };
export type AntwortRoh = { zeit: number; modulId: string; aufgabeId: string; regelId: string; richtig: boolean; tipp?: number };
export type ArbeitRoh = { id: string; fach: string; datum: string; module: string[]; regeln: string[]; note?: number };

export type Rohdaten = {
  jetzt: number;
  bundesland?: string;
  /** "MM-TT" */
  geburtstag?: string;
  /** Fächer pro Wochentag Mo–Fr (nur Namen) */
  stundenplan?: string[][];
  antworten: AntwortRoh[];
  runden: RundeRoh[];
  /** Lernzeit-Einträge vor diesem Zeitpunkt zählen als (alte) Runden; danach nur noch fertige Runden aus `runden` */
  alteRundenBis?: number;
  /** Lernzeit-Zeilen: Rundenbeginn, Tag, aktive Zeit */
  lernzeit: { start: number; datum: string; aktivMs: number }[];
  probe: { zeit: number; ziel: string; note: number; richtig: number; gesamt: number }[];
  /** Lernkartei-Fach jeder Karte (1–5) */
  kartenFaecher: number[];
  arbeiten: ArbeitRoh[];
  /** Modul-id → Fach */
  modulFach: Record<string, string>;
  /** Wie viele Themen (Module) stehen auf ≥ 90 %? */
  gemeisterteThemen: number;
  /** Tage, an denen das Tagesziel erreicht wurde */
  zielTage: Set<string>;
  besteAbendSerie: number;
  /** Allgemeinwissen: richtige Antworten insgesamt */
  wissenRichtig: number;
  /** Gewonnene Duelle (höchstens zwei pro Tag) */
  duellSiege: number;
};

export type Werte = {
  runden: number;
  probearbeiten: number;
  fehlerRunden: number;
  besteSerie: number;
  /** richtige Antworten pro Fach (Fachname) */
  richtigProFach: Record<string, number>;
  /** richtige Antworten pro Modul */
  richtigProModul: Record<string, number>;
  fehlerfrei: number;
  schnell: number;
  besteWoche: number;
  probeGut: number;
  gutVorbereitet: number;
  zurueck: number;
  durchgehalten: number;
  fehlerheftLeer: number;
  themen: number;
  rekord: number;
  karteiLetztes: number;
  vorbereitet: number;
  belohnt: number;
  rundenAmTag: number;
  blitzstart: number;
  fruehstart: number;
  wochenende: number;
  stunden: number;
  tageSchuljahr: number;
  comeback: number;
  ohneHilfe: number;
  perfekt: number;
  feierabend: number;
  ferien: number;
  geburtstag: number;
  zahl42: number;
  abendSerie: number;
  wissen: number;
  duelle: number;
};

const stunde = (t: number) => new Date(t).getHours();

function mittag(tag: string): number {
  const [j, m, t] = tag.split('-').map(Number);
  return new Date(j, m - 1, t, 12).getTime();
}
const plusTage = (tag: string, n: number) => tagIso(mittag(tag) + n * TAG);
const montag = (tag: string) => plusTage(tag, -((new Date(mittag(tag)).getDay() + 6) % 7));

/** Geschätzter Schulschluss in Minuten nach Mitternacht – der Stundenplan hat bewusst keine Uhrzeiten.
 *  Annahme: Beginn 7:45, pro Fach im Plan eine Stunde (Unterricht + Pausen). */
export function geschaetzterSchulschluss(anzahlFaecher: number): number {
  return Math.min(7 * 60 + 45 + anzahlFaecher * 60, 16 * 60 + 30);
}
/** So lange nach dem geschätzten Schulschluss zählt „Blitzstart“: 30 Min. plus etwa eine Stunde Heimweg und Essen. */
export const BLITZSTART_FENSTER_MIN = 90;

export function berechneWerte(r: Rohdaten): Werte {
  const heute = tagIso(r.jetzt);
  const antworten = [...r.antworten].sort((a, b) => a.zeit - b.zeit);
  const runden = [...r.runden].sort((a, b) => a.start - b.start);

  // Runden: fertige gespeicherte Runden; für die Zeit vor der Umstellung die Lernzeit-Einträge (eine Zeile pro Rundenbeginn)
  const altBis = r.alteRundenBis ?? Infinity;
  const starts = new Map<number, string>();
  for (const z of r.lernzeit) if (z.aktivMs > 0 && z.start < altBis) starts.set(z.start, z.datum);
  const proTag = new Map<string, number>();
  for (const d of starts.values()) proTag.set(d, (proTag.get(d) ?? 0) + 1);
  for (const x of runden) if (x.start >= altBis || !Number.isFinite(altBis)) proTag.set(tagIso(x.start), (proTag.get(tagIso(x.start)) ?? 0) + 1);
  const neueRunden = runden.filter((x) => x.start >= altBis || !Number.isFinite(altBis)).length;
  let rundenAmTag = 0;
  for (const n of proTag.values()) rundenAmTag = Math.max(rundenAmTag, n);

  // Lerntage = Tage mit Lernzeit oder Antworten
  const lernTage = new Set<string>();
  for (const z of r.lernzeit) if (z.aktivMs > 0) lernTage.add(z.datum);
  for (const a of antworten) lernTage.add(tagIso(a.zeit));
  const tage = [...lernTage].sort();

  // Woche mit den meisten Lerntagen
  const proWoche = new Map<string, number>();
  for (const t of tage) proWoche.set(montag(t), (proWoche.get(montag(t)) ?? 0) + 1);
  const besteWoche = Math.max(0, ...proWoche.values());

  // Richtige Antworten pro Fach / Modul / Tag
  const richtigProFach: Record<string, number> = {};
  const richtigProModul: Record<string, number> = {};
  const richtigProTag = new Map<string, number>();
  for (const a of antworten) {
    if (!a.richtig) continue;
    const fach = r.modulFach[a.modulId];
    if (fach) richtigProFach[fach] = (richtigProFach[fach] ?? 0) + 1;
    richtigProModul[a.modulId] = (richtigProModul[a.modulId] ?? 0) + 1;
    richtigProTag.set(tagIso(a.zeit), (richtigProTag.get(tagIso(a.zeit)) ?? 0) + 1);
  }

  // Zurückgeschlagen und Fehlerheft leer: Antworten der Reihe nach nachspielen
  let zurueck = 0;
  let fehlerheftLeer = 0;
  const vorherFalsch = new Set<string>();
  const karten = new Map<string, KartenZustand>();
  let offen = 0;
  let spitze = 0;
  for (const a of antworten) {
    const key = `${a.modulId}|${a.aufgabeId}`;
    if (!a.richtig) vorherFalsch.add(key);
    else if (vorherFalsch.has(key) && !a.tipp) {
      zurueck++;
      vorherFalsch.delete(key);
    }
    const alt = karten.get(key);
    const neu = naechsterZustand(alt, a.richtig, a.zeit, (a.tipp ?? 0) > 0);
    karten.set(key, neu);
    offen += neu.imFehlerheft - (alt?.imFehlerheft ?? 0);
    spitze = Math.max(spitze, offen);
    if (offen === 0) {
      if (spitze >= 5) fehlerheftLeer++;
      spitze = 0;
    }
  }

  // Runden-Abzeichen
  const ohneHilfeRunde = (x: RundeRoh) => x.mitTipp === 0 && x.loesung === 0;
  const fehlerfreiRunde = (x: RundeRoh) => x.gesamt >= 10 && x.falsch === 0 && ohneHilfeRunde(x);
  let rekord = 0;
  let bestePunkte = -1;
  let ohneHilfe = 0;
  let folge = 0;
  for (const x of runden) {
    if (bestePunkte >= 0 && x.punkte > bestePunkte) rekord++;
    bestePunkte = Math.max(bestePunkte, x.punkte);
    folge = ohneHilfeRunde(x) && x.gesamt > 0 ? folge + 1 : 0;
    ohneHilfe = Math.max(ohneHilfe, folge);
  }

  // Klassenarbeiten
  let gutVorbereitet = 0;
  let fruehstart = 0;
  let vorbereitet = 0;
  let belohnt = 0;
  for (const ar of r.arbeiten) {
    const zumFach = antworten.filter((a) => ar.module.includes(a.modulId) || r.modulFach[a.modulId] === ar.fach);
    const tageFach = new Set(zumFach.map((a) => tagIso(a.zeit)));
    if (plusTage(ar.datum, -1) <= heute && [1, 2, 3].every((n) => tageFach.has(plusTage(ar.datum, -n)))) gutVorbereitet++;
    if (zumFach.some((a) => tagIso(a.zeit) >= plusTage(ar.datum, -21) && tagIso(a.zeit) <= plusTage(ar.datum, -7))) fruehstart++;
    const vorher = zumFach.filter((a) => tagIso(a.zeit) < ar.datum);
    const geuebt = new Set(vorher.map((a) => a.regelId));
    const probe = r.probe.some((p) => p.ziel === `arbeit:${ar.id}` && tagIso(p.zeit) < ar.datum);
    if (ar.regeln.length > 0 && probe && ar.regeln.every((id) => geuebt.has(id))) vorbereitet++;
  }
  const benotet = r.arbeiten.filter((a) => typeof a.note === 'number').sort((a, b) => a.datum.localeCompare(b.datum));
  const letzteNote = new Map<string, number>();
  for (const a of benotet) {
    const alt = letzteNote.get(a.fach);
    if (alt !== undefined && a.note! < alt) belohnt++;
    letzteNote.set(a.fach, a.note!);
  }

  // Lernzeit
  const ersteAktivitaet = new Map<string, number>();
  const merke = (t: number) => {
    const d = tagIso(t);
    if (!ersteAktivitaet.has(d) || t < ersteAktivitaet.get(d)!) ersteAktivitaet.set(d, t);
  };
  for (const z of r.lernzeit) if (z.aktivMs > 0) merke(z.start);
  for (const a of antworten) merke(a.zeit);
  let blitzstart = 0;
  for (const [d, t] of ersteAktivitaet) {
    const wt = (new Date(mittag(d)).getDay() + 6) % 7;
    const faecher = wt < 5 ? (r.stundenplan?.[wt] ?? []) : [];
    if (faecher.length === 0 || istSchulfrei(d, r.bundesland)) continue;
    const ende = geschaetzterSchulschluss(faecher.length);
    const minute = new Date(t).getHours() * 60 + new Date(t).getMinutes();
    if (minute >= ende && minute <= ende + BLITZSTART_FENSTER_MIN) blitzstart++;
  }
  const wochenende = tage.filter((t) => [0, 6].includes(new Date(mittag(t)).getDay())).length;
  const stunden = r.lernzeit.reduce((s, z) => s + z.aktivMs, 0) / 3_600_000;
  const jahr = new Date(r.jetzt).getMonth() >= 7 ? new Date(r.jetzt).getFullYear() : new Date(r.jetzt).getFullYear() - 1;
  const tageSchuljahr = tage.filter((t) => t >= `${jahr}-08-01` && t <= `${jahr + 1}-07-31`).length;

  // Geheim
  let comeback = 0;
  for (let i = 1; i < tage.length; i++) if (mittag(tage[i]) - mittag(tage[i - 1]) >= 8 * TAG) comeback++;
  const feierabend = antworten.filter((a) => stunde(a.zeit) >= 18 && stunde(a.zeit) < 20).length;
  const ferien = tage.filter((t) => istFerien(t, r.bundesland)).length;
  const geburtstag = r.geburtstag ? tage.filter((t) => t.slice(5) === r.geburtstag).length : 0;
  const zahl42 = [...richtigProTag.values()].filter((n) => n === 42).length;

  return {
    runden: Number.isFinite(altBis) ? starts.size + neueRunden : Math.max(starts.size, runden.length),
    probearbeiten: r.probe.length,
    fehlerRunden: runden.filter((x) => x.art === 'fehlerheft').length,
    besteSerie: besteSerie(r.zielTage, (tag) => istSchulfrei(tag, r.bundesland)),
    richtigProFach,
    richtigProModul,
    fehlerfrei: runden.filter(fehlerfreiRunde).length,
    schnell: runden.filter((x) => fehlerfreiRunde(x) && (x.ende - x.start) / x.gesamt < 8000).length,
    besteWoche,
    probeGut: r.probe.filter((p) => p.note <= 2).length,
    gutVorbereitet,
    zurueck,
    durchgehalten: runden.filter((x) => x.fehlerFolge >= 3).length,
    fehlerheftLeer,
    themen: r.gemeisterteThemen,
    rekord,
    karteiLetztes: r.kartenFaecher.filter((f) => f >= 5).length,
    vorbereitet,
    belohnt,
    rundenAmTag,
    blitzstart,
    fruehstart,
    wochenende,
    stunden,
    tageSchuljahr,
    comeback,
    ohneHilfe,
    perfekt: r.probe.filter((p) => p.gesamt > 0 && p.richtig === p.gesamt).length,
    feierabend,
    ferien,
    geburtstag,
    zahl42,
    abendSerie: r.besteAbendSerie,
    wissen: r.wissenRichtig,
    duelle: r.duellSiege,
  };
}

// ---------- Die Abzeichen ----------

export type Abzeichen = {
  id: string;
  gruppe: Gruppe;
  name: string;
  /** Was man dafür tun muss */
  text: string;
  stufe: Stufe;
  /** Symbol (siehe abzeichenArt.ts) */
  icon: string;
  /** Farbe des Kerns */
  farbe: string;
  geheim?: boolean;
  /** Stufen-Abzeichen (Fach): Ziele für Stufe I, II, III */
  stufen?: number[];
  /** Mehrfach sammelbar (Thema gemeistert): Zähler am Abzeichen */
  mehrfach?: boolean;
  ziel: number;
  einheit?: string;
  wert: (w: Werte) => number;
};

const A = (
  id: string,
  gruppe: Gruppe,
  name: string,
  text: string,
  stufe: Stufe,
  icon: string,
  farbe: string,
  ziel: number,
  wert: (w: Werte) => number,
  mehr: Partial<Abzeichen> = {},
): Abzeichen => ({ id, gruppe, name, text, stufe, icon, farbe, ziel, wert, ...mehr });

export const FESTE_ABZEICHEN: Abzeichen[] = [
  A('erste-runde', 'Start', 'Erste Runde', 'Deine erste Lernrunde geschafft', 'bronze', 'star', '#13A8C2', 1, (w) => w.runden),
  A('erste-probe', 'Start', 'Erste Probearbeit', 'Deine erste Probearbeit abgegeben', 'bronze', 'clipboard', '#3E8EDE', 1, (w) => w.probearbeiten),
  A('fehler-jaeger', 'Start', 'Fehler-Jäger', 'Eine Runde im Fehlerheft gemacht', 'bronze', 'lupe', '#D9534F', 1, (w) => w.fehlerRunden),
  A('am-ball', 'Serie', 'Am Ball', '3 Tage am Stück dein Tagesziel geschafft', 'bronze', 'flame', '#F0521E', 3, (w) => w.besteSerie, { einheit: ' Tage' }),
  A('feuer-flamme', 'Serie', 'Feuer & Flamme', '7 Tage am Stück dein Tagesziel geschafft', 'silber', 'flame', '#E8431E', 7, (w) => w.besteSerie, { einheit: ' Tage' }),
  A('unaufhaltsam', 'Serie', 'Unaufhaltsam', '30 Tage am Stück dein Tagesziel geschafft', 'gold', 'flame', '#E8331E', 30, (w) => w.besteSerie, { einheit: ' Tage' }),
  A('unbesiegbar', 'Serie', 'Unbesiegbar', '100 Tage am Stück dein Tagesziel geschafft', 'legendaer', 'shield', '#C2261E', 100, (w) => w.besteSerie, { einheit: ' Tage' }),
  A('fehlerfrei', 'Leistung', 'Fehlerfrei', 'Eine Runde mit 10 von 10 – ohne Tipp', 'silber', 'target', '#E2384D', 1, (w) => w.fehlerfrei),
  A('schnelldenker', 'Leistung', 'Schnelldenker', 'Runde komplett richtig, unter 8 Sek. pro Aufgabe', 'silber', 'bolt', '#F5A623', 1, (w) => w.schnell),
  A('perfekte-woche', 'Leistung', 'Perfekte Woche', 'An 5 Tagen einer Woche gelernt', 'silber', 'calendar', '#2BB35E', 5, (w) => w.besteWoche, { einheit: ' Tage' }),
  A('probe-bestanden', 'Leistung', 'Probe bestanden', 'Eine Probearbeit mit Note 2 oder besser', 'gold', 'check', '#E8457E', 1, (w) => w.probeGut),
  A('gut-vorbereitet', 'Leistung', 'Gut vorbereitet', 'An den 3 Tagen vor einer Klassenarbeit jeden Tag das Fach geübt', 'gold', 'shieldCheck', '#1E9E8A', 1, (w) => w.gutVorbereitet),
  A('zurueckgeschlagen', 'Fehler', 'Zurückgeschlagen', 'Eine vorher falsche Aufgabe später richtig gelöst', 'bronze', 'undo', '#8E44EC', 1, (w) => w.zurueck),
  A('nicht-unterzukriegen', 'Fehler', 'Nicht unterzukriegen', 'Nach 3 Fehlern in Folge die Runde trotzdem beendet', 'bronze', 'mountain', '#6B5BD6', 1, (w) => w.durchgehalten),
  A('fehlerheft-leer', 'Fehler', 'Fehlerheft leer', 'Alle offenen Fehler abgearbeitet (mindestens 5)', 'silber', 'notebook', '#5A6BE0', 1, (w) => w.fehlerheftLeer),
  A('thema', 'Fortschritt', 'Thema gemeistert', 'Ein ganzes Thema auf „sitzt“ gebracht', 'bronze', 'trophy', '#D9A21E', 1, (w) => w.themen, { mehrfach: true }),
  A('rekord', 'Fortschritt', 'Persönlicher Rekord', 'Deine bisher beste Runde übertroffen', 'bronze', 'arrowUp', '#F07A1E', 1, (w) => w.rekord),
  A('kartei-profi', 'Fortschritt', 'Kartei-Profi', '50 Karten ins letzte Fach der Lernkartei gebracht', 'silber', 'layers', '#16A3B8', 50, (w) => w.karteiLetztes, { einheit: ' Karten' }),
  A('vorbereitung-komplett', 'Klassenarbeit', 'Vorbereitung komplett', 'Vor einer Arbeit alle Themen geübt und eine Probearbeit geschrieben', 'silber', 'clipboard', '#2D7CF6', 1, (w) => w.vorbereitet),
  A('belohnt', 'Klassenarbeit', 'Belohnt', 'Echte Note besser als die vorige im selben Fach', 'gold', 'medal', '#E0A100', 1, (w) => w.belohnt),
  A('doppelschicht', 'Lernzeit', 'Doppelschicht', '2 Runden an einem Tag', 'bronze', 'layers', '#F5A623', 2, (w) => w.rundenAmTag, { einheit: ' Runden' }),
  A('blitzstart', 'Lernzeit', 'Blitzstart', 'Gleich nach der Schule mit dem Lernen angefangen', 'bronze', 'rocket', '#13A8C2', 1, (w) => w.blitzstart),
  A('fruehstarter', 'Lernzeit', 'Frühstarter', 'Mindestens 7 Tage vor einer Arbeit mit der Vorbereitung begonnen', 'bronze', 'hourglass', '#4FA34A', 1, (w) => w.fruehstart),
  A('wochenend-lerner', 'Lernzeit', 'Wochenend-Lerner', 'Am Wochenende gelernt', 'bronze', 'sun', '#F2B21E', 1, (w) => w.wochenende),
  A('dranbleiber', 'Lernzeit', 'Dranbleiber', '5 Stunden Lernzeit gesammelt', 'silber', 'clock', '#16B39A', 5, (w) => w.stunden, { einheit: ' h' }),
  A('marathon', 'Lernzeit', 'Marathon', '25 Stunden Lernzeit gesammelt', 'gold', 'clock', '#0F8F7A', 25, (w) => w.stunden, { einheit: ' h' }),
  A('lernlegende', 'Legendär', 'Lernlegende', '100 Lernrunden geschafft', 'legendaer', 'crown', '#9B3BE6', 100, (w) => w.runden, { einheit: ' Runden' }),
  // Alleskönner wird in abzeichenFuer() mit den sichtbaren Fächern gebaut
  A('schuljahres-held', 'Legendär', 'Schuljahres-Held', 'An 150 Tagen im Schuljahr gelernt', 'legendaer', 'star', '#D94BB0', 150, (w) => w.tageSchuljahr, { einheit: ' Tage' }),
  A('comeback', 'Geheim', 'Comeback', 'Nach mindestens 7 Tagen Pause wieder gelernt', 'silber', 'undo', '#3BA0E0', 1, (w) => w.comeback, { geheim: true }),
  A('ohne-hilfe', 'Geheim', 'Ohne Hilfe', '10 Runden am Stück ohne Tipp', 'silber', 'bulb', '#E0B000', 10, (w) => w.ohneHilfe, { geheim: true }),
  A('perfektionist', 'Geheim', 'Perfektionist', 'Probearbeit mit voller Punktzahl', 'gold', 'diamond', '#3BC8FF', 1, (w) => w.perfekt, { geheim: true }),
  A('feierabend-profi', 'Geheim', 'Feierabend-Profi', 'Zwischen 18 und 20 Uhr gelernt', 'bronze', 'moon', '#5468D4', 1, (w) => w.feierabend, { geheim: true }),
  A('ferienheld', 'Geheim', 'Ferienheld', 'In den Ferien freiwillig gelernt', 'silber', 'palm', '#2BB3A0', 1, (w) => w.ferien, { geheim: true }),
  A('geburtstagskind', 'Geheim', 'Geburtstagskind', 'An deinem Geburtstag gelernt', 'bronze', 'cake', '#E8457E', 1, (w) => w.geburtstag, { geheim: true }),
  A('zahlendreher', 'Geheim', 'Zahlendreher', 'Genau 42 richtige Aufgaben an einem Tag', 'bronze', 'dice', '#7A5AF0', 1, (w) => w.zahl42, { geheim: true }),
  A('besserwisser', 'Leistung', 'Besserwisser', '100 Fragen im Allgemeinwissen richtig beantwortet', 'silber', 'bulb', '#1E9EC2', 100, (w) => w.wissen, { einheit: ' Fragen' }),
  A('duell-champion', 'Leistung', 'Duell-Champion', '10 Duelle gewonnen (höchstens 2 pro Tag zählen)', 'gold', 'crown', '#D9534F', 10, (w) => w.duelle, { einheit: ' Siege' }),
  A('abend-5', 'Organisation', 'Ranzen-Profi', 'Abend-Check an 5 Schulabenden in Folge', 'bronze', 'bag', '#C77A2E', 5, (w) => w.abendSerie, { einheit: ' Abende' }),
  A('abend-20', 'Organisation', 'Immer bereit', 'Abend-Check an 20 Schulabenden in Folge', 'silber', 'compass', '#2E8BC7', 20, (w) => w.abendSerie, { einheit: ' Abende' }),
];

/** Fach-Abzeichen: Stufe I/II/III bei 50/200/500 richtigen Aufgaben. */
export const FACH_STUFEN = [50, 200, 500];
const STUFE_ZU_TIER: Stufe[] = ['bronze', 'silber', 'gold'];

type FachDef = { id: string; fach: string; name: string; icon: string; farbe: string; modul?: string };
export const FACH_DEFS: FachDef[] = [
  { id: 'fach-deutsch', fach: 'Deutsch', name: 'Wortschmied', icon: 'pen', farbe: '#E0533A' },
  { id: 'fach-komma', fach: 'Deutsch', name: 'Kommakönig', icon: 'comma', farbe: '#8E44EC', modul: 'deutsch-kommasetzung' },
  { id: 'fach-mathe', fach: 'Mathe', name: 'Rechenprofi', icon: 'bolt', farbe: '#2D7CF6' },
  { id: 'fach-englisch', fach: 'Englisch', name: 'Vokabelmeister', icon: 'book', farbe: '#2BB35E' },
  { id: 'fach-spanisch', fach: 'Spanisch', name: 'Amigo', icon: 'bubble', farbe: '#E8A21E' },
  { id: 'fach-biologie', fach: 'Biologie', name: 'Forscher', icon: 'leaf', farbe: '#3DAA4A' },
  { id: 'fach-musik', fach: 'Musik', name: 'Taktgeber', icon: 'note', farbe: '#D94BB0' },
  { id: 'fach-erdkunde', fach: 'Erdkunde', name: 'Weltenkenner', icon: 'globe', farbe: '#1E9EC2' },
  { id: 'fach-sachunterricht', fach: 'Sachunterricht', name: 'Entdecker', icon: 'compass', farbe: '#16A58E' },
  { id: 'fach-usa', fach: 'USA', name: 'Stars & Stripes', icon: 'star', farbe: '#C23A55' },
];

/** In der Grundschule gibt es keine Probearbeit – diese Abzeichen fallen dort weg. */
export const NICHT_IN_GRUNDSCHULE = ['erste-probe', 'probe-bestanden', 'vorbereitung-komplett'];

const ERSATZ_FARBEN = ['#C2731E', '#5A6BE0', '#1E9E8A', '#B8457E', '#7A8A1E', '#3E8EDE', '#9B5BD6'];

export function fachSchluesselId(fach: string): string {
  return (
    'fach-' +
    fach
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

function fachAbzeichen(d: FachDef): Abzeichen {
  return {
    id: d.id,
    gruppe: 'Fach',
    name: d.name,
    text: d.modul ? 'Richtige Aufgaben in der Kommasetzung' : `Richtige Aufgaben in ${d.fach}`,
    stufe: 'bronze',
    icon: d.icon,
    farbe: d.farbe,
    stufen: FACH_STUFEN,
    ziel: FACH_STUFEN[0],
    einheit: ' richtig',
    wert: (w) => (d.modul ? (w.richtigProModul[d.modul] ?? 0) : (w.richtigProFach[d.fach] ?? 0)),
  };
}

/** Erreichte Stufe (0–3) eines Stufen-Abzeichens. */
export function stufeVon(a: Abzeichen, wert: number): number {
  return (a.stufen ?? []).filter((z) => wert >= z).length;
}

/** Stufe I/II/III wird Bronze/Silber/Gold. */
export function tierVon(a: Abzeichen, stufe: number): Stufe {
  return a.stufen ? STUFE_ZU_TIER[Math.max(0, Math.min(2, stufe - 1))] : a.stufe;
}

/**
 * Alle Abzeichen für ein Profil: die festen und ein Fach-Abzeichen für jedes Fach mit Lernstoff.
 * `faecher` = Fächer, für die es Module gibt; `modulIds` = sichtbare Module (für Kommakönig).
 */
export function abzeichenFuer(faecher: string[], modulIds: string[], grundschule = false): Abzeichen[] {
  const fach: Abzeichen[] = [];
  const bekannt = new Set(FACH_DEFS.filter((d) => !d.modul).map((d) => d.fach));
  for (const d of FACH_DEFS) if (d.modul ? modulIds.includes(d.modul) : faecher.includes(d.fach)) fach.push(fachAbzeichen(d));
  let i = 0;
  for (const f of [...faecher].sort()) {
    if (bekannt.has(f)) continue;
    fach.push(fachAbzeichen({ id: fachSchluesselId(f), fach: f, name: `${f}-Ass`, icon: 'star', farbe: ERSATZ_FARBEN[i++ % ERSATZ_FARBEN.length] }));
  }
  const alleskoenner = A(
    'alleskoenner',
    'Legendär',
    'Alleskönner',
    'Alle Fach-Abzeichen auf Stufe III',
    'legendaer',
    'crown',
    '#F28C28',
    Math.max(1, fach.length),
    (w) => fach.filter((a) => stufeVon(a, a.wert(w)) >= 3).length,
    { einheit: ' Fächer' },
  );
  const liste = FESTE_ABZEICHEN.filter((a) => !grundschule || !NICHT_IN_GRUNDSCHULE.includes(a.id));
  const vorLeistung = liste.findIndex((a) => a.gruppe === 'Leistung');
  liste.splice(vorLeistung, 0, ...fach);
  liste.splice(
    liste.findIndex((a) => a.id === 'schuljahres-held'),
    0,
    alleskoenner,
  );
  return liste;
}

// ---------- Gespeicherter Stand ----------

export type StandEintrag = {
  zeit: number;
  /** Freischalt-Animation schon gezeigt */
  gesehen: boolean;
  /** In der Vitrine noch als „NEU“ markiert */
  neu?: boolean;
  /** Stufen-Abzeichen: erreichte Stufe 1–3 */
  stufe?: number;
  /** Mehrfach-Abzeichen: wie oft erreicht */
  anzahl?: number;
};
/** id → Eintrag. Schlüssel mit "_" vorn sind Verwaltung (z. B. "_v2" = schon auf die neue Liste umgestellt). */
export type AbzeichenStand = Record<string, StandEintrag>;

/** Alte Abzeichen (bis Version 1.3), die in neue übergehen. */
export const UEBERNAHME: Record<string, string> = {
  'thema-1': 'thema',
  'serie-3': 'am-ball',
  'serie-7': 'feuer-flamme',
  'serie-30': 'unaufhaltsam',
  'probe-2': 'probe-bestanden',
};

/** Alte Abzeichen, die es so nicht mehr gibt – erreichte bleiben als „frühere Abzeichen“ sichtbar. */
export const FRUEHERE: Record<string, { titel: string; text: string }> = {
  'regel-1': { titel: 'Erste Regel sitzt', text: 'Eine Regel bis „sitzt“ geübt' },
  'regel-5': { titel: '5 Regeln sitzen', text: '5 Regeln auf „sitzt“ gebracht' },
  'regel-15': { titel: '15 Regeln sitzen', text: '15 Regeln auf „sitzt“ gebracht' },
  'regel-30': { titel: '30 Regeln sitzen', text: '30 Regeln auf „sitzt“ gebracht' },
  'faecher-3': { titel: 'Allrounder', text: 'In 3 Fächern saß mindestens eine Regel' },
  'thema-3': { titel: '3 Themen gemeistert', text: '3 Themen auf 90 % gebracht' },
  'probe-1': { titel: 'Glatte Eins', text: 'Probearbeit mit Note 1' },
  'arbeit-2': { titel: 'Es hat sich gelohnt', text: 'Echte Klassenarbeit mit 2 oder besser' },
  'serie-14': { titel: 'Zwei Wochen dran', text: 'Tagesziel 14 Tage in Folge' },
  'ziel-10': { titel: '10 Tagesziele', text: 'Tagesziel an 10 Tagen geschafft' },
  'ziel-50': { titel: '50 Tagesziele', text: 'Tagesziel an 50 Tagen geschafft' },
};

export type Freischaltung = { id: string; name: string; text: string; stufe: Stufe; icon: string; farbe: string; stufeNr?: number; anzahl?: number };

/** Eine Freischaltung für die Animation: Name mit Stufe (Kommakönig II) oder Zähler (Thema gemeistert ×2). */
export function freischaltung(a: Abzeichen, e: StandEintrag): Freischaltung {
  const roem = ['', 'I', 'II', 'III'];
  const name = a.stufen && e.stufe ? `${a.name} ${roem[e.stufe]}` : a.mehrfach && (e.anzahl ?? 1) > 1 ? `${a.name} ×${e.anzahl}` : a.name;
  const text = a.stufen && e.stufe ? `${FACH_STUFEN[e.stufe - 1]} ${a.text.replace(/^Richtige/, 'richtige')}` : a.text;
  return { id: a.id, name, text, stufe: tierVon(a, e.stufe ?? 0), icon: a.icon, farbe: a.farbe, stufeNr: e.stufe, anzahl: e.anzahl };
}

/**
 * Neu erreichte Abzeichen eintragen (der alte Stand bleibt unverändert). Erreicht bleibt erreicht.
 * Beim ersten Mal (ohne "_v2") werden alte Abzeichen übernommen und alles schon Erreichte still eingetragen –
 * nur mit „NEU“ in der Vitrine, ohne Animationen.
 */
export function aktualisiere(alt: AbzeichenStand, liste: Abzeichen[], w: Werte, jetzt: number): AbzeichenStand {
  const neu: AbzeichenStand = { ...alt };
  const erstes = !alt._v2;
  if (erstes) {
    for (const [von, nach] of Object.entries(UEBERNAHME)) {
      if (alt[von] && !neu[nach]) neu[nach] = { zeit: alt[von].zeit, gesehen: true, ...(nach === 'thema' ? { anzahl: 1 } : {}) };
    }
    neu._v2 = { zeit: jetzt, gesehen: true };
  }
  const still = erstes ? { gesehen: true, neu: true } : { gesehen: false, neu: true };
  for (const a of liste) {
    const wert = a.wert(w);
    const e = neu[a.id];
    if (a.stufen) {
      const stufe = stufeVon(a, wert);
      if (stufe > (e?.stufe ?? 0)) neu[a.id] = { zeit: jetzt, ...still, stufe };
    } else if (a.mehrfach) {
      const anzahl = Math.floor(wert / a.ziel);
      if (anzahl > (e?.anzahl ?? 0)) neu[a.id] = { zeit: e?.zeit ?? jetzt, ...still, anzahl };
    } else if (!e && wert >= a.ziel) neu[a.id] = { zeit: jetzt, ...still };
  }
  return neu;
}

/** Erreichte, deren Animation noch nicht gezeigt wurde – in der Reihenfolge der Liste. */
export function ungezeigt(stand: AbzeichenStand, liste: Abzeichen[]): Freischaltung[] {
  return liste.filter((a) => stand[a.id] && !stand[a.id].gesehen).map((a) => freischaltung(a, stand[a.id]));
}

export function alsGezeigt(stand: AbzeichenStand, ids: string[]): AbzeichenStand {
  const neu = { ...stand };
  for (const id of ids) if (neu[id]) neu[id] = { ...neu[id], gesehen: true };
  return neu;
}

export function nichtMehrNeu(stand: AbzeichenStand): AbzeichenStand {
  const neu: AbzeichenStand = {};
  for (const [id, e] of Object.entries(stand)) neu[id] = e.neu ? { ...e, neu: false, gesehen: true } : e;
  return neu;
}

/** Ist das Abzeichen (bzw. seine erste Stufe) erreicht? */
export const erreicht = (stand: AbzeichenStand, a: Abzeichen) => !!stand[a.id];

/** Fortschritt [ist, soll] – bei Stufen-Abzeichen zur nächsten Stufe. */
export function fortschritt(a: Abzeichen, stand: AbzeichenStand, w: Werte): [number, number] {
  const wert = a.wert(w);
  if (a.stufen) {
    const ziel = a.stufen[Math.min(a.stufen.length - 1, stand[a.id]?.stufe ?? 0)];
    return [Math.min(wert, ziel), ziel];
  }
  if (a.mehrfach) return [wert % a.ziel, a.ziel];
  return [Math.min(wert, a.ziel), a.ziel];
}
