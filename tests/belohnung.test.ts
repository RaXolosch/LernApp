// Tagesziel, Serie mit freiem Tag. (Abzeichen: abzeichen.test.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  besteSerie,
  serieBis,
  tagesziel,
  zeitProTag,
  zielAendern,
  zielTage,
} from '../src/lib/belohnung.ts';

const MIN = 60_000;
// Dezember 2026: Mo 7., Mo 14., Mo 21.
const tage = (...t: number[]) => new Set(t.map((n) => `2026-12-${String(n).padStart(2, '0')}`));

test('Tagesziel: Standard 15 Minuten, ein neues Ziel gilt erst ab dem Tag der Änderung', () => {
  assert.equal(tagesziel({}, '2026-12-10'), 15);
  const v = zielAendern(undefined, '2026-12-12', 30);
  assert.equal(tagesziel({ tageszielVerlauf: v }, '2026-12-11'), 15);
  assert.equal(tagesziel({ tageszielVerlauf: v }, '2026-12-12'), 30);
  // zweite Änderung am selben Tag ersetzt die erste
  assert.deepEqual(zielAendern(v, '2026-12-12', 10), [{ ab: '2026-12-12', minuten: 10 }]);
});

test('Zieltage: Lernzeit eines Tages wird zusammengezählt', () => {
  const pro = zeitProTag([
    { datum: '2026-12-10', aktivMs: 8 * MIN },
    { datum: '2026-12-10', aktivMs: 8 * MIN },
    { datum: '2026-12-11', aktivMs: 14 * MIN },
  ]);
  assert.deepEqual([...zielTage(pro, () => 15)], ['2026-12-10']);
  // höheres Ziel ab dem 11.: der 10. bleibt ein Zieltag
  assert.deepEqual([...zielTage(pro, (t) => (t >= '2026-12-11' ? 30 : 15))], ['2026-12-10']);
});

test('Serie: Tage in Folge, heute noch offen reißt nichts', () => {
  const s = serieBis(tage(14, 15, 16), '2026-12-17');
  assert.equal(s.laenge, 3);
  assert.equal(s.heuteGeschafft, false);
  assert.equal(serieBis(tage(14, 15, 16, 17), '2026-12-17').laenge, 4);
});

test('Serie: ein freier Tag pro Woche wird verziehen', () => {
  // Mi 16. fehlt
  const s = serieBis(tage(14, 15, 17, 18), '2026-12-18');
  assert.equal(s.laenge, 4);
  assert.equal(s.freierTagVerbraucht, true);
});

test('Serie: zwei verpasste Tage in einer Woche beenden sie', () => {
  // Di 15. und Do 17. fehlen
  assert.equal(serieBis(tage(14, 16, 18), '2026-12-18').laenge, 2);
});

test('Serie: in der neuen Woche gibt es wieder einen freien Tag', () => {
  // Fr 11. fehlt (Woche 7.–13.), Di 15. fehlt (Woche 14.–20.)
  assert.equal(serieBis(tage(9, 10, 12, 13, 14, 16), '2026-12-16').laenge, 6);
});

test('Serie: ohne Zieltage ist sie 0', () => {
  assert.equal(serieBis(new Set(), '2026-12-17').laenge, 0);
});

test('beste Serie bleibt, auch wenn die aktuelle gerissen ist', () => {
  const z = tage(1, 2, 3, 4, 5, 20);
  assert.equal(besteSerie(z), 5);
  assert.equal(serieBis(z, '2026-12-22').laenge, 1);
});
