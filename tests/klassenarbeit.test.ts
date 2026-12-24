// Klassenarbeiten: wann Spickzettel, Countdown und Notenfrage erscheinen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { istVorbei, noteFehlt, spickzettelSichtbar, tageBis, wannText } from '../src/lib/klassenarbeit.ts';
import { countdownSichtbar } from '../src/lib/tagesplan.ts';
import type { Klassenarbeit } from '../src/lib/types.ts';
import { klassenarbeiten, module } from './inhalte.ts';

const arbeit = { id: 'x', datum: '2026-12-16', themen: [], module: [] } as unknown as Klassenarbeit;
const um = (tag: number, stunde: number) => new Date(2026, 11, tag, stunde).getTime();

test('Tage bis zur Arbeit', () => {
  assert.equal(tageBis('2026-12-16', um(15, 20)), 1);
  assert.equal(tageBis('2026-12-16', um(16, 23)), 0);
  assert.equal(wannText(arbeit, um(18, 9)), 'vor 2 Tagen gewesen');
});

const faelle: [string, number, boolean, boolean, boolean][] = [
  // Zeitpunkt, Spickzettel, Countdown, Note fehlt (Zähler am Knopf „Noten“)
  ['Vortag 20 Uhr', um(15, 20), true, true, false],
  ['Arbeitstag 8 Uhr', um(16, 8), true, true, false],
  ['Arbeitstag 12 Uhr', um(16, 12), true, true, false],
  ['Arbeitstag 13 Uhr', um(16, 13), false, false, true],
  ['nächster Tag', um(17, 9), false, false, true],
  ['2 Wochen danach', um(30, 10), false, false, true],
];
for (const [name, jetzt, spick, count, note] of faelle)
  test(`Startseite ${name}`, () => {
    assert.equal(spickzettelSichtbar(arbeit, jetzt), spick, 'Spickzettel');
    assert.equal(countdownSichtbar(arbeit, jetzt), count, 'Countdown');
    assert.equal(noteFehlt(arbeit, jetzt), note, 'Note fehlt');
  });

test('mit eingetragener Note fehlt nichts mehr', () => {
  assert.equal(noteFehlt({ ...arbeit, note: 2 }, um(17, 9)), false);
});

test('Klassenarbeiten verweisen nur auf vorhandene Module', () => {
  const ids = new Set(module.map((m) => m.id));
  for (const a of klassenarbeiten) for (const m of a.module) assert.ok(ids.has(m), `${a.id}: Modul ${m} fehlt`);
});

test('Versionsnummer in der App passt zu package.json', async () => {
  const { readFileSync } = await import('node:fs');
  const { VERSION, NEUIGKEITEN } = await import('../src/lib/neuigkeiten.ts');
  const paket = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(paket.version, VERSION, 'package.json "version" und neuigkeiten.ts stimmen nicht überein');
  assert.ok(NEUIGKEITEN.every((n) => n.punkte.length > 0));
});

test('Arbeit ist vorbei: gestern ja, heute erst ab 13 Uhr, morgen nein', () => {
  const vorbei = (datum: string, jetzt: number) => istVorbei({ ...arbeit, datum }, jetzt);
  assert.equal(vorbei('2026-12-15', um(16, 7)), true);
  assert.equal(vorbei('2026-12-16', um(16, 7)), false);
  assert.equal(vorbei('2026-12-16', new Date(2026, 11, 16, 12, 59).getTime()), false);
  assert.equal(vorbei('2026-12-16', um(16, 13)), true);
  assert.equal(vorbei('2026-12-17', um(16, 23)), false);
  // über den Jahreswechsel
  assert.equal(vorbei('2027-01-04', new Date(2026, 11, 31, 20).getTime()), false);
  assert.equal(vorbei('2026-12-31', new Date(2027, 0, 1, 8).getTime()), true);
});
