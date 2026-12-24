// „Tagesziel geschafft“: Vorschläge nach Wichtigkeit, Trefferquote, letzte 7 Tage, nur einmal pro Tag.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dauerMin, feierFaellig, letzteSieben, quote, vorschlaege, type Lage } from '../src/lib/tagesziel.ts';

const m = (modulId: string) => ({ modulId, titel: `Thema ${modulId}`, fach: 'Mathe' });
const alles: Lage = {
  fehler: { ...m('a'), anzahl: 3 },
  arbeit: { id: 'x', fach: 'Deutsch', wann: 'in 4 Tagen', stand: 72 },
  karten: { ...m('b'), anzahl: 5 },
  abzeichen: { name: 'Doppelschicht', text: 'Noch eine Runde heute', modulId: 'a' },
  woche: m('c'),
  schwach: m('d'),
};

test('höchstens drei Vorschläge, das Wichtigste zuerst', () => {
  assert.deepEqual(vorschlaege(alles).map((v) => v.art), ['fehler', 'arbeit', 'karten']);
  assert.deepEqual(vorschlaege({ ...alles, fehler: undefined, arbeit: undefined }).map((v) => v.art), ['karten', 'abzeichen', 'woche']);
  assert.deepEqual(vorschlaege({ wochenCheck: true, schwach: alles.schwach }).map((v) => v.art), ['wochencheck', 'schwach']);
  assert.deepEqual(vorschlaege({}), []);
});

test('keine leeren und keine doppelten Vorschläge', () => {
  assert.deepEqual(vorschlaege({ fehler: { ...m('a'), anzahl: 0 }, karten: { ...m('a'), anzahl: 0 } }), []);
  const doppelt = vorschlaege({ karten: { ...m('a'), anzahl: 2 }, woche: m('a'), schwach: m('a') });
  assert.deepEqual(doppelt.map((v) => v.art), ['karten']);
  // Fehlerheft und normale Runde im selben Thema sind verschiedene Runden
  assert.equal(vorschlaege({ fehler: { ...m('a'), anzahl: 1 }, karten: { ...m('a'), anzahl: 2 } }).length, 2);
});

test('Texte: Einzahl und Mehrzahl, Ziel stimmt', () => {
  const [f] = vorschlaege({ fehler: { ...m('a'), anzahl: 1 } });
  assert.equal(f.titel, '1 Fehler ausbügeln');
  assert.deepEqual(f.ziel, { name: 'runde', modulId: 'a', art: 'fehlerheft' });
  assert.equal(vorschlaege({ karten: { ...m('a'), anzahl: 1 } })[0].titel, '1 Karte ist fällig');
  assert.equal(dauerMin(1), 1);
  assert.equal(dauerMin(4), 3);
});

test('Trefferquote nur von heute', () => {
  const a = [{ zeit: 5, richtig: false }, { zeit: 10, richtig: true }, { zeit: 11, richtig: true }, { zeit: 12, richtig: false }, { zeit: 20, richtig: true }];
  assert.deepEqual(quote(a, 10, 20), { richtig: 2, gesamt: 3, prozent: 67 });
  assert.equal(quote([], 0, 10), null);
});

test('letzte 7 Tage: heute rechts, auch über den Jahreswechsel', () => {
  const tage = letzteSieben(new Set(['2026-12-31', '2027-01-02']), '2027-01-02');
  assert.deepEqual(tage.map((t) => t.kurz), ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']);
  assert.deepEqual(tage.filter((t) => t.geschafft).map((t) => t.datum), ['2026-12-31', '2027-01-02']);
});

test('nur einmal pro Tag und erst, wenn das Ziel erreicht ist', () => {
  assert.equal(feierFaellig(15 * 60_000, 15, null, '2026-12-24'), true);
  assert.equal(feierFaellig(15 * 60_000 - 1, 15, null, '2026-12-24'), false);
  assert.equal(feierFaellig(20 * 60_000, 15, '2026-12-24', '2026-12-24'), false);
  assert.equal(feierFaellig(20 * 60_000, 15, '2026-12-23', '2026-12-24'), true);
});

test('Klassenarbeit: Stand nur nennen, wenn es schon einen gibt', () => {
  const text = (stand: number) => vorschlaege({ arbeit: { ...alles.arbeit!, stand } })[0].text;
  assert.match(text(72), /72 %/);
  assert.doesNotMatch(text(0), /%/);
});
