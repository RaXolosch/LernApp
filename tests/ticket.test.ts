// YouTube-Ticket: nur Zeit nach dem Tagesziel, nur gute Runden, höchstens n Tickets am Tag, nur heute gültig.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bonusZeit, neueTickets, restZeit, ticketEinstellung, ticketStatus, ticketTag, wochentagNr, type Ticket } from '../src/lib/ticket.ts';

const MIN = 60_000;
const runde = (start: number, min: number, richtig = 8, aufgaben = 10) => ({ start, aktivMs: min * MIN, aufgaben, richtig });
const an = { ...ticketEinstellung({}), an: true };

test('ohne Einstellung ist das Ticket aus', () => {
  assert.equal(ticketEinstellung({}).an, false);
  assert.equal(ticketTag(ticketEinstellung({}), '2026-12-24'), false);
});

test('Bonus beginnt erst nach dem Tagesziel, auch mitten in einer Runde', () => {
  assert.equal(bonusZeit([runde(1, 10)], 15 * MIN), 0);
  assert.equal(bonusZeit([runde(1, 10), runde(2, 8)], 15 * MIN), 3 * MIN);
  assert.equal(bonusZeit([runde(2, 8), runde(1, 10), runde(3, 5)], 15 * MIN), 8 * MIN);
});

test('Runden unter 60 % zählen nicht als Bonus, aber fürs Tagesziel', () => {
  assert.equal(bonusZeit([runde(1, 15, 2), runde(2, 5)], 15 * MIN), 5 * MIN);
  assert.equal(bonusZeit([runde(1, 15), runde(2, 5, 5), runde(3, 4, 6)], 15 * MIN), 4 * MIN);
  assert.equal(bonusZeit([runde(1, 15), runde(2, 5, 0, 0)], 15 * MIN), 0);
});

test('Eine Runde über mehrere Module wird zusammen bewertet', () => {
  assert.equal(bonusZeit([runde(1, 15), runde(2, 3, 1, 5), runde(2, 3, 5, 5)], 15 * MIN), 6 * MIN);
});

test('Tickets: Grenze pro Tag, schon verdiente Zeit zählt nicht doppelt', () => {
  assert.equal(neueTickets(an, 19.9 * MIN, []), 0);
  assert.equal(neueTickets(an, 20 * MIN, []), 1);
  assert.equal(neueTickets(an, 60 * MIN, []), 1);
  assert.equal(neueTickets(an, 60 * MIN, [{ minuten: 20 }]), 0);
  assert.equal(neueTickets({ ...an, proTag: 3 }, 45 * MIN, [{ minuten: 20 }]), 1);
  // Eltern stellen von 20 auf 10 Minuten um: Das alte Ticket verbraucht weiter 20 Minuten
  assert.equal(neueTickets({ ...an, proTag: 2, minuten: 10 }, 20 * MIN, [{ minuten: 20 }]), 0);
  assert.equal(restZeit(5 * MIN, [{ minuten: 20 }]), 0);
});

test('nur an den gewählten Wochentagen', () => {
  assert.equal(wochentagNr('2026-12-21'), 0);
  assert.equal(wochentagNr('2026-12-27'), 6);
  assert.equal(ticketTag({ ...an, tage: [5, 6] }, '2026-12-24'), false);
  assert.equal(ticketTag({ ...an, tage: [5, 6] }, '2026-12-26'), true);
});

test('nicht eingelöste Tickets verfallen am nächsten Tag', () => {
  const t: Ticket = { profilId: 1, datum: '2026-12-24', nr: 1, minuten: 20, verdient: 1 };
  assert.equal(ticketStatus(t, '2026-12-24'), 'offen');
  assert.equal(ticketStatus(t, '2026-12-25'), 'verfallen');
  assert.equal(ticketStatus({ ...t, eingeloest: 2 }, '2026-12-25'), 'eingeloest');
});
