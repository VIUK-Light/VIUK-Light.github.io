const { test, expect } = require('@playwright/test');

test('質問一覧の案内は、場面から選べて横にはみ出さない', async ({ page }) => {
  await page.goto('/questions.html');
  const cards = page.locator('.questions-wrap li a');
  const hrefs = await cards.evaluateAll(links => links.map(link => link.href));
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(data.mainEntity.itemListElement.map(item => item.url)).toEqual(hrefs);
  // 学校向けのページからも開くので、18歳以上の一覧は載せない。
  expect(hrefs.join()).not.toContain('/adults/');
  await page.getByRole('link', { name: '授業や話し合いで使う' }).click();
  await expect(page.locator('#discussion')).toBeInViewport();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width)).toBe(true);
  }
});
