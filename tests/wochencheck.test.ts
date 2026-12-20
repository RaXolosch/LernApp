import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sterneFuer, wochenModule, wochenSchluessel } from '../src/lib/wochencheck.ts';
import type { Modul } from '../src/lib/types.ts';

const m = (id: string) => ({ id }) as Modul;
const TAG = 86_400_000;

test('Wochen-Schlüssel nach ISO-Kalenderwoche', () => {
  assert.equal(wochenSchluessel(new Date(2026, 11, 21, 12).getTime()), '2026-W52');
  assert.equal(wochenSchluessel(new Date(2026, 11, 27, 12).getTime()), '2026-W52');
  assert.equal(wochenSchluessel(new Date(2026, 11, 28, 12).getTime()), '2026-W53');
  assert.equal(wochenSchluessel(new Date(2027, 0, 4, 12).getTime()), '2027-W01');
});

test('Wochen-Check nimmt die Module der letzten 7 Tage, meist geübte zuerst', () => {
  const jetzt = Date.now();
  const alle = [m('a'), m('b'), m('c')];
  const antworten = [
    { zeit: jetzt - 1 * TAG, modulId: 'b' },
    { zeit: jetzt - 2 * TAG, modulId: 'c' },
    { zeit: jetzt - 3 * TAG, modulId: 'c' },
    { zeit: jetzt - 9 * TAG, modulId: 'a' },
  ];
  const w = wochenModule(antworten, alle, jetzt);
  assert.equal(w.geuebt, true);
  assert.deepEqual(w.module.map((x) => x.id), ['c', 'b']);
  const leer = wochenModule([], alle, jetzt);
  assert.equal(leer.geuebt, false);
  assert.equal(leer.module.length, 3);
});

test('Sterne statt Note', () => {
  assert.equal(sterneFuer(8, 8), 3);
  assert.equal(sterneFuer(7, 8), 3);
  assert.equal(sterneFuer(5, 8), 2);
  assert.equal(sterneFuer(2, 8), 1);
  assert.equal(sterneFuer(0, 0), 1);
});
