const { readFile } = require('node:fs/promises');
const { test, expect } = require('@playwright/test');

test.use({ javaScriptEnabled: false });

test('all three school PDFs open and download directly without registration', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/omoi-school.html');
  await page.getByRole('link', { name: '学校向け資料（PDF）' }).click();
  await expect(page).toHaveURL(/#materials$/);
  const section = page.getByRole('region', { name: '学校向け資料（PDF）' });
  await expect(section.locator('form, input')).toHaveCount(0);

  await expect(section).toContainText('全62ページ');
  for (const [title, file, pages, sheetPage, extraPage] of [
    ['Omoi School', 'Omoi-School-v3.1.pdf', 26, 13, 23],
    ['Omoi Kids for school', 'Omoi-Kids-for-school-v3.1.pdf', 20, 13, 12],
    ['学校・教育機関向け導入概要', 'Omoi-School-Overview-v3.1.pdf', 16, 16, 14],
  ]) {
    const item = section.getByRole('article').filter({
      has: page.getByRole('heading', { name: title, exact: true }),
    });
    const url = 'assets/omoi/v3.1/pdf/' + file;
    const coverUrl = url.replace('.pdf', '.webp?v=7');
    await expect(item.locator('img')).toHaveAttribute('src', coverUrl);
    const image = await request.get('/' + coverUrl, { maxRedirects: 0 });
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toContain('image/webp');
    const view = item.getByRole('link', { name: /PDFを見る/ });
    const save = item.getByRole('link', { name: /ダウンロード/ });
    await expect(view).toHaveAttribute('href', url);
    await expect(view).toHaveAttribute('target', '_blank');
    await expect(save).toHaveAttribute('href', url);
    const shortcuts = item.locator('.school-shortcuts a');
    await expect(shortcuts).toHaveCount(2);
    for (const [i, number] of [sheetPage, extraPage].entries()) {
      const link = shortcuts.nth(i);
      await expect(link).toHaveAttribute('href', url + '#page=' + number);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toContainText(number + 'ページ');
    }
    const response = await request.get('/' + url, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/pdf');
    const pdf = await response.body();
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    const size = (pdf.length / 1_000_000).toFixed(1);
    await expect(item.locator('.school-format')).toHaveText(`A4・${pages}ページ・約${size} MB`);

    const [download] = await Promise.all([page.waitForEvent('download'), save.click()]);
    expect(download.suggestedFilename()).toBe(file);
    expect((await readFile(await download.path())).equals(pdf)).toBe(true);
  }
});
