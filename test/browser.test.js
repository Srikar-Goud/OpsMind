/* global document,window */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { randomUUID } from 'node:crypto';
const base = process.env.QA_TARGET || 'http://127.0.0.1:18913';
test('Chromium workflows', async (t) => {
  if (!process.env.QA_TARGET) {
    const child = spawn(process.execPath, ['backend/index.js'], {
      env: {
        PORT: '18913',
        PGDATA_LOCAL: 'memory://',
        DOTENV_CONFIG_PATH: '/dev/null',
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    t.after(() => child.kill());
    await once(child.stdout, 'data', { signal: AbortSignal.timeout(60000) });
  }
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  t.after(() => browser.close());
  for (const width of [390, 768, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      bypassCSP: true,
      reducedMotion: width === 768 ? 'reduce' : 'no-preference',
    });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(16000);
    const button = (name) =>
      p.getByRole('button', { name, exact: true }).click();
    const link = (name) =>
      p.getByRole('link', { name, exact: true }).first().click();
    const fill = (name, v) => p.getByLabel(name, { exact: true }).fill(v);
    const visible = (text) =>
      p.getByText(text, { exact: true }).first().waitFor();
    const inspect = async (label) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(540);
      if (process.env.CAPTURES)
        await p.screenshot({
          path: process.env.CAPTURES + '/' + label + width + '.png',
        });
      const size = await p.evaluate(() => document.documentElement.scrollWidth);
      assert.equal(size, width, label + ' overflow');
      if (!process.env.SKIP_AXE) {
        await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
        const violations = await p.evaluate(async () =>
          (await window.axe.run()).violations.map((v) => [
            v.id,
            v.nodes.map((node) => node.target),
            v.nodes[0].failureSummary,
          ]),
        );
        assert.deepEqual(
          violations,
          [],
          label + ' ' + width + JSON.stringify(violations),
        );
      }
    };
    await p.goto(base);
    await visible('Interactive demo');
    await inspect('home');
    await p.locator('.heroActions').getByRole('link', { name: 'Sign in' }).press('Enter');
    await p.waitForURL('**/login');
    await p.getByLabel('Email', { exact: true }).waitFor();
    await p.goBack();
    await p.locator('#headline').waitFor();
    await link('Interactive demo');
    await p.getByRole('heading', { name: 'Incident Atlas' }).waitFor();
    const categories = p.getByRole('group', { name: 'Filter walkthroughs by category' });
    await categories.waitFor();
    await p.evaluate(() => window.scrollTo(0, 2500));
    // The workspace slides in on route changes. Wait for it to settle.
    await p.waitForFunction(() =>
      window.scrollY > 2000 &&
      Math.abs(document.querySelector('.atlasIndex').getBoundingClientRect().top) < 1,
    );
    const auth = categories.getByRole('button', { name: /^Authentication/ });
    await auth.focus();
    await p.keyboard.press('Enter');
    assert.equal(await auth.getAttribute('aria-pressed'), 'true');
    const first = p.locator('.tile').first();
    assert.match(await first.innerText(), /Authentication/);
    const bar = await categories.boundingBox();
    const card = await first.boundingBox();
    assert.ok(card.y >= bar.y + bar.height && card.y < 900);
    await categories.getByRole('button', { name: /^All / }).click();
    await p.locator('.feature').waitFor();
    await p.evaluate(() => window.scrollTo(0, 0));
    if (width <= 900) await button('Navigation');
    await link('Overview');
    await visible('Recent incidents');
    await inspect('overview');
    await p.locator('.list a').first().click();
    await visible('Incident replay');
    await button('Play');
    await button('Pause');
    await p
      .locator('summary')
      .filter({ hasText: 'Evidence (' })
      .first()
      .click();
    await inspect('evidence');
    await button('Investigate incident');
    await visible('Investigation history · 2');
    await p.reload();
    await visible('Investigation history · 2');
    await button('Reset demo');
    await p.getByRole('heading', { name: 'Incident Atlas' }).waitFor();
    if (width <= 900) await button('Navigation');
    await link('Overview');
    await visible('Recent incidents');
    const nav = async (name) => {
      if (width <= 900) await button('Navigation');
      await link(name);
    };
    for (const [page, label] of [
      ['Service map', 'Fit view'],
      ['Runbooks', 'Pool saturation check · payments-api · v1'],
      ['Analytics', 'Export CSV'],
      ['Settings', 'Members'],
    ]) {
      await nav(page);
      await visible(label);
      await inspect(page);
    }
    await p.goto(base + '/register');
    await inspect('register');
    const email = randomUUID() + '@example.org',
      pass = randomUUID();
    await fill('Name', 'Test responder');
    await fill('Workspace', 'QA Workspace');
    await fill('Email', email);
    await fill('Password', pass);
    await button('Create workspace');
    await p.getByRole('heading', { name: 'Incident Atlas' }).waitFor();
    if (width <= 900) await button('Navigation');
    await link('Overview');
    await visible('Recent incidents');
    await button('New incident');
    await fill('Incident title', 'Synthetic test outage');
    await fill('Description', 'Synthetic test outage');
    await fill('Service', 'payments-api');
    await button('Create incident');
    await button('Acknowledge');
    await button('Start investigation');
    await button('Investigate incident');
    await visible('Investigation history · 1');
    await button('Mitigate');
    await button('Monitor');
    await button('Resolve');
    for (const name of ['Root cause', 'Resolution', 'Outcome', 'Lesson'])
      await fill(name, 'Synthetic ' + name);
    await button('Resolve incident');
    await visible('Resolution record');
    await nav('Service map');
    await button('New service');
    await fill('Service name', 'payments-api');
    await button('Save service');
    await visible('payments-api');
    await nav('Runbooks');
    await button('New runbook');
    await fill('Title', 'Check capacity');
    await fill('Service', 'payments-api');
    await fill('Steps, one per line', 'Read logs');
    await button('Save runbook');
    await visible('Check capacity · payments-api · v1');
    await button('Profile');
    await button('Sign out');
    await link('Sign in');
    await fill('Email', email);
    await fill('Password', pass);
    await button('Sign in');
    await p.getByRole('heading', { name: 'Incident Atlas' }).waitFor();
    await visible('Synthetic test outage');
    await p.keyboard.press('Control+k');
    await p.getByRole('dialog').waitFor();
    await p.keyboard.press('Escape');
    assert.deepEqual(errors, []);
    console.log(width, 'complete');
    await p.close();
  }
});
