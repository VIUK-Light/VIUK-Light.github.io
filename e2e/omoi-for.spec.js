const { test, expect } = require('@playwright/test');

const seriesNames = ['Couples', 'Us', 'Adults', 'Self-Care', 'Teens'];

test('the first question can be read, turned and replaced without leaving the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi-for.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Omoi for Series');

  const sample = page.getByRole('group', { name: '質問カードの例' });
  const prompt = sample.locator('[aria-live="polite"]');
  const flip = sample.getByRole('button', { name: '裏を見る' });
  const next = sample.getByRole('button', { name: '次の質問' });
  await expect(prompt).toBeInViewport({ ratio: 1 });
  await expect(next).toBeInViewport();
  await expect(prompt).toHaveText(/海・山・街/, { useInnerText: true });
  await flip.press('Enter');
  await expect(prompt).toHaveText(/どんな時間を\s*過ごしてみたい/, { useInnerText: true });
  await sample.getByRole('button', { name: '表に戻る' }).press('Space');
  await expect(prompt).toHaveText(/海・山・街/, { useInnerText: true });

  const cards = [
    ['Couples', '海・山・街', 'どんな時間を'],
    ['Us', '旅行から帰った', '次に会う日だけは'],
    ['Self-Care', '何を減らしたい', '空いた時間は'],
    ['Self-Care', '天気にたとえると', 'その空の下で'],
  ];
  for (const [name, front, back] of cards) {
    await expect(prompt).toContainText(name, { useInnerText: true });
    await expect(prompt).toContainText(front, { useInnerText: true });
    await flip.click();
    await expect(sample.getByRole('button', { name: '表に戻る' })).toBeVisible();
    await expect(prompt).toContainText(back, { useInnerText: true });
    await expect(prompt).not.toContainText(front, { useInnerText: true });
    await next.click();
    await expect(flip).toBeVisible();
  }
  await expect(prompt).toHaveText(/海・山・街/, { useInnerText: true });
  await expect(sample.locator('[inert]')).toHaveCount(0);
  expect(await sample.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(page).toHaveURL(/\/omoi-for\.html$/);
});

test('the first question and five series work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/omoi-for.html');
  const sample = page.getByRole('group', { name: '質問カードの例' });
  await expect(sample.getByText(/海・山・街/)).toBeVisible();
  await expect(sample.getByRole('button')).toHaveCount(0);
  const series = page.getByRole('region', { name: '誰と遊ぶ？' });
  await expect(series.getByRole('article')).toHaveCount(5);
  await expect(series.getByRole('button')).toHaveCount(0);
  for (const name of seriesNames) {
    const row = series.getByRole('article', { name, exact: true });
    await expect(series.locator('.directory-links a', { hasText: name }))
      .toHaveAttribute('href', '#for-series-' + name.toLowerCase());
    await expect(row.getByRole('link', { name: name + 'を開く' }))
      .toHaveAttribute('href', 'https://omoi-for.viuk-light.org/' + name.toLowerCase() + '/');
    const guide = name === 'Teens' ? 'Teensで考えること' : new RegExp(name + 'の(遊び方|使い方)');
    await expect(row.getByRole('link', { name: guide }))
      .toHaveAttribute('href', 'omoi-for-' + name.toLowerCase() + '.html');
  }
  await expect(page.locator('#game-half .try-result')).toContainText('山を選ぶと成功');
  await expect(page.locator('#game-half figure a').first()).toHaveAttribute('href', /us-split\.png$/);
  await page.locator('#difference summary').click();
  await expect(page.locator('#difference a').first()).toBeVisible();
  await page.close();
});

test('bookmarked game rules open and screenshots return focus to the selected link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi-for.html#game-half');
  const rules = page.locator('#game-half');
  await expect(rules.locator('h4')).toBeInViewport();
  await expect(page.locator('.chapter-nav [aria-current="location"]')).toHaveText('Us');
  const shot = rules.locator('figure a').last();
  await shot.click();
  const viewer = page.getByRole('dialog', { name: '画像の拡大表示' });
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('img')).toHaveAttribute('src', /us-split-reveal\.png$/);
  await expect(viewer.locator('img')).toHaveAttribute('alt', await shot.locator('img').getAttribute('alt'));
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(shot).toBeFocused();
  await page.goto('/omoi-for.html#us-live');
  await expect(page.locator('#us-live')).toBeInViewport();
  await page.goto('/omoi-for.html#difference');
  await expect(page.locator('#difference')).toHaveJSProperty('open', true);
  await expect(page.locator('#difference summary')).toBeInViewport();
});

test('expanded instructions and screenshots fit small and large screens', async ({ page }) => {
  await page.goto('/omoi-for.html');
  await page.locator('main details').evaluateAll(details => details.forEach(item => { item.open = true; }));
  for (const width of [320, 390, 720, 721, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page.evaluate(() => {
      const root = document.documentElement;
      return root.scrollWidth - root.clientWidth;
    });
    expect(overflow, 'overflow at ' + width + 'px').toBe(0);
  }
});

test('each practice round explains the score and allows another choice', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi-for.html');
  for (const [id, outcomes] of [
    ['couples-quiz', [['映画館', 0, 'はずれ'], ['水族館', 2, '正解'], ['ショッピングモール', 0, 'おとり']]],
    ['game-solo', [['牛串', 0, 'かぶった'], ['たこ焼き', 3, 'あなただけ'], ['綿あめ', 1, 'ひとりじめ']]],
    ['game-half', [['海', '失敗', 'ふたりとも海'], ['山', '成功', 'ひとりずつ']]],
    ['game-odd', [['1番', 1, '正解'], ['2番', 0, '逃げ切って'], ['3番', 0, '逃げ切って']]],
  ]) {
    const round = page.locator('#' + id);
    const status = round.getByRole('status');
    await expect(status).toBeEmpty();
    for (const [name, score, explanation] of outcomes) {
      const choice = round.getByRole('button', { name: new RegExp(name) });
      await choice.press('Enter');
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
      await expect(round.getByRole('button', { pressed: true })).toHaveCount(1);
      await expect(status.locator('strong')).toHaveText(typeof score === 'number' ? score + '点' : score);
      await expect(status).toContainText(explanation);
      await expect(status).toBeInViewport({ ratio: 0.99 });
    }
  }
  await expect(page).toHaveURL(/\/omoi-for\.html$/);
});

test('changing motion preference mid-turn removes the old face and keeps the new card usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/omoi-for.html');
  const sample = page.locator('.sample');
  // Trigger multiple actions in one frame, while the previous card is still moving.
  const moving = await sample.evaluate(el => {
    const flip = el.querySelector('.sample-flip');
    const next = el.querySelector('.sample-next');
    flip.click();
    next.click();
    flip.click();
    return {
      oldFaces: el.querySelectorAll('[inert][aria-hidden="true"]').length,
      animations: el.getAnimations({ subtree: true }).length,
    };
  });
  expect(moving.oldFaces).toBe(1);
  expect(moving.animations).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(sample.locator('[inert]')).toHaveCount(0);
  await expect(sample.locator('#sample-question')).toContainText('もう決まっていたら', { useInnerText: true });
  await sample.getByRole('button', { name: '次の質問' }).click();
  await expect(sample.locator('#sample-question')).toContainText('何を減らしたい', { useInnerText: true });
  expect(await sample.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('former deck URLs land on the corresponding Us deck even without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  for (const deck of ['family', 'friends']) {
    await page.goto('/omoi-for-' + deck + '.html');
    await expect(page).toHaveURL(new RegExp('/omoi-for-us.html#' + deck + '$'));
    const link = page.locator('#' + deck + ' a');
    await expect(link).toBeInViewport();
    await expect(link).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/us/?deck=' + deck);
  }
  await page.close();
});

test('the product and guides describe the v3.1 line-up outside the version history', async ({ page }) => {
  await page.goto('/omoi-for.html');
  const paths = await page.evaluate(async () => {
    const docs = await fetch('omoi-for-docs.html').then(r => r.text());
    return [...new DOMParser().parseFromString(docs, 'text/html').querySelectorAll('[data-doc-link]')]
      .map(a => a.getAttribute('href'));
  });
  expect(paths).toContain('omoi-for-series.html');
  const urls = ['omoi-for.html', ...seriesNames.map(name => 'omoi-for-' + name.toLowerCase() + '.html'), ...paths];
  const pages = await page.evaluate(async paths => Promise.all(paths.map(async path => {
    const res = await fetch(path);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    // Only the original line-up and the transition to Us name the former series.
    const current = doc.body.cloneNode(true);
    if (path === 'omoi-for-version-history.html') {
      for (const id of ['v1.00', 'v3.0.0']) {
        current.querySelector(`.version-history section > h2[id="${id}"]`).parentElement.remove();
      }
    }
    return {
      path, ok: res.ok, text: current.textContent + doc.querySelector('meta[name="description"]').content,
      // /us/family/ and /us/friends/ are current reading guides. Only the old
      // standalone series have a top-level /family/ or /friends/ path.
      oldLinks: [...doc.querySelectorAll('a[href]')].filter(link =>
        /^\/(family|friends)(\/|$)/i.test(new URL(link.getAttribute('href'), location.href).pathname)
      ).length + doc.querySelectorAll('img[src*="omoi-for/screenshots/"]').length,
    };
  })), urls);
  for (const { path, ok, text, oldLinks } of pages) {
    expect(ok, path).toBeTruthy();
    expect(text, path).not.toMatch(/Family|Friends|4シリーズ|611問/);
    expect(oldLinks, path).toBe(0);
  }
});

test('the overview, update and five series have native landscape films without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 760 } });
  const films = [
    ['omoi-for.html', 'series', 'Series', '4分14秒'],
    ['news-omoi-for-v31.html', 'update', 'Series v3.1', '2分19秒'],
    ['omoi-for-couples.html', 'couples', 'Couples', '約1分21秒'],
    ['omoi-for-us.html', 'us', 'Us', '約1分22秒'],
    ['omoi-for-adults.html', 'adults', 'Adults', '約1分32秒'],
    ['omoi-for-self-care.html', 'self-care', 'Self-Care', '約54秒'],
    ['omoi-for-teens.html', 'teens', 'Teens', '約1分31秒'],
  ];
  for (const [path, key, name, duration] of films) {
    await page.goto('/' + path + '#intro-video');
    const film = page.locator('#intro-video .release-film');
    const video = film.locator('video');
    const base = 'assets/omoi-for/v3.1/films/' + key + '-16x9';
    await expect(page.locator('video')).toHaveCount(1);
    await expect(film.locator('button, .film-versions')).toHaveCount(0);
    await expect(video).toBeInViewport();
    await expect(video).toHaveAccessibleName('Omoi for ' + name + ' 紹介動画（' + duration + '）');
    await expect(video).toHaveAccessibleDescription(/.+/);
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).toHaveAttribute('src', base + '.mp4');
    await expect(video).toHaveAttribute('poster', base + '.webp');
    await expect(video.locator('a')).toHaveAttribute('href', base + '.mp4');
    expect(await video.evaluate(el => el.controls && el.playsInline && el.paused && !el.autoplay)).toBe(true);
    const box = await video.boundingBox();
    expect(box.width / box.height).toBeCloseTo(16 / 9, 2);
    await expect(film.locator('.film-note')).toContainText('AI');
    await expect(page.locator('[href*="9x16"], [src*="9x16"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    if (key === 'series') {
      await expect(page.locator('#intro-title')).toHaveText('5つのシリーズ');
      for (const [linkedPath, linkedKey] of films.slice(1)) {
        const from = linkedKey === 'update' ? '#intro-video' : '#for-series-' + linkedKey;
        await expect(page.locator(from + ' a[href="' + linkedPath + '#intro-video"]')).toBeVisible();
      }
    }
  }
  await page.close();
});

test('the historical v3 news keeps the two-minute film', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/news-omoi-for-v3.html#intro-video');
  const film = page.locator('#intro-video');
  const video = film.locator('video');
  const base = 'assets/omoi-for/v3/omoi-for-v3-120s';
  await expect(video).toHaveCount(1);
  await expect(film.locator('button, .film-versions')).toHaveCount(0);
  await expect(film).not.toContainText('動画の長さ');
  await expect(video).toHaveAccessibleName('Omoi for Series v3 紹介動画（2分）');
  await expect(video).toHaveAttribute('preload', 'none');
  await expect(video).toHaveAttribute('poster', base + '-poster.webp');
  await expect(video).toHaveAttribute('src', base + '.mp4');
  await expect(video.locator('a')).toHaveAttribute('href', base + '.mp4');
  expect(await video.evaluate(el => el.controls && el.playsInline && el.paused && !el.autoplay)).toBe(true);
  await expect(film.getByText('AIを活用しています（GPT-6.3astra）', { exact: true })).toBeVisible();
  await expect(film.getByText('動画の内容を読む')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Teens has six illustrated stories and connects the gallery, reading guide and app', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.home-product-media-gallery--omoi-for a[href$="#for-series-teens"]').click();
  await expect(page.locator('.chapter-nav [aria-current="location"]')).toHaveText('Teens');
  const introduction = page.locator('#for-series-teens .lead');
  const lead = '全ての中高生へ、君たちが関係する社会問題について考えない？';
  await expect(introduction).toHaveText(lead);
  await page.getByRole('link', { name: 'Teensで考えること' }).click();
  await expect(page.locator('h1')).toHaveText('Omoi for Teens');
  await expect(page.locator('.chapter-cover .lead')).toHaveText(lead);
  await page.getByRole('link', { name: '6つのテーマを見る' }).click();
  const summaries = page.locator('#stories summary');
  await expect(summaries).toHaveCount(6);
  await expect(summaries).toContainText([
    '七か月記念日', '今日、電話できない', '圭にだけ', 'そこ、分かるんだ', '土曜、空いてる？', 'ほんとにもらえた',
  ]);
  for (const summary of await summaries.all()) {
    await summary.click();
    await expect.poll(() => summary.locator('img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(summary.locator('..').locator('p')).toBeVisible();
  }
  await page.goto('/omoi-for-teens.html#story-2');
  await expect(page.locator('#story-2 p')).toContainText('ごめん、今日電話できない');
  await expect(page.locator('#story-2 p')).toBeInViewport();
  await page.getByRole('link', { name: '視点の切り替えと振り返り方' }).click();
  await expect(page.locator('#viewpoints')).toBeInViewport();
  await expect(page.locator('.docs-article')).toContainText('陸の視点で、七か月記念日まで読む');
  await expect(page.locator('.docs-article')).toContainText('一週間後を読む');
  await expect(page.locator('.docs-article')).toContainText('最初の選択に戻る');
  await expect(page.locator('.docs-hero-actions a').first()).toHaveAttribute('href', 'https://omoi-for.viuk-light.org/teens/');
  await page.getByRole('link', { name: 'Teensを作った背景' }).click();
  const background = page.getByRole('region', { name: 'Teensを作った背景' });
  await expect(background.getByRole('heading')).toBeInViewport();
  await expect(background).toContainText('闇バイト');
  await expect(background).toContainText('裏アカから大勢の人に');
  await expect(background).toContainText('教わる機会');
  await expect(background.getByRole('link', { name: /児童ポルノの提供/ })).toHaveAttribute('href', /^https:\/\/www\.police\.pref\.kanagawa\.jp\//);
  await expect(background).toContainText('何かが起きる前に');
  await expect(background.getByRole('link', { name: 'Omoi' })).toHaveAttribute('href', 'omoi-details.html#what');
});

test('Teens keeps the reading guide under its headings and links directly to help', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/omoi-for-teens.html');
  await expect(page.getByRole('link', { name: '相談先を見る' }))
    .toHaveAttribute('href', 'https://omoi-for.viuk-light.org/teens/howto.html#support-contacts');
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const id of ['background', 'how-to-use', 'before-use']) {
      const section = page.locator('#' + id);
      const title = await section.locator('h2').boundingBox();
      const body = await section.locator('p').first().boundingBox();
      expect(body.x).toBeCloseTo(title.x, 0);
      expect(body.y).toBeGreaterThanOrEqual(title.y + title.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('students can find Teens by social issue and open a related story on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi-for-docs.html');
  await page.getByText('Omoi for Seriesの目次', { exact: true }).click();
  const search = page.getByLabel('目次を検索');
  const teens = page.locator('[data-doc-link][href="omoi-for-teens-guide.html"]');
  for (const query of ['中高生 社会問題', '寝落ち通話', 'お金配り']) {
    await search.fill(query);
    await expect(teens).toBeVisible();
  }
  await teens.click();
  await expect(page.locator('h1')).toHaveText('Teensの読み方');
  await page.getByRole('link', { name: '6つのテーマを見る' }).click();
  await page.locator('#story-6 summary').click();
  await expect(page.locator('#story-6 p')).toContainText('明細とDM');
  await expect(page.locator('#story-6 p')).toBeVisible();
});

test('clock trial scores the time left and can be retried after the deadline', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date('2026-12-28T00:00:00Z') });
  await page.goto('/omoi-for.html#game-clock');
  await page.clock.pauseAt(new Date('2026-12-28T00:01:00Z'));
  const trial = page.locator('#game-clock');
  const button = trial.getByRole('button');
  const status = trial.getByRole('status');
  for (const [elapsed, points] of [[19800, 0], [20000, 1], [25000, 2], [28000, 3], [30000, 0], [29900, 3]]) {
    await button.press('Enter');
    await expect(button).toHaveText('今だ！');
    await page.clock.fastForward(elapsed);
    if (elapsed < 30000) await button.press('Enter');
    await expect(status).toContainText(points + '点です');
    if (elapsed === 30000) await expect(status).toContainText('時間切れ');
    await expect(button).toHaveText('もう一度試す');
  }
});

test('print instructions are accessible without JavaScript and link to the matching decks', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });
  await page.goto('/omoi-for.html#print');
  await page.getByRole('link', { name: '選び方と印刷方法' }).click();
  await expect(page.locator('h1')).toHaveText('カードを印刷する');
  await expect(page.locator('.docs-article')).toContainText('A4縦・片面');
  await expect(page.locator('.docs-article')).toContainText('20件で用紙10枚');
  await expect(page.locator('.docs-article')).toContainText('33件で17枚');
  const links = page.locator('.docs-article a[href*="?series="]');
  await expect(links).toHaveCount(3);
  for (const key of ['couples', 'adults', 'self-care']) {
    const url = 'https://omoi-for.viuk-light.org/print/?series=' + key;
    await expect(page.locator('.docs-article a[href="' + url + '"]')).toBeVisible();
    await page.goto('/omoi-for-' + key + '.html#print');
    await expect(page.locator('#print .external')).toHaveAttribute('href', url);
    await page.goBack();
  }
  await page.close();
});

test('the Omoi and Omoi for introductions follow the device color scheme', async ({ page }) => {
  const channels = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
  const luminance = color => channels(color).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  const paths = ['/omoi.html', '/omoi-for.html', ...seriesNames.map(name => '/omoi-for-' + name.toLowerCase() + '.html')];
  for (const path of paths) {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(path);
    const colors = () => page.evaluate(() => {
      const { backgroundColor, color } = getComputedStyle(document.body);
      return { backgroundColor, color };
    });
    const light = await colors();
    expect(luminance(light.backgroundColor), path).toBeGreaterThan(240);
    expect(luminance(light.color), path).toBeLessThan(60);
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await colors();
    expect(luminance(dark.backgroundColor), path).toBeLessThan(40);
    expect(luminance(dark.color), path).toBeGreaterThan(200);
  }

  // The sample is a paper card in both schemes, so its text stays dark.
  await page.goto('/omoi-for.html');
  expect(luminance(await page.locator('.sample-flip').evaluate(el => getComputedStyle(el).color))).toBeLessThan(60);
});
