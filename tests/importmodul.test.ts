// Eigene Module: eingelesene Datei prüfen, fehlerhafte Aufgaben weglassen, freie id, Foto-Größe.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freieId, kurzname, pruefeImport, zielGroesse } from '../src/lib/importmodul.ts';

const regel = { id: 'r1', titel: 'Satzglieder', text: 'Subjekt, Prädikat, Objekt.', beispiel: 'Der Hund bellt.' };
const gut = (id: string) => ({ id, typ: 'richtigfalsch', regel: 'r1', aussage: 'Das Prädikat ist ein Verb.', richtig: true, erklaerung: 'Stimmt.' });
const roh = (aufgaben: unknown[]) => ({ id: 'satzglieder', fach: 'Deutsch', titel: 'Satzglieder', klasse: 5, merkzettel: '# Satzglieder', regeln: [regel], aufgaben });

test('gültige Datei wird übernommen, Klasse kommt vom Profil, id bekommt Vorsilbe', () => {
  const r = pruefeImport(roh([gut('a1'), gut('a2')]), { klasse: 7, belegteIds: new Set() });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.modul.id, 'eigen-satzglieder');
  assert.equal(r.modul.klasse, 7);
  assert.equal(r.modul.aufgaben.length, 2);
  assert.equal(r.entfernt, 0);
});

test('fehlerhafte und doppelte Aufgaben fliegen raus, der Rest bleibt', () => {
  const kaputt = { id: 'a3', typ: 'auswahl', regel: 'r1', frage: 'Was?', optionen: ['nur eine'], richtig: 5, erklaerung: 'x' };
  const falscheRegel = { ...gut('a4'), regel: 'gibt-es-nicht' };
  const r = pruefeImport(roh([gut('a1'), kaputt, falscheRegel, gut('a1'), gut('a2')]), { klasse: 7, belegteIds: new Set() });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.modul.aufgaben.map((a) => a.id), ['a1', 'a2']);
  assert.equal(r.entfernt, 3);
});

test('ohne brauchbare Aufgabe oder ohne Regeln: verständliche Fehlermeldung', () => {
  const r1 = pruefeImport(roh([{ id: 'x', typ: 'quatsch', regel: 'r1' }]), { klasse: 7, belegteIds: new Set() });
  assert.equal(r1.ok, false);
  const r2 = pruefeImport({ ...roh([gut('a1')]), regeln: [] }, { klasse: 7, belegteIds: new Set() });
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.ok(!r2.fehler.startsWith('import:'));
  const r3 = pruefeImport('kein Modul', { klasse: 7, belegteIds: new Set() });
  assert.deepEqual(r3, { ok: false, fehler: 'Das ist keine Modul-Datei.' });
});

test('belegte id wird nicht überschrieben, fehlende id kommt aus dem Titel', () => {
  const r = pruefeImport(roh([gut('a1')]), { klasse: 7, belegteIds: new Set(['eigen-satzglieder']) });
  assert.ok(r.ok && r.modul.id === 'eigen-satzglieder-2');
  const ohneId = pruefeImport({ ...roh([gut('a1')]), id: undefined, titel: 'Brüche & Größen' }, { klasse: 7, belegteIds: new Set() });
  assert.ok(ohneId.ok && ohneId.modul.id === 'eigen-brueche-groessen');
  assert.equal(freieId('eigen-x', new Set(['eigen-x', 'eigen-x-2'])), 'eigen-x-3');
  assert.equal(kurzname('!!!'), 'modul');
});

test('Hülle { modul: … } wird akzeptiert', () => {
  assert.ok(pruefeImport({ modul: roh([gut('a1')]) }, { klasse: null, belegteIds: new Set() }).ok);
});

test('Foto wird nur verkleinert, nie vergrößert', () => {
  assert.deepEqual(zielGroesse(4032, 3024, 1600), { breite: 1600, hoehe: 1200 });
  assert.deepEqual(zielGroesse(3024, 4032, 1600), { breite: 1200, hoehe: 1600 });
  assert.deepEqual(zielGroesse(800, 600, 1600), { breite: 800, hoehe: 600 });
});
