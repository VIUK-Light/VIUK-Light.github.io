const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = [
  ['about.html', 'VIUK-Lightについて'],
  ['projects.html', 'プロジェクト'],
  ['principles.html', '大切にしていること'],
  ['contribute.html', '参加する'],
];

test('each organization page is titled with its name in the menu', async ({ page }) => {
  for (const [url, name] of pages) {
    await page.goto(`/${url}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(page).toHaveTitle(new RegExp(`^${name}`));
    const current = page.getByRole('navigation', { name: 'メインナビゲーション' }).locator('[aria-current="page"]');
    await expect(current).toHaveText(name);
    await expect(current).toHaveAttribute('href', url);
  }
});

test('organization pages fit narrow phones and keep phrases whole', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [url] of pages) {
      await page.goto(`/${url}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, `${url} at ${width}px`).toBeLessThanOrEqual(0);
      const broken = await page.locator('.org-main .w').evaluateAll(words => words
        .filter(word => word.getBoundingClientRect().height > 2 * parseFloat(getComputedStyle(word).lineHeight) - 1)
        .map(word => word.textContent));
      expect(broken, `${url} at ${width}px`).toEqual([]);
    }
  }
});

test('organization pages follow the dark setting, including the footer', async ({ page }) => {
  const lightness = locator => locator.evaluate(el => {
    const style = getComputedStyle(el);
    const sum = value => value.match(/\d+/g).slice(0, 3).reduce((total, n) => total + Number(n), 0) / 3;
    return { background: sum(style.backgroundColor), text: sum(style.color) };
  });
  for (const [url] of pages) {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(`/${url}`);
    for (const part of ['body', '.site-footer']) {
      const { background, text } = await lightness(page.locator(part));
      expect(background, `${url} ${part}`).toBeLessThan(40);
      expect(text, `${url} ${part}`).toBeGreaterThan(200);
    }
  }
});

test('the site introduces Omoi and Omoi for Series only', async ({ page }) => {
  await page.goto('/projects.html');
  await expect(page.getByRole('region', { name: '公開プロジェクト' }).getByRole('article')).toHaveCount(2);

  // The retired pages stay at their old addresses, but nothing leads to them.
  const retired = /^(kizuna.*|x-filtering-system)\.html$/;
  const files = fs.readdirSync(root).filter(file => /\.html$/.test(file) && !retired.test(file));
  for (const file of [...files, 'sitemap.xml', 'llms.txt']) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    expect(/kizuna|safesearch|x-filtering/i.test(text), file).toBe(false);
  }
});

test('About opens each product with one of its real questions', async ({ page }) => {
  const plain = text => text.replace(/\s/g, '');
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');
  await page.goto('/about.html');
  const ask = async id => plain(await page.locator(`#${id} .org-ask`).textContent());

  await expect(page.locator('#omoi').getByRole('heading', { level: 2 })).toHaveText('Omoi');
  await expect(page.locator('#omoi').getByRole('link')).toHaveAttribute('href', 'omoi.html');
  const cards = JSON.parse(read('assets/omoi/data/level3.json'));
  expect(cards.map(card => plain(card.question))).toContain(await ask('omoi'));

  await expect(page.locator('#omoi-for').getByRole('heading', { level: 2 })).toHaveText('Omoi for Series');
  await expect(page.locator('#omoi-for').getByRole('link')).toHaveAttribute('href', 'omoi-for.html');
  expect(plain(read('omoi-for.html').replace(/<[^>]+>/g, ''))).toContain(await ask('omoi-for'));
});

test('VIUK-Light describes itself as an independent project everywhere', async () => {
  const files = fs.readdirSync(root).filter(file => /\.html$|^README\.md$|^llms\.txt$/.test(file));
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    expect(/独立した組織|開発組織|(independent|development) organization/.test(text), file).toBe(false);
  }
});
