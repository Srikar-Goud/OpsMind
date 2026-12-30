import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base = process.env.QA_EDGE || 'http://127.0.0.1:8799';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    proxy:
      base.startsWith('https:') && process.env.HTTPS_PROXY
        ? { server: process.env.HTTPS_PROXY }
        : undefined,
    viewport: { width: 390, height: 844 },
  });
  const api = page.request;
  for (const [path, status] of [
    ['/readyz', 200],
    ['/healthz', 200],
    ['/api/me', 401],
    ['/api/config', 200],
  ]) {
    const response = await api.get(base + path, { timeout: 75000 });
    assert.equal(response.status(), status, path);
    console.log(path, status, response.headers()['x-ops-edge-version']);
  }
  assert.equal(
    (
      await api.post(base + '/api/logout', {
        headers: { Origin: 'https://wrong.example', 'X-Ops': '1' },
        data: {},
      })
    ).status(),
    403,
  );
  await page.goto(base + '/demo/incidents/INC-042');
  await page
    .getByText('Incident replay', { exact: true })
    .waitFor({ timeout: 65000 });
  await page.getByRole('button', { name: 'Investigate incident' }).click();
  await page.getByText('Investigation history · 2', { exact: true }).waitFor();
  await page.reload();
  await page.getByText('Investigation history · 2', { exact: true }).waitFor();
  console.log('Nested SPA + cookie + demo mutation persisted');
  if (base.startsWith('http://127.0.0.1:')) {
    assert.equal(
      (await api.get('http://127.0.0.1:18920/api/me')).status(),
      403,
    );
    const post = (path, data) =>
      api.post(base + '/api/' + path, {
        headers: { Origin: base, 'X-Ops': '1' },
        data,
      });
    assert.equal(
      (
        await post('register', {
          email: crypto.randomUUID() + '@example.org',
          password: crypto.randomUUID(),
          workspace: 'QA',
          name: 'QA',
        })
      ).status(),
      200,
    );
    assert.equal((await api.get(base + '/api/me')).status(), 200);
    assert.equal((await post('logout', {})).status(), 200);
    assert.equal((await api.get(base + '/api/me')).status(), 401);
    console.log('Origin guard, registration, session, logout passed');
  }
} finally {
  await browser.close();
}
