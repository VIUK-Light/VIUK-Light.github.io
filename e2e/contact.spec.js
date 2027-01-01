const { test, expect } = require('@playwright/test');

const challenge = 'https://challenges.cloudflare.com/turnstile/**';
const endpoint = 'https://viuk-light-contact.omoi-live.workers.dev/contact';

// Keep all test submissions local, including the anti-spam check.
async function setup(page, statuses = [200]) {
  const requests = [];
  await page.route(challenge, route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.turnstile = {
      render(container, options) {
        if (options.action !== 'contact') throw new Error('Unexpected action');
        queueMicrotask(() => options.callback('test-token'));
        return 'test-widget';
      },
      remove() {},
    };`,
  }));
  await page.route(endpoint, async route => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    requests.push(route.request().postDataJSON());
    const status = statuses.shift() || 500;
    await route.fulfill({ status, headers, json: { ok: status === 200 } });
  });
  return requests;
}

test('open a private school report and request contact separately', async ({ page }) => {
  const requests = await setup(page);
  await page.goto('/projects.html#adoption');
  const adoption = page.locator('#omoi #adoption');
  await expect(adoption.getByRole('heading', { name: '導入実績' })).toBeVisible();
  await expect(adoption).not.toContainText('Omoi for Series');
  await expect(page.locator('#omoi-for')).not.toContainText('導入実績');
  await adoption.getByRole('link', { name: '利用報告を送る' }).click();
  await expect(page.getByRole('radio', { name: '学校・団体の利用報告' })).toBeChecked();
  const consult = page.getByRole('checkbox', { name: /掲載について/ });
  const email = page.getByLabel(/返信先メールアドレス/);
  const send = page.getByRole('button', { name: '利用報告を送る' });
  await page.getByRole('combobox', { name: /利用したサービス/ }).selectOption({ label: 'Omoi School' });
  await expect(consult).not.toBeChecked();
  await expect(email).not.toHaveAttribute('required');
  await page.getByRole('combobox', { name: /学校・団体の種類/ }).selectOption({ label: '中学校' });
  await page.locator('#message').fill('授業で使いました。');
  await consult.check();
  await send.click();
  await expect(email).toBeFocused();
  expect(requests).toHaveLength(0);
  await email.fill('teacher@example.org');
  await send.click();
  await expect(page.getByRole('status')).toContainText('利用報告を受け付けました');
  expect(requests).toEqual([{
    kind: 'report', service: 'Omoi School', setting: '中学校', consult: true,
    email: 'teacher@example.org', message: '授業で使いました。', token: 'test-token',
  }]);
  await expect(consult).toBeHidden();
  await expect(email).toHaveValue('');
  await expect(email).not.toHaveAttribute('required');
});

test('only Omoi reports offer contact about publication', async ({ page }) => {
  const requests = await setup(page);
  await page.goto('/contact.html?type=report#form');
  const service = page.locator('#service');
  const consult = page.locator('[name="consult"]');
  for (const [eligible, other] of [['Omoi', 'その他'], ['Omoi Kids', 'Omoi for Series']]) {
    await service.selectOption(eligible);
    await consult.check();
    await service.selectOption(other);
    await expect(consult).toBeHidden();
    await expect(consult).not.toBeChecked();
    await expect(page.locator('#email-address')).not.toHaveAttribute('required');
  }
  await page.locator('#setting').selectOption('中学校');
  await page.locator('#message').fill('活動で使いました。');
  await page.getByRole('button', { name: '利用報告を送る' }).click();
  await expect(page.getByRole('status')).toContainText('利用報告を受け付けました');
  expect(requests[0]).toMatchObject({ service: 'Omoi for Series', consult: false });
});

test('ordinary inquiries exclude report fields and preserve drafts when delivery fails', async ({ page }) => {
  const requests = await setup(page, [503, 200]);
  await page.goto('/omoi-school.html');
  await page.getByRole('link', { name: '授業での利用を報告する' }).click();
  await page.locator('#service').selectOption('Omoi');
  await page.locator('#setting').selectOption('小学校');
  await page.locator('[name="consult"]').check();
  await page.getByRole('radio', { name: 'お問い合わせ' }).check();
  await expect(page.locator('#report-fields')).toBeHidden();
  const message = page.locator('#message');
  const send = page.getByRole('button', { name: '送信する' });
  await message.fill('   ');
  await send.click();
  expect(requests).toHaveLength(0);
  await message.fill('質問です。');
  await send.click();
  await expect(page.getByRole('status')).toContainText('送信完了を確認できませんでした');
  await expect(message).toHaveValue('質問です。');
  expect(requests).toEqual([{ kind: 'inquiry', email: '', message: '質問です。', token: 'test-token' }]);
  await send.click();
  await expect(page.getByRole('status')).toContainText('お問い合わせを受け付けました');
  await expect(message).toHaveValue('');
  expect(requests).toHaveLength(2);
});

test('blocked verification keeps the text and email option available', async ({ page }) => {
  const requests = await setup(page);
  await page.route(challenge, route => route.abort());
  await page.goto('/contact.html');
  await page.locator('#message').fill('お問い合わせ');
  await page.getByRole('button', { name: '送信する' }).click();
  await expect(page.getByRole('status')).toContainText('送信前の確認ができませんでした');
  await expect(page.locator('#message')).toHaveValue('お問い合わせ');
  await expect(page.locator('#email a')).toHaveAttribute('href', 'mailto:contact@viuk-light.org');
  expect(requests).toHaveLength(0);
});

test('report controls fit narrow screens and dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/contact.html?type=report#form');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator('#report-fields')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('school options are voluntary, fit on a phone and stay out of inquiries', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const requests = await setup(page, [200, 200]);
  await page.goto('/contact.html?type=report#form');
  await page.locator('#service').selectOption('Omoi School');
  await page.locator('#setting').selectOption('高等学校');
  await page.getByRole('combobox', { name: /地域/ }).selectOption('九州・沖縄');
  await page.getByRole('combobox', { name: /主な利用目的/ }).selectOption('道徳・人権教育');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator('#message').fill('授業で使いました。');
  await page.getByRole('button', { name: '利用報告を送る' }).click();
  await expect(page.getByRole('status')).toContainText('利用報告を受け付けました');
  expect(requests[0]).toMatchObject({ region: '九州・沖縄', purpose: '道徳・人権教育' });
  await page.locator('#region').selectOption('東北');
  await page.getByRole('radio', { name: 'お問い合わせ' }).check();
  await expect(page.locator('#region')).toBeHidden();
  await page.locator('#message').fill('質問です。');
  await page.getByRole('button', { name: '送信する' }).click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1]).toEqual({ kind: 'inquiry', email: '', message: '質問です。', token: 'test-token' });
});
