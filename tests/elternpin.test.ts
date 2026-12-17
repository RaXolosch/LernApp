// Eltern-PIN: Format, zu einfache PINs, Prüfen, Sperre, Ersatz-Code.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  MAX_FEHLVERSUCHE,
  SPERRE_MS,
  neuerErsatzCode,
  pinAendern,
  pinGueltig,
  pinZuEinfach,
  pruefeErsatz,
  pruefePin,
  schutzAnlegen,
} from '../src/lib/elternpin.ts';

test('PIN: genau 4 Ziffern', () => {
  assert.equal(pinGueltig('4711'), true);
  assert.equal(pinGueltig('471'), false);
  assert.equal(pinGueltig('47a1'), false);
  assert.equal(pinGueltig('47111'), false);
});

test('PIN: zu einfache werden erkannt', () => {
  for (const p of ['0000', '1111', '1234', '6789', '9876', '3210']) assert.equal(pinZuEinfach(p), true, p);
  for (const p of ['4711', '1357', '2580', '1123']) assert.equal(pinZuEinfach(p), false, p);
});

test('PIN wird nur als Hash gespeichert und richtig geprüft', async () => {
  const s = await schutzAnlegen('4711', 'ABCD-EFGH');
  assert.ok(!JSON.stringify(s).includes('4711'));
  assert.equal((await pruefePin(s, '4711', 0)).ok, true);
  assert.equal((await pruefePin(s, '4712', 0)).ok, false);
});

test('Nach 5 Fehlversuchen kurz gesperrt – auch die richtige PIN geht dann nicht', async () => {
  let s = await schutzAnlegen('4711', 'ABCD-EFGH');
  for (let i = 0; i < MAX_FEHLVERSUCHE; i++) s = (await pruefePin(s, '0000', 1000)).schutz;
  assert.equal(s.gesperrtBis, 1000 + SPERRE_MS);
  assert.equal((await pruefePin(s, '4711', 2000)).ok, false);
  assert.equal((await pruefePin(s, '4711', 1000 + SPERRE_MS)).ok, true);
});

test('Ersatz-Code: Schreibweise egal, PIN ändern behält ihn', async () => {
  const code = neuerErsatzCode();
  assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const s = await schutzAnlegen('4711', code);
  assert.equal((await pruefeErsatz(s, code.toLowerCase().replace('-', ' '), 0)).ok, true);
  assert.equal((await pruefeErsatz(s, 'XXXX-XXXX', 0)).ok, false);
  const neu = await pinAendern(s, '2580');
  assert.equal((await pruefePin(neu, '2580', 0)).ok, true);
  assert.equal((await pruefePin(neu, '4711', 0)).ok, false);
  assert.equal((await pruefeErsatz(neu, code, 0)).ok, true);
});
