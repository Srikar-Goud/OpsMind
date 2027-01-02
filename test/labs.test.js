import { test } from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../shared/library.js';
import { labs, initialValues, simulate } from '../frontend/src/atlas/labs.js';

const run = (id, patch = {}) =>
  simulate(id, { ...initialValues(id), ...patch });

test('Exactly twelve local models, each tied to a published lesson', () => {
  assert.equal(Object.keys(labs).length, 12);
  assert.throws(() => simulate('unknown', {}), RangeError);
});
for (const [id, lab] of Object.entries(labs)) {
  test(id + ': reproducible failure, recovery, bounds and bad input', () => {
    assert.ok(library.find((c) => c.id === id));
    const initial = Object.freeze(initialValues(id));
    const failure = simulate(id, initial);
    assert.equal(failure.ok, false);
    const recovery = run(id, lab.reference);
    assert.equal(recovery.ok, true);
    assert.deepEqual(simulate(id, initial), failure);
    assert.deepEqual(run(id, lab.reference), recovery);
    assert.notDeepEqual(failure.metrics, recovery.metrics);
    for (const [key, { min, max }] of Object.entries(lab.controls)) {
      for (const value of [
        undefined,
        '',
        null,
        '2',
        NaN,
        Infinity,
        -Infinity,
        0.5,
        min - 1,
        max + 1,
      ])
        assert.throws(() => run(id, { [key]: value }), RangeError);
      for (const value of [min, max]) {
        const patch = id === 'scan' ? { matches: 1, orders: 100 } : {};
        assert.equal(typeof run(id, { ...patch, [key]: value }).ok, 'boolean');
      }
    }
  });
}
test('cross-field constraints and unsafe or misleading partial fixes', () => {
  assert.throws(() => run('scan', { matches: 31 }), RangeError);
  assert.equal(run('pool', { pool: 50, replicas: 3 }).ok, false);
  assert.equal(run('pool', { pool: 55 }).metrics['Unallocated slots'], 0);
  assert.equal(run('pool', { pool: 55, reserve: 15 }).ok, false);
  assert.equal(run('pool', { pool: 55, other: 17 }).ok, false);
  assert.equal(run('pool').metrics['Local waiters'], 20);
  assert.equal(run('heap', { limit: 1024 }).ok, false);
  assert.equal(run('locks', { a: 1, b: 1 }).ok, false);
  assert.equal(run('redis', { size: 16 }).ok, true);
  assert.equal(run('socket', { resume: 1, retained: 1 }).ok, false);
  assert.equal(run('quota', { pace: 60 }).metrics.Deferred, 30);
  assert.equal(run('queue', { workers: 12 }).ok, false);
  assert.equal(run('probe', { threshold: 15 }).ok, false);
  assert.equal(run('probe', { threshold: 16 }).ok, true);
  assert.equal(run('dupe', { policy: 1, schedule: 1 }).ok, false);
  assert.equal(run('tokens', { window: 4800 }).ok, true);
  assert.equal(run('cite', { review: 2, id: 1 }).metrics.Decision, 'Withhold');
});
