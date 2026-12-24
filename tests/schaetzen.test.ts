import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DUELL_SCHWER, amZug, finale, leseSchaetzung, pruefeSchaetzen, schaetzFragen, schaetzPunkte, zaehlbareSiege, type SchaetzFrage } from '../src/lib/schaetzen.ts';

const pool = JSON.parse(readFileSync(new URL('../src/wissen/schaetzen.json', import.meta.url), 'utf8')) as SchaetzFrage[];

test('Schätzfragen sind gültig, die Grundschule bekommt nur Stufe 1', () => {
  assert.deepEqual(pruefeSchaetzen(pool), []);
  const gs = schaetzFragen(pool, true, 99);
  assert.ok(gs.length >= 20 && gs.every((f) => f.stufe === 1));
  assert.equal(new Set(schaetzFragen(pool, false, 5).map((f) => f.id)).size, 5);
});

test('Zahlen lesen: Leerzeichen, Punkt, Komma', () => {
  assert.equal(leseSchaetzung(' 384 400 '), 384400);
  assert.equal(leseSchaetzung('384.400'), 384400);
  assert.equal(leseSchaetzung('1.000.000'), 1000000);
  assert.equal(leseSchaetzung('5,5'), 5.5);
  for (const x of ['', 'viel', '-3', '3m']) assert.equal(leseSchaetzung(x), null);
});

test('Punkte nach Nähe', () => {
  assert.equal(schaetzPunkte(330, 330), 100);
  assert.equal(schaetzPunkte(100, 102), 100);
  assert.equal(schaetzPunkte(1000, 1021), 98);
  assert.equal(schaetzPunkte(100, 150), 50);
  assert.equal(schaetzPunkte(100, 50), 50);
  assert.equal(schaetzPunkte(100, 500), 0);
});

test('Duell: jeder ist gleich oft dran, in jeder Runde fängt der andere an', () => {
  const zuege = Array.from({ length: DUELL_SCHWER.length * 2 }, (_, i) => amZug(i));
  assert.deepEqual(zuege, [0, 1, 1, 0, 0, 1, 1, 0, 0, 1]);
});

test('Finale: wer näher dran ist, bei Gleichstand beide', () => {
  assert.deepEqual(finale(100, 90, 120), [2, 0]);
  assert.deepEqual(finale(100, 500, 120), [0, 2]);
  assert.deepEqual(finale(100, 90, 110), [2, 2]);
});

test('Für das Abzeichen zählen höchstens zwei Siege pro Tag', () => {
  const t = (tag: number, h: number) => new Date(2026, 11, tag, h).getTime();
  const d = [t(24, 9), t(24, 10), t(24, 11), t(25, 9)].map((start) => ({ start, gewonnen: true }));
  assert.equal(zaehlbareSiege([...d, { start: t(26, 9), gewonnen: false }]), 3);
});
