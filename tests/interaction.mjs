import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--disable-webgl'],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.setDefaultTimeout(8000);
  const click = (name) =>
    p.getByRole('button', { name, exact: true }).first().click();
  await p.goto(process.env.TEST_URL || 'http://127.0.0.1:19181/');
  for (const step of ['Recall', 'Reflect', 'Reason', 'Learn']) {
    await p.locator('.steps button').filter({ hasText: step }).tap();
    await p
      .locator('.steps [aria-current=step]')
      .filter({ hasText: step })
      .waitFor();
  }
  await click('See evidence');
  await p.waitForTimeout(900);
  await p.locator('.showcase a[href="#demo"]').tap();
  await click('Create incident');
  await p.getByLabel('Incident ID').fill('INC-TEST');
  await p.getByLabel('Service', { exact: true }).fill('test-api');
  await p.getByLabel('Description', { exact: true }).fill('Synthetic warning');
  await p.getByLabel('Severity').selectOption('P2');
  await p.locator('dialog .primary').click();
  await p.locator('.dock').waitFor();
  await click('Simulate incident');
  assert.match(await p.locator('.tabs button').first().textContent(), /^P1/);
  await click('Pause');
  await click('Play');
  await p.locator('.grip').dragTo(p.locator('.title'));
  await click('Open incident theatre');
  await p.getByText('Incident investigation', { exact: true }).waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.dock').waitFor();
  await click('Close theatre');
  await click('Close theatre');
  await click('Menu');
  await click('Incidents');
  await p.getByLabel('Filter records').fill('INC-TEST');
  assert.equal(await p.locator('.line').count(), 1);
  await p.reload();
  await p.getByText('Recent incidents').waitFor();
  assert.equal(await p.getByText('Synthetic warning').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'Mobile touch, no WebGL, five stages, create, P1 stack order, playback, drag, Flip, Esc, filtering and reset passed',
  );
} finally {
  await b.close();
}
