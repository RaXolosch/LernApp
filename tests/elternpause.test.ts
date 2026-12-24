import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ELTERN_PAUSE_MS, elternPauseVorbei } from '../src/lib/elternpin.ts';

test('Eltern-Bereich sperrt nach 5 Minuten ohne Eingabe', () => {
  assert.equal(ELTERN_PAUSE_MS, 300_000);
  assert.equal(elternPauseVorbei(1000, 1000 + 299_999), false);
  assert.equal(elternPauseVorbei(1000, 1000 + 300_000), true);
});
