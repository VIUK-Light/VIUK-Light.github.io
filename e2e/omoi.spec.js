const { test, expect } = require('@playwright/test');

test('the three trial cards reveal their own follow-ups and can be skipped', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi.html#about');
  const deck = page.getByRole('group', { name: '友人関係の質問カード' });
  const card = deck.getByRole('article');
  const next = deck.getByRole('button', { name: '次の問いを見る' });
  const previous = deck.getByRole('button', { name: '前の問い' });
  await expect(page.locator('.hero .free')).toContainText('Omoi は無償で提供しています。');
  await expect(card).toBeInViewport();
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('いつもより元気がない友達');
  await expect(previous).toBeDisabled();
  await card.getByText('話を深める').click();
  await expect(card.getByText('自分が元気のないときは、友達にどうしてほしい？')).toBeVisible();
  await next.click();
  await expect(card).toContainText('友達がSNSに載せた絵');
  await expect(deck.locator('.progress i').nth(1)).toHaveClass('current');
  await next.click();
  await expect(card).toContainText('誘いを断る理由');
  await card.getByText('話を深める').click();
  await expect(card.getByText(/自分が誘った側/)).toBeVisible();
  await previous.click();
  await card.getByText('話を深める').press('Enter');
  await expect(card.getByText(/感想を聞かれたら/)).toBeVisible();
  await next.click();
  await expect(card.locator('details')).not.toHaveAttribute('open');
  await deck.getByRole('button', { name: '最初の問いに戻る' }).click();
  await expect(card).toContainText('1 / 3');
  await expect(previous).toBeDisabled();
});

test('the film has a poster, accessible text and opt-in playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi.html');
  const film = page.locator('#intro-video video');
  await expect(film).toHaveAttribute('controls');
  await expect(film).toHaveAttribute('playsinline');
  await expect(film).toHaveAttribute('preload', 'none');
  await expect(film).toHaveAttribute('poster', /v3\.1\/poster\.webp$/);
  await expect(film.locator('source')).toHaveAttribute('src', /v3\.1\/omoi-v3\.1\.mp4$/);
  expect(await film.evaluate(el => el.paused)).toBe(true);
  await page.getByRole('link', { name: /紹介動画を見る/ }).click();
  await expect(page).toHaveURL(/#intro-video$/);
  await expect(film).toBeInViewport();
  // Some Chromium builds ship without proprietary codecs.
  if (await film.evaluate(el => el.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"'))) {
    await expect.poll(() => film.evaluate(el => el.currentTime)).toBeGreaterThan(0);
    expect(await film.evaluate(el => el.duration)).toBeCloseTo(60, 1);
  }
  await page.getByText('動画の内容を読む').click();
  const closing = page.locator('#intro-video details p').last();
  await expect(closing).toBeVisible();
  await expect(closing).toContainText('「Omoi は無償で提供しています。」「アカウント登録は不要です。」');
});

test('app, Kids, School and Live destinations work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  await page.goto('/omoi.html');
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.locator('.hero .launch')).toHaveAttribute('href', 'https://omoi.viuk-light.org/');
  for (const [label, id, href] of [
    ['Omoi Kids', 'kids', 'https://omoi.viuk-light.org/kids/'],
    ['Omoi School', 'student', 'https://omoi.viuk-light.org/school/'],
    ['Omoi Live', 'live', 'omoi-live.html'],
  ]) {
    await page.locator('.chapters').getByRole('link', { name: new RegExp(label) }).click();
    await expect(page).toHaveURL(new RegExp('#' + id + '$'));
    await expect(page.locator('#' + id + ' .more')).toHaveAttribute('href', href);
  }
  await page.close();
});
