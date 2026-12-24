// Eltern-Bereich: Trefferquote pro Fach, schwierige Regeln, letzte Tage; Fokus-Timer-Einstellung.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letzteTage, prozent, quoteProFach, schwierigeRegeln } from '../src/lib/elternstatistik.ts';
import { FOKUS_AUSWAHL, fokusMinuten, istPauseFaellig } from '../src/lib/fokus.ts';

const a = (modulId: string, regelId: string, richtig: boolean, zeit = 100) => ({ modulId, regelId, richtig, zeit });

test('Trefferquote pro Fach, ältere Antworten lassen sich ausblenden', () => {
  const liste = [a('m1', 'r1', true), a('m1', 'r1', false), a('m2', 'r1', true), a('m2', 'r2', true, 5), a('weg', 'x', true)];
  const fach = (id: string) => ({ m1: 'Deutsch', m2: 'Mathe' })[id];
  const q = quoteProFach(liste, fach);
  assert.deepEqual(q.get('Deutsch'), { richtig: 1, gesamt: 2 });
  assert.deepEqual(q.get('Mathe'), { richtig: 2, gesamt: 2 });
  assert.equal(q.size, 2);
  assert.deepEqual(quoteProFach(liste, fach, 50).get('Mathe'), { richtig: 1, gesamt: 1 });
  assert.equal(prozent({ richtig: 1, gesamt: 3 }), 33);
  assert.equal(prozent({ richtig: 0, gesamt: 0 }), 0);
});

test('Schwierige Regeln: genug Antworten, unter 80 %, schlechteste zuerst', () => {
  const liste = [
    ...[true, false, false, false].map((r) => a('m1', 'schwer', r)),
    ...[true, true, false, false].map((r) => a('m1', 'mittel', r)),
    ...[true, true, true, true, false].map((r) => a('m1', 'gut', r)),
    ...[false, false].map((r) => a('m1', 'zuwenig', r)),
  ];
  assert.deepEqual(
    schwierigeRegeln(liste).map((r) => r.regelId),
    ['schwer', 'mittel'],
  );
});

test('Mit Tipp oder Lösung zählt nicht als richtig, wird aber gezählt', () => {
  const liste = [a('m1', 'r', true), { ...a('m1', 'r', true), tipp: 1 }, { ...a('m1', 'r', false), tipp: 3 }, a('m1', 'r', false)];
  assert.deepEqual(quoteProFach(liste, () => 'Deutsch').get('Deutsch'), { richtig: 1, gesamt: 4 });
  const [r] = schwierigeRegeln(liste);
  assert.equal(r.richtig, 1);
  assert.equal(r.tipps, 2);
});

test('Letzte Tage: über den Monatswechsel, fehlende Tage mit 0', () => {
  const tage = letzteTage(new Map([['2026-11-30', 600_000]]), '2026-12-02', 4);
  assert.deepEqual(tage, [
    { datum: '2026-11-29', ms: 0 },
    { datum: '2026-11-30', ms: 600_000 },
    { datum: '2026-12-01', ms: 0 },
    { datum: '2026-12-02', ms: 0 },
  ]);
});

test('Fokus-Timer: ausgeschaltet gibt es keine Pause, sonst nach der eingestellten Zeit', () => {
  const stand = { start: 0, letzte: 14 * 60_000 };
  assert.ok(FOKUS_AUSWAHL.includes(0));
  assert.equal(istPauseFaellig(stand, 15 * 60_000, 0), false);
  assert.equal(istPauseFaellig(stand, 15 * 60_000, 10), true);
  assert.equal(istPauseFaellig(stand, 15 * 60_000, 20), false);
});

test('Fokus-Timer pro Profil: 15 bis 60 Minuten, Standard 25, alte Geräte-Einstellung gilt weiter', () => {
  assert.deepEqual(FOKUS_AUSWAHL, [0, 15, 20, 25, 30, 45, 60]);
  assert.equal(fokusMinuten({}, null), 25);
  assert.equal(fokusMinuten({ fokusMinuten: 45 }, '20'), 45);
  assert.equal(fokusMinuten({ fokusMinuten: 0 }, '20'), 0);
  assert.equal(fokusMinuten({}, '20'), 20);
  assert.equal(fokusMinuten({}, '10'), 15);
  assert.equal(fokusMinuten({}, '0'), 0);
});
