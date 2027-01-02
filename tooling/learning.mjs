// Run against the frontend-only demo build. No real accounts or API access.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { library } from '../shared/library.js';
import { labs } from '../frontend/src/atlas/labs.js';
const url = process.env.STATIC_TARGET || 'http://localhost:4173';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const width of [390, 1440]) {
    const colorScheme = width === 390 ? 'light' : 'dark';
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      hasTouch: width === 390,
      colorScheme,
      reducedMotion: 'reduce',
      bypassCSP: true,
    });
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (
        u.protocol.startsWith('http') &&
        (u.origin !== new URL(url).origin || u.pathname.startsWith('/api'))
      )
        errors.push(u.pathname);
    });
    const button = (name) =>
      page.getByRole('button', { name, exact: true }).first();
    const inspect = async (label, axe = false) => {
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        label,
      );
      if (axe) {
        await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
        const violations = await page.evaluate(async () =>
          (await window.axe.run()).violations.map((v) => [
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]),
        );
        assert.deepEqual(
          violations,
          [],
          label + ' ' + JSON.stringify(violations),
        );
      }
      if (process.env.CAPTURES && axe)
        await page.screenshot({
          path: process.env.CAPTURES + '/' + label + '-' + width + '.png',
        });
    };
    await page.goto(url + '/demo');
    await page.locator('.feature').waitFor();
    assert.equal(
      await page.locator('html').getAttribute('data-theme'),
      colorScheme,
    );
    assert.equal(await page.locator('.tile').count(), 100);
    assert.ok((await page.locator('.poster svg').count()) < 20);
    const categories = page.locator('.atlasIndex button');
    for (let i = 1; i < 10; i++) {
      await categories.nth(i).click();
      const cat = await categories.nth(i).locator('span').textContent();
      assert.deepEqual(
        await page.locator('.lessonMeta span:first-child').allTextContents(),
        library.filter((l) => l.category === cat).map((l) => l.number),
      );
    }
    await categories.first().click();
    await button('Labs').click();
    assert.equal(await page.locator('.tile').count(), 12);
    await button('Explore').click();
    await page
      .getByLabel('Filter walkthroughs by difficulty')
      .selectOption('Advanced');
    await page
      .getByLabel('Filter walkthroughs by technology')
      .selectOption('PostgreSQL');
    assert.equal(
      await page.locator('.tile').count(),
      library.filter(
        (c) => c.tech === 'PostgreSQL' && c.difficulty === 'Advanced',
      ).length,
    );
    await button('Clear filters').click();
    await page
      .getByLabel('Suggested learning path')
      .selectOption('React state');
    assert.equal(await page.locator('.tile').count(), 5);
    await button('Clear filters').click();
    await page.getByRole('searchbox').fill('xyzxyzxyzxyz');
    await page.locator('.atlasEmpty').waitFor();
    await button('Clear filters').click();
    await page.getByRole('searchbox').fill('COLLSCAN');
    await page.waitForFunction(() =>
      document.querySelector('.tile a')?.pathname.endsWith('/scan'),
    );
    await page.locator('.tile a').first().press('Enter');
    await page.locator('.lesson').waitFor();
    await page.locator('.lesson .save').click();
    await button('Complete walkthrough').click();
    await page.getByLabel('Personal notes').fill('fixture note');
    await button('Save note').click();
    await page.reload();
    await page.locator('.notes').waitFor();
    assert.equal(
      await page.getByLabel('Personal notes').inputValue(),
      'fixture note',
    );
    await page.goto(url + '/demo');
    for (const name of ['Recently viewed', 'Saved', 'Completed']) {
      await button(name).click();
      assert.equal(await page.locator('.tile').count(), 1);
      assert.equal(
        await page.locator('.tile a').getAttribute('href'),
        '/demo/lesson/scan',
      );
    }
    for (const id of [...Object.keys(labs), 'row-identity']) {
      const c = library.find((c) => c.id === id);
      await page.goto(url + '/demo/lesson/' + id);
      await page.locator('.code pre').waitFor();
      const seek = page.getByRole('slider', { name: 'Seek walkthrough' });
      assert.equal(await seek.inputValue(), '0');
      if (id === 'pool') {
        if (width === 390) {
          const r = await seek.boundingBox();
          await page.touchscreen.tap(r.x + r.width * 0.6, r.y + r.height / 2);
          assert.ok(Number(await seek.inputValue()) > 7);
        }
        await seek.press('End');
        assert.equal(await page.locator('.caption p').textContent(), c.fix);
        await seek.press('ArrowLeft');
        await page.getByLabel('Playback speed').selectOption('2');
        await button('Play').click();
        await page.waitForFunction(
          () => Number(document.querySelector('.atlasScrub').value) < 4,
        );
        await button('Pause').click();
        const paused = await seek.inputValue();
        await page.waitForTimeout(150);
        assert.equal(await seek.inputValue(), paused);
        await button('Investigate').press('Enter');
        assert.equal(await page.locator('.code,.guide,.entry').count(), 0);
        await button('Reveal hint 1 of 2').click();
        await button('Reveal hint 2 of 2').click();
        const options = page.locator('.hypotheses button');
        const wrong = (await options.allTextContents()).findIndex(
          (text) => text !== c.cause,
        );
        await options.nth(wrong).click();
        await inspect('investigate', true);
        assert.equal(
          await page.locator('.feedback').getAttribute('data-ok'),
          'false',
        );
        await button(c.cause).press('Enter');
        await button('Continue to resolution').click();
        assert.equal(
          await button('Resolve').evaluate((b) => document.activeElement === b),
          true,
        );
      } else await button('Resolve').click();
      if (!labs[id]) {
        assert.equal(await page.locator('.lab').count(), 0);
        await button('Show before').click();
        assert.equal(await page.locator('.code pre').textContent(), c.before);
        await button('Show after').click();
        assert.equal(await page.locator('.code pre').textContent(), c.code);
        continue;
      }
      const report = page.locator('.labReadout');
      const status = () => report.getAttribute('data-ok');
      assert.equal(await status(), 'false', id);
      if (id === 'pool') {
        await page.getByLabel('Pool slots per replica').fill('');
        await page.getByText('Check your inputs').waitFor();
        await page.getByLabel('Pool slots per replica').fill('50');
        assert.equal(await status(), 'true');
        await page.getByLabel('Peak replicas').fill('3');
        assert.equal(await status(), 'false');
      }
      await button('Try reference settings').click();
      assert.equal(await status(), 'true', id);
      await inspect(id, id === 'pool' || id === 'cite');
      await button('Reset lab').click();
      assert.equal(await status(), 'false', id);
    }
    assert.deepEqual(errors, []);
    console.log(
      width,
      colorScheme,
      'discovery, saved state, investigation, 12 labs and guided resolution passed',
    );
    await page.close();
  }
} finally {
  await browser.close();
}
