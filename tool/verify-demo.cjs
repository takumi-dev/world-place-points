const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 820 },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push('External request');
    });
    await page.goto(pathToFileURL('docs/index.html').href);
    await page.waitForFunction(
      () => document.querySelector('#code').value.length > 60,
    );
    const first = await page.locator('#code').inputValue();
    assert.match(await page.locator('#list').innerText(), /France/);
    await page.locator('#add').click();
    assert.match(await page.locator('#list').innerText(), /River Park/);
    assert.notEqual(await page.locator('#code').inputValue(), first);
    await page.locator('#copy').click();
    await page.waitForFunction(
      () => document.getElementById('msg').textContent.length > 0,
    );
    await page.locator('#reset').click();
    await page.waitForFunction(
      (first) => document.getElementById('code').value === first,
      first,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    await page.setViewportSize({ width: 1120, height: 880 });
    await page.screenshot({
      path: 'world-place-points-demo.png',
      fullPage: true,
    });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
