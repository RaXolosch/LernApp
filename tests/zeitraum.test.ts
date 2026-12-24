import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abschnitte } from '../src/lib/zeitraum.ts';

const um = (j: number, m: number, t: number) => new Date(j, m - 1, t, 15).getTime();

test('Woche: sieben Tage ab Montag', () => {
  const w = abschnitte('woche', um(2026, 12, 24));
  assert.equal(w.length, 7);
  assert.deepEqual([w[0].von, w[6].bis], ['2026-12-21', '2026-12-27']);
  assert.equal(w[3].lang, 'Do, 24. Dezember');
});

test('Monat: Kalenderwochen lückenlos vom Ersten bis zum Letzten', () => {
  const m = abschnitte('monat', um(2026, 12, 24));
  assert.deepEqual(m.map((x) => x.kurz), ['1.–6.', '7.–13.', '14.–20.', '21.–27.', '28.–31.']);
  assert.equal(m.at(-1)!.bis, '2026-12-31');
  // Der 1. März 2026 ist ein Sonntag
  assert.equal(abschnitte('monat', um(2026, 3, 9))[0].kurz, '1.');
});

test('Schuljahr: August bis Juli, auch im neuen Kalenderjahr', () => {
  for (const jetzt of [um(2026, 12, 24), um(2027, 2, 3)]) {
    const s = abschnitte('schuljahr', jetzt);
    assert.equal(s.length, 12);
    assert.deepEqual([s[0].von, s[0].bis, s[6].bis, s[11].bis], ['2026-08-01', '2026-08-31', '2027-02-28', '2027-07-31']);
    assert.equal(s[4].lang, 'Dezember 2026');
  }
});
