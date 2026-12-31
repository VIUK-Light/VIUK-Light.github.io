const { test, expect } = require('@playwright/test');
const snapshotUrl = 'https://viuk-light-dashboard.omoi-live.workers.dev/public/status';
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
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  await expect(page.locator('.product-row .chart').first().locator('i.operational')).toHaveCount(1);
  await expect(page.locator('.axis span')).toHaveText(['0:00', '12:00', '24:00']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('fresh status renders all checks and one timestamp with one request', async ({ page }) => {
  const requestCount = await serveSnapshot(page);
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  await expect(page.locator('[data-status-check][data-state=operational]')).toHaveCount(7);
  await expect(page.locator('#status-checked-at')).toBeVisible();
  await expect(page.locator('#status-description')).toHaveText('現在、確認されている障害はありません。');
  await expect(page.locator('#history')).toBeHidden();
  await expect(page.locator('main')).not.toContainText('計測方法とグラフの見方');
  expect(requestCount()).toBe(1);
});

test('degraded, unknown and operational checks stay distinct', async ({ page }) => {
  const { omoiForData, ...rest } = allNormal;
  await serveSnapshot(page, { ...rest, omoiLive: 'degraded' });
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('現在問題が発生しています');
  await expect(page.locator('[data-status-check=omoiLive]')).toHaveText('応答を確認できず');
  await expect(page.locator('[data-status-check=omoiForData]')).toHaveText('未計測');
  await expect(page.locator('[data-status-check=omoiForLive]')).toHaveText('正常');
});

test('failures show the category shared with the team dashboard', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const failed = { omoi: 'down', omoiLive: 'slow', omoiForLive: 'mismatch', omoiData: 'other', omoiFor: 'toString' };
  const checks = { ...allNormal, ...Object.fromEntries(Object.keys(failed).map((key) => [key, 'degraded'])) };
  await page.route(snapshotUrl, (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        schemaVersion: 1,
        checkedAt: new Date().toISOString(),
        checks,
        // A category without a failed check must not turn a healthy item into an outage.
        faults: { ...failed, website: 'down' },
      },
    }),
  );
  await page.goto('/status.html');
  await page.getByRole('button', { name: 'すべて開く' }).click();
  const badge = (key) => page.locator('[data-status-check=' + key + ']');
  await expect(badge('omoi')).toHaveText('停止・接続エラー');
  await expect(badge('omoiLive')).toHaveText('応答遅延');
  await expect(badge('omoiForLive')).toHaveText('通信仕様の不一致');
  await expect(badge('omoiData')).toHaveText('内容・動作の異常');
  await expect(badge('omoiFor')).toHaveText('応答を確認できず');
  await expect(badge('website')).toHaveText('正常');
  await expect(page.locator('#status-description')).toContainText('Live 設定 API（共通）：通信仕様の不一致');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('stale status displays the last observation without carrying forward green checks', async ({ page }) => {
  await serveSnapshot(page, allNormal, new Date(Date.now() - 11 * 60 * 1000).toISOString());
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('未計測');
  await expect(page.locator('#status-description')).toContainText('最新の稼働状況を確認できません');
  await expect(page.locator('#status-checked-at')).toBeVisible();
  await expect(page.locator('[data-status-check][data-state=unknown]')).toHaveCount(7);
});

test('snapshot failure is not displayed as an outage', async ({ page }) => {
  await page.route(snapshotUrl, (route) => route.abort());
  await page.goto('/status.html');
  await expect(page.locator('#status-description')).toContainText('取得できませんでした');
  await expect(page.locator('#status-checked-at')).toBeHidden();
  await expect(page.locator('.product-name strong')).toHaveText(['Omoi', 'Omoi for Series', '公式サイト']);
  await expect(page.locator('#details-series .component')).toHaveCount(8);
  await expect(page.locator('[data-status-check]:not([data-state=unknown])')).toHaveCount(0);
});

test('an open tab expires stale status without fetching again', async ({ page }) => {
  const now = new Date('2026-12-21T12:00:00Z');
  await page.clock.install({ time: now });
  const getRequestCount = await serveSnapshot(
    page,
    allNormal,
    new Date(now.getTime() - 9 * 60 * 1000).toISOString(),
  );
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  await page.clock.fastForward(65_000);
  await expect(page.locator('#status-summary')).toHaveText('未計測');
  await expect(page.locator('[data-status-check][data-state=unknown]')).toHaveCount(7);
  expect(getRequestCount()).toBe(1);
});

const originalKeys = [
  'website', 'omoi', 'omoiLive', 'level2', 'level3', 'level4', 'pickup', 'catalog', 'custom', 'cards',
  'worksheet', 'printCards', 'school', 'teacher', 'preview', 'entry', 'room', 'dashboard', 'classTools',
  'groups', 'present', 'exportAnswers', 'omoiFor', 'omoiForData', 'omoiForLive', 'couples', 'us',
  'usEveryone', 'adults', 'selfCare',
];

test('v3.1 checks appear on first measurement without changing previous days', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const at = Date.parse('2027-01-01T12:00:00+09:00');
  await page.clock.setFixedTime(new Date(at));
  const lessons = [
    'lessonLibrary', 'lessonTemplates', 'lessonCards', 'lessonEditor',
    'lessonDecks', 'sharedLessons', 'lessonStorage', 'kidsPreparation',
  ];
  const columns = [...originalKeys, 'kids', 'kidsCards', 'schoolHome', 'kidsSchool', 'teens', ...lessons];
  const checks = Object.fromEntries(originalKeys.map((key) => [key, 'operational']));
  const snapshot = {
    schemaVersion: 2, checkedAt: new Date(at).toISOString(), columns, checks,
    history: [[at / 1000 - 86400, '+'.repeat(30)], [at / 1000 - 300, '+'.repeat(30) + '.....']],
    faults: { teens: 'down', lessonStorage: 'down' },
  };
  await page.route(snapshotUrl, (route) => route.fulfill({ headers: cors, json: snapshot }));
  await page.goto('/status.html');
  await expect(page.locator('.check-count')).toHaveText(['21項目', '8項目', '1項目']);
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  Object.assign(checks, { kids: 'operational', kidsCards: 'operational', schoolHome: 'operational', kidsSchool: 'operational' });
  await page.locator('#refresh').click();
  await expect(page.locator('.check-count')).toHaveText(['25項目', '8項目', '1項目']);
  for (const key of lessons) checks[key] = 'operational';
  checks.lessonStorage = 'degraded';
  checks.teens = 'degraded';
  await page.locator('#refresh').click();
  await expect(page.locator('.check-count')).toHaveText(['33項目', '9項目', '1項目']);
  await expect(page.locator('#status-description')).toContainText('Teens · トップページ・物語データ：停止・接続エラー');
  await page.locator('#expand').click();
  await expect(page.locator('[data-status-check=teens]')).toBeVisible();
  await expect(page.locator('#details-omoi .category')).toHaveText([
    '基本サービス', '質問データ', 'カード・教材', '学校・若者向け', 'Omoi Live', '授業モード',
    'Omoi Kids', 'Omoi School', 'Omoi Kids for school', '授業準備',
  ]);
  await expect(page.locator('[data-status-check=lessonStorage]')).toHaveText('停止・接続エラー');
  await expect(page.locator('[data-status-check=lessonEditor]')).toHaveText('正常');
  await expect(page.locator('#history')).toContainText('授業準備 · 共有先ストレージの接続');
  await expect(page.locator('[data-status-check=kidsCards]')).toHaveText('正常');
  await expect(page.locator('.product-row').first().locator('i.operational')).toHaveCount(1);
  await expect(page.locator('#history')).toContainText('Teens');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator('#previous-day').click();
  await expect(page.locator('.check-count')).toHaveText(['21項目', '8項目', '1項目']);
  await expect(page.locator('.product-row .rate')).toHaveText(Array(3).fill('100.00%'));
  await page.locator('#today').click();
  await expect(page.locator('[data-status-check=teens]')).toBeVisible();
});

test('product history separates classroom checks, questions, incomplete periods and recovery', async ({
  page,
}) => {
  const keys = originalKeys;
  const checks = Object.fromEntries(keys.map((k) => [k, 'operational']));
  const at = Date.parse('2026-12-21T12:00:00+09:00');
  await page.clock.setFixedTime(new Date(at));
  await page.route(snapshotUrl, (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: {
        schemaVersion: 2,
        checkedAt: new Date(at).toISOString(),
        checks,
        elapsedMs: { level3: 155 },
        columns: keys,
        history: [
          [
            Math.floor(at / 1000) - 3600,
            keys.map((k) => (k === 'dashboard' ? '-' : k === 'level3' ? '+' : '.')).join(''),
          ],
        ],
      },
    }),
  );
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  await expect(page.locator('.product-name strong')).toHaveText(['Omoi', 'Omoi for Series', '公式サイト']);
  await expect(page.locator('.check-count')).toHaveText(['21項目', '8項目', '1項目']);
  await expect(page.locator('[data-status-check]')).toHaveCount(30);
  const omoi = page.locator('.product').first();
  await omoi.locator('button').click();
  await expect(omoi.locator('.component')).toHaveCount(21);
  for (const depth of ['低', '中', '高']) {
    await expect(omoi.getByText(depth, { exact: true })).toBeVisible();
  }
  await expect(omoi).not.toContainText('Level ');
  await expect(omoi.locator('.component').filter({ hasText: '中' })).toContainText('155 ms');
  await expect(omoi.getByRole('heading', { name: '授業モード' })).toBeVisible();
  const teacher = omoi.locator('.component').filter({ hasText: '進行画面の配信' });
  await expect(teacher.locator('.rate')).toHaveText('50.00%');
  await expect(teacher.locator('.chart i')).toHaveCount(288);
  await expect(teacher.locator('.chart i.degraded')).toHaveCount(1);
  await expect(teacher.locator('.chart i.unknown')).toHaveCount(286);
  await expect(page.locator('#history')).toContainText('Omoi（授業モード · 進行画面の配信）');
  await page.getByRole('button', { name: '90日間' }).click();
  await expect(teacher.locator('.chart i')).toHaveCount(90);
  await teacher.getByRole('slider').press('Home');
  await expect(teacher.locator('.hint')).toContainText('未計測');
  await page.setViewportSize({ width: 320, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('JST date selection isolates each day, covers 90 dates and excludes future slots', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const midnight = Date.parse('2026-12-21T00:00:00+09:00');
  const day = 86400000;
  await page.clock.setFixedTime(new Date(midnight + 60000));
  const codes = Object.fromEntries(Object.keys(allNormal).map((k) => [k, '+']));
  await page.route(snapshotUrl, (route) => route.fulfill({
    headers: cors, json: {
      schemaVersion: 1, checkedAt: new Date(midnight).toISOString(), checks: allNormal, elapsedMs: {website: 19},
      history: [
        [(midnight - 90 * day) / 1000, {website: '-'}],
        [(midnight - 89 * day) / 1000, codes],
        [(midnight - day) / 1000, codes],
        [(midnight - 300000) / 1000, {...codes, website: '-'}],
      ],
    },
  }));
  await page.goto('/status.html');
  const picker = page.getByLabel('表示日', {exact: true});
  const row = page.locator('.product-row').last();
  const bars = row.locator('.chart i');
  await expect(picker).toHaveValue('2026-12-21');
  await expect(picker).toHaveAttribute('min', '2026-09-23');
  await expect(picker).toHaveAttribute('max', '2026-12-21');
  await expect(page.getByRole('button', {name:'翌日'})).toBeDisabled();
  await expect(bars).toHaveCount(288);
  await expect(bars.first()).toHaveClass('operational');
  await expect(row.locator('.rate')).toHaveText('100.00%');
  await expect(page.locator('#history')).toBeEmpty();
  await page.getByRole('button', {name:'前日'}).click();
  await expect(picker).toHaveValue('2026-12-20');
  await expect(row.locator('.rate')).toHaveText('50.00%');
  await expect(bars.last()).toHaveClass('degraded');
  await expect(row.locator('.state')).toHaveText('異常');
  await expect(page.locator('#history .incident')).toHaveCount(1);
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  await expect(page.locator('.duration')).toHaveCount(0);
  await page.getByRole('button', {name:'再読み込み'}).click();
  await expect(picker).toHaveValue('2026-12-20');
  await page.getByRole('button', {name:'翌日'}).click();
  await expect(picker).toHaveValue('2026-12-21');
  await picker.fill('2026-11-02');
  await expect(row.locator('.rate')).toHaveText('—');
  await expect(row.locator('.state')).toHaveText('未計測');
  await expect(page.locator('#date-note')).toContainText('計測記録はありません');
  await page.getByRole('button', { name: '90日間' }).click();
  await expect(bars).toHaveCount(90);
  await expect(row.locator('.rate')).toHaveText('75.00%');
  await expect(bars.first()).toHaveClass('operational');
  const slider = row.getByRole('slider');
  await slider.press('Home');
  await slider.press('Enter');
  await expect(picker).toHaveValue('2026-09-23');
  await expect(page.getByRole('button', {name:'前日'})).toBeDisabled();
  await page.getByRole('button', { name: '今日' }).click();
  await expect(picker).toHaveValue('2026-12-21');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('a past resolution applies to the failed check and product without erasing the outage', async ({page}) => {
  const now = Date.parse('2026-12-22T07:30:00+09:00');
  const failed = Date.parse('2026-12-21T21:50:00+09:00');
  await page.clock.setFixedTime(new Date(now));
  const columns = ['omoi', 'level2', 'level3'];
  const checks = Object.fromEntries(columns.map((k) => [k, 'operational']));
  const history = [[failed / 1000, '+-+'], [failed / 1000 + 300, '+++']];
  let resolved = { level2: [[failed, failed + 278415]] };
  await page.route(snapshotUrl, (r) => r.fulfill({
    headers: cors, json: { schemaVersion: 2, checkedAt: new Date(now).toISOString(), checks, columns, history, resolved },
  }));
  await page.goto('/status.html');
  await page.getByRole('button', {name: '前日'}).click();
  await expect(page.locator('.state-label')).toHaveText('1日前の結果');
  const product = page.locator('.product-row').first();
  const low = page.locator('[data-status-check=level2]');
  await product.locator('button').click();
  await expect(product.locator('.state')).toHaveText('解決済み');
  await expect(low).toHaveText('解決済み');
  await expect(page.locator('[data-status-check=level3]')).toHaveText('正常');
  await expect(product.locator('.chart i.partial')).toHaveCount(1);
  await expect(page.locator('#history .incident')).toHaveCount(1);
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(low).toBeVisible();
  await expect(page.locator('.component').filter({has: low}).locator('.rate')).toHaveText('50.00%');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect.poll(() => !!live).toBeTruthy();
  // A recurrence after the resolution can fall within the very same chart bar.
  history.splice(1, 0, [failed / 1000 + 280, '+-+']);
  live.send('sample');
  await expect(low).toHaveText('異常あり');
  await expect(product.locator('.state')).toHaveText('異常');
  resolved.level2.push([failed + 280000, failed + 299000]);
  live.send('changed');
  await expect(low).toHaveText('解決済み');
  await expect(product.locator('.state')).toHaveText('解決済み');
  history.push([failed / 1000 + 600, '++-']);
  live.send('sample');
  await expect(product.locator('.state')).toHaveText('異常');
  await expect(low).toHaveText('解決済み');
  await expect(page.locator('[data-status-check=level3]')).toHaveText('異常あり');
  resolved = {};
  live.send('changed');
  await expect(low).toHaveText('異常あり');
  await page.getByRole('button', {name:'今日'}).click();
  await expect(low).toHaveText('正常');
});

test('an open daily view rolls over at midnight in Japan', async ({page}) => {
  const before = new Date('2026-12-31T14:59:58Z');
  await page.clock.install({time:before});
  await serveSnapshot(page, allNormal, before.toISOString());
  await page.goto('/status.html');
  await expect(page.locator('#status-date')).toHaveValue('2026-12-31');
  await page.clock.fastForward(3000);
  await expect(page.locator('#status-date')).toHaveValue('2027-01-01');
  await expect(page.locator('.product-row .rate').first()).toHaveText('—');
  await page.getByRole('button',{name:'前日'}).click();
  await expect(page.locator('.product-row .rate').first()).toHaveText('100.00%');
});

test('Omoi for Series groups four editions and counts each shared check once', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const checks = {
    ...allNormal,
    omoiFor: 'degraded',
    couples: 'operational',
    us: 'operational',
    usEveryone: 'operational',
    adults: 'operational',
    selfCare: 'operational',
  };
  await page.route(snapshotUrl, (route) =>
    route.fulfill({ headers: cors, json: { schemaVersion: 2, checkedAt: new Date().toISOString(), checks } }),
  );
  await page.goto('/status.html');
  const product = page.locator('.product').filter({ hasText: 'Omoi for Series' });
  const details = product.locator('.components');
  await expect(product.locator('.product-row .state')).toHaveText('異常');
  await expect(product.locator('.product-row .metric-label')).toBeVisible();
  await expect(page.locator('.product-row .metric-label')).toHaveText(['稼働率', '稼働率', '稼働率']);
  await expect(product.locator('.product-row .rate')).toHaveText('87.50%');
  await expect(page.locator('#status-description')).toHaveText('Omoi for Series（共通トップページ）');
  await expect(page.locator('#history')).toContainText('Omoi for Series（共通トップページ）');
  await expect(details).toBeHidden();
  await product.getByRole('button').press('Enter');
  await expect(details.getByRole('heading')).toHaveText(['共通機能', 'Couples', 'Us', 'Adults', 'Self-Care']);
  await expect(details.locator('[data-status-check=omoiFor]')).toHaveCount(1);
  await expect(details.locator('[data-status-check=usEveryone]')).toBeVisible();
  await expect(details.locator('.component')).toHaveCount(8);
  await expect(details.locator('.component .metric-label:visible')).toHaveText(Array(8).fill('成功率'));
  await expect(page.locator('#details-omoi')).toBeHidden();
  await page.getByRole('button', { name: '90日間' }).click();
  await expect(product.locator('.product-row .chart i')).toHaveCount(90);
  await expect(details).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'すべて開く' }).click();
  await expect(page.locator('.component:visible')).toHaveCount(30);
  await page.getByRole('button', { name: 'すべて閉じる' }).click();
  await expect(details).toBeHidden();
});

test('narrow dark layout keeps the status visible and expands the affected service', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 320, height: 740 });
  await serveSnapshot(page, { ...allNormal, omoiLive: 'degraded' });
  await page.goto('/status.html');
  await expect(page.locator('.product-row .state').first()).toHaveText('異常');
  await expect(page.locator('.product-name strong')).toHaveText(['Omoi', 'Omoi for Series', '公式サイト']);
  await expect(page.locator('#details-series .component')).toHaveCount(3);
  const expand = page.getByRole('button', { name: 'すべて開く' });
  await expand.click();
  await expect(page.locator('[data-status-check=omoiLive]')).toBeVisible();
  await page.getByRole('button', { name: '90日間' }).click();
  await expect(page.locator('[data-status-check=omoiLive]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'すべて閉じる' }).click();
  await expect(page.locator('[data-status-check=omoiLive]')).toBeHidden();
});

const publicFeed = 'https://viuk-light-dashboard.omoi-live.workers.dev/public/incidents';
const cors = { 'access-control-allow-origin': '*' };
let live;
test.beforeEach(async ({ page }) => {
  live = undefined;
  await page.route(publicFeed + '*', (r) => r.fulfill({ headers: cors, json: [] }));
  await page.routeWebSocket(publicFeed.replace('https:', 'wss:'), (ws) => {
    live = ws;
  });
});

test('automatic notices are updated live, archived, paged and withdrawn', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 790 });
  await serveSnapshot(page);
  const at = Date.now() - 3600000;
  const initial = {
    id: 'new',
    title: '授業モードでの遅延',
    affected: ['omoi'],
    impact: 'unconfirmed',
    updates: [{ at, stage: 'detected', message: 'システムが異常を発見しました。30分以内に対応します。' }],
  };
  let data = [initial];
  await page.route(publicFeed + '*', (r) => {
    const before = Number(new URL(r.request().url()).searchParams.get('before'));
    return r.fulfill({
      headers: cors,
      json: data.filter((d) => !before || d.updates[0].at < before).slice(0, 10),
    });
  });
  await page.goto('/status.html');
  const open = page.locator('#open-list');
  const history = page.locator('#past-list');
  await expect(open).toContainText('自動検知・確認待ち');
  await expect(page.locator('#response-summary')).toHaveText('現在問題が発生しています');
  await expect(open).toContainText('システムが異常を発見しました。30分以内に対応します。');
  await expect(page.locator('#status-summary')).toBeHidden();
  await expect(page.locator('#response-summary')).toBeVisible();
  await expect.poll(() => !!live).toBeTruthy();
  initial.updates.unshift({ at: at + 2000, stage: 'identified', message: '復旧作業中です。' });
  live.send('changed');
  await expect(open).toContainText('原因特定');
  initial.updates.unshift({ at: at + 5000, stage: 'resolved', message: '復旧しました。' });
  data.push(
    ...Array.from({ length: 10 }, (_, i) => ({
      ...initial,
      id: String(i),
      title: '過去の障害 ' + i,
      updates: [{ at: at - i, stage: 'resolved', message: '終了' }],
    })),
  );
  live.send('changed');
  await expect(page.locator('#open-incidents')).toBeHidden();
  await expect(page.locator('#status-summary')).toBeVisible();
  await expect(history.locator('summary')).toHaveCount(10);
  await history.locator('summary').first().click();
  await expect(history.locator('details[open] li')).toHaveCount(3);
  await page.locator('#older').click();
  await expect(history.locator('summary')).toHaveCount(11);
  await expect(history.locator('details[open]')).toContainText('復旧しました。');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  data = [];
  live.send('changed');
  await expect(history).toHaveText('解決済みの障害はありません。');
});
test('affected editions stay under Omoi for Series in ongoing and past incidents', async ({ page }) => {
  await serveSnapshot(page);
  const at = Date.now();
  const item = {
    id: 'series',
    title: '接続の遅延',
    affected: ['omoi', 'couples', 'us', 'teens'],
    impact: 'degraded',
    updates: [{ at, stage: 'investigating', message: '調査中です。' }],
  };
  await page.route(publicFeed, (r) => r.fulfill({ headers: cors, json: [item] }));
  await page.goto('/status.html');
  const affected = 'Omoi、Omoi for Series（Couples、Us、Teens）';
  await expect(page.locator('#open-list')).toContainText(affected);
  item.updates.unshift({ at: at + 1000, stage: 'resolved', message: '復旧しました。' });
  await page.getByRole('button', { name: '再読み込み' }).click();
  await page.locator('#past-list summary').click();
  await expect(page.locator('#past-list details[open]')).toContainText(affected);
});
test('missing publication feed is distinct from an empty history', async ({ page }) => {
  await serveSnapshot(page);
  await page.route(publicFeed, (r) => r.fulfill({ status: 503, headers: cors }));
  await page.goto('/status.html');
  await expect(page.locator('#notice-error')).toBeVisible();
  await expect(page.locator('#past-list')).toHaveText('履歴を取得できませんでした。');
  await expect(page.locator('#status-summary')).toHaveText('自動計測では異常はありません');
});

test('an open graph picks up measurements on push and after five minutes', async ({ page }) => {
  const now = new Date('2026-12-21T12:00:00Z');
  await page.clock.install({ time: now });
  let requests = 0;
  await page.route(snapshotUrl, (r) => {
    requests++;
    return r.fulfill({
      headers: cors,
      json: {
        schemaVersion: 1,
        checkedAt: now.toISOString(),
        checks: { ...allNormal, omoi: requests === 2 ? 'degraded' : 'operational' },
      },
    });
  });
  await page.goto('/status.html');
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  await expect.poll(() => !!live).toBeTruthy();
  await page.locator('.product-name').first().click();
  live.send('sample');
  await expect(page.locator('#status-summary')).toHaveText('現在問題が発生しています');
  await expect(page.locator('#details-omoi')).toBeVisible();
  await page.clock.fastForward(5 * 60000);
  await expect(page.locator('#status-summary')).toHaveText('完全に稼働中です');
  expect(requests).toBe(3);
});
