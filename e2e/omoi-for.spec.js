const { test, expect } = require('@playwright/test');

test('the first question can be read, turned and replaced without leaving the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi-for.html');

  const sample = page.getByRole('group', { name: '質問カードの例' });
  const prompt = sample.locator('[aria-live="polite"]');
  const flip = sample.getByRole('button', { name: '裏を見る' });
  const next = sample.getByRole('button', { name: '次の質問' });
  await expect(prompt).toBeInViewport({ ratio: 1 });
  await expect(next).toBeInViewport();
  await expect(prompt).toHaveText(/海・山・街/, { useInnerText: true });
  await flip.press('Enter');
  await expect(prompt).toHaveText(/きっかけはありますか/, { useInnerText: true });
  await sample.getByRole('button', { name: '表に戻る' }).press('Space');
  await expect(prompt).toHaveText(/海・山・街/, { useInnerText: true });

  const cards = [
    ['Couples', '海・山・街', 'きっかけはありますか'],
    ['Family', '家族の口ぐせ', 'もう少し話したいことは'],
    ['Friends', '今思い出して笑える', 'どんな気持ちでしたか'],
    ['Self-Care', '何を減らしたい', '空いた時間は'],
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
  await expect(page).toHaveURL(/\/omoi-for\.html$/);
});

test('the first question and five series work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/omoi-for.html');
  const sample = page.getByRole('group', { name: '質問カードの例' });
  await expect(sample.getByText(/海・山・街/)).toBeVisible();
  await expect(sample.getByRole('button')).toHaveCount(0);
  const series = page.getByRole('region', { name: '誰と話す？' });
  for (const name of ['Couples', 'Family', 'Friends', 'Adults', 'Self-Care']) {
    const row = series.getByRole('article', { name, exact: true });
    await expect(row.getByRole('link', { name: name + 'を開く' }))
      .toHaveAttribute('href', 'https://omoi-for.viuk-light.org/' + name.toLowerCase() + '/');
    await expect(row.getByRole('link', { name: name + 'の紹介' }))
      .toHaveAttribute('href', 'omoi-for-' + name.toLowerCase() + '.html');
  }
  await page.locator('#game-half summary').click();
  await expect(page.locator('#game-half figure a').first()).toHaveAttribute('href', /us-v3-split\.png$/);
  await page.close();
});

test('bookmarked game rules open and screenshots return focus to the selected link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omoi-for.html#game-half');
  const rules = page.locator('#game-half');
  await expect(rules).toHaveJSProperty('open', true);
  await expect(rules.locator('summary')).toBeInViewport();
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
