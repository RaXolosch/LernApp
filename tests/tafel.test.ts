// Subtrahieren in der Stellenwerttafel: Spalten, passende Zahlen, Fehlersuche.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { erzeuge } from '../src/lib/mathe/generatoren.ts';
import { anzahlUebertraege, findeFehler, spalten, spaltenFrage, tafelZahlen } from '../src/lib/mathe/tafel.ts';

test('Spalten ergeben das richtige Ergebnis', () => {
  for (let i = 0; i < 3000; i++) {
    const a = 1 + Math.floor(Math.random() * 999999);
    const b = Math.floor(Math.random() * (a + 1));
    const l = spalten(a, b);
    assert.equal(l.reduce((s, x) => s + x.ziffer * 10 ** x.stelle, 0), a - b, `${a} − ${b}`);
    assert.equal(l.at(-1)!.weiter, 0);
  }
});

test('Zahlen passen zur Art und zur Stufe', () => {
  for (const stufe of [1, 2, 3] as const)
    for (let i = 0; i < 300; i++) {
      assert.equal(anzahlUebertraege(...tafelZahlen('tafel-ein-uebertrag', stufe, Math.random)), 1);
      assert.ok(anzahlUebertraege(...tafelZahlen('tafel-uebertraege', stufe, Math.random)) >= 2);
      const [a] = tafelZahlen('tafel-nullen', stufe, Math.random);
      assert.equal(Math.floor(a / 10) % 10, 0, `${a} hat keine Null bei den Zehnern`);
      if (stufe === 1) assert.ok(a < 1000);
    }
  assert.deepEqual(tafelZahlen('tafel-nullen', 1, () => 0), [503, 247]); // hängt nie fest
});

test('Typische Fehler werden erkannt', () => {
  assert.equal(findeFehler(827, 594, 233), null);
  assert.deepEqual([findeFehler(827, 594, 333)?.art, findeFehler(827, 594, 333)?.stelle], ['vergessen', 2]);
  assert.deepEqual([findeFehler(515, 208, 207)?.art, findeFehler(515, 208, 207)?.stelle], ['falsche-stelle', 2]);
  assert.equal(findeFehler(62, 37, 35)?.art, 'vergessen');
  assert.equal(findeFehler(732, 458, 326)?.art, 'vertauscht');
  assert.match(findeFehler(827, 594, 333)!.text, /Hundertern.*Übertrag vergessen.*5 \+ 1 = 6/);
});

test('Frage zur Spalte nennt den Übertrag', () => {
  const [e, z, h] = spalten(827, 594);
  assert.equal(spaltenFrage(e), 'Von 4 bis 7 – wie viel fehlt?');
  assert.equal(spaltenFrage(z), 'Von 9 bis 2 geht nicht. Rechne bis 12 – wie viel fehlt?');
  assert.equal(spaltenFrage(h), 'Erst 5 + 1 = 6. Von 6 bis 8 – wie viel fehlt?');
});

test('Nur Stufe 1 führt Schritt für Schritt', () => {
  assert.equal(erzeuge({ art: 'tafel-uebertraege' }, 1).tafel?.schritte, true);
  assert.equal(erzeuge({ art: 'tafel-uebertraege' }, 2).tafel?.schritte, false);
});
