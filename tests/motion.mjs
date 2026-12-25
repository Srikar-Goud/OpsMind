import { chromium } from 'playwright';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  await page.goto(process.env.TEST_URL || 'http://127.0.0.1:19181/');
  await page.locator('.signal canvas:not(.dust)').waitFor();
  await page.waitForTimeout(1500);
  const metrics = await page.evaluate(async () => {
    const ctx = document
      .querySelector('.signal canvas:not(.dust)')
      .getContext('webgl2');
    const debug = ctx?.getExtension('WEBGL_debug_renderer_info');
    const renderer = debug
      ? ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL)
      : 'unknown';
    const frame = () =>
      new Promise((resolve) => requestAnimationFrame(resolve));
    const start = await frame();
    let end = start,
      n = 0;
    while (end - start < 3500) {
      end = await frame();
      n++;
    }
    return { renderer, fps: Number(((1000 * n) / (end - start)).toFixed(1)) };
  });
  console.log(metrics);
} finally {
  await browser.close();
}
