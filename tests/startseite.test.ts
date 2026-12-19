// Startseite: Begrüßung nach Uhrzeit, Namensgröße, „+N“-Listen, Kalenderwoche.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begrenze, begruessung, kalenderwoche, nameGroesse } from '../src/lib/startseite.ts';

test('Begrüßung passt zur Uhrzeit', () => {
  assert.equal(begruessung(0), 'Noch wach?');
  assert.equal(begruessung(4), 'Noch wach?');
  assert.equal(begruessung(5), 'Guten Morgen');
  assert.equal(begruessung(10), 'Guten Morgen');
  assert.equal(begruessung(11), 'Hallo');
  assert.equal(begruessung(16), 'Hallo');
  assert.equal(begruessung(17), 'Guten Abend');
  assert.equal(begruessung(21), 'Guten Abend');
  assert.equal(begruessung(22), 'Noch wach?');
});

test('Lange Namen werden kleiner', () => {
  assert.equal(nameGroesse('Blitz'), '');
  assert.equal(nameGroesse('Neunzehn9'), '');
  assert.equal(nameGroesse('Zehnzeich1'), 'mittel');
  assert.equal(nameGroesse('Dreizehn-Zei1'), 'mittel');
  assert.equal(nameGroesse('Vierzehn-Zeich'), 'klein');
});

test('Listen werden mit +N gekürzt', () => {
  assert.deepEqual(begrenze([1, 2, 3], 3), { sichtbar: [1, 2, 3], mehr: 0 });
  assert.deepEqual(begrenze([1, 2, 3, 4, 5], 3), { sichtbar: [1, 2, 3], mehr: 2 });
});

test('Kalenderwoche nach ISO', () => {
  assert.equal(kalenderwoche(new Date(2026, 11, 17).getTime()), 51);
  assert.equal(kalenderwoche(new Date(2026, 0, 1).getTime()), 1);
  assert.equal(kalenderwoche(new Date(2027, 0, 1).getTime()), 53);
  assert.equal(kalenderwoche(new Date(2025, 11, 29).getTime()), 1);
});
