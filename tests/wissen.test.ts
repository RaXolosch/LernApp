import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { KATEGORIEN, NEUES_SPIEL, SPROSSEN, antworte, gewusst, halbiere, nachAntwort, pruefeWissen, schwereFuer, tagesFrage, vorbei, waehleFrage, type FragenStand, type WissensFrage } from '../src/lib/wissen.ts';

const lade = (d: string) => JSON.parse(readFileSync(new URL(`../src/wissen/${d}.json`, import.meta.url), 'utf8')) as WissensFrage[];
const TAG = 86_400_000;
const jetzt = new Date(2026, 11, 24, 15).getTime();

for (const d of ['grundschule', 'sekundarstufe']) {
  test(`${d}: gültig und in jeder Kategorie genug Fragen pro Schwierigkeit`, () => {
    const pool = lade(d);
    assert.deepEqual(pruefeWissen(pool, d), []);
    for (const kat of Object.keys(KATEGORIEN)) for (const s of [1, 2, 3]) assert.ok(pool.filter((f) => f.kat === kat && f.schwer === s).length >= 5, `${kat} ${s}`);
  });
  test(`${d}: Frage des Tages wiederholt sich erst, wenn alle dran waren`, () => {
    const pool = lade(d);
    const ids = pool.map((_, i) => tagesFrage(pool, new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10)).id);
    assert.equal(new Set(ids).size, pool.length);
  });
}

test('Fragen beider Stufen haben verschiedene ids', () => {
  const ids = [...lade('grundschule'), ...lade('sekundarstufe')].map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('Auswahl: Fehler von gestern zuerst, dann neue, heutige zuletzt', () => {
  const pool = lade('grundschule').filter((f) => f.schwer === 1).slice(0, 3).map((f, i) => ({ ...f, kat: (['natur', 'sport', 'kunst'] as const)[i] }));
  const [a, b, c] = pool;
  const stand = new Map<string, FragenStand>([
    [a.id, nachAntwort(undefined, false, jetzt - TAG)],
    [b.id, nachAntwort(undefined, false, jetzt)],
  ]);
  const zieh = (benutzt: string[], kat?: string) => waehleFrage(pool, stand, 1, new Set(benutzt), kat, jetzt, () => 0)?.id;
  assert.equal(zieh([]), a.id);
  assert.equal(zieh([a.id]), c.id);
  assert.equal(zieh([a.id, c.id]), b.id);
  assert.equal(zieh([a.id, b.id, c.id]), undefined);
  assert.equal(zieh([], 'natur'), c.id); // nicht zweimal dieselbe Kategorie
});

test('Leiter: 15 richtige gewinnen, 3 falsche beenden das Spiel', () => {
  assert.deepEqual([1, 5, 6, 10, 11, 15].map(schwereFuer), [1, 1, 2, 2, 3, 3]);
  let s = NEUES_SPIEL;
  for (let i = 0; i < SPROSSEN; i++) {
    assert.equal(vorbei(s), false);
    s = antworte(s, true);
  }
  assert.equal(vorbei(s), true);
  s = antworte(antworte(antworte(NEUES_SPIEL, false), true), false);
  assert.deepEqual([s.geschafft, s.leben, vorbei(s)], [1, 1, false]);
  assert.equal(vorbei(antworte(s, false)), true);
});

test('50:50 lässt die richtige Antwort stehen; gewusst zählt den letzten Versuch', () => {
  const pool = lade('grundschule');
  for (const z of [0, 0.5, 0.99]) {
    const weg = halbiere(pool[0], () => z);
    assert.equal(new Set(weg).size, 2);
    assert.ok(!weg.includes(0));
  }
  const einmal = nachAntwort(undefined, true, jetzt);
  assert.equal(gewusst(pool, new Map([[pool[0].id, einmal]])), 1);
  assert.equal(gewusst(pool, new Map([[pool[0].id, nachAntwort(einmal, false, jetzt)]])), 0);
});
