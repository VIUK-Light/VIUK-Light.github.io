const { test, expect } = require('@playwright/test');
const api = 'https://omoi-live.omoi-live.workers.dev/api/release';
const releaseAt = Date.parse('2026-12-31T15:00:00Z');

const clock = (page, now) => page.route(api, route => route.fulfill({
  headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
  json: { now, releaseAt, version: now >= releaseAt ? '3.1' : '3' },
}));

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('https://challenges.cloudflare.com/**', route => route.abort());
  await page.route('https://viuk-light-contact.omoi-live.workers.dev/**', route => route.abort());
});

test('the already-open home switches without reloading or navigating', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await clock(page, releaseAt - 1800);
  await page.goto('/');
  await expect(page.locator('script[src^="/site-2026/home-feature.js"]')).toHaveCount(1);
  await expect(page.locator('a[href="contact.html"]')).toHaveCount(0);
  await expect(page.locator('a[href="contact.html"]').first()).toBeVisible({timeout: 8000});
  await expect(page.locator('script[src^="/site-2026/"]')).toHaveCount(0);
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => performance.getEntriesByType('navigation').length)).toBe(1);
  expect(errors).toEqual([]);
});

test('an incorrect local clock cannot expose new routes or new catalog data', async ({ page }) => {
  await page.clock.setFixedTime(new Date(releaseAt + 86400000));
  await clock(page, releaseAt - 60000);
  await page.goto('/omoi-for-teens.html');
  await expect(page).toHaveURL('http://127.0.0.1:4195/');
  await expect(page.locator('script[src^="/site-2026/"]').first()).toBeAttached();
  await page.goto('/contact.html?type=report');
  await expect(page).toHaveURL('http://127.0.0.1:4195/');
  const index = page.waitForResponse(response => response.url().includes('/site-2026/assets/omoi/data/versions.json'));
  await page.goto('/omoi-question-catalog.html');
  expect((await index).ok()).toBeTruthy();
  await expect(page.locator('#questionVersion')).toBeEnabled();
});

test('at midnight the contact deep link preserves type, input and destination without sending anything', async ({ page }) => {
  await page.clock.setFixedTime(new Date(releaseAt - 86400000));
  await clock(page, releaseAt);
  await page.goto('/contact.html?type=report');
  await expect(page.locator('#contact-form')).toBeVisible();
  await expect(page.locator('#contact-form')).toHaveAttribute('action', 'https://viuk-light-contact.omoi-live.workers.dev/contact');
  await expect(page.locator('#report-fields')).toBeEnabled();
  await expect(page.locator('input[name="kind"][value="report"]')).toBeChecked();
  const message = page.locator('#contact-form textarea').first();
  await message.fill('送信しないテスト');
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(message).toHaveValue('送信しないテスト');
});

test('new assets, Teens, PDFs and server-only files after the switch', async ({ page, request }) => {
  await clock(page, releaseAt);
  await page.goto('/omoi-for-teens.html');
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('summary').filter({hasText:'第6話'})).toContainText('ほんとにもらえた');
  await page.goto('/omoi-school.html#materials');
  await expect(page.locator('#materials')).toBeVisible();
  const downloads = page.locator('main a[download][href$=".pdf"]');
  await expect(downloads).toHaveCount(3);
  for (const href of await downloads.evaluateAll(links => links.map(link => link.href))) {
    const pdf = await request.head(href);
    expect(pdf.ok()).toBeTruthy();
    expect(pdf.headers()['content-type']).toContain('application/pdf');
  }
  for (const file of ['/.env', '/.git/config', '/worker/contact.mjs', '/playwright.config.js', '/tools/check-site.py', '/assets/.DS_Store']) {
    expect((await request.head(file)).status()).toBe(404);
  }
});

test('Pages date is used when the school network blocks workers.dev', async ({ page }) => {
  await page.route(api, route => route.abort());
  await page.route('**/robots.txt?time=*', route => route.fulfill({ headers: { Date: new Date(releaseAt).toUTCString() }}));
  await page.goto('/contact.html');
  await expect(page.locator('#contact-form')).toBeVisible();
});

test('with JavaScript disabled the existing version remains readable', async ({browser, baseURL}) => {
  const page = await browser.newPage({baseURL, javaScriptEnabled:false});
  try {
    await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('a[href="contact.html"]')).toHaveCount(0);
    await page.goto('/status.html');
    await expect(page.locator('main')).toContainText('JavaScript');
  } finally {
    await page.close();
  }
});
