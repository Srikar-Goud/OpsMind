import test from 'node:test';
import assert from 'node:assert/strict';
import { library, rank } from '../shared/library.js';
import { workspaceCache } from '../frontend/src/workspaceCache.js';
test('Atlas lessons are unique and rank common failure signals', () => {
  assert.equal(new Set(library.map((c) => c.id)).size, 24);
  for (const c of library) {
    assert.equal(c.nodes.length, 4);
    assert.match(c.ref, /^https:/);
    assert.ok(Object.values(c).every(Boolean));
  }
  for (const [query, id] of Object.entries({
    'connection acquisition timeout': 'pool',
    'Why is my MongoDB query slow?': 'scan',
    '502 after deployment': 'pool',
    'Redis out of memory': 'redis',
    'JWT expired': 'jwt',
    'Node.js memory leak': 'heap',
    'WebSocket reconnect issue': 'socket',
    'PostgreSQL deadlock': 'locks',
  }))
    assert.equal(rank(query)[0].id, id, query);
});
test('console cache coalesces requests and aborts on identity change', async () => {
  let count = 0,
    signal;
  const cache = workspaceCache(async (_, body, s) => {
    signal = s;
    return ++count;
  });
  assert.deepEqual(
    await Promise.all([cache.read('a'), cache.read('a')]),
    [1, 1],
  );
  assert.equal(await cache.read('a'), 1);
  assert.equal(cache.peek('a'), 1);
  cache.clear();
  assert.equal(cache.peek('a'), undefined);
  assert.equal(signal.aborted, true);
  assert.equal(await cache.read('a'), 2);
});
