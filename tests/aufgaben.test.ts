// Jede Aufgabe in jedem Modul: Die richtige Lösung wird angenommen, eine falsche abgelehnt.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { istKommaSatzRichtig, zerlegeKommaSatz } from '../src/lib/komma.ts';
import { gleich, leseAntwort } from '../src/lib/mathe/bruch.ts';
import { erzeuge, ergebnisText, GENERATOR_ARTEN } from '../src/lib/mathe/generatoren.ts';
import { istLueckeRichtig, istOrdnungRichtig } from '../src/lib/pruefen.ts';
import { module } from './inhalte.ts';

test('es gibt Module', () => {
  assert.ok(module.length > 0);
});

for (const m of module) {
  test(`Modul ${m.id}: jede Aufgabe ist lösbar und streng genug`, () => {
    for (const a of m.aufgaben) {
      const id = `${m.id}/${a.id}`;
      assert.ok(
        m.regeln.some((r) => r.id === a.regel),
        `${id}: Regel ${a.regel} gibt es nicht`,
      );
      switch (a.typ) {
        case 'luecke':
          for (const l of a.loesungen) assert.ok(istLueckeRichtig(l, a.loesungen), `${id}: Lösung „${l}“ wird nicht angenommen`);
          for (const falsch of ['xyzzy', '0', '99999']) assert.ok(!istLueckeRichtig(falsch, a.loesungen), `${id}: „${falsch}“ wird angenommen`);
          break;
        case 'ordnen': {
          assert.ok(istOrdnungRichtig(a, a.teile), `${id}: richtige Reihenfolge abgelehnt`);
          const umgedreht = [...a.teile].reverse();
          if (umgedreht.join() !== a.teile.join() && !a.alternativen?.length)
            assert.ok(!istOrdnungRichtig(a, umgedreht), `${id}: umgedrehte Reihenfolge angenommen`);
          break;
        }
        case 'komma': {
          const w = zerlegeKommaSatz(a.satz);
          assert.ok(istKommaSatzRichtig(w, w.map((x) => x.nachher === 'muss')), `${id}: richtige Kommas abgelehnt`);
          if (w.some((x) => x.nachher === 'muss')) assert.ok(!istKommaSatzRichtig(w, w.map(() => false)), `${id}: ohne Kommas angenommen`);
          break;
        }
        case 'auswahl':
          assert.ok(a.richtig >= 0 && a.richtig < a.optionen.length, `${id}: „richtig“ zeigt auf keine Option`);
          assert.equal(new Set(a.optionen).size, a.optionen.length, `${id}: doppelte Antwortmöglichkeiten`);
          break;
        case 'zuordnen':
          assert.equal(new Set(a.paare.map((p) => p[0])).size, a.paare.length, `${id}: linke Seiten doppelt`);
          assert.equal(new Set(a.paare.map((p) => p[1])).size, a.paare.length, `${id}: rechte Seiten doppelt`);
          break;
      }
    }
  });
}

test('Mathe-Generatoren: Lösung ist immer lesbar und stimmt (alle Arten, Stufe 1–3)', () => {
  for (const art of GENERATOR_ARTEN)
    for (const stufe of [1, 2, 3] as const)
      for (let i = 0; i < 300; i++) {
        const g = erzeuge({ art }, stufe);
        const text = ergebnisText(g);
        const gelesen = leseAntwort(text);
        assert.ok(gelesen && gleich(gelesen.wert, g.ergebnis), `${art} Stufe ${stufe}: Lösung „${text}“ passt nicht`);
      }
});
