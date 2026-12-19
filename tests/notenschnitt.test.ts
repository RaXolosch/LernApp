import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gesamtSchnitt, notenProFach, schnitt, schnittText } from '../src/lib/notenschnitt.ts';
import type { Klassenarbeit } from '../src/lib/types.ts';

const a = (id: string, fach: string, datum: string, note?: number) => ({ id, fach, titel: id, datum, module: [], themen: [], note }) as Klassenarbeit;

test('schnitt und schnittText', () => {
  assert.equal(schnitt([]), undefined);
  assert.equal(schnitt([2, 3]), 2.5);
  assert.equal(schnittText(2.25), '2,3');
  assert.equal(schnittText(undefined), '–');
});

test('notenProFach: nur geschriebene, nach Fach und Datum, offene ohne Note zählen nicht', () => {
  const liste = notenProFach(
    [a('m2', 'Mathe', '2026-12-10', 3), a('d1', 'Deutsch', '2026-11-01', 2), a('m1', 'Mathe', '2026-11-05', 2), a('e1', 'Englisch', '2026-12-16'), a('z', 'Deutsch', '2026-12-21')],
    '2026-12-19',
  );
  assert.deepEqual(liste.map((f) => f.fach), ['Deutsch', 'Englisch', 'Mathe']);
  assert.deepEqual(liste[2].arbeiten.map((x) => x.id), ['m1', 'm2']);
  assert.equal(liste[2].schnitt, 2.5);
  assert.equal(liste[1].schnitt, undefined);
  assert.equal(liste[0].arbeiten.length, 1);
});

test('gesamtSchnitt rechnet über alle Noten', () => {
  const liste = notenProFach([a('1', 'A', '2026-01-01', 1), a('2', 'B', '2026-01-01', 3), a('3', 'B', '2026-01-02', 3)], '2026-12-19');
  assert.deepEqual(gesamtSchnitt(liste), { schnitt: 7 / 3, anzahl: 3 });
});
