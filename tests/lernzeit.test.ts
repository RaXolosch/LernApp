// Lernzeit: nur aktive Zeit zählt, Auswertung pro Tag/Woche/Modul.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anhalten, dauerText, eingabe, LEERLAUF_MS, neueUhr, uhrText, weiter, wochenTage, zeitFuerModule, zusammenfassen } from '../src/lib/lernzeit.ts';

test('Pausen über 60 Sekunden zählen nur bis zur Grenze', () => {
  const u = neueUhr(0);
  assert.equal(eingabe(u, 20_000), 20_000);
  assert.equal(eingabe(u, 20_000 + 10 * 60_000), LEERLAUF_MS);
});

test('im Hintergrund steht die Uhr', () => {
  const u = neueUhr(0);
  assert.equal(anhalten(u, 5_000), 5_000);
  assert.equal(eingabe(u, 999_999), 0);
  weiter(u, 1_000_000);
  assert.equal(eingabe(u, 1_003_000), 3_000);
});

test('Woche geht von Montag bis Sonntag', () => {
  const tage = wochenTage(new Date(2026, 11, 17, 10).getTime());
  assert.equal(tage.length, 7);
  assert.equal(tage[0], '2026-12-14');
  assert.equal(tage[6], '2026-12-20');
});

test('Zusammenfassung heute / Woche / gesamt', () => {
  const jetzt = new Date(2026, 11, 15, 18).getTime();
  const e = [
    { modulId: 'a', datum: '2026-12-14', aktivMs: 25 * 60_000, aufgaben: 30, richtig: 30 },
    { modulId: 'b', datum: '2026-12-15', aktivMs: 15 * 60_000, aufgaben: 25, richtig: 20 },
    { modulId: 'a', datum: '2026-12-13', aktivMs: 10 * 60_000, aufgaben: 12, richtig: 12 },
  ];
  const z = zusammenfassen(e, jetzt);
  assert.equal(z.heute, 15 * 60_000);
  assert.equal(z.woche, 40 * 60_000);
  assert.equal(z.gesamt, 50 * 60_000);
  assert.equal(zeitFuerModule(e, ['a'], '2026-12-14'), 25 * 60_000);
});

test('Texte', () => {
  assert.equal(uhrText(754_000), '12:34');
  assert.equal(uhrText(3_753_000), '1:02:33');
  assert.equal(dauerText(80 * 60_000), '1 Std. 20 Min.');
  assert.equal(dauerText(20_000), 'unter 1 Min.');
  assert.equal(dauerText(0), '0 Min.');
});
