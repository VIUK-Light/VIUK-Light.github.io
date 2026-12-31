const { test, expect } = require('@playwright/test');

test('the Omoi and Series indexes, contents and page links follow the same reading order', async ({ page }) => {
  for (const product of ['omoi', 'omoi-for']) {
    const overview = product + '-docs.html';
    await page.goto('/' + overview);
    const links = await page.locator('[data-doc-overview-index] a').evaluateAll(items =>
      items.map(link => link.getAttribute('href')));
    const order = [overview, ...links];
    const pages = await page.evaluate(async paths => Promise.all(paths.map(async path => {
      const html = await fetch(path).then(response => response.text());
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const hrefs = selector => [...doc.querySelectorAll(selector)].map(a => a.getAttribute('href'));
      return {
        contents: hrefs('[data-doc-link]:not([href*="#"])'),
        neighbors: hrefs('.document-pagination a'),
      };
    })), order);
    for (const [index, { contents, neighbors }] of pages.entries()) {
      expect(contents, order[index]).toEqual(order);
      expect(neighbors, order[index]).toEqual([order[index - 1], order[index + 1]].filter(Boolean));
    }
  }
});

test('Series history lists dated releases and distinguishes the three-category tag from launch', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/omoi-for-docs.html');
  await page.getByText('Omoi for Seriesの目次', { exact: true }).click();
  const filter = page.getByLabel('目次を検索');
  const history = page.locator('[data-doc-link]:visible', { hasText: 'バージョン履歴' });
  await filter.fill('更新履歴');
  await expect(history).toBeVisible();
  await filter.fill('v1.00');
  await expect(history).toBeVisible();
  await filter.fill('v3.1');
  await expect(history).toBeVisible();
  await filter.fill('v3.0.3');
  await expect(history).toBeVisible();
  await history.click();
  await expect(page).toHaveURL(/omoi-for-version-history\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('バージョン履歴');
  const entries = page.locator('.version-history section');
  const base = 'https://github.com/VIUK-Light/Omoi-for-Series/';
  const releases = [
    ['v3.1', '2027-01-01'],
    ['v3.0.3', '2026-12-27'],
    ['v3.0.2', '2026-12-26'],
    ['v3.0.1', '2026-12-24'],
    ['v3.0.0', '2026-12-20'],
    ['v2.1.1', '2026-11-08'],
    ['v2.1.0', '2026-11-05'],
    ['v2.0.0', '2026-10-17'],
    ['v1.00', '2026-10-15'],
  ];
  await expect(page.locator('.docs-lead a')).toHaveAttribute('href', '#v3.1');
  await expect(entries).toHaveCount(releases.length);
  await expect(entries.first()).toContainText('Teens');
  await expect(entries.first()).toContainText('おしゃべり時計');
  await expect(entries.nth(1)).toContainText('恋の相談室');
  await expect(entries.nth(2)).toContainText('この設定で遊ぶ');
  const snapshot = '7f6f61ad8c5d3c3715aa2d5ea9a3963b10f5b151';
  await expect(entries.first().locator('a[href*="/compare/"]')).toHaveAttribute('href', base + 'compare/v3.0.3...' + snapshot);
  await expect(entries.nth(1).locator('a[href*="/compare/"]')).toHaveAttribute('href', base + 'compare/v3.0.2...v3.0.3');
  for (const [i, [version, date]] of releases.entries()) {
    const entry = entries.nth(i);
    await expect(entry.locator('h2')).toHaveAttribute('id', version);
    await expect(entry.locator('h2 time')).toHaveAttribute('datetime', date);
    const source = version === 'v3.1' ? 'tree/' + snapshot : (version === 'v1.00' ? 'tree/' : 'releases/tag/') + version;
    await expect(entry.locator('.version-source a.external:not([href*="/compare/"])')).toHaveAttribute('href', base + source);
  }
  await page.locator('.page-toc summary').click();
  await page.locator('.page-toc').getByRole('link', { name: 'v3.0.3', exact: true }).click();
  await expect(page).toHaveURL(/#v3\.0\.3$/);
  await expect(entries.nth(1).locator('h2')).toBeInViewport();
  await page.locator('.page-toc').getByRole('link', { name: 'v1.00', exact: true }).click();
  await expect(entries.last().locator('h2')).toBeInViewport();
  await expect(entries.last()).toContainText(/Couples.*Family.*Friends/);
  await expect(entries.last()).toContainText(/Couplesが701問、FamilyとFriendsが各200問/);
  await expect(entries.last().locator('p time')).toHaveAttribute('datetime', '2026-08-25');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('the history contents highlight the selected version when the last two headings both fit', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 930 });
  await page.goto('/omoi-for-version-history.html#v1.00');
  const current = page.locator('.page-toc [aria-current="location"]');
  await expect(page.locator('h2[id="v2.0.0"]')).toBeInViewport();
  await expect(current).toHaveText('v1.00');
  await page.locator('.page-toc a[href="#v2.0.0"]').click();
  await expect(current).toHaveText('v2.0.0');
  await page.goBack();
  await expect(current).toHaveText('v1.00');

  // Scrolling does not clear the fragment. The old heading still fits below the new one.
  await page.locator('h2[id="v2.1.0"]').evaluate(heading =>
    heading.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await expect(page).toHaveURL(/#v1\.00$/);
  await expect(page.locator('h2[id="v1.00"]')).toBeInViewport();
  await expect(current).toHaveText('v2.1.0');

  // Font loading can leave part of the footer just beyond the viewport after a jump.
  await page.locator('.docs-footer').evaluate(footer => {
    const { top, height } = footer.getBoundingClientRect();
    window.scrollBy({ top: top + height / 2 - window.innerHeight, behavior: 'instant' });
  });
  await expect(current).toHaveText('v1.00');
  // A small correction in either direction still leaves the last section in view.
  await page.evaluate(async () => {
    window.scrollBy({ top: -2, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect(page.locator('.docs-footer')).toBeInViewport();
  await expect(current).toHaveText('v1.00');
});

test('the Series history and links to individual versions work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  await page.goto('/omoi-for.html#resources');
  await page.locator('#resources').getByRole('link', { name: 'バージョン履歴' }).click();
  await page.locator('.page-toc a[href="#v3.0.0"]').click();
  await expect(page).toHaveURL(/omoi-for-version-history\.html#v3\.0\.0$/);
  const version = page.locator('h2[id="v3.0.0"]');
  await expect(version).toBeInViewport();
  await page.reload();
  await expect(version).toBeInViewport();
  await page.locator('.version-history a[href="omoi-for-us-guide.html#choose"]').click();
  await expect(page.locator('#choose')).toBeInViewport();
  await page.goto('/omoi-for-version-history.html#after-v3.0.1');
  await expect(page.locator('h2[id="v3.0.2"]')).toBeInViewport();
  await page.close();
});

test('Series reading guides filter on mobile by series and multiple terms without changing the URL', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi-for-docs.html');
  await page.locator('.docs-hero').getByRole('link', { name: /質問とお題を探す/ }).click();
  const filter = page.getByRole('search', { name: /質問集/ });
  const series = filter.getByLabel('シリーズ');
  const topic = filter.getByLabel('話題・場面');
  const results = page.locator('#reading-list [data-series]:visible > a');
  await expect(results).toHaveCount(10);
  await topic.fill('クイズ　おやつ');
  await expect(results).toHaveCount(1);
  const subject = page.locator('#reading-list [data-match]');
  await expect(subject).toBeVisible();
  await expect(subject).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/couples/quiz/#group-6');
  await topic.fill('通話');
  await expect(results).toHaveCount(2);
  await series.selectOption('us');
  await expect(results).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/us/discord/');
  await topic.fill('通話　遠距離');
  await expect(results).toHaveCount(0);
  await expect(filter.getByRole('status')).toContainText('該当する質問集がありません');
  await series.selectOption('couples');
  await expect(results).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/couples/long-distance/');
  await topic.press('Enter');
  await expect(page).toHaveURL(/\/omoi-for-question-catalog\.html$/);
  await filter.getByRole('button', { name: '条件をクリア' }).click();
  await expect(results).toHaveCount(10);
  await topic.fill('友達');
  await expect(results).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/us/friends/');
  await topic.fill('Ｄｉｓｃｏｒｄ');
  await expect(results).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/us/discord/');
});

test('the Live guide shows the host and guest screens and leads to the reveal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi-for-docs.html');
  await page.getByRole('link', { name: /^招待する/ }).click();
  await expect(page.locator('#join ~ .docs-media-grid img')).toHaveCount(2);
  await expect(page.locator('#start ~ table tr').first()).toContainText(/招待された人.*この設定で遊ぶ.*ホスト.*問いを選ぶ/);
  const example = page.locator('#start ~ details');
  await example.locator('summary').press('Enter');
  await expect(example.getByRole('img', { name: /この設定で遊ぶ/ })).toBeVisible();
  await expect(example.getByRole('img', { name: /問いを選ぶ/ })).toBeVisible();
  await page.locator('#reveal ~ details summary').click();
  await expect(page.locator('#reveal ~ details img')).toBeVisible();
  await page.getByRole('link', { name: 'ふたりの話・恋の相談室' }).click();
  await expect(page.locator('#together')).toBeInViewport();
  await expect(page.locator('#together ~ .docs-media-grid img')).toHaveCount(2);
  await expect(page.locator('#quiz + p')).toHaveText(/部屋を作り.*待機画面.*何問遊ぶ？.*5問・10問・20問/);
  await page.locator('#recap ~ details summary').click();
  await expect(page.locator('#recap ~ details img')).toBeVisible();
});

test('Us shows the winning threshold for every group size and round setting', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/omoi-for-docs.html');
  await page.keyboard.press('/');
  await page.getByLabel('目次を検索').fill('得点 計算');
  await page.getByRole('link', { name: 'なんて答える？の勝ち方' }).click();
  await expect(page).toHaveURL(/omoi-for-us-guide\.html#score$/);
  const calculator = page.locator('#us-score');
  await expect(calculator).toBeInViewport();
  // Both modes count each non-lead player. Their round options differ.
  for (const [size, device, live] of [
    [2, [2, 4, 6], [2, 6, 11]],
    [3, [4, 10, 16], [4, 16, 31]],
    [4, [7, 19, 31], [7, 31, 61]],
    [5, [11, 31, 51], [11, 51, 101]],
    [6, [16, 46, 76], [16, 76, 151]],
  ]) {
    await calculator.getByLabel('遊ぶ人数').selectOption(String(size));
    for (let i = 0; i < 3; i++) {
      await calculator.getByLabel('1台の周回数').selectOption({ index: i });
      await calculator.getByLabel('Liveの周回数').selectOption({ index: i });
      await expect(calculator.locator('[data-points="device"]')).toContainText('、' + device[i] + '点以上で勝ち');
      await expect(calculator.locator('[data-points="live"]')).toContainText('、' + live[i] + '点以上で勝ち');
    }
  }
  await expect(calculator.getByRole('status')).toContainText('全60問・300点満点');
});

test('the complete reading list and a worked example remain available without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/omoi-for-question-catalog.html');
  await expect(page.locator('#reading-filter')).toBeHidden();
  await expect(page.locator('#reading-list').getByRole('link')).toHaveCount(10);
  await expect(page.locator('#reading-list li a')).toHaveCount(44);
  await page.locator('#reading-list [data-series="self-care"] summary').click();
  await expect(page.locator('#reading-list').getByRole('link', { name: /自分に合うペース/ })).toBeVisible();
  await page.getByText('機能から探す', { exact: true }).click();
  await page.locator('[data-doc-link][href$="#score"]').click();
  await expect(page.locator('#us-score')).toBeHidden();
  await expect(page.getByRole('heading', { name: '4人で1周する例' })).toBeVisible();
  await expect(page.getByText(/12点満点。7点で勝ち/)).toBeVisible();
  await page.close();
});

test('Omoi explains how to report a question without requiring knowledge of the internal tools', async ({ page }) => {
  await page.goto('/omoi-docs.html');
  const filter = page.getByLabel('目次を検索');
  await filter.fill('誤字');
  const report = page.locator('[data-doc-link][href="omoi-contributing.html#section-2"]');
  await expect(report).toBeVisible();
  await expect(report).toHaveText('問いを報告');
  for (const term of ['ワークスペース', 'Ｗｏｒｋｓｐａｃｅ']) {
    await filter.fill(term);
    await expect(page.locator('[data-doc-link]:visible')).toHaveCount(2);
  }
  await page.locator('[data-doc-link][href="omoi-data.html#workspace"]').click();
  await expect(page.locator('#workspace')).toBeInViewport();
  const changes = page.locator('section:has(> #workspace)');
  await expect(changes.getByRole('link', { name: /現在の公開差分/ }))
    .toHaveAttribute('href', 'https://omoi.viuk-light.org/データ/質問/workspace.json');
  await expect(changes.getByRole('link', { name: /確認した版/ }))
    .toHaveAttribute('href', /^https:\/\/github\.com\/VIUK-Light\/Omoi\/blob\/[a-f0-9]{40}\/データ\/質問\/workspace\.json$/);
  await page.getByRole('link', { name: '非公開の質問報告', exact: true }).click();
  await expect(page).toHaveURL(/omoi-contributing\.html#section-2$/);
  const instructions = page.locator('section:has(> #section-2)');
  await expect(instructions.locator('#section-2 + p')).toContainText('「問いを報告」');
  await expect(instructions).toContainText('運営者が非公開で確認します');
  await expect(instructions).not.toContainText(/Workspace|ワークスペース/i);
  await expect(instructions).toContainText('投稿した内容は誰でも読めます');
  await expect(instructions.getByRole('link', { name: /質問報告ポリシーを読む/ }))
    .toHaveAttribute('href', 'https://omoi.viuk-light.org/画面/案内/質問報告ポリシー.html');
  await page.goto('/omoi-technical.html#workspace-reports');
  await expect(page.locator('#workspace-reports + p')).toContainText('質問ID・レベル・理由・補足');
});

test('a student can find each classroom answer audience from the mobile contents', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi-docs.html');
  await page.getByText('Omoiの目次', { exact: true }).click();
  await page.getByLabel('目次を検索').fill('公開範囲');
  await page.getByRole('link', { name: '回答の公開範囲', exact: true }).click();
  await expect(page).toHaveURL(/omoi-live\.html#audience$/);
  await expect(page.locator('#audience')).toBeInViewport();
  await expect(page.locator('#audience ~ table th')).toHaveText(['教師のみ', 'クラス全員', 'グループ']);
});

test('the Omoi overview leads from a situation to its guide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [name, path, heading] of [
    ['友達や家族と話す', 'omoi-getting-started', 'はじめる'],
    ['スマホで意見を見せ合う', 'omoi-live', 'Omoi Live'],
    ['小学校低学年の子と話す', 'omoi-kids-guide', 'Omoi Kids'],
    ['授業で使う', 'omoi-school-guide', '学校で使う'],
  ]) {
    await page.goto('/omoi-docs.html');
    const link = page.getByRole('navigation', { name: '使う場面から資料を選ぶ' }).getByRole('link', { name });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(new RegExp(path + '\\.html$'));
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
  }
});

test('the Kids guide lists all 18 numbered cards and is found by age group', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/omoi-docs.html');
  await page.getByText('Omoiの目次', { exact: true }).click();
  await page.getByLabel('目次を検索').fill('低学年');
  await page.locator('[data-doc-link][href="omoi-kids-guide.html"]').click();
  const lists = page.locator('.docs-card-list');
  await expect(lists.locator('li')).toHaveCount(18);
  expect(await lists.evaluateAll(items => items.map(list => list.start))).toEqual([1, 7, 13]);
  await expect(lists.nth(0).locator('li').nth(3)).toContainText('町のお金');
  await expect(lists.nth(2).locator('li').nth(4)).toContainText('みんなの声');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('the Omoi history links every version to its questions', async ({ page }) => {
  const { versions } = require('../assets/omoi/data/versions.json');
  await page.goto('/omoi-version-history.html');
  const entries = page.locator('.version-history section');
  const ids = await entries.locator('h2').evaluateAll(headings => headings.map(heading => heading.id));
  expect(ids).toEqual(['v3.1', 'v3.0.3', 'v3.0.2', 'v3.0.1', 'v3.0.0', 'v2.1', 'v2.0.0', 'v1.0.0', 'v0.1.0']);
  for (const [i, id] of ids.entries()) {
    const version = versions.find(entry => entry.id === id);
    expect(version, id).toBeDefined();
    await expect(entries.nth(i).locator('.version-source a').first()).toHaveAttribute('href', `omoi-question-catalog.html?version=${id}#section-1`);
    if (version.release_date) await expect(entries.nth(i).locator('h2 time')).toHaveAttribute('datetime', version.release_date);
  }
});

test('folded shortcuts open for a matching search and fold again', async ({ page }) => {
  await page.goto('/omoi-docs.html');
  const furigana = page.getByRole('link', { name: '読みやすさ（ふりがな・読み上げ）', exact: true });
  await expect(furigana).toBeHidden();
  const filter = page.getByLabel('目次を検索');
  await filter.fill('読み上げ');
  await expect(furigana).toBeVisible();
  await filter.fill('');
  await expect(furigana).toBeHidden();
  await page.getByText('通常の質問カード', { exact: true }).click();
  await expect(furigana).toBeVisible();
});

test('the mobile contents stay reachable while reading and close on a choice', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/omoi-live.html');
  await page.evaluate(() => scrollTo(0, 3000));
  const contents = page.locator('.docs-mobile-nav');
  const bar = page.getByText('Omoiの目次', { exact: true });
  await expect(bar).toBeInViewport();
  await bar.click();
  await page.getByText('学校と子ども', { exact: true }).click();
  await page.getByRole('link', { name: '回答の公開範囲', exact: true }).click();
  await expect(contents).not.toHaveAttribute('open');
  const heading = page.locator('#audience');
  await expect(heading).toBeInViewport();
  const [barBox, headingBox] = [await bar.boundingBox(), await heading.boundingBox()];
  expect(headingBox.y).toBeGreaterThanOrEqual(barBox.y + barBox.height);
});

test('the last item of the mobile contents fits on the screen at the top of a page', async ({ page }) => {
  const sets = [['/omoi-docs.html', 'Omoiの目次'], ['/omoi-for-docs.html', 'Omoi for Seriesの目次']];
  for (const [path, title, width] of sets.flatMap(set => [320, 610].map(width => [...set, width]))) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(path);
    await page.getByText(title, { exact: true }).click();
    const panel = page.locator('.docs-sidebar-content');
    await panel.evaluate(element => { element.scrollTop = element.scrollHeight; });
    await expect(panel.getByRole('link', { name: 'ヘルプ', exact: true })).toBeInViewport({ ratio: 1 });
    const { y, height } = await panel.boundingBox();
    expect(y + height, path).toBeLessThanOrEqual(700);
  }
});

test('screenshots keep their space before they load', async ({ page }) => {
  await page.route(/\.(png|webp)$/, route => route.abort());
  for (const path of ['/omoi-live.html', '/omoi-for-us-guide.html']) {
    await page.goto(path);
    const heights = await page.locator('.docs-screenshot img').evaluateAll(images => images.map(image => image.getBoundingClientRect().height));
    expect(heights.length).toBeGreaterThan(0);
    expect(Math.min(...heights)).toBeGreaterThan(100);
  }
});

test('each product documentation loads only its own design', async ({ page }) => {
  for (const [path, own, other] of [
    ['/omoi-docs.html', 'omoi-docs.css', 'omoi-for-docs.css'],
    ['/omoi-for-docs.html', 'omoi-for-docs.css', 'omoi-docs.css'],
  ]) {
    await page.goto(path);
    await expect(page.locator(`link[href^="${own}"]`)).toHaveCount(1);
    await expect(page.locator(`link[href^="${other}"]`)).toHaveCount(0);
  }
});

test('documentation follows the color setting of the device', async ({ page }) => {
  for (const path of ['/omoi-docs.html', '/omoi-for-docs.html', '/omoi-for-us-guide.html']) {
    const colors = [];
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      colors.push(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
    }
    expect(colors[0], path).toBe('rgb(255, 255, 255)');
    expect(colors[1], path).not.toBe(colors[0]);
  }
});

test('Series guides start with four illustrated choices and keep desktop contents alongside the text', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 950 });
  await page.goto('/omoi-for-docs.html');
  const start = page.getByRole('navigation', { name: '使う場面から資料を選ぶ' });
  await expect(start.locator('img')).toHaveCount(4);
  expect(await start.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href')))).toEqual([
    'omoi-for-getting-started.html', 'omoi-for-live.html', 'omoi-for-self-care-guide.html', 'omoi-for-print.html',
  ]);
  const toc = await page.locator('.page-toc').boundingBox();
  const article = await page.locator('.docs-article').boundingBox();
  expect(toc.x).toBeGreaterThanOrEqual(article.x + article.width);
  await page.locator('.docs-tasks a[href="omoi-for-live.html#join"]').click();
  await expect(page.locator('#join')).toBeInViewport();
});

test('both January announcements lead from the home page to the matching version', async ({ page }) => {
  for (const [i, product] of ['omoi', 'omoi-for'].entries()) {
    await page.goto('/');
    const link = page.locator('.home-news-link').nth(i);
    const title = await link.locator('.home-news-title').innerText();
    await expect(link.locator('time')).toHaveAttribute('datetime', '2027-01-01');
    await link.click();
    const article = page.locator('#month-2027-01 article:target');
    await expect(article.locator('h3')).toHaveText(title);
    await article.locator('a[href="' + product + '-version-history.html#v3.1"]').click();
    await expect(page.locator('h2:target time')).toHaveAttribute('datetime', '2027-01-01');
  }
});

test('major releases link announcements, illustrated features and detailed histories', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const product of ['omoi', 'omoi-for']) {
    await page.goto('/news.html#20270101-' + product + '-v31');
    const feature = 'news-' + product + '-v31.html';
    if (product === 'omoi-for') {
      await expect(page.locator('article:target').getByRole('link', { name: '新機能を動画で見る' }))
        .toHaveAttribute('href', feature + '#intro-video');
    }
    await page.locator('article:target a[href="' + feature + '"]').click();
    await expect(page.locator('article .org-breadcrumb time')).toHaveAttribute('datetime', '2027-01-01');
    if (product === 'omoi-for') {
      await expect(page.locator('#intro-video time')).toHaveAttribute('datetime', 'PT139S');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    const images = page.locator('article figure img');
    await expect(images.first()).toBeVisible();
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(img => img.decode());
    }
    await page.locator('article footer a[href$="#v3.1"]').click();
    for (const [version, url] of [['v3.1', feature], ['v3.0.0', 'news-' + product + '-v3.html']]) {
      const section = page.locator('.version-history section').filter({ has: page.locator('h2[id="' + version + '"]') });
      expect(await section.locator('h3').count()).toBeGreaterThanOrEqual(2);
      await expect(section.locator('a[href="' + url + '"]')).toBeVisible();
    }
  }
});

test('teachers can find the sharing steps for both school editions on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  for (const [guide, query, image, distribution] of [
    ['omoi-school-guide', '授業セット 共有', 'lesson-finish', '生徒用リンクをコピー'],
    ['omoi-kids-guide', 'Kids 配布', 'kids-lesson-finish', '子どもに配る'],
  ]) {
    await page.goto('/omoi-docs.html');
    await page.getByText('Omoiの目次', { exact: true }).click();
    await page.getByLabel('目次を検索').fill(query);
    await page.locator(`[data-doc-link][href="${guide}.html#lesson-share"]`).click();
    const heading = page.locator('#lesson-share');
    await expect(heading).toBeInViewport();
    const steps = heading.locator('..');
    await expect(steps).toContainText('準備を完了');
    await expect(steps).toContainText(distribution);
    await expect(steps).toContainText('365日');
    const screenshot = steps.locator(`img[src$="/${image}.png"]`);
    await screenshot.scrollIntoViewIfNeeded();
    await expect(screenshot).toHaveJSProperty('naturalWidth', 1280);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
