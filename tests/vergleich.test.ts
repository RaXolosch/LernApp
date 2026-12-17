// Toleranter Vergleich bei Zahlen im Lückentext.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { istLueckeRichtig } from '../src/lib/pruefen.ts';

const richtig: [string, string][] = [
  ['0.5', '0,5'],
  ['1/2', '0,5'],
  ['1 1/2', '1,5'],
  ['3,5€', '3,50 €'],
  ['3,5', '3,50 €'],
  ['3,50 Euro', '3,50 €'],
  ['1200', '1.200 €'],
  ['0.125', '0,125'],
  ['12.500,5', '12500,50'],
  ['1.000.000', '1000000'],
  ['12,5%', '12,5 %'],
  ['−5', '-5'],
  ['wir hatten gegessen', 'hatten gegessen'],
  ['Haus', 'haus'],
];
const falsch: [string, string][] = [
  ['3,5 %', '3,50 €'],
  ['3,6', '3,50 €'],
  ['1,2', '1.200 €'],
  ['56', '55 €'],
  ['', '3'],
  ['haus', '3'],
];

test('gleiche Werte werden angenommen', () => {
  for (const [e, l] of richtig) assert.ok(istLueckeRichtig(e, [l]), `„${e}“ sollte zu „${l}“ passen`);
});
test('andere Werte oder falsche Einheit werden abgelehnt', () => {
  for (const [e, l] of falsch) assert.ok(!istLueckeRichtig(e, [l]), `„${e}“ sollte nicht zu „${l}“ passen`);
});
