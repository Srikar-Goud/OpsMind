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
      const request = new URL(r.url());
      if (
        request.pathname.startsWith('/api/') ||
        (request.protocol.startsWith('http') &&
          request.origin !== new URL(url).origin)
      )
        errors.push(request.origin + request.pathname);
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
    if ([390, 768, 1440].includes(width)) {
      const rail = p.locator('.atlasArc');
      await rail.evaluate(el=>el.scrollIntoView({block:'center'}));
      const links = rail.locator('a');
      await links.first().focus();
      await p.keyboard.press('ArrowRight');
      assert.ok(await links.nth(1).evaluate(el=>el===document.activeElement));
      await p.keyboard.press('ArrowLeft');
      assert.ok(await links.first().evaluate(el=>el===document.activeElement));
      if (width === 1440) {
        await p.waitForTimeout(850);
        const start=await rail.evaluate(el=>el.scrollLeft);
        await rail.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        const { x, y, width: w } = await rail.boundingBox();
        await p.mouse.move(x + w * 0.8, y + 100);
        await p.mouse.down();
        await p.mouse.move(x + w * 0.47, y + 100, { steps: 12 });
        await p.waitForTimeout(150);
        await p.mouse.up();
        await p.waitForTimeout(850);
        const shift=await rail.evaluate(el=>el.scrollLeft);
        assert.ok(Math.abs(shift-start)>20);
        assert.ok(await rail.evaluate(el=>[...el.children].some(card=>{
          const rect=card.getBoundingClientRect();
          return rect.width>0 && Math.abs(rect.left+rect.width/2-innerWidth/2)<5;
        })));
        assert.equal(new URL(p.url()).pathname, '/');
      }
    }
    const signIn = p.locator('.heroActions').getByRole('link', { name: 'Sign in' });
    assert.equal(await signIn.getAttribute('href'), '/login');
    for (const theme of ['light', 'dark']) {
      // Sample the actual handoff, before the overlay fades away.
      await p.evaluate(() => {
        const root = document.documentElement;
        window.handoff = null;
        const observer = new MutationObserver(() => {
          const canvas = document.querySelector('.powerCircuit');
          if (canvas) {
            const ctx = canvas.getContext('2d');
            const x = canvas.width - 1, y = canvas.height - 1;
            window.handoff = [[0, 0], [x, 0], [0, y], [x, y]].every(
              ([a, b]) => ctx.getImageData(a, b, 1, 1).data[3] === 255,
            );
          } else window.handoff = 'instant';
          observer.disconnect();
        });
        observer.observe(root, { attributeFilter: ['data-theme'] });
      });
      await button('Switch theme').press('Enter');
      await p.waitForFunction(
        expected => document.documentElement.dataset.theme === expected &&
          !document.documentElement.hasAttribute('data-current'),
        theme,
      );
      assert.equal(await p.evaluate(() => window.handoff), width === 768 ? 'instant' : true);
      assert.equal(await button('Switch theme').getAttribute('aria-pressed'), String(theme === 'light'));
    }
    await p
      .getByRole('link', { name: 'Explore live demo', exact:true })
      .first()
      .click();
    await p.locator('.feature').waitFor();
    await inspect('atlas');
    await p
      .getByRole('searchbox', { name: 'Search walkthroughs and workspace history', exact: true })
      .fill('connection acquisition timeout');
    await p.locator('.feature').waitFor({ state: 'detached' });
    await p.locator('.tile a').first().click();
    await p.locator('.player').waitFor();
    await p.locator('.player summary').click();
    await button('Saturation').click();
    await inspect('lesson');
    assert.match(
      await p.locator('.player svg.diagram').textContent(),
      /20\/20/,
    );
    await button('Evidence').click();
    assert.match(
      await p.locator('.caption').textContent(),
      /acquisition timeout/,
    );
    await p.locator('.player').focus();
    await p.keyboard.press('ArrowLeft');
    await button('Recovery').click();
    assert.match(await p.locator('.player svg.diagram').textContent(), /\/50/);
    const scrub = p.getByRole('slider', { name: 'Seek walkthrough' });
    await scrub.press('Home');
    await scrub.press('ArrowRight');
    assert.equal(await scrub.inputValue(), '0.1');
    await scrub.press('End');
    assert.equal(await p.locator('.caption p').textContent(), library[0].fix);
    await button('Fullscreen').click();
    await button('Exit fullscreen').click();
    for (const speed of ['0.5', '1', '1.5', '2']) {
      const rate = p.getByLabel('Playback speed');
      await rate.selectOption(speed);
      assert.equal(await rate.inputValue(), speed);
    }
    await button('Explain the log').click();
    await p.getByLabel('Playback speed').selectOption('2');
    await button('Request').click();
    await button('Play').click();
    await p.waitForTimeout(250);
    await button('Pause').click();
    await button('Saturation').click();
    assert.match(
      await p.locator('.player svg.diagram').textContent(),
      /20\/20/,
    );
    if (width === 390 || width === 1440) {
      await p.locator('.player').scrollIntoViewIfNeeded();
      await button('Request').click();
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
        assert.equal(await p.getByRole('slider', { name: 'Seek walkthrough' }).count(), 1);
        assert.equal(
          await p.locator('.caption p').textContent(),
          lesson.normal,
        );
        await p.locator('.player summary').click();
        for (const [index, text] of [
          lesson.normal,
          lesson.symptom,
          lesson.log,
          lesson.fix,
        ].entries()) {
          await p.locator('.player li button').nth(index).click();
          assert.equal(await p.locator('.caption p').textContent(), text);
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
