import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { wochenplanAktiv, leseSeiten, moduleAusTreffern, themenFuerSeiten, unbekannteKuerzel, type Buch } from '../src/lib/buecher.ts';
import { module } from './inhalte.ts';

const buecher: Buch[] = JSON.parse(readFileSync(new URL('../src/buecher/grundschule-4.json', import.meta.url), 'utf8'));

test('Seitenangaben aus dem Wochenplan lesen', () => {
  assert.deepEqual(leseSeiten('MB S. 52–55, AH S. 30-32'), [
    { kuerzel: 'MB', von: 52, bis: 55 },
    { kuerzel: 'AH', von: 30, bis: 32 },
  ]);
  assert.deepEqual(leseSeiten('F&F S. 52/53 und 55'), [
    { kuerzel: 'F&F', von: 52, bis: 53 },
    { kuerzel: 'F&F', von: 55, bis: 55 },
  ]);
  assert.deepEqual(leseSeiten('ff 24'), [{ kuerzel: 'F&F', von: 24, bis: 24 }]);
  assert.deepEqual(leseSeiten('mb seite 112-13'), [{ kuerzel: 'MB', von: 112, bis: 113 }]);
  assert.deepEqual(leseSeiten('56'), [], 'ohne Kürzel keine Zuordnung');
});

test('Seiten werden den richtigen Themen zugeordnet', () => {
  const t = themenFuerSeiten(buecher, leseSeiten('MB S. 52-54'));
  assert.deepEqual(
    t.map((x) => x.thema.titel),
    ['Sachrechnen – Tipps zum Lösen (Tabelle, Skizze)', 'Sachrechnen – Aufgabenvariationen'],
  );
  assert.deepEqual(moduleAusTreffern(t), ['mathe-sachaufgaben-4']);
  const ah = themenFuerSeiten(buecher, leseSeiten('AH 33'));
  assert.equal(ah[0].thema.titel, 'Schriftlich multiplizieren');
  const ff = themenFuerSeiten(buecher, leseSeiten('F&F 43'));
  assert.equal(ff[0].thema.titel, 'Wörter mit ss, s und ß unterscheiden');
  assert.deepEqual(unbekannteKuerzel(buecher, leseSeiten('MB 4, XY 5')), ['XY']);
});

test('Bücher verweisen nur auf vorhandene Module und haben gültige Seiten', () => {
  const ids = new Set(module.map((m) => m.id));
  for (const b of buecher)
    for (const t of b.themen) {
      for (const id of t.module) assert.ok(ids.has(id), `${b.id}: Modul ${id} fehlt`);
      for (const [k, [von, bis]] of Object.entries(t.seiten)) {
        assert.ok(k in b.kuerzel, `${b.id}: Kürzel ${k}`);
        assert.ok(von > 0 && bis >= von, `${b.id} ${t.titel}: Seiten ${von}-${bis}`);
      }
    }
});

test('Wochenplan gilt eine Woche', () => {
  assert.equal(wochenplanAktiv('2026-12-20', '2026-12-20'), true);
  assert.equal(wochenplanAktiv('2026-12-20', '2026-12-26'), true);
  assert.equal(wochenplanAktiv('2026-12-20', '2026-12-27'), false);
  assert.equal(wochenplanAktiv('2026-12-20', '2026-12-19'), false);
  assert.equal(wochenplanAktiv(undefined, '2026-12-20'), false);
});
