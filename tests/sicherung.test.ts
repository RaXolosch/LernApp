// Datensicherung: Datei bauen, wieder einlesen, kaputte Dateien erkennen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baueSicherung, dateiname, inhaltVon, pruefeSicherung, sicherungFaellig, SICHERUNG_FORMAT } from '../src/lib/sicherung.ts';

const TABELLEN = ['profile', 'antworten', 'karten', 'probearbeiten', 'ausgeblendet', 'arbeiten', 'lernzeit', 'noten'];
const jetzt = new Date(2026, 11, 17, 10).getTime();
const beispiel = baueSicherung(
  {
    profile: [{ id: 1, name: 'Blitz', avatar: '🦊', erstellt: 1 }],
    antworten: [{ id: 1, profilId: 1, modulId: 'm', aufgabeId: 'a', regelId: 'r', richtig: true, zeit: 2 }],
    lernzeit: [{ id: 'x', profilId: 1, aktivMs: 30 * 60_000 }],
    noten: [{ profilId: 1, arbeitId: 'a', note: 2 }],
  },
  { 'lernapp.thema': 'dunkel' },
  '1.1.0',
  jetzt,
);

test('Sicherung übersteht Speichern und Einlesen unverändert', () => {
  const zurueck = pruefeSicherung(JSON.parse(JSON.stringify(beispiel)), TABELLEN);
  assert.ok(zurueck.ok);
  if (zurueck.ok) assert.deepEqual(zurueck.sicherung, beispiel);
});

test('Inhalt wird richtig gezählt', () => {
  assert.deepEqual(inhaltVon(beispiel), { profile: ['🦊 Blitz'], antworten: 1, probearbeiten: 0, arbeiten: 1, lernMinuten: 30 });
});

test('falsche oder kaputte Dateien werden abgelehnt', () => {
  const falsch: unknown[] = [
    null,
    'text',
    [],
    { app: 'andere-app' },
    { ...beispiel, format: SICHERUNG_FORMAT + 1 },
    { ...beispiel, tabellen: 'kaputt' },
    { ...beispiel, tabellen: { ...beispiel.tabellen, antworten: 'kaputt' } },
    { ...beispiel, tabellen: { ...beispiel.tabellen, profile: [] } },
  ];
  for (const f of falsch) assert.equal(pruefeSicherung(f, TABELLEN).ok, false, JSON.stringify(f)?.slice(0, 60));
});

test('unbekannte Tabellen und fremde Einstellungen werden ignoriert', () => {
  const r = pruefeSicherung({ ...beispiel, tabellen: { ...beispiel.tabellen, unbekannt: [{}] }, einstellungen: { 'lernapp.thema': 'hell', fremd: 'x' } }, TABELLEN);
  assert.ok(r.ok);
  if (r.ok) {
    assert.ok(!('unbekannt' in r.sicherung.tabellen));
    assert.deepEqual(r.sicherung.einstellungen, { 'lernapp.thema': 'hell' });
  }
});

test('Dateiname und Erinnerung', () => {
  assert.equal(dateiname(jetzt), 'lernapp-sicherung-2026-12-17.json');
  assert.ok(sicherungFaellig(null, jetzt));
  assert.ok(!sicherungFaellig(jetzt - 3 * 86_400_000, jetzt));
  assert.ok(sicherungFaellig(jetzt - 15 * 86_400_000, jetzt));
});
