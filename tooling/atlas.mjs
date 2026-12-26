import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { library } from '../shared/library.js';
const url = process.env.STATIC_TARGET || 'http://localhost:4173';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--disable-webgl'],
});
try {
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    const p = await browser.newPage({
      viewport: { width, height: width >= 1000 ? 940 : 844 },
      colorScheme: 'dark',
      reducedMotion: width === 768 ? 'reduce' : 'no-preference',
      bypassCSP: true,
    });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      if (new URL(r.url()).pathname.startsWith('/api/')) errors.push(r.url());
    });
    const button = (name) =>
      p.getByRole('button', { name, exact: true }).first();
    const inspect = async (name) => {
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(400);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        name + ' overflow at ' + width,
      );
      if (process.env.CAPTURES && [390, 1440].includes(width))
        await p.screenshot({
          path: process.env.CAPTURES + '/' + name + width + '.png',
        });
      if (width === 390) {
        await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
        const findings = await p.evaluate(async () =>
          (await window.axe.run()).violations.map((v) => [
            v.id,
            v.nodes.map((node) => node.target),
            v.nodes[0].failureSummary,
          ]),
        );
        console.log('axe', name, JSON.stringify(findings));
        assert.deepEqual(findings, []);
      }
    };
    await p.goto(url);
    await inspect('landing');
    await button('Switch theme').click();
    await p
      .getByRole('link', { name: /Try live demo/ })
      .first()
      .click();
    await p.locator('.feature').waitFor();
    await inspect('atlas');
    await p
      .getByRole('searchbox', { name: 'Search incidents', exact: true })
      .fill('connection acquisition timeout');
    await p.locator('.feature').waitFor({ state: 'detached' });
    await p.locator('.tile a').first().click();
    await p.locator('.player').waitFor();
    await button('2 Saturation').click();
    await inspect('lesson');
    assert.match(
      await p.locator('.player svg.diagram').textContent(),
      /20\/20/,
    );
    await button('3 Evidence').click();
    assert.match(
      await p.locator('.caption').textContent(),
      /acquisition timeout/,
    );
    await p.locator('.player').focus();
    await p.keyboard.press('ArrowLeft');
    await button('4 Recovery').click();
    assert.match(await p.locator('.player svg.diagram').textContent(), /\/50/);
    await button('Explain the log').click();
    await p.getByLabel('Playback speed').selectOption('2');
    await p.getByLabel('Playback position').fill('0');
    await button('Play').click();
    await p.waitForTimeout(250);
    await button('Pause').click();
    await p.getByLabel('Playback position').fill('5');
    assert.match(
      await p.locator('.player svg.diagram').textContent(),
      /20\/20/,
    );
    if (width === 390 || width === 1440) {
      await p.locator('.player').scrollIntoViewIfNeeded();
      await p.getByLabel('Playback position').fill('0');
      await button('Play').click();
      const metrics = await p.evaluate(async () => {
        const gaps = [],
          tasks = [];
        const obs = new PerformanceObserver((l) =>
          tasks.push(...l.getEntries().map((x) => x.duration)),
        );
        obs.observe({ type: 'longtask' });
        let last = performance.now(),
          start = last;
        await new Promise((resolve) => {
          function tick(t) {
            if (t > last) gaps.push(t - last);
            last = t;
            if (t - start < 5000) requestAnimationFrame(tick);
            else resolve();
          }
          requestAnimationFrame(tick);
        });
        obs.disconnect();
        gaps.sort((a, b) => a - b);
        return {
          frames: gaps.length,
          p50: gaps[Math.floor(gaps.length * 0.5)],
          p95: gaps[Math.floor(gaps.length * 0.95)],
          over33: gaps.filter((x) => x > 33.4).length,
          longTasks: tasks.length,
          maxTask: Math.max(0, ...tasks),
        };
      });
      console.log(width, metrics);
    }
    await p.goto(url + '/demo');
    await button('New incident').click();
    await inspect('report');
    await p.keyboard.press('Escape');
    await button('Simulate incident').click();
    await button('Expand investigation').click();
    await button('Investigate incident').click();
    await p.getByText('Investigation history · 1').waitFor();
    await p.goto(url + '/login');
    await p.getByText(/Sign-in is not configured/).waitFor();
    if (width === 768)
      for (const lesson of library) {
        await p.goto(url + '/demo/lesson/' + lesson.id);
        await p.locator('.code pre').waitFor();
        assert.equal(await p.getByLabel('Playback position').inputValue(), '0');
        for (const t of ['1', '5', '8', '12']) {
          await p.getByLabel('Playback position').fill(t);
          assert.equal(await p.locator('.storyFrame svg.diagram').count(), 1);
          assert.ok(await p.locator('.caption p').textContent());
        }
      }
    assert.deepEqual(errors, []);
    console.log(width, 'passed');
    await p.close();
  }
} finally {
  await browser.close();
}
