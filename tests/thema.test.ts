// Hell/Dunkel pro Profil: welche Wahl gilt?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { themaFuer } from '../src/lib/thema.ts';

const speicher = (werte: Record<string, string>) => (k: string) => werte[k] ?? null;

test('Ohne Wahl ist es dunkel', () => {
  assert.equal(themaFuer(speicher({}), null), 'dunkel');
  assert.equal(themaFuer(speicher({}), 3), 'dunkel');
});

test('Profil-Wahl geht vor Geräte-Wahl', () => {
  const s = speicher({ 'lernapp.thema': 'hell', 'lernapp.thema.2': 'dunkel' });
  assert.equal(themaFuer(s, 2), 'dunkel');
  assert.equal(themaFuer(s, 5), 'hell'); // Profil ohne eigene Wahl: wie bisher auf dem Gerät
  assert.equal(themaFuer(s, null), 'hell'); // Profilauswahl
});

test('Unbekannte Werte werden ignoriert', () => {
  assert.equal(themaFuer(speicher({ 'lernapp.thema.1': 'lila' }), 1), 'dunkel');
});
