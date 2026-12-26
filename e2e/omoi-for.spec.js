const { test, expect } = require('@playwright/test');

const seriesNames = ['Couples', 'Us', 'Adults', 'Self-Care'];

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

test('the first question and four series work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/omoi-for.html');
  const sample = page.getByRole('group', { name: '質問カードの例' });
  await expect(sample.getByText(/海・山・街/)).toBeVisible();
  await expect(sample.getByRole('button')).toHaveCount(0);
  const series = page.getByRole('region', { name: '誰と遊ぶ？' });
  await expect(series.getByRole('article')).toHaveCount(4);
  await expect(series.getByRole('button')).toHaveCount(0);
  for (const name of seriesNames) {
    const row = series.getByRole('article', { name, exact: true });
    await expect(series.locator('.directory-links a', { hasText: name }))
      .toHaveAttribute('href', '#for-series-' + name.toLowerCase());
    await expect(row.getByRole('link', { name: name + 'を開く' }))
      .toHaveAttribute('href', 'https://omoi-for.viuk-light.org/' + name.toLowerCase() + '/');
    await expect(row.getByRole('link', { name: new RegExp(name + 'の(遊び方|使い方)') }))
      .toHaveAttribute('href', 'omoi-for-' + name.toLowerCase() + '.html');
  }
  await expect(page.locator('#game-half .try-result')).toContainText('山を選ぶと1点');
  await expect(page.locator('#game-half figure a').first()).toHaveAttribute('href', /us-v3-split\.png$/);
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
  await expect(viewer.locator('img')).toHaveAttribute('src', /us-v3-split-reveal\.png$/);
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
    ['game-solo', [['牛串', 0, 'かぶった'], ['たこ焼き', 2, 'あなただけ'], ['綿あめ', 1, 'ひとりじめ']]],
    ['game-half', [['海', 0, 'ふたりとも海'], ['山', 1, 'ひとりずつ']]],
  ]) {
    const round = page.locator('#' + id);
    const status = round.getByRole('status');
    await expect(status).toBeEmpty();
    for (const [name, score, explanation] of outcomes) {
      const choice = round.getByRole('button', { name: new RegExp(name) });
      await choice.press('Enter');
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
      await expect(round.getByRole('button', { pressed: true })).toHaveCount(1);
      await expect(status.locator('strong')).toHaveText(score + '点');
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

test('the product and guides describe the v3 line-up outside the version history', async ({ page }) => {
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
    expect(text, path).not.toMatch(/Family|Friends|5つのシリーズ|5シリーズ|611問|開発中|開発プレビュー|次の更新/);
    expect(oldLinks, path).toBe(0);
  }
});

test('the product page shows the one-minute film and the news story shows the two-minute film', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  for (const [path, suffix, duration, description] of [
    ['/omoi-for.html', '', '1分', 'クラゲ、見たかったんだ。'],
    ['/news-omoi-for-v3.html', '-120s', '2分', '6文字のルームコード'],
  ]) {
    await page.goto(path + '#intro-video');
    const film = page.locator('.release-film');
    const video = film.locator('video');
    const base = 'assets/omoi-for/v3/omoi-for-v3' + suffix;
    await expect(video).toHaveCount(1);
    await expect(film.locator('button, .film-versions')).toHaveCount(0);
    await expect(film).not.toContainText('動画の長さ');
    await expect(video).toHaveAccessibleName('Omoi for Series v3 紹介動画（' + duration + '）');
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).toHaveAttribute('poster', base + '-poster.webp');
    const url = await video.getAttribute('src');
    expect(url.split('?')[0]).toBe(base + '.mp4');
    await expect(video.locator('a')).toHaveAttribute('href', url);
    expect(await video.evaluate(el => el.controls && el.playsInline && el.paused && !el.autoplay)).toBe(true);
    await film.locator('summary').click();
    await expect(film.locator('#film-summary')).toBeVisible();
    await expect(film.locator('#film-summary')).toContainText(description);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
