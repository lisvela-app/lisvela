import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLimit } from '../src/concurrency.ts';

test('keeps input order with a bounded number of calls in flight', async () => {
  let inFlight = 0, peak = 0;
  const delays = [30, 5, 20, 1, 10, 15, 2, 25];
  const result = await mapLimit(delays, 3, async delay => {
    inFlight++; peak = Math.max(peak, inFlight);
    await new Promise(resolve => setTimeout(resolve, delay));
    inFlight--;
    return delay * 2;
  });
  assert.deepEqual(result, delays.map(delay => delay * 2));
  assert.equal(peak, 3);
});

test('handles empty input and rejects with the first failure', async () => {
  assert.deepEqual(await mapLimit([], 4, async () => 1), []);
  await assert.rejects(() => mapLimit([1, 2, 3], 2, async value => {
    if (value === 2) throw new Error('boom');
    return value;
  }), /boom/);
});
