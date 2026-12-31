const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pages = [
  ['about.html', 'オモイ', 'VIUK-Lightのオモイ'],
  ['projects.html', 'プロジェクト'],
  ['contact.html', 'お問い合わせ'],
  ['contribute.html', '参加する'],
];
const layouts = [...pages, ['principles.html', '大切にしていること']];

test('organization headings, page titles and current menu labels match the site copy', async ({ page }) => {
  for (const [url, name, heading = name] of pages) {
    await page.goto(`/${url}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page).toHaveTitle(new RegExp(`^${name}`));
    const current = page.getByRole('navigation', { name: 'メインナビゲーション' }).locator('[aria-current="page"]');
    await expect(current).toHaveText(name);
    await expect(current).toHaveAttribute('href', url);
  }
});

test('organization pages fit narrow phones and keep phrases whole', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [url] of layouts) {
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
  for (const [url] of layouts) {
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

test('VIUK-Light describes itself as an independent project everywhere', async () => {
  const files = fs.readdirSync(root).filter(file => /\.html$|^README\.md$|^llms\.txt$/.test(file));
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    expect(/独立した組織|開発組織|(independent|development) organization/.test(text), file).toBe(false);
  }
});

test('the contact page shows the email address and links private inquiries to it', async ({ page }) => {
  await page.goto('/contact.html');
  const address = 'contact@viuk-light.org';
  const mail = page.getByRole('link', { name: address, exact: true });
  await expect(mail).toBeVisible();
  await expect(mail).toHaveAttribute('href', `mailto:${address}`);
  await page.locator('#private a[href="#email"]').click();
  await expect(mail).toBeInViewport();
  await expect(page.locator('#feedback a[href$="/issues"]')).toHaveCount(3);
});

test('the main menu and footer each link to contact once', async ({ page }) => {
  const files = fs.readdirSync(root).filter(file => /\.html$/.test(file));
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    expect(text, file).not.toContain('href="principles.html"');
    const menu = text.match(/<nav\b[^>]*class="site-nav"[^>]*>[\s\S]*?<\/nav>/);
    if (menu) expect(menu[0].match(/href="contact\.html"/g) || [], file).toHaveLength(1);
    if (!text.includes('<footer')) continue;
    const footer = text.slice(text.lastIndexOf('<footer'));
    expect(footer.match(/href="contact\.html"/g) || [], file).toHaveLength(1);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/projects.html');
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('navigation', { name: 'メインナビゲーション' }).getByRole('link', { name: 'お問い合わせ' }).click();
  await expect(page).toHaveURL(/\/contact\.html$/);
  await page.goto('/about.html');
  await page.getByRole('contentinfo').getByRole('link', { name: 'お問い合わせ' }).click();
  await expect(page).toHaveURL(/\/contact\.html$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('お問い合わせ');
});
