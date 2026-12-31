const { test, expect } = require('@playwright/test');

test('home links to the Omoi projects page', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/VIUK-Light/);
  await expect(page.getByRole('heading', { name: 'Omoiシリーズ' })).toBeVisible();
  await page.getByRole('link', { name: 'プロジェクト一覧', exact: true }).click();

  await expect(page).toHaveURL(/\/projects\.html$/);
  await expect(page.getByRole('heading', { name: 'プロジェクト' })).toBeVisible();
  const publishedProjects = page.getByRole('region', { name: '公開プロジェクト' });
  await expect(publishedProjects.getByRole('link', { name: 'Omoi', exact: true })).toBeVisible();
  await expect(publishedProjects.getByRole('link', { name: 'Omoi for Series', exact: true })).toBeVisible();
});

test('home and projects link to the Omoi film and Kids cards', async ({ page }) => {
  for (const [url, section] of [['/', '.home-product-row--omoi'], ['/projects.html', '#omoi']]) {
    await page.goto(url);
    const product = page.locator(section);
    const series = page.locator(url === '/' ? '.home-product-row--omoi-for' : '#omoi-for');
    await expect(series.getByRole('link', { name: '紹介動画' })).toHaveAttribute('href', 'omoi-for.html#intro-video');
    await expect(product).toContainText('Omoi は無償で提供しています。');
    await expect(product.getByRole('link', { name: '製品紹介' })).toHaveAttribute('href', 'omoi.html');
    await expect(product.getByRole('link', { name: '紹介動画' })).toHaveAttribute('href', 'omoi.html#intro-video');
    await expect(product.getByRole('link', { name: /Omoi Kids/ })).toHaveAttribute('href', 'omoi.html#kids');
  }
});

test('the Omoi Live presentation fits the viewport', async ({ page }) => {
  await page.goto('/omoi.html');
  await expect(page.locator('#live')).toBeVisible();

  for (const width of [320, 390, 600, 601, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => {
      const { clientWidth, scrollWidth } = document.documentElement;
      return scrollWidth - clientWidth;
    });
    expect(overflow, `horizontal overflow at ${width}px`).toBe(0);
  }
});

test('the Omoi contents can find and open the Live guide on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/omoi-docs.html');
  const contents = page.getByRole('complementary', { name: 'Omoiドキュメントナビゲーション' });
  await contents.getByText('Omoiの目次', { exact: true }).click();

  const displaySettings = contents.getByRole('link', { name: '表示設定', exact: true });
  await contents.getByText('通常の質問カード', { exact: true }).click();
  await expect(displaySettings).toBeVisible();
  await contents.getByRole('searchbox', { name: '目次を検索' }).fill('omoi live');
  await expect(displaySettings).toBeHidden();
  await contents.getByRole('link', { name: '対話モード（Omoi Live）', exact: true }).click();

  await expect(page).toHaveURL(/omoi-live\.html$/);
  await expect(page.getByRole('heading', { name: 'Omoi Live', exact: true })).toBeVisible();
  await page.getByRole('link', { name: /^招待された方へ/ }).click();
  await expect(page).toHaveURL(/omoi-live\.html#join$/);
  await expect(page.getByRole('heading', { name: '招待する・参加する', exact: true })).toBeInViewport();
});

test('the Omoi contents lead to the school guide and school page on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/omoi-docs.html');

  const contents = page.getByRole('complementary', { name: 'Omoiドキュメントナビゲーション' });
  await contents.getByText('Omoiの目次', { exact: true }).click();
  await contents.getByRole('searchbox', { name: '目次を検索' }).fill('学校');
  const guide = contents.getByRole('link', { name: '学校で使う', exact: true });
  await guide.click();

  await expect(page).toHaveURL(/\/omoi-school-guide\.html$/);
  await expect(page.getByRole('heading', { name: '学校で使う', level: 1 })).toBeVisible();
  await expect(page.locator('.docs-hero')).not.toContainText(/開発中|開発版/);
  await expect(page.getByRole('link', { name: /^Omoiを開く/ })).toHaveAttribute('href', 'https://omoi.viuk-light.org/');
  await page.getByRole('link', { name: /^学校での活用を見る/ }).click();

  await expect(page).toHaveURL(/\/omoi-school\.html$/);
  await expect(page.getByRole('heading', { name: '教育現場向けのOmoi', exact: true, level: 1 })).toBeVisible();
  await expect(page.locator('.school-hero')).not.toContainText(/開発中|開発版/);
  await expect(page.getByRole('link', { name: /^Omoiを開く/ })).toHaveAttribute('href', 'https://omoi.viuk-light.org/');
});

test('the school title keeps its Japanese phrase together', async ({ page }) => {
  await page.goto('/omoi-school.html');
  const heading = page.getByRole('heading', { name: '教育現場向けのOmoi', exact: true, level: 1 });
  const phrase = heading.getByText('教育現場向けの', { exact: true });

  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(heading).toBeVisible();
    const fitsOnOneLine = await phrase.evaluate((element) => {
      const phraseBounds = element.getBoundingClientRect();
      const headingBounds = element.parentElement.getBoundingClientRect();
      return element.getClientRects().length === 1 && phraseBounds.right <= headingBounds.right;
    });
    expect(fitsOnOneLine).toBe(true);
  }
});

test('the feature flows directly into the existing home showcase', async ({ page }) => {
  await page.goto('/');
  const feature = page.getByRole('article', { name: '質問カードが切り開く世界' });
  await expect(feature).toBeVisible();
  await expect(feature.locator('a, button')).toHaveCount(0);
  const showcase = page.locator('.feature + .home-project-showcase');
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await feature.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await showcase.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    await expect(page.locator('#home-projects-title')).toBeInViewport();
  }
});

test('the question count caption stays below the digits', async ({ page }) => {
  await page.goto('/');
  const count = page.locator('.feature-total');
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const gap = await count.evaluate(el => {
      const digits = el.querySelector('.feature-digits').getBoundingClientRect();
      const caption = el.querySelector('small').getBoundingClientRect();
      return caption.top - digits.bottom;
    });
    expect(gap, `caption gap at ${width}px`).toBeGreaterThanOrEqual(0);
  }
});

test('the feature animates as each part comes into view and respects pause', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const feature = page.locator('.feature');
  const motion = () => feature.evaluate(el => el.getAnimations({ subtree: true }).map(a => a.animationName));
  await expect.poll(motion).toContain('feature-open');
  expect(await motion()).not.toContain('feature-count');
  await feature.locator('.feature-total').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect.poll(motion).toContain('feature-count');
  await expect.poll(motion).toContain('feature-scroll');

  await page.getByRole('button', { name: 'ページのアニメーションを停止' }).click();
  await expect.poll(motion).toEqual([]);
  await expect(feature.locator('.feature-digits')).toHaveText('1,000+');
  await expect(feature.locator('.feature-total small')).toHaveText('を超える質問');
  await expect(feature.locator('.feature-total .visually-hidden')).toHaveText('質問数は1,000問以上');
  await feature.locator('.feature-names').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect.poll(motion).toEqual([]);
  await page.getByRole('button', { name: 'ページのアニメーションを再開' }).click();
  await expect.poll(motion).toContain('feature-wheel');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(motion).toEqual([]);
  await expect(feature.locator('.feature-names li')).toHaveText(['Couples', 'Us', 'Adults', 'Self-Care', 'Teens']);
  await expect(feature.locator('img, video')).toHaveCount(0);
});

test('the opening screen does not flash when the page is scrolled back and forth', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.feature-intro')).toHaveClass(/is-deep/);
    // The cut opens once on arrival. Measure the scene after that.
    await expect(page.locator('.feature-intro')).not.toHaveClass(/is-opening/);
    const seen = await page.evaluate(async () => {
      const intro = document.querySelector('.feature-intro');
      const layers = [...intro.querySelectorAll('.feature-layer')];
      const end = intro.getBoundingClientRect().height - intro.querySelector('.feature-stage').getBoundingClientRect().height;
      const pixels = layers[0].ownerSVGElement.getScreenCTM().a;
      const start = performance.now();
      let size = 1;
      let way = 0;
      let turns = 0;
      let edge = 0;
      let largest = 1;
      for (let now = start; now - start < 3000;) {
        // Five round trips a second between the top and the end of the scene.
        scrollTo({ top: Math.floor((now - start) / 100) % 2 ? 0 : end, behavior: 'instant' });
        now = await new Promise(requestAnimationFrame);
        const next = layers.at(-1).transform.baseVal.getItem(1).matrix.a;
        const turn = Math.sign(next - size);
        if (turn && way && turn !== way) turns++;
        way = turn || way;
        size = next;
        largest = Math.max(largest, size);
        edge = Math.max(edge, parseFloat(getComputedStyle(layers[0]).strokeWidth) / 2 * size * pixels);
      }
      return { turns, edge, largest };
    });
    expect(seen.largest).toBeGreaterThan(1);
    // Two changes of direction make one flash. The limit is three flashes a second.
    expect(seen.turns).toBeLessThanOrEqual(6);
    // The coloured edges stay thin lines instead of filling the screen in turn.
    expect(seen.edge).toBeLessThan(40);
  }
});

test('scrolling passes through the cut-out question mark to the question cards', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const intro = page.locator('.feature-intro');
    const front = intro.locator('.feature-layer').last();
    const title = page.locator('#feature-title');
    const card = intro.locator('.feature-cards p').first();
    await expect(title).toBeInViewport({ ratio: 1 });
    await expect(intro).toHaveClass(/is-deep/);
    const size = (await card.boundingBox()).width;
    const place = (await card.boundingBox()).x;

    await intro.evaluate(el => {
      const stage = el.querySelector('.feature-stage').getBoundingClientRect().height;
      scrollTo({ top: el.getBoundingClientRect().height - stage, behavior: 'instant' });
    });
    await expect(front).toHaveCSS('visibility', 'hidden');
    await expect(title).toHaveCSS('visibility', 'hidden');
    await expect(card).toBeInViewport({ ratio: 1 });
    // The cards stay almost still while the opening uncovers them.
    expect((await card.boundingBox()).width).toBeLessThan(size * 1.1);
    expect(Math.abs((await card.boundingBox()).x - place)).toBeLessThan(width * .05);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

    // Removing the extra scroll distance must not move what is being read.
    const line = page.locator('.feature-for .feature-line');
    await line.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const top = (await line.boundingBox()).y;
    await page.getByRole('button', { name: 'ページのアニメーションを停止' }).click();
    await expect(intro).not.toHaveClass(/is-deep/);
    await expect(front).toHaveCSS('visibility', 'visible');
    await expect.poll(async () => Math.abs((await line.boundingBox()).y - top)).toBeLessThan(140);
    await expect(line).toBeInViewport();
  }
});

test('the opening screen is complete with reduced motion and without JavaScript', async ({ browser }) => {
  for (const options of [{ reducedMotion: 'reduce' }, { javaScriptEnabled: false }]) {
    const page = await browser.newPage({ ...options, viewport: { width: 390, height: 844 } });
    await page.goto('/');
    await expect(page.locator('#feature-title')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.feature-cut svg')).toBeInViewport();
    expect((await page.locator('.feature-intro').boundingBox()).height).toBeLessThanOrEqual(845);
    await page.close();
  }
});

test('the feature presents Omoi and Omoi for Series without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  await page.goto('/');
  await expect(page.locator('.feature-omoi')).toContainText('『Omoi』をつたえあおう');
  await expect(page.locator('.feature-omoi')).toContainText('社会問題などの『重い』話題への想いを話せる');
  await expect(page.locator('.feature-digits')).toHaveText('1,000+');
  await expect(page.locator('.feature-for')).toContainText('遊びながら、想いを伝え合う。');
  await expect(page.locator('.feature-names li')).toHaveText(['Couples', 'Us', 'Adults', 'Self-Care', 'Teens']);
  await page.close();
});

test('the product gallery opens the matching series section on the Omoi for page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const gallery = page.locator('.home-product-media-gallery--omoi-for');
  const keys = ['couples', 'us', 'adults', 'self-care', 'teens'];
  expect(await gallery.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href'))))
    .toEqual(keys.map(key => 'omoi-for.html#for-series-' + key));
  await gallery.locator('a[href$="#for-series-us"]').click();
  await expect(page).toHaveURL(/omoi-for\.html#for-series-us$/);
  const us = page.locator('#for-series-us');
  await expect(us.getByRole('heading', { name: /^Us/, level: 3 })).toBeInViewport();
  await expect(us).toContainText('ひとりじめ');
  await expect(us).toContainText('380問');
  await expect(page.locator('h1')).toHaveCount(1);

  for (const width of [320, 390, 560, 561, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('links to the former Family and Friends panels lead to Us', async ({ page }) => {
  for (const key of ['family', 'friends']) {
    await page.goto('/omoi-for.html#for-series-' + key);
    await expect(page).toHaveURL(/#for-series-us$/);
    await expect(page.locator('#for-series-us')).toBeVisible();
  }
});
