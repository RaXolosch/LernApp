// Deutschland-Check: alle Fragen da, jeder Bereich kommt im Check vor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { pruefeModul } from '../src/lib/validate.ts';

const roh = JSON.parse(readFileSync(new URL('../src/content/sachunterricht/deutschland-4.json', import.meta.url), 'utf8'));

test('Deutschland-Check: 79 Fragen in 6 Bereichen, das Feld „check“ bleibt erhalten', () => {
  const { modul, fehler } = pruefeModul(roh, 'deutschland-4.json');
  assert.deepEqual(fehler, []);
  assert.equal(modul!.check, 20);
  assert.equal(modul!.aufgaben.length, 79);
  for (const r of modul!.regeln) assert.ok(modul!.aufgaben.filter((a) => a.regel === r.id).length >= 7, r.titel);
  assert.equal(new Set(modul!.aufgaben.map((a) => (a.typ === 'auswahl' ? a.frage : ''))).size, 79 - 1, 'nur die Hauptstadt-Frage zu Hessen gibt es in zwei Bereichen');
});

test('„check“ muss eine sinnvolle Zahl sein', () => {
  assert.match(pruefeModul({ ...roh, check: 'viele' }, 'x').fehler.join(), /check/);
});
