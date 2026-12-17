// Lernkartei: Verteilung der Karten auf die 5 Fächer (Modulseite).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { karteiVerteilung, lernstand } from '../src/lib/lernkartei.ts';

test('Karten pro Fach: Fach 0 (nie beantwortet) zählt nicht', () => {
  assert.deepEqual(karteiVerteilung([0, 1, 1, 2, 5, 5, 3, 0]), [2, 1, 1, 0, 2]);
  assert.deepEqual(karteiVerteilung([]), [0, 0, 0, 0, 0]);
});

test('Lernstand pro Regel: nichts geübt = null, alles in Fach 5 = 100 %', () => {
  assert.equal(lernstand([0, 0]), null);
  assert.equal(lernstand([5, 5]), 1);
  assert.equal(lernstand([1, 3]), 0.25);
});
