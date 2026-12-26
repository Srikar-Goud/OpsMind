import { test } from 'node:test';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

test('browser starts Google through the same origin and handles cancellation', async (t) => {
  const origin = 'http://localhost:18919';
  const child = spawn(process.execPath, ['backend/index.js'], {
    env: {
      PORT: '18919',
      PGDATA_LOCAL: 'memory://',
      DOTENV_CONFIG_PATH: '/dev/null',
      GOOGLE_CLIENT_ID: 'browser-client',
      GOOGLE_CLIENT_SECRET: 'test-only-never-public',
      APP_ORIGIN: origin,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => child.kill());
  await once(child.stdout, 'data', { signal: AbortSignal.timeout(90000) });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route('https://accounts.google.com/**', (route) =>
    route.fulfill({ status: 200, body: 'Synthetic account selection' }),
  );
  await page.goto(origin + '/login');
  await page.getByRole('button', { name: 'Sign in with Google' }).click();
  await page.waitForURL('https://accounts.google.com/**');
  const url = new URL(page.url());
  assert.equal(url.searchParams.get('client_id'), 'browser-client');
  assert.equal(url.searchParams.get('scope'), 'openid email profile');
  assert.ok(!url.href.includes('test-only-never-public'));
  const uri = url.searchParams.get('redirect_uri');
  assert.equal(uri, origin + '/api/auth/google/callback');
  await page.goto(
    uri + '?error=access_denied&state=' + url.searchParams.get('state'),
  );
  await page.getByText(/Google sign-in could not be verified/).waitFor();
  await page.getByText('Create an account', { exact: true }).click();
  await page.getByRole('button', { name: 'Sign up with Google' }).waitFor();
});
