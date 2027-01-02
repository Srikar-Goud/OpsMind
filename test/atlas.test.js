import { catalogSize } from '../shared/featured.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { library, rank } from '../shared/library.js';
import { workspaceCache } from '../frontend/src/workspaceCache.js';
test('Atlas lessons are unique and rank common failure signals', () => {
  assert.equal(library.length, 100);
  assert.equal(catalogSize, library.length);
  const totals = {
    Backend: 22,
    Database: 18,
    Frontend: 14,
    Cloud: 10,
    Authentication: 8,
    'Real-time': 8,
    Networking: 7,
    'AI systems': 7,
    Security: 6,
  };
  for (const [name, total] of Object.entries(totals)) {
    const group = library.filter((c) => c.category === name);
    assert.equal(group.length, total);
    group.forEach((c, i) =>
      assert.equal(c.number, String(i + 1).padStart(2, '0')),
    );
  }
  for (const c of library.slice(60)) {
    assert.ok(c.keywords.length && c.requires && c.rollback && c.scene);
    assert.ok(
      ['gate', 'pair', 'buffer', 'merge', 'split', 'clock', 'cycle'].includes(
        c.scene.kind,
      ),
    );
    assert.equal(typeof c.scene.blocked, 'boolean');
    for (const key of ['source', 'healthy', 'fault', 'restored'])
      assert.ok(c.scene[key].length <= 10 && c.scene[key].length > 0);
  }
  for (const field of ['id', 'title']) {
    assert.equal(new Set(library.map((c) => c[field])).size, library.length);
  }
  for (const c of library.slice(24)) {
    assert.equal(c.stages.length, 4);
    assert.ok(c.stages.every((label) => label.trim() && label.length <= 18));
    assert.equal(rank(c.log)[0].id, c.id);
  }
  for (const c of library) {
    assert.equal(c.nodes.length, 4);
    assert.equal(c.duration, 13);
    assert.match(c.id, /^[a-z0-9-]+$/);
    for (const key of [
      'tech',
      'category',
      'normal',
      'symptom',
      'cause',
      'log',
      'check',
      'fix',
      'verify',
      'prevent',
      'language',
      'file',
      'code',
      'risk',
      'difficulty',
    ])
      assert.ok(c[key].trim(), c.id + ' ' + key);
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
test('Atlas category searches preserve library order and support auth shorthand', () => {
  assert.equal(rank('auth countdown')[0].id, 'login-clock');
  assert.equal(rank('backend redis')[0].id, 'redis');
  for (const name of new Set(library.map((c) => c.category))) {
    const expected = library.filter((c) => c.category === name);
    assert.deepEqual(rank(name.toUpperCase()), expected);
    if (name === 'Authentication') assert.deepEqual(rank(' auth '), expected);
  }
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
test('cache rejects invalidated responses that ignore abort', async () => {
  let finishOld;
  let calls = 0;
  const cache = workspaceCache(() =>
    ++calls === 1
      ? new Promise((resolve) => (finishOld = resolve))
      : Promise.resolve('fresh'),
  );
  const old = cache.read('a');
  const rejection = assert.rejects(old, { name: 'AbortError' });
  cache.clear();
  assert.equal(await cache.read('a'), 'fresh');
  finishOld('stale');
  await rejection;
  assert.equal(cache.peek('a'), 'fresh');
});
test('cache suppresses errors from invalidated requests', async () => {
  let failOld;
  let calls = 0;
  const cache = workspaceCache(() =>
    ++calls === 1
      ? new Promise((_, reject) => (failOld = reject))
      : Promise.resolve('fresh'),
  );
  const old = cache.read('a');
  const rejection = assert.rejects(old, { name: 'AbortError' });
  cache.clear();
  assert.equal(await cache.read('a'), 'fresh');
  failOld(Object.assign(new Error('expired'), { status: 401 }));
  await rejection;
  assert.equal(cache.peek('a'), 'fresh');
});
