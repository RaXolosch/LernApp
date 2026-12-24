// Abzeichen: Werte aus den Rohdaten, Stufen, Übernahme alter Abzeichen, schulfreie Tage.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  abzeichenFuer,
  aktualisiere,
  alsGezeigt,
  berechneWerte,
  fortschritt,
  nichtMehrNeu,
  ungezeigt,
  type Rohdaten,
} from '../src/lib/abzeichen.ts';
import { serieBis } from '../src/lib/belohnung.ts';
import { istSchulfrei, ostersonntag, feiertage } from '../src/lib/ferien.ts';

const t = (tag: string, h = 15, m = 0) => {
  const [j, mo, d] = tag.split('-').map(Number);
  return new Date(j, mo - 1, d, h, m).getTime();
};

const leer = (mehr: Partial<Rohdaten> = {}): Rohdaten => ({
  jetzt: t('2026-12-19'),
  bundesland: 'Hessen',
  antworten: [],
  runden: [],
  lernzeit: [],
  probe: [],
  kartenFaecher: [],
  arbeiten: [],
  modulFach: { m1: 'Mathe', 'deutsch-kommasetzung': 'Deutsch' },
  gemeisterteThemen: 0,
  zielTage: new Set(),
  besteAbendSerie: 0,
  wissenRichtig: 0,
  duellSiege: 0,
  ...mehr,
});

test('Ostern und Feiertage', () => {
  assert.equal(ostersonntag(2026), '2026-04-05');
  assert.equal(ostersonntag(2027), '2027-03-28');
  assert.ok(feiertage(2026, 'Hessen').has('2026-06-04')); // Fronleichnam
  assert.ok(!feiertage(2026, 'Niedersachsen').has('2026-06-04'));
  assert.ok(feiertage(2026, 'Niedersachsen').has('2026-10-31'));
});

test('schulfreie Tage: Wochenende, Feiertag, Ferien je Bundesland', () => {
  assert.ok(istSchulfrei('2026-12-19', 'Hessen')); // Samstag
  assert.ok(!istSchulfrei('2026-12-21', 'Hessen')); // Montag vor den Ferien
  assert.ok(istSchulfrei('2026-12-23', 'Hessen'));
  assert.ok(istSchulfrei('2027-01-12', 'Hessen'));
  assert.ok(!istSchulfrei('2027-01-12', 'Niedersachsen'));
  assert.ok(istSchulfrei('2026-10-03'));
});

test('Serie: Wochenende und Ferien reißen sie nicht', () => {
  const frei = (tag: string) => istSchulfrei(tag, 'Hessen');
  // Do, Fr, (Wochenende nicht gelernt), Mo, Di
  const ziel = new Set(['2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15']);
  assert.equal(serieBis(ziel, '2026-12-15', frei).laenge, 4);
  // Ferien: am 22.12. gelernt, dann erst wieder am 13.01. – die Ferientage dazwischen zählen nicht gegen die Serie
  const ferien = new Set(['2026-12-21', '2026-12-22', '2027-01-13']);
  assert.equal(serieBis(ferien, '2027-01-13', frei).laenge, 3);
});

test('Runden zählen aus Lernzeit (alt) und gespeicherten Runden', () => {
  const w = berechneWerte(
    leer({
      lernzeit: [
        { start: t('2026-12-01', 15), datum: '2026-12-01', aktivMs: 60_000 },
        { start: t('2026-12-01', 17), datum: '2026-12-01', aktivMs: 60_000 },
        { start: t('2026-12-02', 15), datum: '2026-12-02', aktivMs: 0 },
      ],
    }),
  );
  assert.equal(w.runden, 2);
  assert.equal(w.rundenAmTag, 2);
});

test('Zurückgeschlagen, Feierabend, Zahlendreher, Fach-Zähler', () => {
  const antworten = [
    { zeit: t('2026-12-01', 15), modulId: 'm1', aufgabeId: 'a', regelId: 'r', richtig: false },
    { zeit: t('2026-12-01', 18, 30), modulId: 'm1', aufgabeId: 'a', regelId: 'r', richtig: true },
    ...Array.from({ length: 42 }, (_, i) => ({ zeit: t('2026-12-02', 10, i), modulId: 'deutsch-kommasetzung', aufgabeId: 'k' + i, regelId: 'r', richtig: true })),
  ];
  const w = berechneWerte(leer({ antworten }));
  assert.equal(w.zurueck, 1);
  assert.equal(w.feierabend, 1);
  assert.equal(w.zahl42, 1);
  assert.equal(w.richtigProFach.Mathe, 1);
  assert.equal(w.richtigProModul['deutsch-kommasetzung'], 42);
});

test('Fehlerheft leer erst ab 5 offenen Fehlern', () => {
  const falsch = Array.from({ length: 5 }, (_, i) => ({ zeit: t('2026-12-01', 10, i), modulId: 'm1', aufgabeId: 'f' + i, regelId: 'r', richtig: false }));
  // jede Aufgabe dreimal richtig → raus aus dem Fehlerheft
  const richtig = [1, 2, 3].flatMap((tag) => Array.from({ length: 5 }, (_, i) => ({ zeit: t(`2026-12-0${tag + 1}`, 10, i), modulId: 'm1', aufgabeId: 'f' + i, regelId: 'r', richtig: true })));
  assert.equal(berechneWerte(leer({ antworten: falsch.slice(0, 4).concat(richtig.filter((a) => a.aufgabeId !== 'f4')) })).fehlerheftLeer, 0);
  assert.equal(berechneWerte(leer({ antworten: [...falsch, ...richtig] })).fehlerheftLeer, 1);
});

test('Runden: fehlerfrei, schnell, Rekord, ohne Hilfe, durchgehalten', () => {
  const r = (start: number, x: Partial<Rohdaten['runden'][number]>) => ({ start, ende: start + 60_000, art: 'normal', gesamt: 10, richtig: 10, mitTipp: 0, falsch: 0, loesung: 0, fehlerFolge: 0, punkte: 10, ...x });
  const runden = [
    r(t('2026-12-01'), { richtig: 6, falsch: 4, punkte: 6, fehlerFolge: 3 }),
    r(t('2026-12-02'), { ende: t('2026-12-02') + 200_000 }),
    r(t('2026-12-03'), { mitTipp: 1, richtig: 9, punkte: 9.5 }),
  ];
  const w = berechneWerte(leer({ runden }));
  assert.equal(w.fehlerfrei, 1);
  assert.equal(w.schnell, 0); // 20 s pro Aufgabe
  assert.equal(w.rekord, 1);
  assert.equal(w.ohneHilfe, 2);
  assert.equal(w.durchgehalten, 1);
});

test('Klassenarbeit: gut vorbereitet, Frühstarter, belohnt', () => {
  const ant = (tag: string) => ({ zeit: t(tag), modulId: 'm1', aufgabeId: 'a', regelId: 'r1', richtig: true });
  const w = berechneWerte(
    leer({
      antworten: ['2026-11-20', '2026-12-08', '2026-12-09', '2026-12-10'].map(ant),
      arbeiten: [
        { id: 'x', fach: 'Mathe', datum: '2026-12-11', module: ['m1'], regeln: ['r1'], note: 3 },
        { id: 'y', fach: 'Mathe', datum: '2026-12-18', module: ['m1'], regeln: ['r1'], note: 2 },
      ],
      probe: [{ zeit: t('2026-12-10'), ziel: 'arbeit:x', note: 2, richtig: 9, gesamt: 10 }],
    }),
  );
  assert.equal(w.gutVorbereitet, 1);
  assert.equal(w.fruehstart, 2); // beide Arbeiten: Übung 7–21 Tage vorher
  assert.equal(w.belohnt, 1);
  assert.equal(w.vorbereitet, 1);
  assert.equal(w.probeGut, 1);
});

test('Allgemeinwissen und Duell zählen für ihre Abzeichen', () => {
  const w = berechneWerte(leer({ wissenRichtig: 99, duellSiege: 10 }));
  const liste = abzeichenFuer(['Mathe'], [], true);
  const stand = aktualisiere({}, liste, w, 1);
  assert.ok(stand['duell-champion']);
  assert.ok(!stand.besserwisser);
});

test('Liste: 46 Abzeichen mit 8 Fächern, Fach-Abzeichen nur mit Lernstoff', () => {
  const faecher = ['Deutsch', 'Mathe', 'Englisch', 'Spanisch', 'Biologie', 'Musik', 'Erdkunde'];
  const liste = abzeichenFuer(faecher, ['deutsch-kommasetzung']).filter((a) => a.gruppe !== 'Organisation');
  assert.equal(liste.length, 46);
  assert.equal(new Set(liste.map((a) => a.id)).size, 46);
  const wenig = abzeichenFuer(['Mathe', 'Physik'], []);
  assert.ok(wenig.some((a) => a.id === 'fach-mathe'));
  assert.ok(wenig.some((a) => a.id === 'fach-physik' && a.name === 'Physik-Ass'));
  assert.ok(!wenig.some((a) => a.id === 'fach-komma'));
});

test('Übernahme alter Abzeichen und stilles Eintragen beim ersten Mal', () => {
  const liste = abzeichenFuer(['Mathe'], []);
  const w = berechneWerte(leer({ lernzeit: [{ start: t('2026-12-01'), datum: '2026-12-01', aktivMs: 60_000 }] }));
  const alt = { 'thema-1': { zeit: 1, gesehen: true }, 'regel-1': { zeit: 1, gesehen: true } };
  const s1 = aktualisiere(alt, liste, w, 100);
  assert.equal(s1.thema.anzahl, 1);
  assert.ok(s1['regel-1']); // bleibt als früheres Abzeichen
  assert.equal(s1['erste-runde'].gesehen, true); // still, aber NEU in der Vitrine
  assert.equal(s1['erste-runde'].neu, true);
  assert.equal(ungezeigt(s1, liste).length, 0);
  assert.equal(nichtMehrNeu(s1)['erste-runde'].neu, false);

  // danach: neue Abzeichen bekommen eine Animation
  const w2 = { ...w, richtigProFach: { Mathe: 210 } };
  const s2 = aktualisiere(s1, liste, w2, 200);
  const neu = ungezeigt(s2, liste);
  assert.deepEqual(
    neu.map((f) => [f.id, f.stufe, f.name]),
    [['fach-mathe', 'silber', 'Rechenprofi II']],
  );
  assert.equal(ungezeigt(alsGezeigt(s2, ['fach-mathe']), liste).length, 0);
  const mathe = liste.find((a) => a.id === 'fach-mathe')!;
  assert.deepEqual(fortschritt(mathe, s2, w2), [210, 500]);
  // erreicht bleibt erreicht
  assert.equal(aktualisiere(s2, liste, w, 300)['fach-mathe'].stufe, 2);
});

test('Nach der Umstellung zählen nur fertige Runden', () => {
  const umstellung = new Date(2026, 11, 19, 12).getTime();
  const lz = (h: number) => ({ start: new Date(2026, 11, 19, h).getTime(), datum: '2026-12-19', aktivMs: 60000 });
  const w = berechneWerte(leer({ jetzt: umstellung + 7_200_000, alteRundenBis: umstellung, lernzeit: [lz(10), lz(13)] }));
  assert.equal(w.runden, 1); // nur die alte von 10 Uhr, die abgebrochene von 13 Uhr nicht
});

test('Grundschule: keine Probearbeits-Abzeichen, sonst alles wie bisher', async () => {
  const { abzeichenFuer, NICHT_IN_GRUNDSCHULE } = await import('../src/lib/abzeichen.ts');
  const normal = abzeichenFuer(['Deutsch', 'Mathe'], []).map((a) => a.id);
  const gs = abzeichenFuer(['Deutsch', 'Mathe'], [], true).map((a) => a.id);
  for (const id of NICHT_IN_GRUNDSCHULE) {
    assert.ok(normal.includes(id), id);
    assert.ok(!gs.includes(id), id);
  }
  assert.equal(normal.length - gs.length, NICHT_IN_GRUNDSCHULE.length);
});
