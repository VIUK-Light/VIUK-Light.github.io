// 公式サイトから配信するファイルだけを、コミット済みのツリーから取り出す。
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RELEASE_AT = Date.parse('2027-01-01T00:00:00+09:00');
export const PREVIOUS_RELEASE = '522b37dc846f7e5e167e606c1f96b506b6f6a33e';
const root = fileURLToPath(new URL('../', import.meta.url));
const runtime = readFileSync(new URL('./release-page.js', import.meta.url), 'utf8');
const previousDir = 'site-2026';

function publicFiles(ref) {
  const tree = execFileSync('git', ['ls-tree', '-r', '-z', ref], { cwd: root, encoding: 'utf8' });
  const files = tree.split('\0').filter(Boolean).map(record => {
    const [stat, path] = record.split('\t');
    if (!/^100(644|755) blob /.test(stat)) throw new Error('通常ファイル以外の項目があります ' + path);
    return path;
  });
  return files.filter(path =>
    ['CNAME', 'LICENSE', 'robots.txt', 'sitemap.xml', 'llms.txt'].includes(path) ||
    (/^[^/.][^/]*\.(html|js|css)$/.test(path) && path !== 'playwright.config.js') ||
    /^assets\/(?!.*(?:^|\/)\.)[^\t\n]+(?:\.(?:png|webp|svg|jpg|jpeg|json|pdf|mp4|ico|woff2)|\/(?:LICENSE|NOTICE))$/i.test(path));
}

function extract(ref, files, destination) {
  const tar = execFileSync('git', ['archive', '--format=tar', ref, '--', ...files], {
    cwd: root, maxBuffer: 512 * 1024 * 1024
  });
  mkdirSync(destination, { recursive: true });
  execFileSync('tar', ['-xf', '-', '-C', destination], { input: tar });
}

// 公開済みのページと新しいページは同じ URL で開く。素材だけを版別の場所から読む。
function archivedHTML(html, files) {
  return html.replace(/(\s(?:src|href|poster)=["'])([^"']+)(["'])/gi, (whole, start, raw, end) => {
    const url = new URL(raw, 'https://viuk-light.org/');
    if (url.origin !== 'https://viuk-light.org') return whole;
    const path = decodeURIComponent(url.pathname.slice(1));
    if (!files.has(path) || path.endsWith('.html')) return whole;
    return start + '/' + previousDir + url.pathname + url.search + url.hash + end;
  });
}

function literal(document) {
  return JSON.stringify(document).replaceAll('<', '\\u003c');
}

function timedPage(page, previous, next) {
  // 旧版の検索・共有メタデータを維持する。JS を無効にしたときも旧版から本文を読める。
  const meta = previous?.match(/<(?:meta\b[^>]*|title>[^<]*<\/title|link rel="canonical"[^>]*)>/gi) || [];
  const styles = previous?.match(/<link rel="stylesheet"[^>]*>/gi) || [];
  const body = previous?.match(/(<body\b[^>]*>)([\s\S]*)<\/body>/i);
  if (previous && !body) throw new Error('本文が見つかりません ' + page);
  const fallback = page === 'status.html'
    ? '<main><p>稼働状況の表示にはJavaScriptが必要です。</p><a href="/">VIUK-Light</a></main>'
    : body?.[2] || '<a href="/">VIUK-Light</a>';
  if (fallback.toLowerCase().includes('noscript')) throw new Error('noscript が入れ子になります ' + page);

  // document.write に渡すのはビルド時に確定した文字列だけ。時刻 API や URL の値は含めない。
  return [
    '<!doctype html><html lang="ja"><head><meta charset="utf-8">',
    ...meta.filter(line => !/charset=/i.test(line)),
    previous ? '' : '<title>VIUK-Light</title><meta name="robots" content="noindex">',
    '<noscript>', ...styles, '</noscript></head>', body?.[1] || '<body>',
    '<noscript>', fallback, '</noscript>',
    '<script type="module">', runtime,
    'function show(ready) {',
    previous ? '' : 'if (!ready) { location.replace("/"); return; }',
    'document.open();',
    'if (ready) { document.write(' + literal(next) + '); }',
    previous ? 'else { document.write(' + literal(previous) + '); }' : '',
    'document.close();',
    '}',
    'startSite(' + RELEASE_AT + ', show, ' + (page === 'index.html') + ');',
    '</script></body></html>'
  ].join('\n');
}

export function buildPages(destination, now = Date.now()) {
  if (existsSync(destination)) throw new Error('出力先が既に存在します ' + destination);
  const current = publicFiles('HEAD');
  extract('HEAD', current, destination);
  if (now >= RELEASE_AT) return '公開後の通常配信';

  const previous = new Set(publicFiles(PREVIOUS_RELEASE));
  const archive = join(destination, previousDir);
  extract(PREVIOUS_RELEASE, [...previous].filter(path => !path.endsWith('.html')), archive);
  // ページを再読み込みした際にカタログの索引と各版のデータが混在しないようにする。
  const catalog = join(archive, 'omoi-question-catalog.js');
  writeFileSync(catalog, readFileSync(catalog, 'utf8').replaceAll('`assets/omoi/data/', '`/site-2026/assets/omoi/data/'));
  for (const path of ['sitemap.xml', 'llms.txt', 'robots.txt']) {
    writeFileSync(join(destination, path), readFileSync(join(archive, path)));
  }
  for (const path of current.filter(p => p.endsWith('.html'))) {
    const html = join(destination, path);
    const before = previous.has(path)
      ? execFileSync('git', ['show', PREVIOUS_RELEASE + ':' + path], {cwd: root, encoding: 'utf8'}) : null;
    writeFileSync(html, timedPage(path, before && archivedHTML(before, previous), readFileSync(html, 'utf8')));
  }
  return '2027年1月1日午前0時に切り替え';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const destination = resolve(process.argv[2] || 'dist');
  console.log(buildPages(destination), destination);
}
