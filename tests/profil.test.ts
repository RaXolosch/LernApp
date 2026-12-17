// Profil: Angaben vollständig, Schuljahr, Stoff der eigenen Klasse.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angabenVollstaendig, moduleFuerKlasse, neuesSchuljahr, schuljahr } from '../src/lib/profil.ts';
import type { Modul } from '../src/lib/types.ts';

const am = (j: number, m: number, t: number) => new Date(j, m - 1, t, 12).getTime();

test('Schuljahr beginnt am 1. August', () => {
  assert.equal(schuljahr(am(2026, 7, 31)), 2025);
  assert.equal(schuljahr(am(2026, 8, 1)), 2026);
  assert.equal(schuljahr(am(2026, 12, 17)), 2026);
  assert.equal(schuljahr(am(2027, 3, 1)), 2026);
});

test('nach den Sommerferien wird nach der neuen Klasse gefragt', () => {
  const p = { klasse: 7, schuljahr: 2026 };
  assert.equal(neuesSchuljahr(p, am(2027, 7, 20)), false);
  assert.equal(neuesSchuljahr(p, am(2027, 8, 2)), true);
  assert.equal(neuesSchuljahr({ ...p, schuljahr: 2027 }, am(2027, 8, 2)), false, 'schon beantwortet');
  assert.equal(neuesSchuljahr({ klasse: 13, schuljahr: 2026 }, am(2027, 9, 1)), false, 'Klasse 13 ist die letzte');
  assert.equal(neuesSchuljahr({ klasse: 7 }, am(2027, 9, 1)), false, 'ohne Schuljahr keine Frage');
});

test('Angaben vollständig', () => {
  assert.equal(angabenVollstaendig({}), false);
  assert.equal(angabenVollstaendig({ klasse: 7, schulform: 'Gesamtschule' }), false);
  assert.equal(angabenVollstaendig({ klasse: 7, schulform: 'Gesamtschule', bundesland: 'Hessen' }), true);
});

test('nur Stoff der eigenen Klasse', () => {
  const m = (id: string, klasse: number) => ({ id, klasse }) as Modul;
  const alle = [m('a', 6), m('b', 7), m('c', 7)];
  assert.deepEqual(moduleFuerKlasse(alle, 7).map((x) => x.id), ['b', 'c']);
  assert.deepEqual(moduleFuerKlasse(alle, 4), []);
  assert.equal(moduleFuerKlasse(alle, null).length, 3);
});
