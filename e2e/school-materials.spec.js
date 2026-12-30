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

  for (const [title, file, pages, sheetPage] of [
    ['Omoi School', 'Omoi-School-v3.1.pdf', 16, 12],
    ['Omoi Kids for school', 'Omoi-Kids-for-school-v3.1.pdf', 12, 10],
    ['学校・教育機関向け導入概要', 'Omoi-School-Overview-v3.1.pdf', 6, 6],
  ]) {
    const item = section.getByRole('article').filter({
      has: page.getByRole('heading', { name: title, exact: true }),
    });
    const view = item.getByRole('link', { name: /PDFを見る/ });
    const save = item.getByRole('link', { name: /ダウンロード/ });
    const url = 'assets/omoi/v3.1/pdf/' + file;
    await expect(view).toHaveAttribute('href', url);
    await expect(view).toHaveAttribute('target', '_blank');
    await expect(save).toHaveAttribute('href', url);
    const sheet = item.getByRole('link', { name: /シート/ });
    await expect(sheet).toHaveAttribute('href', url + '#page=' + sheetPage);
    await expect(sheet).toContainText(sheetPage + 'ページ');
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
