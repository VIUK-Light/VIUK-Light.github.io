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

test('the four films have independent playback, posters and transcripts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi.html');
  await expect(page.locator('.hero-lead')).toContainText('1,000を超える質問');
  const sections = page.locator('section.movie');
  const editions = [
    ['intro-video', 'omoi', 'poster', 30],
    ['kids', 'omoi-kids', 'kids', 32],
    ['student', 'omoi-school', 'school', 27],
    ['kids-school', 'omoi-kids-for-school', 'kids-school', 29],
  ];
  await expect(sections).toHaveCount(editions.length);
  for (const [i, [id, file, poster, seconds]] of editions.entries()) {
    const section = sections.nth(i);
    await expect(section).toHaveId(id);
    const player = section.locator('video');
    await expect(player).toHaveAttribute('aria-label', new RegExp(`（${seconds}秒、音楽のみ）$`));
    await expect(player).toHaveAttribute('controls');
    await expect(player).toHaveAttribute('playsinline');
    await expect(player).toHaveAttribute('preload', 'none');
    await expect(player).toHaveAttribute('poster', `assets/omoi/v3.1/${poster}.webp`);
    await expect(player.locator('source')).toHaveAttribute('src', `assets/omoi/v3.1/${file}-v3.1.mp4`);
    expect(await player.evaluate(v => v.paused && !v.autoplay && !v.loop && !v.muted && v.volume > 0)).toBe(true);
    await section.getByText('動画の内容を読む').click();
    const closing = section.locator('details p').last();
    await expect(closing).toBeVisible();
    await expect(closing).toContainText('「Omoi は無償で提供しています。」「アカウント登録は不要です。」');
    await section.getByText('動画の内容を読む').click();
    // Some Chromium builds ship without proprietary codecs.
    if (await player.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"'))) {
      await player.evaluate(v => v.play());
      await expect.poll(() => player.evaluate(v => v.currentTime)).toBeGreaterThan(0);
      expect(await player.evaluate(v => v.duration)).toBeCloseTo(seconds, 1);
      expect(await page.locator('video').evaluateAll(videos => videos.filter(v => !v.paused).length)).toBe(1);
    }
  }
  const film = page.locator('#intro-video video');
  expect(await film.evaluate(el => el.paused)).toBe(true);
  await page.getByRole('link', { name: /紹介動画を見る/ }).click();
  await expect(page).toHaveURL(/#intro-video$/);
  await expect(film).toBeInViewport();
  if (await film.evaluate(el => el.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"'))) {
    await expect.poll(() => film.evaluate(el => el.paused)).toBe(false);
  }
});

test('app, Kids, School and Live destinations work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  await page.goto('/omoi.html');
  await expect(page.getByRole('article')).toHaveCount(3);
  await expect(page.locator('.hero .launch')).toHaveAttribute('href', 'https://omoi.viuk-light.org/');
  for (const [label, id, href] of [
    ['Omoi Kids', 'kids', 'https://omoi.viuk-light.org/kids/'],
    ['Omoi School', 'student', 'https://omoi.viuk-light.org/school/'],
    ['Omoi Kids for school', 'kids-school', 'https://omoi.viuk-light.org/school/kids/'],
  ]) {
    const chapter = page.locator(`.chapters a[href="#${id}"]`);
    await expect(chapter).toContainText(label);
    await chapter.click();
    await expect(page).toHaveURL(new RegExp('#' + id + '$'));
    await expect(page.locator('#' + id + ' .more')).toHaveAttribute('href', href);
  }
  await page.getByRole('link', { name: 'Omoi Liveで答える' }).click();
  await expect(page).toHaveURL(/#live$/);
  await expect(page.locator('#live .more')).toHaveAttribute('href', 'omoi-live.html');
  await page.close();
});
