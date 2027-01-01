import { chromium } from '@playwright/test';
import { mkdir, copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = process.env.STATIC_TARGET || 'http://localhost:4173';
const output = resolve(process.env.CAPTURES || 'motion-captures');
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--disable-webgl'],
});
try {
  for (const [width, theme] of [[1440, 'light'], [390, 'light'], [1440, 'dark']]) {
    const film = width === 1440 && theme === 'light';
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      colorScheme: theme,
      reducedMotion: 'no-preference',
      recordVideo: film ? { dir: output, size: { width, height: 900 } } : undefined,
    });
    const page = await context.newPage();
    const video = page.video();
    try {
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.opening').waitFor({state:'detached'});
      await page.screenshot({ path: output + '/hero-' + width + '-' + theme + '.png' });
      for (const [selector, name] of [
        ['.deskEvidence', 'scatter'],
        ['.atlasArc', 'atlas'],
        ['.overviewTrack', 'wipe'],
        ['.evidenceDeck', 'evidence'],
        ['.caseGrid', 'timeline'],
      ]) {
        await page.locator(selector).first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(850);
        await page.screenshot({ path: output + '/' + name + '-' + width + '-' + theme + '.png' });
      }
      await page.goto(base+'/login');
      await page.locator('.nodeInspector summary').click();
      await page.getByRole('button', { name: 'Database', exact: true }).first().click();
      await page.locator('.nodeInspector').screenshot({ path: output + '/focus-' + width + '-' + theme + '.png' });
    } finally {
      await context.close();
    }
    if (film && video) await copyFile(await video.path(), output + '/homepage-scroll-1440-light.webm');
    console.log('Captured actual browser motion views:', width, theme);
  }
} finally {
  await browser.close();
}
