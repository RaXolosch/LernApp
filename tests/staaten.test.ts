import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { STAATEN, staat, suchRunde } from '../src/lib/staaten.ts';

test('50 Staaten, jeder auf seinem eigenen Feld', () => {
  assert.equal(STAATEN.length, 50);
  assert.equal(new Set(STAATEN.map((s) => s.id)).size, 50);
  assert.equal(new Set(STAATEN.map((s) => `${s.spalte}/${s.zeile}`)).size, 50);
});

test('Nachbarn sind gegenseitig', () => {
  for (const s of STAATEN) for (const n of s.nachbarn) assert.ok(staat(n)?.nachbarn.includes(s.id), `${s.id}–${n}`);
});

test('Hauptstädte wie im Modul „Alle 50 Staaten“', () => {
  const m = JSON.parse(readFileSync(new URL('../src/content/usa/staaten-7.json', import.meta.url), 'utf8'));
  let n = 0;
  for (const a of m.aufgaben) {
    const name = /^Wie heißt die Hauptstadt von (.+)\?$/.exec(a.frage ?? '')?.[1];
    const s = STAATEN.find((x) => x.name === name);
    if (!s || a.typ !== 'auswahl') continue;
    assert.equal(a.optionen[a.richtig], s.hauptstadt);
    n++;
  }
  assert.ok(n >= 45, `nur ${n} verglichen`);
});

test('Suchrunde: verschiedene Staaten aus der Region', () => {
  const r = suchRunde('southwest');
  assert.equal(r.length, 4);
  assert.ok(r.every((s) => s.region === 'southwest'));
  assert.equal(new Set(suchRunde(null).map((s) => s.id)).size, 10);
});
