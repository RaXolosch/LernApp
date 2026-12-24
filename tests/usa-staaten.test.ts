// USA: alle 50 Staaten kommen in beide Richtungen vor, jede Hauptstadt ist eindeutig zugeordnet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Aufgabe } from '../src/lib/types.ts';
import { pruefeModul } from '../src/lib/validate.ts';

const lade = (datei: string) => {
  const { modul, fehler } = pruefeModul(JSON.parse(readFileSync(new URL(`../src/content/usa/${datei}`, import.meta.url), 'utf8')), datei);
  assert.deepEqual(fehler, []);
  return modul!;
};
const antwort = (a: Aufgabe) => (a.typ === 'auswahl' ? a.optionen[a.richtig] : '');

/** Staat → Hauptstadt aus den Fragen „Wie heißt die Hauptstadt von …?“ */
function hauptstaedte(aufgaben: Aufgabe[]) {
  const m = new Map<string, string>();
  for (const a of aufgaben) if (a.typ === 'auswahl' && a.frage.startsWith('Wie heißt die Hauptstadt von ')) m.set(a.frage.slice(29, -1), antwort(a));
  return m;
}

test('Klasse 7: 50 Staaten, 50 verschiedene Hauptstädte, beide Richtungen passen zusammen', () => {
  const { aufgaben } = lade('staaten-7.json');
  const h = hauptstaedte(aufgaben);
  assert.equal(h.size, 50);
  assert.equal(new Set(h.values()).size, 50);
  const paare = new Map<string, string>();
  for (const a of aufgaben) if (a.typ === 'zuordnen') for (const [staat, stadt] of a.paare) paare.set(staat, stadt);
  assert.equal(paare.size, 50);
  for (const [staat, stadt] of h) {
    const zurueck = aufgaben.find((a) => a.typ === 'auswahl' && a.frage === `Von welchem Bundesstaat ist ${stadt} die Hauptstadt?`);
    assert.equal(zurueck && antwort(zurueck), staat);
    assert.equal(paare.get(staat), stadt);
  }
});

test('Klasse 4: Hauptstädte stimmen mit der großen Liste überein', () => {
  const alle = hauptstaedte(lade('staaten-7.json').aufgaben);
  for (const [staat, stadt] of hauptstaedte(lade('staaten-4.json').aufgaben)) assert.equal(alle.get(staat), stadt);
});

test('Jede Auswahl hat verschiedene Antworten', () => {
  for (const d of ['staaten-4.json', 'staaten-7.json'])
    for (const a of lade(d).aufgaben) if (a.typ === 'auswahl') assert.equal(new Set(a.optionen).size, a.optionen.length, a.frage);
});
