import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker/contact.mjs';

const origin = 'https://viuk-light.org';
const inquiry = { kind: 'inquiry', email: '', message: '質問です。', token: 'fake-token' };
const report = { ...inquiry, kind: 'report', service: 'Omoi School', setting: '中学校', consult: false };

function setup(t) {
  const sent = [];
  const verify = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.deepEqual(Object.fromEntries(options.body), { secret: 'fake-secret', response: inquiry.token });
    return Response.json({ success: true, hostname: 'viuk-light.org', action: 'contact' });
  });
  const env = {
    CONTACT_TO: 'office@example.org',
    TURNSTILE_SECRET: 'fake-secret',
    LIMITER: { limit: async () => ({ success: true }) },
    MAIL: { send: async mail => { sent.push(mail); return { messageId: 'test' }; } },
  };
  const submit = (data, headers = {}, method = 'POST') => worker.fetch(new Request('https://example.org/contact', {
    method, headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', ...headers },
    body: method === 'POST' ? (typeof data === 'string' ? data : JSON.stringify(data)) : undefined,
  }), env);
  return { submit, sent, verify, env };
}

test('allow preflight only from the official site', async t => {
  const { submit, verify, sent } = setup(t);
  const good = await submit(null, {}, 'OPTIONS');
  assert.equal(good.status, 204);
  assert.equal(good.headers.get('access-control-allow-origin'), origin);
  const bad = await submit(inquiry, { Origin: 'https://example.org' });
  assert.equal(bad.status, 403);
  assert.equal(bad.headers.get('access-control-allow-origin'), null);
  assert.equal((await submit(null, {}, 'GET')).status, 405);
  assert.equal((await submit(inquiry, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal(verify.mock.callCount(), 0);
  assert.equal(sent.length, 0);
});

test('send one plain text inquiry to the fixed recipient, no reply address required', async t => {
  const { submit, sent, env } = setup(t);
  const result = await submit(inquiry);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { ok: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, env.CONTACT_TO);
  assert.equal(sent[0].from, 'contact@viuk-light.org');
  assert.equal(sent[0].replyTo, undefined);
  assert.equal(sent[0].html, undefined);
  assert.match(sent[0].text, /質問です。/);
  assert.doesNotMatch(sent[0].text, /fake-token|fake-secret/);
});

test('private reports distinguish permission to contact from permission to publish', async t => {
  const { submit, sent } = setup(t);
  assert.equal((await submit(report)).status, 200);
  assert.equal((await submit({ ...report, consult: true, email: 'class@example.org' })).status, 200);
  assert.match(sent[0].text, /連絡不可/);
  assert.match(sent[1].text, /連絡可（掲載許可は未取得）/);
  assert.match(sent[1].text, /Omoi School/);
  assert.match(sent[1].text, /中学校/);
  assert.equal(sent[1].replyTo, 'class@example.org');
  assert.equal(sent.length, 2);
});

test('reports outside Omoi are private and cannot request publication contact', async t => {
  const { submit, sent } = setup(t);
  for (const service of ['Omoi for Series', 'その他']) {
    assert.equal((await submit({ ...report, service })).status, 200);
    assert.equal((await submit({ ...report, service, consult: true, email: 'class@example.org' })).status, 400);
  }
  assert.equal(sent.length, 2);
});

test('invalid, oversized and unexpected fields do not reach Turnstile or mail', async t => {
  const { submit, verify, sent } = setup(t);
  for (const invalid of [
    'bad json', null, {}, { ...inquiry, message: ' \n' }, { ...inquiry, message: 'あ'.repeat(2001) },
    { ...inquiry, token: '' }, { ...inquiry, email: 'a@b.jp\r\nBcc: x@y.jp' },
    { ...inquiry, to: 'a@example.org' }, { ...inquiry, kind: 'other' },
    { ...report, consult: true }, { ...report, consult: 'true' }, { ...report, publish: true },
    { ...report, service: '' }, { ...report, setting: 'school' }, ' '.repeat(21000) + JSON.stringify(inquiry),
  ]) assert.equal((await submit(invalid)).status, 400);
  assert.equal(verify.mock.callCount(), 0);
  assert.equal(sent.length, 0);
});

test('rate limits and invalid proofs block delivery', async t => {
  const { submit, sent, verify, env } = setup(t);
  env.LIMITER.limit = async () => ({ success: false });
  assert.equal((await submit(inquiry)).status, 429);
  assert.equal(verify.mock.callCount(), 0);
  env.LIMITER.limit = async () => ({ success: true });
  for (const invalid of [{ success: false }, { hostname: 'other.example' }, { action: 'other' }]) {
    verify.mock.mockImplementationOnce(async () => Response.json({
      success: true, hostname: 'viuk-light.org', action: 'contact', ...invalid,
    }));
    assert.equal((await submit(inquiry)).status, 403);
  }
  assert.equal(sent.length, 0);
});

test('provider errors never return success or expose private details', async t => {
  const { submit, sent, verify, env } = setup(t);
  verify.mock.mockImplementationOnce(async () => new Response(null, { status: 502 }));
  assert.equal((await submit(inquiry)).status, 503);
  assert.equal(sent.length, 0);
  env.MAIL.send = async () => ({});
  assert.equal((await submit(inquiry)).status, 502);
  env.MAIL.send = async () => { throw new Error(env.CONTACT_TO); };
  const failed = await submit(inquiry);
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { ok: false });
});

test('only the private receipt and permitted options reach the dashboard after mail succeeds', async t => {
  const { submit, sent, env } = setup(t);
  const receipts = [];
  env.PRODUCT_INTAKE = { receive: async receipt => {
    receipts.push({ receipt, sent: sent.length });
    return { ok: true };
  } };
  const school = { ...report, email: 'school@example.org', consult: true, region: '東北', purpose: '学級活動' };
  assert.equal((await submit(school)).status, 200);
  assert.equal((await submit(inquiry)).status, 200);
  assert.equal((await submit({ ...report, service: 'Omoi for Series' })).status, 200);
  const references = sent.map(mail => mail.text.match(/^受付番号　([0-9a-f-]{36})\n/)[1]);
  assert.equal(new Set(references).size, 3);
  assert.match(sent[0].text, /地域　東北\n利用目的　学級活動/);
  assert.deepEqual(receipts, [
    { sent: 1, receipt: { reference: references[0], kind: 'report', productId: 1,
      service: 'Omoi School', setting: '中学校', region: '東北', purpose: '学級活動' } },
    { sent: 2, receipt: { reference: references[1], kind: 'inquiry', productId: null } },
    { sent: 3, receipt: { reference: references[2], kind: 'report', productId: null,
      service: 'Omoi for Series', setting: '中学校', region: '未回答', purpose: '未回答' } },
  ]);
});

test('untrusted fields, rejected mail and rejected proofs never create a receipt', async t => {
  const { submit, verify, env, sent } = setup(t);
  const receipts = [];
  env.PRODUCT_INTAKE = { receive: async value => receipts.push(value) };
  for (const data of [
    { ...report, purpose: '授業、詳しい内容' }, { ...report, region: 'person@example.org' },
    { ...inquiry, region: '関東' }, { ...report, reference: crypto.randomUUID() },
  ]) assert.equal((await submit(data)).status, 400);
  assert.equal(verify.mock.callCount(), 0);
  env.MAIL.send = async () => ({});
  assert.equal((await submit(inquiry)).status, 502);
  env.MAIL.send = async () => { throw new Error('delivery failed'); };
  assert.equal((await submit(inquiry)).status, 503);
  verify.mock.mockImplementationOnce(async () => Response.json({ success: false }));
  assert.equal((await submit(report)).status, 403);
  assert.equal(sent.length, 0);
  assert.deepEqual(receipts, []);
});

test('a failed queue retries with the same reference and never resends mail', async t => {
  const { submit, env, sent } = setup(t);
  const attempts = [];
  env.PRODUCT_INTAKE = { receive: async value => {
    attempts.push(value.reference);
    throw new Error('outage');
  } };
  const response = await submit(inquiry);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(sent.length, 1);
  assert.equal(attempts.length, 2);
  assert.equal(attempts[0], attempts[1]);
});
