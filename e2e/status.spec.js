const { test, expect } = require('@playwright/test');
const snapshotUrl =
  'https://raw.githubusercontent.com/VIUK-Light/VIUK-Light.github.io/status-data/status-data.json';
const allNormal = {
  website: 'operational',
  omoi: 'operational',
  omoiData: 'operational',
  omoiLive: 'operational',
  omoiFor: 'operational',
  omoiForData: 'operational',
  omoiForLive: 'operational',
};

async function serveSnapshot(page, checks = allNormal, checkedAt = new Date().toISOString()) {
  let requestCount = 0;
  await page.route(snapshotUrl, (route) => {
    requestCount += 1;
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { schemaVersion: 1, checkedAt, checks },
    });
  });
  return () => requestCount;
}

test('homepage header links to the status page without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const stateLink = page
      .getByRole('navigation', { name: 'メインナビゲーション' })
      .getByRole('link', { name: 'ステータス' });
    await stateLink.click();
    await expect(page).toHaveURL(/\/status\.html$/);
    await expect(page.getByRole('heading', { level: 1, name: 'サービスの稼働状況' })).toBeVisible();
    await expect(stateLink).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('#status-summary')).toHaveText('未計測');
  } finally {
    await context.close();
  }
});

test('mobile header is keyboard navigable and status fits 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await serveSnapshot(page);
  await page.goto('/');
  const menu = page.getByRole('button', { name: /^(メニュー|閉じる)$/ });
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  const navLink = page
    .getByRole('navigation', { name: 'メインナビゲーション' })
    .getByRole('link', { name: 'ステータス' });
  for (let i = 0; i < 8 && !(await navLink.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(navLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/status\.html$/);
  await expect(page.locator('#status-summary')).toHaveText('7項目すべて正常です');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('fresh status renders all checks and one timestamp with one request', async ({ page }) => {
  const requestCount = await serveSnapshot(page);
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('7項目すべて正常です');
  await expect(page.locator('[data-status-check][data-state=operational]')).toHaveCount(7);
  await expect(page.locator('#status-checked-at')).toBeVisible();
  expect(requestCount()).toBe(1);
});

test('degraded, unknown and operational checks stay distinct', async ({ page }) => {
  const { omoiForData, ...rest } = allNormal;
  await serveSnapshot(page, { ...rest, omoiLive: 'degraded' });
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('1項目で異常を確認しました');
  await expect(page.locator('[data-status-check=omoiLive]')).toHaveText('応答を確認できず');
  await expect(page.locator('[data-status-check=omoiForData]')).toHaveText('未計測');
  await expect(page.locator('[data-status-check=omoiForLive]')).toHaveText('正常');
});

test('stale status displays the last observation without carrying forward green checks', async ({ page }) => {
  await serveSnapshot(page, allNormal, new Date(Date.now() - 91 * 60 * 1000).toISOString());
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('未計測');
  await expect(page.locator('#status-description')).toContainText('90分');
  await expect(page.locator('#status-checked-at')).toBeVisible();
  await expect(page.locator('[data-status-check][data-state=unknown]')).toHaveCount(7);
});

test('snapshot failure is not displayed as an outage', async ({ page }) => {
  await page.route(snapshotUrl, (route) => route.abort());
  await page.goto('/status.html');
  await expect(page.locator('#status-description')).toContainText('取得できませんでした');
  await expect(page.locator('#status-checked-at')).toBeHidden();
  await expect(page.locator('#products .product')).toHaveCount(6);
  await expect(page.locator('[data-status-check]:not([data-state=unknown])')).toHaveCount(0);
});

test('an open tab expires stale status without fetching again', async ({ page }) => {
  const now = new Date('2026-12-21T12:00:00Z');
  await page.clock.install({ time: now });
  const getRequestCount = await serveSnapshot(
    page,
    allNormal,
    new Date(now.getTime() - 89 * 60 * 1000).toISOString(),
  );
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('7項目すべて正常です');
  await page.clock.fastForward(65_000);
  await expect(page.locator('#status-summary')).toHaveText('未計測');
  await expect(page.locator('[data-status-check][data-state=unknown]')).toHaveCount(7);
  expect(getRequestCount()).toBe(1);
});

test('product history separates classroom checks, questions, incomplete periods and recovery', async ({
  page,
}) => {
  const keys =
    'website omoi omoiLive level2 level3 level4 pickup catalog custom cards worksheet printCards school teacher preview entry room dashboard classTools groups present exportAnswers omoiFor omoiForData omoiForLive couples us usEveryone adults selfCare'.split(
      ' ',
    );
  const checks = Object.fromEntries(keys.map((k) => [k, 'operational']));
  const at = Date.now();
  await page.route(snapshotUrl, (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        schemaVersion: 2,
        checkedAt: new Date(at).toISOString(),
        checks,
        elapsedMs: { level3: 155 },
        history: [[Math.floor(at / 1000) - 3600, { dashboard: '-', level3: '+' }]],
      },
    }),
  );
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('30項目すべて正常です');
  await expect(page.locator('.product')).toHaveCount(6);
  const omoi = page.locator('.product').first();
  await omoi.locator('button').click();
  await expect(omoi.locator('.component')).toHaveCount(21);
  await expect(omoi.locator('.component').filter({ hasText: 'Level 3' })).toContainText('155 ms');
  await expect(omoi.getByRole('heading', { name: '授業モード' })).toBeVisible();
  const teacher = omoi.locator('.component').filter({ hasText: '進行画面の配信' });
  await expect(teacher.locator('.rate')).toHaveText('50.00%');
  await expect(teacher.locator('.chart i.degraded')).toHaveCount(1);
  await expect(teacher.locator('.chart i.unknown')).toHaveCount(46);
  await expect(page.locator('#history')).toContainText('授業モード');
  await page.getByRole('button', { name: '30日間' }).click();
  await expect(teacher.locator('.chart i')).toHaveCount(30);
  await teacher.getByRole('slider').press('Home');
  await expect(teacher.locator('.hint')).toContainText('未計測');
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('narrow dark layout keeps the status visible and expands the affected service', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 740 });
  await serveSnapshot(page, { ...allNormal, omoiLive: 'degraded' });
  await page.goto('/status.html');
  await expect(page.locator('.product-row .state').first()).toHaveText('異常');
  const expand = page.getByRole('button', { name: 'すべて開く' });
  await expand.click();
  await expect(page.locator('[data-status-check=omoiLive]')).toBeVisible();
  await page.getByRole('button', { name: '30日間' }).click();
  await expect(page.locator('[data-status-check=omoiLive]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'すべて閉じる' }).click();
  await expect(page.locator('[data-status-check=omoiLive]')).toBeHidden();
});
