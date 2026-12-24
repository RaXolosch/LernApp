// Abend-Check: wann er erscheint, welche Punkte, Serie mit einem freien Abend pro Woche.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  abendJetzt,
  abendSerie,
  allesAbgehakt,
  besteAbendSerie,
  checkPunkte,
  letzteSchulabende,
  sachenFuer,
  setzeSachen,
} from '../src/lib/abendcheck.ts';

// Dezember 2026: Mo 14., Do 17., Fr 18., Sa 19., So 20., Mo 21.
const um = (tag: number, stunde: number) => new Date(2026, 11, tag, stunde, 0).getTime();
const plan = [['Mathe', 'Deutsch'], ['Englisch'], ['Sport', 'Mathe'], ['Kunst'], ['Deutsch']];

test('erscheint erst ab 16 Uhr und nur vor einem Schultag', () => {
  assert.equal(abendJetzt(plan, um(14, 15)), null);
  assert.deepEqual(abendJetzt(plan, um(14, 16)), { datum: '2026-12-14', morgen: '2026-12-15', faecher: ['Englisch'] });
  assert.equal(abendJetzt(plan, um(18, 19)), null, 'Freitagabend: morgen keine Schule');
  assert.equal(abendJetzt(plan, um(19, 19)), null, 'Samstagabend');
  assert.equal(abendJetzt(plan, um(20, 18))?.morgen, '2026-12-21', 'Sonntagabend vor Montag');
  assert.equal(abendJetzt(undefined, um(14, 18)), null, 'ohne Stundenplan');
  // Montag ohne Fächer eingetragen → Sonntagabend kein Check
  assert.equal(abendJetzt([[], ...plan.slice(1)], um(20, 18)), null);
});

test('Punkte: allgemein, Sachen pro Fach, Arbeit', () => {
  const p = checkPunkte(['Mathe', 'Sport'], undefined, [{ id: 'a1', fach: 'Mathe' }]);
  assert.equal(p.filter((x) => x.id.startsWith('allg:')).length, 3);
  assert.ok(p.some((x) => x.fach === 'Mathe' && x.text === 'Geodreieck'));
  assert.ok(p.some((x) => x.fach === 'Sport' && x.text === 'Sportzeug'));
  assert.ok(p.some((x) => x.id === 'arbeit:a1'));
  assert.equal(new Set(p.map((x) => x.id)).size, p.length, 'ids eindeutig');
  assert.equal(allesAbgehakt(p, p.slice(1).map((x) => x.id)), false);
  assert.equal(allesAbgehakt(p, p.map((x) => x.id)), true);
});

test('eigene Packliste ersetzt den Vorschlag', () => {
  assert.deepEqual(sachenFuer('Deutsch', undefined), ['Buch', 'Heft']);
  const liste = setzeSachen(undefined, 'Deutsch', ['Lektüre', ' heft ', 'Heft', '']);
  assert.deepEqual(sachenFuer('Deutsch', liste), ['Lektüre', 'heft']);
  assert.deepEqual(sachenFuer('Mathe', liste), ['Buch', 'Heft', 'Geodreieck', 'Taschenrechner']);
});

test('Serie zählt nur Schulabende, ein freier Abend pro Woche', () => {
  // Mo 14. bis Do 17. erledigt, Fr 18./Sa 19. keine Schulabende, So 20. erledigt
  const e = new Set(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-20']);
  assert.deepEqual(abendSerie(e, plan, '2026-12-20'), { laenge: 5, heuteErledigt: true });
  // Montag 21. noch offen → reißt nicht
  assert.deepEqual(abendSerie(e, plan, '2026-12-21'), { laenge: 5, heuteErledigt: false });
  // Ein verpasster Abend (Mi 16.) wird verziehen
  const mitLuecke = new Set(['2026-12-14', '2026-12-15', '2026-12-17']);
  assert.equal(abendSerie(mitLuecke, plan, '2026-12-17').laenge, 3);
  // Zwei verpasste in derselben Woche reißen die Serie
  const zweiLuecken = new Set(['2026-12-13', '2026-12-14', '2026-12-17']);
  assert.equal(abendSerie(zweiLuecken, plan, '2026-12-17').laenge, 1);
  assert.equal(besteAbendSerie(e, plan), 5);
  assert.equal(abendSerie(new Set(), plan, '2026-12-17').laenge, 0);
});

test('Übersicht für die Eltern: nur Schulabende, offener Abend fehlt', () => {
  const e = new Set(['2026-12-14', '2026-12-16']);
  const l = letzteSchulabende(e, plan, '2026-12-17', 7);
  assert.deepEqual(
    l.map((x) => `${x.datum.slice(8)}${x.erledigt ? '+' : '-'}`),
    ['13-', '14+', '15-', '16+'],
  );
  // Vor dem ersten Abend mit Check zählt nichts als verpasst
  assert.deepEqual(letzteSchulabende(e, plan, '2026-12-17', 7, '2026-12-14').map((x) => x.datum.slice(8)), ['14', '15', '16']);
});

test('in den Ferien und an Feiertagen kommt der Check nicht und die Serie bleibt', () => {
  // Hessen: Ferien vom 23.12.2026 bis 12.1.2027
  assert.equal(abendJetzt(plan, um(21, 18), 'Hessen')?.morgen, '2026-12-22', 'Montag vor dem letzten Schultag');
  assert.equal(abendJetzt(plan, um(22, 18), 'Hessen'), null, 'letzter Schultag vorbei');
  assert.equal(abendJetzt(plan, um(28, 18), 'Hessen'), null, 'mitten in den Ferien');
  assert.equal(abendJetzt(plan, new Date(2027, 0, 12, 18).getTime(), 'Hessen')?.morgen, '2027-01-13', 'Abend vor dem ersten Schultag');
  const erledigt = new Set(['2026-12-20', '2026-12-21', '2027-01-12']);
  assert.equal(abendSerie(erledigt, plan, '2027-01-12', 'Hessen').laenge, 3);
});
