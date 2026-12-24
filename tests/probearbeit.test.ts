// Probearbeiten: alle Themen dabei, nichts doppelt, Abwechslung, Schwächen öfter.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gruppenAusModul, noteFuer, schwaecheJeGruppe, vorratReicht, waehleProbe, type ProbeGruppe } from '../src/lib/probearbeit.ts';
import { setzeGelernt } from '../src/lib/lektionen.ts';
import type { Modul } from '../src/lib/types.ts';
import { module } from './inhalte.ts';

const modul = { id: 'm', regeln: [], aufgaben: [] } as unknown as Modul;
const gruppen: ProbeGruppe[] = ['A', 'B', 'C', 'D', 'E'].map((t) => ({
  titel: t,
  aufgaben: Array.from({ length: 12 }, (_, i) => ({ modul, aufgabe: { id: t + i, typ: 'auswahl', regel: t } as never })),
}));
const schluessel = (x: { modul: Modul; aufgabe: { id: string } }) => `${x.modul.id}/${x.aufgabe.id}`;

test('15 Aufgaben, jedes Thema dabei, keine doppelt', () => {
  for (let i = 0; i < 200; i++) {
    const p = waehleProbe(gruppen);
    assert.equal(p.length, 15);
    assert.equal(new Set(p.map((x) => x.gruppe)).size, 5);
    assert.equal(new Set(p.map(schluessel)).size, 15);
  }
});

test('keine Aufgabe aus den letzten 3 Probearbeiten, solange genug da ist', () => {
  const verlauf: string[][] = [];
  for (let i = 0; i < 4; i++) {
    const kuerzlich = new Set(verlauf.slice(-3).flat());
    const ids = waehleProbe(gruppen, 15, Math.random, { kuerzlich }).map(schluessel);
    assert.equal(ids.filter((x) => kuerzlich.has(x)).length, 0, `Durchgang ${i + 1} wiederholt Aufgaben`);
    verlauf.push(ids);
  }
});

test('schwaches Thema bekommt deutlich mehr Aufgaben', () => {
  let c = 0;
  for (let i = 0; i < 300; i++) c += waehleProbe(gruppen, 15, Math.random, { schwach: new Map([['C', 0.8]]) }).filter((x) => x.gruppe === 'C').length;
  assert.ok(c / 300 >= 5, `im Schnitt nur ${(c / 300).toFixed(1)} Aufgaben`);
});

test('Fehlerquote pro Thema', () => {
  const s = schwaecheJeGruppe(gruppen, [
    { modulId: 'm', aufgabeId: 'C1', richtig: false },
    { modulId: 'm', aufgabeId: 'C2', richtig: true },
    { modulId: 'm', aufgabeId: 'A1', richtig: true },
  ]);
  assert.equal(s.get('C'), 0.5);
  assert.equal(s.get('A'), 0);
  assert.ok(!s.has('B'));
});

test('Hinweis bei kleinem Vorrat', () => {
  assert.ok(vorratReicht(gruppen).reicht);
  assert.ok(!vorratReicht(gruppen.slice(0, 1)).reicht);
});

test('Notenschlüssel', () => {
  assert.equal(noteFuer(15, 15), 1);
  assert.equal(noteFuer(12, 15), 3);
  assert.equal(noteFuer(0, 15), 6);
});

for (const m of module)
  test(`Probearbeit aus ${m.id} lässt sich zusammenstellen`, () => {
    // Kurse: Aufgaben gibt es erst, wenn die Lektionen geschafft sind
    setzeGelernt(m.kapitel === undefined ? [] : m.regeln.map((r) => ({ modulId: m.id, regelId: r.id, zeit: 1 })));
    const p = waehleProbe(gruppenAusModul(m));
    assert.ok(p.length > 0);
    assert.ok(p.every((x) => x.aufgabe.typ !== 'generator' || x.erzeugt), 'Rechenaufgabe ohne Zahlen');
  });
