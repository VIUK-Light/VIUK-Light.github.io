const ORIGIN = 'https://viuk-light.org';
const MAX_BYTES = 20 * 1024;
const OMOI_SERVICES = ['Omoi', 'Omoi School', 'Omoi Kids'];
const SERVICES = [...OMOI_SERVICES, 'Omoi for Series', 'その他'];
const SETTINGS = ['小学校', '中学校', '高等学校', '大学・専門学校など', 'その他の教育機関', '地域・団体など'];
const REGIONS = ['北海道', '東北', '関東', '中部', '近畿', '中国', '四国', '九州・沖縄', '海外'];
const PURPOSES = ['授業', '道徳・人権教育', '総合学習', '学級活動', '研修', '交流・対話', 'その他'];
const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/;

function reply(status, allowed = true) {
  const headers = { 'Cache-Control': 'no-store', 'Vary': 'Origin' };
  if (allowed) headers['Access-Control-Allow-Origin'] = ORIGIN;
  if (status === 204) {
    headers['Access-Control-Allow-Methods'] = 'POST';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    return new Response(null, { status, headers });
  }
  return Response.json({ ok: status === 200 }, { status, headers });
}

// The length header may be absent on a streamed request.
async function readBody(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return null;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  for await (const chunk of request.body) {
    bytes += chunk.byteLength;
    if (bytes > MAX_BYTES) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

function valid(data) {
  if (!data || !['inquiry', 'report'].includes(data.kind)) return false;
  const { message, email, token } = data;
  if (typeof message !== 'string' || !message.trim() || message.length > 2000) return false;
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) return false;
  if (typeof email !== 'string' || email.length > 254 || (email && !EMAIL.test(email))) return false;
  const keys = ['kind', 'message', 'email', 'token'];
  if (data.kind === 'report') {
    if (!SERVICES.includes(data.service) || !SETTINGS.includes(data.setting)) return false;
    if (typeof data.consult !== 'boolean') return false;
    if (data.consult && (!email || !OMOI_SERVICES.includes(data.service))) return false;
    if ('region' in data && !REGIONS.includes(data.region)) return false;
    if ('purpose' in data && !PURPOSES.includes(data.purpose)) return false;
    keys.push('service', 'setting', 'consult', 'region', 'purpose');
  }
  return Object.keys(data).every(key => keys.includes(key));
}

// This object is the entire private RPC payload. Never spread form fields,
// delivery details or request headers into the operations queue.
function makeReceipt(data) {
  const base = { reference: crypto.randomUUID(), kind: data.kind, productId: null };
  if (data.kind === 'inquiry') return base;
  return {
    ...base, productId: OMOI_SERVICES.includes(data.service) ? 1 : null,
    service: data.service, setting: data.setting,
    region: data.region ?? '未回答', purpose: data.purpose ?? '未回答',
  };
}

async function recordReceipt(intake, receipt) {
  // Retrying the same receipt is idempotent. Never retry mail delivery here.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if ((await intake.receive(receipt))?.ok) return;
    } catch {
      // The original receipt is still available in the operator's mailbox.
    }
  }
}

function emailFor(data, recipient, receipt) {
  const report = data.kind === 'report';
  const body = ['返信先　' + (data.email || '記入なし')];
  if (receipt) body.unshift('受付番号　' + receipt.reference);
  if (report) {
    body.push(
      'サービス　' + data.service,
      '学校・団体　' + data.setting,
      ...(data.region ? ['地域　' + data.region] : []),
      ...(data.purpose ? ['利用目的　' + data.purpose] : []),
      '掲載の相談　' + (data.consult ? '連絡可（掲載許可は未取得）' : '連絡不可'),
      '非公開の利用報告です。掲載には紹介文と学校・団体名の扱いについて別途許可が必要です。'
    );
  }
  body.push('', report ? '【授業や活動での使い方】' : '【お問い合わせ内容】', data.message.trim());
  return {
    from: 'contact@viuk-light.org',
    to: recipient,
    ...(data.email ? { replyTo: data.email } : {}),
    subject: report ? '【VIUK-Light】学校・団体の利用報告（非公開）' : '【VIUK-Light】お問い合わせ',
    text: body.join('\n'),
  };
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname !== '/contact') return reply(404, false);
    if (request.headers.get('Origin') !== ORIGIN) return reply(403, false);
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply(415);
    }

    try {
      const ip = request.headers.get('CF-Connecting-IP');
      if (!ip) return reply(403);
      const limit = await env.LIMITER.limit({ key: ip });
      if (!limit.success) return reply(429);
      const data = await readBody(request).catch(() => null);
      if (!valid(data)) return reply(400);

      const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: data.token }),
        signal: AbortSignal.timeout(8000),
      });
      if (!verification.ok) return reply(503);
      const result = await verification.json();
      if (!result.success || result.hostname !== 'viuk-light.org' || result.action !== 'contact') {
        return reply(403);
      }
      // The binding also restricts delivery to this one verified recipient.
      const receipt = env.PRODUCT_INTAKE ? makeReceipt(data) : null;
      const delivery = await env.MAIL.send(emailFor(data, env.CONTACT_TO, receipt));
      if (!delivery?.messageId) return reply(502);
      if (receipt) {
        const task = recordReceipt(env.PRODUCT_INTAKE, receipt);
        if (ctx) ctx.waitUntil(task);
        else await task;
      }
      return reply(200);
    } catch {
      // Never echo the form, recipient, token or upstream error in logs or responses.
      return reply(503);
    }
  },
};
