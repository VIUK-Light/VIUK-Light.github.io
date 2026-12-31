const { test, expect } = require('@playwright/test');

test('social issue cards change perspective, reset by topic and reveal their own hints', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi.html#about');
  const deck = page.getByRole('group', { name: '社会問題の質問カード' });
  const card = deck.getByRole('article');
  const next = deck.getByRole('button', { name: '次の問いを見る' });
  const previous = deck.getByRole('button', { name: '前の問い' });
  await expect(page.locator('.hero .free')).toContainText('Omoi は無償で提供しています。');
  await expect(card).toBeInViewport();
  await expect(card).toHaveCount(1);
  await expect(deck.getByRole('button', { pressed: true })).toHaveText('災害とSNS');
  await expect(card).toContainText('橋が崩れて人が取り残されている');
  await expect(deck.locator('.progress i:not([hidden])')).toHaveCount(2);
  await expect(previous).toBeDisabled();
  await card.getByText('話を深める').click();
  await expect(card.getByText(/発信を待つ危険/)).toBeVisible();
  await deck.getByRole('button', { name: '家族が現地にいたら？' }).press('Enter');
  await expect(card).toContainText('家族と連絡が取れない');
  await expect(card.locator('details')).not.toHaveAttribute('open');
  await expect(deck.locator('.progress i').nth(1)).toHaveClass('current');
  await deck.getByRole('button', { name: '最初の問いに戻る' }).click();
  await expect(card).toContainText('1 / 2');
  await deck.getByRole('button', { name: '介護と仕事' }).press('Space');
  await expect(deck.getByRole('button', { pressed: true })).toHaveText('介護と仕事');
  await expect(deck.locator('.progress i:not([hidden])')).toHaveCount(3);
  await expect(card).toContainText('親の通院');
  await deck.getByRole('button', { name: '親の立場で考える' }).click();
  await expect(card).toContainText('介護が必要になったあなた');
  await deck.getByRole('button', { name: 'きょうだいの立場へ' }).click();
  await expect(card).toContainText('きょうだいと話し合う');
  await deck.getByRole('button', { name: 'ほかの社会問題' }).click();
  await expect(card).toContainText('大学の授業料を税金で無料にする案');
  await expect(previous).toBeDisabled();
  await card.getByText('話を深める').click();
  await expect(card.getByText('進学しない人への支援と、どう比べる？')).toBeVisible();
  await next.click();
  await expect(card).toContainText('顔認証で街を歩く人の移動を追跡');
  await expect(deck.locator('.progress i').nth(1)).toHaveClass('current');
  await next.click();
  await expect(card).toContainText('体育館の修理を優先する？');
  await card.getByText('話を深める').click();
  await expect(card.getByText(/利用人数だけで測れる/)).toBeVisible();
  await previous.click();
  await card.getByText('話を深める').press('Enter');
  await expect(card.getByText(/誤認や情報の悪用を防ぐには/)).toBeVisible();
  await next.click();
  await expect(card.locator('details')).not.toHaveAttribute('open');
  await deck.getByRole('button', { name: '最初の問いに戻る' }).click();
  await expect(card).toContainText('1 / 3');
  await expect(previous).toBeDisabled();
});

test('the four films have independent playback, posters and AI notes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi.html');
  await expect(page.locator('.hero-lead')).toContainText('1,000を超える質問');
  const sections = page.locator('section.movie');
  const editions = [
    ['intro-video', 'omoi', 'poster', 90],
    ['kids', 'omoi-kids', 'kids', 32],
    ['kids-school', 'omoi-kids-for-school', 'kids-school', 29],
    ['student', 'omoi-school', 'school', 45],
  ];
  await expect(sections).toHaveCount(editions.length);
  for (const [i, [id, file, poster, seconds]] of editions.entries()) {
    const section = sections.nth(i);
    await expect(section).toHaveId(id);
    const player = section.locator('video');
    await expect(player).toHaveAttribute('aria-label', new RegExp(`（${seconds}秒、音楽のみ）$`));
    const title = (await player.getAttribute('aria-label')).split('（')[0];
    const play = section.getByRole('button', { name: title + 'を再生', exact: true });
    await expect(play).toBeVisible();
    await expect(player).not.toHaveAttribute('controls');
    await expect(player).toHaveAttribute('playsinline');
    await expect(player).toHaveAttribute('preload', 'none');
    const image = await player.getAttribute('poster');
    expect(new URL(image, page.url()).pathname).toBe(`/assets/omoi/v3.1/${poster}.webp`);
    const source = await player.locator('source').getAttribute('src');
    expect(new URL(source, page.url()).pathname).toBe(`/assets/omoi/v3.1/${file}-v3.1.mp4`);
    await expect(player.locator('a')).toHaveAttribute('href', source);
    expect(await player.evaluate(v => v.paused && !v.autoplay && !v.loop && !v.muted && v.volume > 0)).toBe(true);
    await expect(section.getByText('AIを活用しています（GPT-6.3astra）', { exact: true })).toBeVisible();
    await expect(section.getByText('動画の内容を読む')).toHaveCount(0);
    // Some Chromium builds ship without proprietary codecs.
    if (await player.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"'))) {
      if (i === 0) await play.click({ position: { x: 24, y: 24 } });
      else if (i === 1) await play.press('Enter');
      else if (i === 2) await play.press('Space');
      else await player.evaluate(v => v.play());
      await expect(player).toHaveAttribute('controls');
      await expect(play).toHaveCount(0);
      if (i < 3) await expect(player).toBeFocused();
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

test('the watch link hands off to native controls even when playback fails', async ({ page }) => {
  await page.goto('/omoi.html');
  const film = page.locator('#intro-video video');
  await film.evaluate(v => {
    v.play = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
  });
  await page.getByRole('link', { name: /紹介動画を見る/ }).click();
  await expect(page.locator('#intro-video .film-play')).toHaveCount(0);
  await expect(film).toHaveAttribute('controls');
  await expect(film).toBeFocused();
});

test('the intro can start at each edition without starting a short film', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi.html');
  const film = page.locator('#intro-video video');
  const chapters = page.getByRole('group', { name: '紹介動画のこの場面から再生' });
  const entries = [['0:24', 'Omoi Kids', 24], ['0:44', 'Omoi Kids for school', 44], ['1:04', 'Omoi School', 64]];
  if (!await film.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"'))) return;
  await expect(chapters.getByRole('button')).toHaveCount(4);
  await expect(chapters.getByRole('button')).toHaveText(['0:00Omoi', '0:24Omoi Kids', '0:44Omoi Kids for school', '1:04Omoi School']);
  for (const [time, name, start] of [...entries, ['0:00', 'Omoi', 0]]) {
    await chapters.getByRole('button', { name: time + ' ' + name, exact: true }).click();
    await expect.poll(() => film.evaluate((v, t) =>
      !v.paused && !v.seeking && v.currentTime > t && v.currentTime < t + 5, start
    )).toBe(true);
    await expect(film).toHaveAttribute('controls');
    await expect(page.locator('#intro-video .film-play')).toHaveCount(0);
    await expect(film).toBeInViewport();
    expect(await page.locator('.movie:not(#intro-video) video').evaluateAll(list => list.every(v => v.paused))).toBe(true);
  }
});

test('the School lesson shows the PC, tablet and projection screens for the tuition question', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi.html#student');
  const school = page.locator('#student');
  await expect(school.locator('.lead')).toContainText('生徒がタブレットに書いた意見');
  await expect(school.locator('.lead')).toContainText('教室のスクリーンに映せます');
  await expect(school.locator('.lesson-steps')).toContainText('招待リンク');
  await expect(school.getByRole('link', { name: '動画の問いを開く' })).toHaveAttribute('href',
    'https://omoi.viuk-light.org/画面/対話/question.html?level=3&id=education-001');
  const steps = school.locator('.lesson-steps li');
  await expect(steps).toHaveCount(3);
  for (const [i, name] of ['pc', 'tablet', 'project'].entries()) {
    const link = steps.nth(i).getByRole('link');
    const path = `assets/omoi/v3.1/editions/school-${name}.png`;
    await expect(link).toHaveAttribute('href', path);
    await link.click();
    const dialog = page.getByRole('dialog', { name: '画面を拡大' });
    await expect(dialog.locator('img')).toHaveJSProperty('src', new URL(path, page.url()).href);
    await dialog.getByRole('button', { name: '閉じる' }).click();
  }
});

test('app, Kids, School and Live destinations work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  await page.goto('/omoi.html');
  const cards = page.getByRole('group', { name: '社会問題の質問カード' }).getByRole('article');
  await expect(cards).toHaveCount(8);
  await expect(cards.locator('.prompt')).toContainText([
    '確認が取れるまで待つ', '今すぐ広める', '仕事を辞めるか', 'そうしてもらいたい',
    'きょうだいと話し合う', '大学の授業料', '顔認証', '通院の送迎',
  ]);
  await expect(page.locator('.topics')).toBeHidden();
  await expect(page.locator('.deck-controls')).toBeHidden();
  await expect(page.locator('.film-chapters')).toBeHidden();
  await expect(page.locator('.movie video[controls]')).toHaveCount(4);
  await expect(page.locator('.film-play')).toHaveCount(0);
  await cards.first().getByText('話を深める').click();
  await expect(cards.first().getByText(/発信を待つ危険/)).toBeVisible();
  await expect(page.locator('#live .live-example figcaption b')).toHaveText('授業料の無償化回答例');
  await expect(page.locator('#intro-video .more')).toHaveAttribute('href', 'https://omoi.viuk-light.org/画面/対話/question.html?level=3&id=r6-07-01-l3');
  await expect(page.locator('#live .live-example img')).toHaveAttribute('src', 'assets/omoi/v3.1/education-live.png');
  await expect(page.locator('.cards')).toContainText('直接介護する以外に、担える役割はある？');
  await expect(page.locator('#student .chapter-copy')).toContainText('「クラス全員」に切り替え');
  await expect(page.locator('.hero .launch')).toHaveAttribute('href', 'https://omoi.viuk-light.org/');
  for (const [label, id, href] of [
    ['Omoi Kids', 'kids', 'https://omoi.viuk-light.org/kids/'],
    ['Omoi School', 'student', 'https://omoi.viuk-light.org/school/'],
    ['Omoi Kids for school', 'kids-school', 'https://omoi.viuk-light.org/school/kids/'],
  ]) {
    const chapter = page.locator(`.chapters a[href="#${id}"]`);
    await expect(chapter).toContainText(label);
    await chapter.click();
    await expect(page).toHaveURL(url => url.hash === '#' + id);
    await expect(page.locator('#' + id + ' .more')).toHaveAttribute('href', href);
  }
  await page.getByRole('link', { name: 'Omoi Liveで答える' }).click();
  await expect(page).toHaveURL(/#live$/);
  await expect(page.locator('#live .more')).toHaveAttribute('href', 'omoi-live.html');
  await page.close();
});

test('a screenshot opens in a dialog and returns focus to its link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi.html#live');
  const link = page.locator('#live .live-example a[href$=".png"]');
  const dialog = page.getByRole('dialog', { name: '画面を拡大' });
  const url = await link.evaluate(a => a.href);
  await link.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('img')).toHaveJSProperty('src', url);
  await expect(dialog.locator('figcaption')).toHaveText(await link.locator('img').getAttribute('alt'));
  await expect(dialog.getByRole('link', { name: '画像だけを開く' })).toHaveJSProperty('href', url);
  const close = dialog.getByRole('button', { name: '閉じる' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();

  await link.press('Enter');
  await close.click();
  await expect(dialog).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await link.click();
  await page.mouse.click(2, 2);
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});

test('the introduction leads with the film and links to each chapter', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi.html');
  await expect(page.locator('.tagline')).toHaveText('『Omoi』をつたえあおう');
  await expect(page.locator('#intro-video video')).toBeInViewport();
  const toc = page.getByRole('navigation', { name: '紹介ページの目次' });
  const ids = ['about', 'daily', 'live', 'kids', 'kids-school', 'student', 'improvements', 'ui', 'tech'];
  await expect(toc.getByRole('link')).toHaveCount(ids.length);
  expect(await toc.locator('a').evaluateAll(links => links.map(link => link.hash.slice(1)))).toEqual(ids);
  for (const id of ids) {
    const link = toc.locator('a[href="#' + id + '"]');
    await link.click();
    const chapter = page.locator('#' + id);
    await expect(chapter.getByRole('heading', { level: 2 })).toBeInViewport();
    await chapter.getByRole('link', { name: '目次に戻る' }).click();
    await expect(toc).toBeInViewport();
  }
  const screens = page.locator('main a[href$=".png"] img');
  expect(await screens.count()).toBeGreaterThan(20);
  await screens.evaluateAll(images => Promise.all(images.map(image => {
    image.loading = 'eager';
    return image.decode();
  })));
  const wrongSize = await screens.evaluateAll(images => images.filter(image =>
    Number(image.getAttribute('width')) !== image.naturalWidth ||
    Number(image.getAttribute('height')) !== image.naturalHeight
  ).map(image => image.getAttribute('src')));
  expect(wrongSize).toEqual([]);
});

test('the chapter bar follows the reader and stays out of the way at the top', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi.html');
  const bar = page.locator('.chapter-bar');
  await expect(bar).toBeHidden();
  await page.locator('.chapters a[href="#kids"]').click();
  await expect(bar).toBeVisible();
  const current = bar.locator('[aria-current="location"]');
  await expect(current).toHaveAttribute('href', '#kids');
  await expect(current).toBeInViewport({ ratio: 1 });
  await bar.locator('a[href="#tech"]').click();
  await expect(page).toHaveURL(/#tech$/);
  await expect(current).toHaveAttribute('href', '#tech');
  await expect(current).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#tech-title')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.evaluate(() => document.querySelector('#resources').scrollIntoView());
  await expect(current).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bar).toBeHidden();
});
