import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('both Vercel roots serve demo deep links without masking API or asset failures', () => {
  const [root, frontend] = ['../vercel.json', '../frontend/vercel.json'].map(
    (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')),
  );
  assert.deepEqual(root.headers, frontend.headers);
  assert.deepEqual(root.rewrites, frontend.rewrites);
  assert.equal(root.outputDirectory, 'frontend/dist');
  assert.equal(frontend.outputDirectory, 'dist');
  for (const config of [root, frontend]) {
    assert.match(config.buildCommand, /^VITE_DEMO_ONLY=true npm run build/);
    const [fallback] = config.rewrites;
    assert.equal(fallback.destination, '/index.html');
    const matches = new RegExp('^' + fallback.source + '$');
    for (const path of ['/', '/demo/incidents/INC-042', '/login', '/app', '/unknown'])
      assert.match(path, matches);
    for (const path of ['/api', '/api/me', '/healthz', '/readyz', '/assets/missing', '/brand/icon.svg'])
      assert.doesNotMatch(path, matches);
  }
});
