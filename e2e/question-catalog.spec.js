const { test, expect } = require('@playwright/test');
const source = require('../assets/omoi/data/source.json');
const versions = require('../assets/omoi/data/versions.json');
const defaultResult = source.total + '件中 36件を表示';

test('the refreshed catalog supports search, filters, details and pagination', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/omoi-question-catalog.html');

  await expect(page).toHaveTitle('質問カタログ — Omoi Documentation');
  const description = `Omoiの最新${source.total.toLocaleString('ja-JP')}問と過去の公開版を、質問IDやキーワード、深さで検索できます。場面や背景、参照元も確認できます。`;
  for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
    await expect(page.locator(selector)).toHaveAttribute('content', description);
  }
  await expect(page.locator('#questionResultCount')).toHaveText(defaultResult);
  await expect(page.getByRole('link', { name: new RegExp(`^${source.commit.slice(0, 7)}`) })).toHaveAttribute(
    'href', `https://github.com/VIUK-Light/Omoi/tree/${source.commit}`
  );
  await page.getByRole('button', { name: 'さらに読み込む' }).click();
  await expect(page.locator('.question-entry')).toHaveCount(72);

  const depth = page.getByRole('combobox', { name: '深さ', exact: true });
  await expect(depth.locator('option')).toHaveText(['すべて', '深さ：低', '深さ：中', '深さ：高']);
  await depth.selectOption('4');
  await expect(page.locator('#questionResultCount')).toHaveText('368件中 36件を表示');
  await page.getByLabel('上位分類 / category').selectOption('relationships_and_communication');
  await expect(page.locator('#questionResultCount')).toHaveText('105件中 36件を表示');
  await page.getByLabel('配慮度 / sensitivity').selectOption('4');
  await expect(page.locator('.question-entry')).not.toHaveCount(0);
  await expect(page.locator('.question-meta').first()).toContainText('sensitivity: 4');

  await page.getByLabel('上位分類 / category').selectOption('');
  await page.getByLabel('配慮度 / sensitivity').selectOption('');
  await page.getByLabel('キーワード', { exact: true }).fill('relationship-401');
  await expect(page.locator('#questionResultCount')).toHaveText('1件中 1件を表示');
  await expect(page.locator('.question-entry h3')).toHaveText('血のつながりを確かめる？　確かめるかどうかを決める前に、子どもとの暮らしや配偶者との関係について、何を考えておきたい？');
  await expect(page.locator('.question-scenario')).toBeVisible();
  await page.getByText('会話のヒント', { exact: true }).click();
  await expect(page.locator('.question-entry details[open] > summary')).toHaveText('会話のヒント');
  await page.getByText('問いの背景', { exact: true }).click();
  await expect(page.locator('.question-entry details[open] > summary')).toHaveText(['会話のヒント', '問いの背景']);

  await page.getByLabel('キーワード', { exact: true }).fill('該当しない検索語-viuk-catalog');
  await expect(page.locator('#questionResultCount')).toHaveText('0件中 0件を表示');
  await expect(page.locator('#questionCatalogEmpty')).toBeVisible();
  await expect(page.getByRole('button', { name: 'さらに読み込む' })).toBeHidden();
  expect(errors).toEqual([]);
});

test('v3 summaries display and search both paragraphs and bullets', async ({ page }) => {
  await page.goto('/omoi-question-catalog.html');
  const search = page.getByLabel('キーワード', { exact: true });
  const entry = page.locator('.question-entry');
  const summary = entry.locator('details').filter({ has: page.getByText('問いの要点', { exact: true }) });

  const paragraphText = '異性の同僚との会話を仕事の用件に限る人がいる';
  await search.fill(paragraphText);
  await expect(entry.locator('header code')).toHaveText('gender-relations-001');
  await expect(summary.locator('p')).toBeHidden();
  await summary.locator('summary').press('Enter');
  await expect(summary.locator('p')).toBeVisible();
  await expect(summary.locator('p')).toContainText(paragraphText);

  const bulletText = '子どもと自分に血のつながりがあるかは、まだ分からない。';
  await search.fill('未確定のこと ' + bulletText);
  await expect(entry.locator('header code')).toHaveText('relationship-401');
  await summary.locator('summary').click();
  await expect(summary.locator('li').first()).toHaveText('未確定のこと ' + bulletText);

  await search.clear();
  await page.getByRole('combobox', { name: '深さ', exact: true }).selectOption('2');
  await expect(page.locator('#questionResultCount')).toHaveText('351件中 36件を表示');
  await expect(page.getByText('問いの要点', { exact: true })).toHaveCount(0);
});

test('v3.0.2 adds 271 low-depth questions while the previous release remains searchable', async ({ page }) => {
  await page.goto('/omoi-question-catalog.html?version=v3.0.2');
  const count = page.locator('#questionResultCount');
  await expect(count).toHaveText('1020件中 36件を表示');
  await page.getByRole('combobox', { name: '深さ', exact: true }).selectOption('2');
  await expect(count).toHaveText('351件中 36件を表示');
  const search = page.getByLabel('キーワード', { exact: true });
  await search.fill('bridge-036');
  await expect(page.locator('.question-entry h3')).toContainText('話を聞く前にどこまで約束できる？');

  await page.getByLabel('Omoiのバージョン', { exact: true }).selectOption('v3.0.1');
  await expect(count).toHaveText('0件中 0件を表示');
  await search.clear();
  await expect(count).toHaveText('80件中 36件を表示');
});

test('failed data requests show an error without a partial catalog', async ({ page }) => {
  await page.route(`**/assets/omoi/data/versions/${source.commit}/level3.json?*`, route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/omoi-question-catalog.html');

  await expect(page.locator('#questionResultCount')).toHaveText('質問データを読み込めませんでした');
  await expect(page.locator('#questionCatalogEmpty')).toContainText('GitHubの公式データを確認してください');
  await expect(page.getByLabel('キーワード', { exact: true })).toBeDisabled();
  await expect(page.locator('.question-entry')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'さらに読み込む' })).toBeHidden();
  await expect(page.getByLabel('Omoiのバージョン', { exact: true })).toBeEnabled();
  await page.getByLabel('Omoiのバージョン', { exact: true }).selectOption('v1.0.0');
  await expect(page.locator('#questionResultCount')).toHaveText('643件中 36件を表示');
  await expect(page.getByLabel('キーワード', { exact: true })).toBeEnabled();
  await expect(page.locator('#questionVersionSource')).toContainText('表示中：v1.0.0');
});

test('all catalog versions show their own records and provenance', async ({ page }) => {
  await page.goto('/omoi-question-catalog.html');
  const select = page.getByLabel('Omoiのバージョン', { exact: true });
  await expect(select).toBeEnabled();
  await expect(select.locator('option')).toHaveCount(versions.versions.length);
  await expect(select).toHaveValue(versions.default);

  for (const entry of versions.versions) {
    await select.selectOption(entry.id);
    await expect(page.locator('#questionResultCount')).toHaveText(`${entry.total}件中 36件を表示`);
    await expect(page.locator('#questionVersionSource')).toContainText(`表示中：${entry.label}`);
    if (entry.release_date) {
      await expect(page.locator('#questionVersionSource')).toContainText(`公開日：${entry.release_date}`);
    }
    await expect(page.locator('#questionVersionSource a').first()).toHaveAttribute('href', `https://github.com/VIUK-Light/Omoi/tree/${entry.commit}`);
  }
  await select.selectOption('v0.1.0');
  await expect(page.getByLabel('話題カテゴリ / Level').locator('option[value="1"]')).toHaveText('Level 1');
  await expect(page.getByText('問いの要点', { exact: true })).toHaveCount(0);
  await expect(page.locator('#questionVersionNote')).toContainText('IDの重複');
  await page.getByLabel('キーワード', { exact: true }).fill('life-001');
  await expect(page.locator('#questionResultCount')).toHaveText('2件中 2件を表示');

  await select.selectOption('v2.0.0');
  await page.getByLabel('キーワード', { exact: true }).fill('contact-002');
  await expect(page.locator('.question-entry h3')).toHaveText('毎日連絡したいタイプ？');
  await select.selectOption('v2.01');
  await expect(page.locator('.question-entry h3')).toHaveText('親しい人とは、毎日連絡を取りたい？');
  await expect(page.locator('#questionVersionNote')).toContainText('同じコミット');
  await expect(page.locator('#questionVersionNote')).toContainText('v2.1');

  await page.getByLabel('上位分類 / category').selectOption('relationships_and_communication');
  await select.selectOption('v0.1.0');
  await expect(page.getByLabel('上位分類 / category')).toHaveValue('');
  await expect(page.getByLabel('キーワード', { exact: true })).toHaveValue('contact-002');
});

test('the release linked from the Omoi overview opens that release instead of the default', async ({ page }) => {
  await page.goto('/omoi-docs.html');
  const link = page.locator('main a[href*="?version="]');
  const id = new URL(await link.getAttribute('href'), page.url()).searchParams.get('version');
  const entry = versions.versions.find(version => version.id === id);
  expect(entry).toBeDefined();
  expect(id).not.toBe(versions.default);
  await link.click();
  await expect(page.locator('#questionVersion')).toHaveValue(id);
  await expect(page.locator('#questionVersionSource')).toContainText(entry.label);
  await expect(page.locator('#questionVersionSource')).toContainText(`tag: ${entry.tag}`);
  await expect(page.locator('#questionResultCount')).toHaveText(`${entry.total}件中 36件を表示`);
});

test('version links, reload and browser history restore the selected snapshot', async ({ page }) => {
  const select = page.getByLabel('Omoiのバージョン', { exact: true });
  await page.goto('/omoi-question-catalog.html?version=v1.0.0');
  await expect(page.locator('#questionResultCount')).toHaveText('643件中 36件を表示');
  await expect(select).toHaveValue('v1.0.0');
  await page.reload();
  await expect(select).toHaveValue('v1.0.0');
  await expect(page.locator('#questionResultCount')).toHaveText('643件中 36件を表示');

  await select.selectOption('v2.01');
  await expect(page).toHaveURL(/\?version=v2\.01$/);
  await expect(page.locator('#questionResultCount')).toHaveText('906件中 36件を表示');
  await page.goBack();
  await expect(select).toHaveValue('v1.0.0');
  await expect(page.locator('#questionResultCount')).toHaveText('643件中 36件を表示');
  await page.goForward();
  await expect(select).toHaveValue('v2.01');
  await expect(page.locator('#questionVersionSource')).toContainText('表示中：v2.01');

  // Links shared while the catalog followed Beta and main still open the data they named.
  for (const [id, commit] of [
    ['v3', 'cf00baaf1d7a57786b2031ac94cca262cfdd7e02'],
    ['main-fa1f4e3f4d53', 'fa1f4e3f4d5315850574e4fa5189946cb9013970'],
    [versions.default, source.commit],
  ]) {
    await page.goto(`/omoi-question-catalog.html?version=${id}`);
    await expect(select).toHaveValue(id);
    await expect(page.locator('#questionVersionSource a').first()).toHaveAttribute('href', `https://github.com/VIUK-Light/Omoi/tree/${commit}`);
  }

  await page.goto('/omoi-question-catalog.html?version=not-a-version');
  await expect(select).toHaveValue(versions.default);
  await expect(page.locator('#questionResultCount')).toHaveText(defaultResult);
  await expect(page.locator('#questionVersionNote')).toContainText('指定されたバージョンが見つからない');
});

test('switching away from a slow version cannot overwrite the selected version', async ({ page }) => {
  let startRequest;
  let releaseRequest;
  let finishRequest;
  const started = new Promise(resolve => { startRequest = resolve; });
  const released = new Promise(resolve => { releaseRequest = resolve; });
  const finished = new Promise(resolve => { finishRequest = resolve; });
  const oldVersion = versions.versions.find(entry => entry.id === 'v1.0.0');
  const oldSource = require(`../assets/omoi/data/versions/${oldVersion.commit}/source.json`);
  await page.route(`**/versions/${oldVersion.commit}/source.json?*`, async route => {
    startRequest();
    await released;
    // An aborted browser request may have closed before the delayed response.
    await route.fulfill({ json: oldSource }).catch(() => {});
    finishRequest();
  });
  await page.goto('/omoi-question-catalog.html');
  await expect(page.locator('#questionResultCount')).toHaveText(defaultResult);
  const select = page.getByLabel('Omoiのバージョン', { exact: true });
  await select.selectOption('v1.0.0');
  await started;
  await expect(page.locator('#questionCatalogList')).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByLabel('キーワード', { exact: true })).toBeDisabled();
  await select.selectOption('v0.1.0');
  await expect(page.locator('#questionResultCount')).toHaveText('365件中 36件を表示');
  releaseRequest();
  await finished;
  await expect(select).toHaveValue('v0.1.0');
  await expect(page.locator('#questionVersionSource')).toContainText('表示中：v0.1.0');
  await expect(page.locator('#questionResultCount')).toHaveText('365件中 36件を表示');
});
