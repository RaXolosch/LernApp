// Tipp-System: Texte pro Stufe und Aufgabentyp, Wertung, Lernkartei mit Tipp, Prüfung im Modul.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { naechsterZustand } from '../src/lib/lernkartei.ts';
import { erzeuge } from '../src/lib/mathe/generatoren.ts';
import { loesungText, tippBereitIn, tippsMoeglich, tippText, tippWarten, wertung } from '../src/lib/tipps.ts';
import type { Aufgabe, Regel } from '../src/lib/types.ts';
import { pruefeModul } from '../src/lib/validate.ts';

const regel: Regel = { id: 'r', titel: 'Weil-Sätze', text: 'Vor weil steht ein Komma.', beispiel: 'Ich bleibe, weil es regnet.', merkspruch: 'Vor weil kommt ein Strich.' };

test('Stufe 1: eigener Tipp, sonst Regel mit Merkspruch', () => {
  const a: Aufgabe = { id: 'a', typ: 'komma', regel: 'r', satz: 'Ich gehe, weil ich muss.', erklaerung: 'x' };
  assert.equal(tippText(a, regel, 1), 'Denk an die Regel „Weil-Sätze“: Vor weil kommt ein Strich.');
  assert.equal(tippText({ ...a, tipps: ['Wo beginnt der Nebensatz?'] }, regel, 1), 'Wo beginnt der Nebensatz?');
  assert.equal(tippText(a, undefined, 1), null);
});

test('Stufe 2 je Aufgabentyp', () => {
  const komma: Aufgabe = { id: 'k', typ: 'komma', regel: 'r', satz: 'Er sagt, dass er kommt, wenn es geht(,) und so.', erklaerung: 'x' };
  assert.equal(tippText(komma, regel, 2), 'In diesen Satz gehören 2 Kommas.');
  const auswahl: Aufgabe = { id: 'w', typ: 'auswahl', regel: 'r', frage: '?', optionen: ['A', 'B', 'C', 'D'], richtig: 2, erklaerung: 'x' };
  assert.equal(tippText(auswahl, regel, 2), 'Diese Antworten sind es nicht: „A“, „B“.');
  assert.equal(tippText({ ...auswahl, optionen: ['A', 'B'], richtig: 0 }, regel, 2), 'Schau dir das Beispiel an: Ich bleibe, weil es regnet.');
  const luecke: Aufgabe = { id: 'l', typ: 'luecke', regel: 'r', frage: '?', loesungen: ['gegangen'], erklaerung: 'x' };
  assert.equal(tippText(luecke, regel, 2), 'Die Lösung beginnt mit „geg…“ und hat 8 Zeichen.');
  const ordnen: Aufgabe = { id: 'o', typ: 'ordnen', regel: 'r', frage: '?', teile: ['Heute', 'regnet', 'es'], erklaerung: 'x' };
  assert.equal(tippText(ordnen, regel, 2), 'Es beginnt mit „Heute“.');
  const gen: Aufgabe = { id: 'g', typ: 'generator', regel: 'r', art: 'brueche-addieren' };
  const e = erzeuge(gen, 1, () => 0.3);
  assert.match(tippText(gen, regel, 2, e) ?? '', /^Erster Schritt: /);
  assert.match(loesungText(gen, e), /Rechenweg/);
  assert.equal(loesungText(komma), 'Er sagt, dass er kommt, wenn es geht und so.');
});

test('Karteikarten haben keine Tipps', () => {
  assert.equal(tippsMoeglich({ id: 'c', typ: 'karteikarte', regel: 'r', vorne: 'a', hinten: 'b' }), false);
});

test('Wertung: ohne Hilfe 1, mit Tipp ½, mit Lösung 0', () => {
  assert.equal(wertung(true, 0), 1);
  assert.equal(wertung(true, 2), 0.5);
  assert.equal(wertung(true, 3), 0);
  assert.equal(wertung(false, 1), 0);
});

test('Lernkartei: richtig mit Tipp bleibt im Fach und kommt bald wieder', () => {
  const jetzt = new Date(2026, 11, 17, 15).getTime();
  const alt = { fach: 4, faellig: 0, richtigInFolge: 2, imFehlerheft: 0 as const };
  const z = naechsterZustand(alt, true, jetzt, true);
  assert.equal(z.fach, 4);
  assert.equal(z.richtigInFolge, 2);
  assert.equal(z.faellig, new Date(2026, 11, 18).getTime());
  assert.equal(naechsterZustand(alt, true, jetzt).fach, 5);
  assert.equal(naechsterZustand(alt, false, jetzt, true).fach, 1);
});

test('Modul-Prüfung: tipps muss 1–2 Texte sein', () => {
  const modul = (tipps: unknown) => ({
    id: 'deutsch-test',
    fach: 'Deutsch',
    titel: 'T',
    klasse: 7,
    merkzettel: 'm',
    regeln: [{ id: 'r', titel: 't', text: 't', beispiel: 'b' }],
    aufgaben: [{ id: 'a', typ: 'richtigfalsch', regel: 'r', aussage: 'x', richtig: true, erklaerung: 'e', tipps }],
  });
  assert.equal(pruefeModul(modul(['Tipp']), 't.json').fehler.length, 0);
  assert.ok(pruefeModul(modul([]), 't.json').fehler.some((f) => f.includes('tipps')));
  assert.ok(pruefeModul(modul(['a', 'b', 'c']), 't.json').fehler.some((f) => f.includes('tipps')));
});

test('Wartezeit: erster Tipp nach 20 s, weitere Stufen nach 10 s, 0 = sofort', () => {
  assert.equal(tippBereitIn(0, 0, 0, 20), 20);
  assert.equal(tippBereitIn(0, 0, 8_500, 20), 12);
  assert.equal(tippBereitIn(0, 0, 20_000, 20), 0);
  assert.equal(tippBereitIn(30_000, 1, 31_000, 20), 9);
  assert.equal(tippBereitIn(30_000, 2, 40_000, 20), 0);
  assert.equal(tippBereitIn(0, 0, 0, 0), 0);
  assert.equal(tippWarten(), 20); // ohne Einstellung (in Node gibt es keinen localStorage)
});

test('Aufgabentext für den Rückblick verrät keine Kommas', async () => {
  const { aufgabeText } = await import('../src/lib/tipps.ts');
  const komma = { id: 'k', typ: 'komma', regel: 'r', erklaerung: '', satz: 'Ich weiß, dass du kommst(,) und lachst.' } as const;
  assert.equal(aufgabeText(komma as never), 'Ich weiß dass du kommst und lachst.');
  assert.equal(aufgabeText({ id: 'a', typ: 'richtigfalsch', regel: 'r', erklaerung: '', aussage: 'Der Hund bellt.', richtig: true } as never), 'Der Hund bellt.');
});
