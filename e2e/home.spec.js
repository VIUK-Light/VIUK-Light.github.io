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
  await expect(publishedProjects.getByRole('link', { name: 'Omoi for series', exact: true })).toBeVisible();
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
