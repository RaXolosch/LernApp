// Kopfrechnen und schriftliches Rechnen (Grundschule Klasse 4): Aufgaben müssen stimmen und zur Stufe passen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leseAntwort } from '../src/lib/mathe/bruch.ts';
import { erzeuge, ergebnisText, type GeneratorArt } from '../src/lib/mathe/generatoren.ts';

const ARTEN: GeneratorArt[] = ['kopf-plusminus', 'schriftlich-addieren', 'schriftlich-subtrahieren', 'platzhalter', 'dividieren-nullen', 'schriftlich-multiplizieren', 'schriftlich-dividieren'];

/** Rechnet einen Ausdruck wie „529 000 + 8 000“ aus (nur ganze Zahlen, + − · :). */
function rechne(text: string): number {
  const t = text.replace(/\u202F/g, '').replace(/−/g, '-').replace(/·/g, '*').replace(/:/g, '/');
  assert.match(t, /^[\d+\-*/ ]+$/, `unerwartete Zeichen in „${text}“`);
  return Function(`return (${t})`)() as number;
}

test('Grundschul-Rechnen: Aufgabe und Lösung passen zusammen', () => {
  for (const art of ARTEN)
    for (const stufe of [1, 2, 3] as const)
      for (let i = 0; i < 400; i++) {
        const g = erzeuge({ art }, stufe);
        const frage = String(g.frage[0]);
        const x = g.ergebnis.z;
        assert.equal(g.ergebnis.n, 1, `${art}: Ergebnis ist keine ganze Zahl`);
        assert.ok(x > 0, `${art} Stufe ${stufe}: „${frage}“ ergibt ${x}`);
        if (art === 'platzhalter') {
          const [links, rechts] = frage.replace('□', String(x)).split('=');
          assert.equal(rechne(links), rechne(rechts), `${frage} mit ${x}`);
        } else {
          assert.equal(rechne(frage.replace(/=\s*$/, '')), x, frage);
        }
        assert.ok(g.rechenweg.length > 0);
        const gelesen = leseAntwort(ergebnisText(g));
        assert.equal(gelesen?.wert.z, x, `Lösungstext „${ergebnisText(g)}“`);
      }
});

test('Grundschul-Rechnen: Zahlengröße passt zur Stufe', () => {
  for (let i = 0; i < 200; i++) {
    assert.ok(erzeuge({ art: 'schriftlich-addieren' }, 1).ergebnis.z < 20000);
    assert.ok(erzeuge({ art: 'schriftlich-addieren' }, 3).frage[0].toString().split('+').length === 3);
    assert.ok(erzeuge({ art: 'kopf-plusminus' }, 1).ergebnis.z < 11000);
    const d = String(erzeuge({ art: 'dividieren-nullen' }, 1).frage[0]);
    assert.match(d, /: \d =$/, `Stufe 1 teilt durch eine einstellige Zahl: ${d}`);
  }
});

test('Kopfrechnen Stufe 3 geht über den Tausender', () => {
  for (let i = 0; i < 200; i++) {
    const g = erzeuge({ art: 'kopf-plusminus' }, 3);
    const [a] = String(g.frage[0]).replace(/\u202F/g, '').split(/ [+−] /).map(Number);
    assert.notEqual(Math.floor(a / 10000), Math.floor(g.ergebnis.z / 10000), String(g.frage[0]));
  }
});

test('Große Zahlen mit Leerzeichen werden verstanden', () => {
  assert.equal(leseAntwort('537 000')?.wert.z, 537000);
  assert.equal(leseAntwort('1 250 000')?.wert.z, 1250000);
  assert.equal(leseAntwort('1.250.000')?.wert.z, 1250000);
  assert.equal(leseAntwort('2,5')?.wert.n, 2); // Komma bleibt Dezimal
  assert.equal(leseAntwort('1 1/2')?.wert.z, 3); // gemischte Zahl bleibt
});

test('Runden: richtig gerundet, nie mehr als eine halbe Stelle daneben', () => {
  for (const stufe of [1, 2, 3] as const)
    for (let i = 0; i < 400; i++) {
      const g = erzeuge({ art: 'runden' }, stufe);
      const x = Number(String(g.frage[0]).replace(/\u202F/g, '').replace(' ≈', ''));
      const stelle = ['Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender'].findIndex((n) => g.anweisung.includes(`auf ${n}.`)) + 1;
      assert.ok(stelle > 0, g.anweisung);
      const e = 10 ** stelle;
      assert.equal(g.ergebnis.z % e, 0);
      assert.ok(Math.abs(g.ergebnis.z - x) * 2 <= e, `${x} → ${g.ergebnis.z}`);
      if ((x % e) * 2 === e) assert.ok(g.ergebnis.z > x, 'genau die Hälfte wird aufgerundet');
      assert.equal(leseAntwort(ergebnisText(g))?.wert.z, g.ergebnis.z);
    }
});

test('Stellenwerte: Ziffern ergeben die Zahl', () => {
  const wert: Record<string, number> = { E: 1, Z: 10, H: 100, T: 1000, ZT: 10000, HT: 100000 };
  for (const stufe of [1, 2, 3] as const)
    for (let i = 0; i < 300; i++) {
      const g = erzeuge({ art: 'stellenwerte' }, stufe);
      const summe = String(g.frage[0]).split(/\s{2}/).reduce((s, teil) => {
        const [d, k] = teil.split(' ');
        return s + Number(d) * wert[k];
      }, 0);
      assert.equal(summe, g.ergebnis.z, String(g.frage[0]));
    }
});

test('Längen umrechnen stimmt', () => {
  const F: Record<string, number> = { km: 1000000, m: 1000, dm: 100, cm: 10, mm: 1 };
  const mm = (text: string) => {
    let s = 0;
    for (const [, z, e] of text.matchAll(/([\d\u202F,]+) (km|dm|cm|mm|m)\b/g)) s += Number(z.replace(/\u202F/g, '').replace(',', '.')) * F[e];
    return s;
  };
  for (const stufe of [1, 2, 3] as const)
    for (let i = 0; i < 300; i++) {
      const g = erzeuge({ art: 'laengen' }, stufe);
      const [links, rechts] = String(g.frage[0]).split(' = ');
      const einheit = rechts.replace('___ ', '');
      const x = g.ergebnis.z / g.ergebnis.n;
      assert.ok(Math.abs(mm(links) - x * F[einheit]) < 1e-6, `${g.frage[0]} → ${x}`);
      assert.equal(leseAntwort(ergebnisText(g))?.wert.z, g.ergebnis.z);
    }
});

test('Umfang und Fläche stimmen', () => {
  for (const stufe of [1, 2, 3] as const)
    for (let i = 0; i < 300; i++) {
      const g = erzeuge({ art: 'umfang-flaeche' }, stufe);
      const f = String(g.frage[0]);
      const zahlen = [...f.matchAll(/(\d+) cm/g)].map((m) => Number(m[1]));
      const x = g.ergebnis.z;
      if (stufe === 3) assert.equal(2 * (zahlen[1] + x), zahlen[0], f);
      else {
        const [l, b] = f.includes('Quadrat') ? [zahlen[0], zahlen[0]] : zahlen;
        assert.equal(x, stufe === 1 ? 2 * (l + b) : l * b, f);
      }
      assert.ok(x > 0);
    }
});
