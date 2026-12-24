// Kurse: Reihenfolge der Lektionen, Sperre für Neues, Stempel, und die echten Kapitel-Dateien.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { sichtbar } from '../src/lib/ausgeblendet.ts';
import { gelerntAm, gelernteAufgaben, kapitelGeschafft, kapitelModule, lektionen, lektionOffen, lektionsFragen, merkeGelernt, naechsteLektion, setzeGelernt, stempelZeit, vergissGelernt, type Kurs } from '../src/lib/lektionen.ts';
import { vorschlaege } from '../src/lib/tagesziel.ts';
import type { Modul } from '../src/lib/types.ts';
import { pruefeModul } from '../src/lib/validate.ts';

const json = (pfad: string) => JSON.parse(readFileSync(new URL(pfad, import.meta.url), 'utf8'));
const kurs = json('../src/kurse/usa.json') as Kurs;
const module = readdirSync(new URL('../src/content/usa/', import.meta.url)).map((d) => {
  const { modul, fehler } = pruefeModul(json(`../src/content/usa/${d}`), d);
  assert.deepEqual(fehler, []);
  return modul as Modul;
});
const k4 = module.find((m) => m.id === 'usa-willkommen-4')!;
const alle = (m: Modul, zeit = 1) => lektionen(m).forEach((r, i) => merkeGelernt({ modulId: m.id, regelId: r.id, zeit: zeit + i }));

beforeEach(() => setzeGelernt([]));

test('Neues bleibt gesperrt, bis die Lektion geschafft ist', () => {
  assert.equal(sichtbar(k4).length, 0);
  merkeGelernt({ modulId: k4.id, regelId: 'land', zeit: 5 });
  assert.ok(sichtbar(k4).length > 0);
  assert.ok(gelernteAufgaben(k4).every((a) => a.regel === 'land'));
  assert.equal(gelerntAm(k4.id, 'land'), 5);
});

test('normale Module sind nie gesperrt', () => {
  const normal = { ...k4, kapitel: undefined };
  assert.equal(sichtbar(normal).length, k4.aufgaben.length);
});

test('Lektionen öffnen sich der Reihe nach, am Ende gibt es den Stempel', () => {
  const [a, b, c] = lektionen(k4);
  assert.ok(lektionOffen(k4, a.id));
  assert.ok(!lektionOffen(k4, b.id));
  merkeGelernt({ modulId: k4.id, regelId: a.id, zeit: 1 });
  assert.ok(lektionOffen(k4, b.id));
  assert.ok(!lektionOffen(k4, c.id));
  assert.ok(!lektionOffen(k4, 'gibt-es-nicht'));
  assert.equal(stempelZeit(k4), undefined);
  alle(k4, 100);
  assert.ok(kapitelGeschafft(k4));
  assert.equal(stempelZeit(k4), 100 + lektionen(k4).length - 1);
  vergissGelernt(k4.id);
  assert.ok(!kapitelGeschafft(k4));
});

test('nächste Lektion: erste offene, danach nichts mehr', () => {
  const nur4 = module.filter((m) => m.klasse === 4);
  assert.equal(naechsteLektion(kurs, nur4)?.regel.id, lektionen(kapitelModule(kurs, nur4)[0])[0].id);
  kapitelModule(kurs, nur4).forEach((m) => alle(m));
  assert.equal(naechsteLektion(kurs, nur4), undefined);
});

test('Vorschlag nach dem Tagesziel führt in die Lektion', () => {
  const [v] = vorschlaege({ lektion: { modulId: 'm', regelId: 'r', titel: 'Die Flagge', kurs: 'Entdecke die USA', fach: 'USA' } });
  assert.deepEqual(v.ziel, { name: 'lektion', modulId: 'm', regelId: 'r' });
});

test('Kapitel-Dateien: jede Karte wird gleich danach abgefragt, jede Frage zeigt auf ihre Karte', () => {
  const kapitel = kapitelModule(kurs, module);
  assert.ok(kapitel.length >= 2);
  for (const m of kapitel) {
    assert.ok(kurs.kapitel.some((k) => k.nr === m.kapitel && k.titel === m.titel), m.id);
    for (const r of lektionen(m)) {
      const fragen = lektionsFragen(m, r.id);
      assert.equal(fragen.length, 5, `${m.id}/${r.id}`);
      assert.deepEqual([...new Set(fragen.map((f) => f.karte))].sort(), r.karten!.map((_, i) => i), `${m.id}/${r.id}: Karte ohne Frage`);
    }
    for (const a of m.aufgaben) assert.notEqual(a.karte, undefined, a.id);
  }
});
