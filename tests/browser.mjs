import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.TEST_URL || 'http://127.0.0.1:19181/';
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const width of [1440, 390, 768]) {
    const p = await b.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      reducedMotion: width === 768 ? 'reduce' : 'no-preference',
    });
    const errors = [],
      requests = [];
    p.on('pageerror', (e) => {
      console.log('ERROR', e.message);
      errors.push(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
      if (['error', 'warning'].includes(m.type))
        console.log(m.type(), m.text().slice(0, 160));
    });
    p.on('request', (r) => {
      if (r.url().includes('/api/')) requests.push(r.url());
    });
    p.setDefaultTimeout(14000);
    const shot = async (name) => {
      await p.waitForTimeout(600);
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + '/' + name + width + '.png',
          timeout: 20000,
        });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        name,
      );
      assert.ok(
        (await p.locator('canvas[data-engine],canvas:not(.dust)').count()) <= 1,
      );
      console.log(width, name);
    };
    const click = async (name, role = 'button') =>
      p.getByRole(role, { name, exact: true }).first().click();
    await p.goto(base);
    await p.getByRole('heading', { level: 1 }).waitFor();
    await p.waitForTimeout(1300);
    await shot('home');
    await click('Explore the loop');
    await p
      .locator('.steps [aria-current=step]')
      .filter({ hasText: 'Recall' })
      .waitFor();
    await shot('recall');
    await click('Try live demo', 'link');
    await p.getByText('Recent incidents').waitFor();
    await shot('dash');
    await click('Simulate incident');
    await shot('player');
    await click('Minimize');
    await click('Expand');
    await p.getByText('Incident investigation', { exact: true }).waitFor();
    await shot('full');
    if (width !== 768)
      assert.ok(
        await p
          .locator('.screen canvas')
          .evaluate(
            (el) =>
              Math.abs(
                el.getBoundingClientRect().width -
                  el.closest('button').clientWidth,
              ) < 4,
          ),
      );
    await p.getByRole('slider').press('ArrowRight');
    await click('Playback timeline', 'slider');
    await p
      .getByText('Evidence (1)', { exact: true })
      .first()
      .scrollIntoViewIfNeeded();
    await shot('evidence');
    await click('Resolve & Learn');
    for (const label of ['Root cause', 'Verified fix', 'Outcome', 'Lesson'])
      await p.getByLabel(label, { exact: true }).fill('Synthetic ' + label);
    await click('Save resolution');
    await click('View memory');
    await p.getByText('Synthetic Lesson', { exact: true }).waitFor();
    await shot('memory');
    await p.keyboard.press('Control+k');
    await p.getByPlaceholder('Search pages and incidents').fill('Learnings');
    await p.keyboard.press('Enter');
    await p.getByRole('heading', { name: 'Learnings' }).waitFor();
    await p.locator('summary').first().click();
    await shot('learnings');
    await p.goto(base + '#auth');
    await p.getByText('Sign-in not configured').waitFor();
    await shot('auth');
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    await p.close();
  }
} finally {
  await b.close();
}
