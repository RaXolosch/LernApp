// Stundenplan: Fächer abhaken, nächster Schultag, Übungsvorschlag.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faecherImPlan, fachUmschalten, naechsterSchultag, vorschlagFuerFach } from '../src/lib/stundenplan.ts';

// Dezember 2026: Mo 14., Fr 18., Sa 19., So 20.
const zeit = (tag: number) => new Date(2026, 11, tag, 15, 0).getTime();

test('Fach an- und abhaken, "Mathematik" und "Mathe" sind dasselbe', () => {
  let p = fachUmschalten(undefined, 0, 'Mathe');
  p = fachUmschalten(p, 0, 'Deutsch');
  assert.deepEqual(p[0], ['Mathe', 'Deutsch']);
  p = fachUmschalten(p, 0, 'Mathematik');
  assert.deepEqual(p[0], ['Deutsch']);
  p = fachUmschalten(p, 2, 'Deutsch');
  assert.deepEqual(faecherImPlan(p), ['Deutsch']);
});

test('Nächster Schultag: morgen, übers Wochenende, leere Tage übersprungen', () => {
  const plan = [['Mathe'], ['Deutsch'], [], ['Englisch'], ['Sport']];
  assert.deepEqual(naechsterSchultag(plan, zeit(14)), { tag: 1, datum: '2026-12-15', wann: 'Morgen', faecher: ['Deutsch'] });
  assert.equal(naechsterSchultag(plan, zeit(15))?.wann, 'Am Donnerstag');
  assert.equal(naechsterSchultag(plan, zeit(18))?.wann, 'Am Montag');
  assert.equal(naechsterSchultag(plan, zeit(20))?.wann, 'Morgen');
  assert.equal(naechsterSchultag([[], [], [], [], []], zeit(14)), null);
  assert.equal(naechsterSchultag(undefined, zeit(14)), null);
});

test('Vorschlag: fällige Wiederholung vor schwachem Thema vor neuem Thema', () => {
  const module = [
    { id: 'a', fach: 'Deutsch' },
    { id: 'b', fach: 'Deutsch' },
    { id: 'c', fach: 'Deutsch' },
    { id: 'm', fach: 'Mathe' },
  ];
  const st = { a: { lernstand: 0.95, faellig: 0 }, b: { lernstand: 0.4, faellig: 0 }, c: { lernstand: null, faellig: 0 } };
  assert.equal(vorschlagFuerFach('Deutsch', module, st)?.id, 'b');
  assert.equal(vorschlagFuerFach('Deutsch', module, { ...st, a: { lernstand: 0.95, faellig: 3 } })?.id, 'a');
  assert.equal(vorschlagFuerFach('Deutsch', module, { ...st, b: { lernstand: 0.92, faellig: 0 } })?.id, 'c');
  assert.equal(vorschlagFuerFach('Mathematik', module, {})?.id, 'm');
  assert.equal(vorschlagFuerFach('Sport', module, st), undefined);
});
