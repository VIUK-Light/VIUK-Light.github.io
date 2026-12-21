(() => {
  const url =
    'https://raw.githubusercontent.com/VIUK-Light/VIUK-Light.github.io/status-data/status-data.json';
  const minute = 60000;
  const day = 1440 * minute;
  const jst = 540 * minute;
  const freshness = 90 * minute;
  const $ = (selector) => document.querySelector(selector);
  const labels = { operational: '正常', degraded: '応答を確認できず', unknown: '未計測' };
  const names = {
    website: '公式サイト表示',
    omoi: 'Omoi サイト表示',
    omoiLive: '内部システム（Live API）',
    omoiData: '質問データ',
    level2: '質問データ · Level 2',
    level3: '質問データ · Level 3',
    level4: '質問データ · Level 4',
    pickup: '今月のピックアップ',
    catalog: '質問データベース画面',
    custom: '問いの選択画面',
    cards: '質問カード画面',
    worksheet: 'ワークシート画面',
    printCards: 'カード印刷画面',
    school: '学校・若者向けの問い選択画面',
    teacher: '授業モード · 教師用準備画面',
    preview: '授業モード · セット確認画面',
    entry: 'Omoi Live · 入室画面',
    room: '対話モード · ルーム画面の配信',
    dashboard: '授業モード · 進行画面の配信',
    classTools: '授業モード · 授業ツールの配信',
    groups: '授業モード · グループ討議の配信',
    present: '授業モード · 投影機能の配信',
    exportAnswers: '授業モード · 回答出力機能の配信',

    omoiFor: '共通トップページ',
    omoiForData: 'シリーズ公開情報',
    omoiForLive: 'Live 設定 API（共通）',
    couples: 'Couples 質問データ',
    us: 'Us 質問データ',
    usEveryone: 'Us みんな向け質問データ',
    adults: 'Adults 質問データ',
    selfCare: 'Self-Care 質問データ',
  };
  const icons = {
    omoi: 'M21 11a9 8 0 0 1-9 8 10 10 0 0 1-4-1l-5 3 1-6a8 8 0 0 1-1-4 9 8 0 0 1 18 0ZM8 10h8m-8 4h4',
    couples: 'M12 21 4 13C-2 6 6 0 12 6 18 0 26 6 20 13Z',
    us: 'M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M9 10a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Zm7-7a3.5 3.5 0 0 1 0 7m1 3q4 1 4 5v2',
    adults: 'M21 14A9 9 0 0 1 10 3 9 9 0 1 0 21 14ZM17 3v6m-3-3h6',
    selfCare: 'M4 20 15 9M6 18C0 5 14 7 20 3c1 13-4 19-14 15Z',
    website: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
  };
  const common = ['omoiFor', 'omoiForData'];
  const live = [...common, 'omoiForLive'];
  const official = ['website', 'VIUK-Light 公式サイト', ['website']];
  const products = [
    [
      'omoi',
      'Omoi',
      [
        'omoi',
        'omoiLive',
        'level2',
        'level3',
        'level4',
        'pickup',
        'catalog',
        'custom',
        'cards',
        'worksheet',
        'printCards',
        'school',
        'teacher',
        'preview',
        'entry',
        'room',
        'dashboard',
        'classTools',
        'groups',
        'present',
        'exportAnswers',
      ],
    ],
    ['couples', 'Couples', [...live, 'couples']],
    ['us', 'Us', [...live, 'us', 'usEveryone']],
    ['adults', 'Adults', [...live, 'adults']],
    ['selfCare', 'Self-Care', [...common, 'selfCare']],
    official,
  ];
  // Earlier snapshots only included an aggregate for the series and Omoi questions.
  const legacy = [
    ['omoi', 'Omoi', ['omoi', 'omoiLive', 'omoiData']],
    ['us', 'Omoi for Series', live],
    official,
  ];
  let groups = products;
  let days = 1;
  let observations = [];
  let current = {};
  let durations = {};
  let expiry;

  const expanded = new Set();
  const format = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const date = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric' });
  const element = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  const state = (keys) =>
    keys.some((k) => current[k] === 'degraded')
      ? 'degraded'
      : keys.every((k) => current[k] === 'operational')
        ? 'operational'
        : 'unknown';
  const keysFor = () => [...new Set(groups.flatMap((g) => g[2]))];
  function overview(message) {
    const keys = keysFor();
    const counts = $('#counts');
    counts.replaceChildren();
    for (const [value, label] of [
      ['operational', '正常'],
      ['degraded', '異常'],
      ['unknown', '未計測'],
    ]) {
      const pair = element('div');
      pair.append(
        element('dt', 'dot ' + value, label),
        element('dd', '', keys.filter((k) => current[k] === value).length),
      );
      counts.append(pair);
    }
    const overall = state(keys);
    $('.status-summary').dataset.state = overall;
    $('#symbol').setAttribute('d', overall === 'operational' ? 'M9 16l5 5 10-11' : 'M16 9v8m0 5v.2');
    $('#status-summary').textContent =
      overall === 'operational'
        ? '確認項目はすべて正常'
        : overall === 'degraded'
          ? '一部の応答を確認できず'
          : keys.some((k) => current[k] === 'operational')
            ? '一部未計測'
            : '未計測';
    $('#status-description').textContent =
      message || groups.length + '製品・' + keys.length + '項目を約30分ごとに確認';
  }
  function intervalStats(now) {
    const count = days === 1 ? 48 : 30;
    const width = days === 1 ? 30 * minute : day;
    const start = days === 1 ? now - day : Math.floor((now + jst) / day) * day - jst - 29 * day;
    const buckets = Array.from({ length: count }, (_, i) => ({ at: start + i * width, samples: [] }));
    for (const [time, values] of observations) {
      if (time < start || time > now) continue;
      buckets[Math.min(count - 1, Math.floor((time - start) / width))].samples.push(values);
    }
    return buckets;
  }
  function series(keys, buckets) {
    const totals = keys.map(() => [0, 0]);
    const bars = buckets.map(({ at, samples }) => {
      let pass = 0,
        fail = 0,
        missing = false;
      keys.forEach((k, i) => {
        let seen = false;
        for (const values of samples) {
          if (values[k] === '+') {
            pass++;
            totals[i][0]++;
            seen = true;
          }
          if (values[k] === '-') {
            fail++;
            totals[i][1]++;
            seen = true;
          }
        }
        if (!seen) missing = true;
      });
      const color = fail ? (pass ? 'partial' : 'degraded') : missing ? 'unknown' : 'operational';
      return { at, pass, fail, color };
    });
    const rate = totals.reduce((sum, [ok, bad]) => sum + ok / (ok + bad), 0) / keys.length;
    return { bars, rate: Number.isFinite(rate) ? (100 * rate).toFixed(2) + '%' : '—' };
  }
  function graph(name, keys, buckets) {
    const { bars, rate } = series(keys, buckets);
    const chart = element('div', 'chart');
    const hint = element('span', 'hint');
    hint.hidden = true;
    chart.tabIndex = 0;
    chart.setAttribute('role', 'slider');
    chart.setAttribute('aria-label', name + 'の計測履歴');
    chart.setAttribute('aria-valuemin', 1);
    chart.setAttribute('aria-valuemax', bars.length);
    let index = bars.length - 1;
    for (const { color } of bars) chart.append(element('i', color));
    chart.append(hint);
    function select(i, visible = true) {
      chart.children[index].classList.remove('picked');
      index = Math.max(0, Math.min(i, bars.length - 1));
      const { at, pass, fail, color } = bars[index];
      const time =
        days === 1
          ? format.format(at) +
            ' 〜 ' +
            format
              .format(at + 30 * minute)
              .split(' ')
              .pop()
          : date.format(at);
      const result =
        pass + fail
          ? '正常 ' + pass + '回 / 異常 ' + fail + '回' + (color === 'unknown' ? '・一部未計測' : '')
          : '未計測';
      hint.textContent = time + '　' + result;
      hint.hidden = !visible;
      chart.children[index].classList.toggle('picked', visible);
      chart.setAttribute('aria-valuenow', index + 1);
      chart.setAttribute('aria-valuetext', hint.textContent);
      if (visible) {
        const padding = (50 * hint.offsetWidth) / chart.clientWidth;
        hint.style.left =
          Math.min(100 - padding, Math.max(padding, (100 * (index + 0.5)) / bars.length)) + '%';
      }
    }
    select(index, false);
    function point(e) {
      const box = chart.getBoundingClientRect();
      select(Math.floor(((e.clientX - box.left) * bars.length) / box.width));
    }
    chart.onpointermove = point;
    chart.onclick = point;
    chart.onfocus = () => select(index);
    chart.onblur = () => select(index, false);
    chart.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') select(index, false);
    };
    chart.onkeydown = (e) => {
      const next = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        ArrowUp: index + 1,
        ArrowDown: index - 1,
        Home: 0,
        End: bars.length - 1,
      };
      if (e.key === 'Escape') select(index, false);
      if (Object.hasOwn(next, e.key)) {
        e.preventDefault();
        select(next[e.key]);
      }
    };
    return [chart, element('span', 'rate', rate)];
  }
  function updateExpand() {
    $('#expand').textContent = groups.every(([id]) => expanded.has(id)) ? 'すべて閉じる' : 'すべて展開';
  }
  function product([id, name, keys], buckets) {
    const product = element('div', 'product');
    const line = element('div', 'product-row');
    const toggle = element('button', 'product-name');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.classList.add('icon', id);
    path.setAttribute('d', icons[id]);
    svg.append(path);
    toggle.append(svg);
    const title = element('span', 'title');
    const status = state(keys);
    title.append(
      element('strong', '', name),
      element('span', 'dot ' + status, labels[status] + ' · ' + keys.length + '項目'),
    );
    toggle.append(title);
    const details = element('div', 'components');
    details.id = 'details-' + id;
    toggle.setAttribute('aria-controls', details.id);
    function open(show) {
      toggle.setAttribute('aria-expanded', String(show));
      details.hidden = !show;
      if (show) expanded.add(id);
      else expanded.delete(id);
      updateExpand();
    }
    toggle.onclick = () => open(details.hidden);
    open(expanded.has(id));
    line.append(toggle, ...graph(name, keys, buckets));
    product.append(line, details);
    const headings = {
      omoi: '基本サービス',
      level2: '質問データ',
      catalog: 'カード・教材',
      school: '学校・若者向け',
      entry: 'Omoi Live',
      dashboard: '授業モード',
    };
    for (const key of keys) {
      if (id === 'omoi' && groups === products && headings[key])
        details.append(element('h3', 'category', headings[key]));
      const row = element('div', 'component');
      const label = element('div', 'title');
      const badge = element('span', 'dot ' + current[key], labels[current[key]]);
      badge.dataset.statusCheck = key;
      badge.dataset.state = current[key];
      const meta = element('span', 'meta');
      meta.append(badge);
      if (current[key] !== 'unknown' && Number.isSafeInteger(durations[key]) && durations[key] >= 0)
        meta.append(' · ' + durations[key] + ' ms');
      label.append(element('strong', '', names[key]), meta);
      row.append(label, ...graph(name + ' ' + names[key], [key], buckets));
      details.append(row);
    }
    const domain =
      id === 'website' ? 'viuk-light.org' : id === 'omoi' ? 'omoi.viuk-light.org' : 'omoi-for.viuk-light.org';
    const target = element('a', 'target', domain);
    target.href = 'https://' + domain + '/';
    details.append(target);
    return product;
  }
  function render() {
    const now = Math.max(Date.now(), observations.at(-1)?.[0] || 0);
    const buckets = intervalStats(now);
    const axis = $('.axis').children;
    axis[0].textContent = days === 1 ? '24時間前' : date.format(buckets[0].at);
    axis[1].textContent = days === 1 ? '12時間前' : date.format(buckets[15].at);
    axis[2].textContent = days === 1 ? '現在' : '今日';
    $('#products').replaceChildren(...groups.map((g) => product(g, buckets)));
    updateExpand();
    const history = $('#history');
    history.replaceChildren();
    let measured = false;
    for (const [time, values] of observations.slice().reverse()) {
      if (time < buckets[0].at || time > now) continue;
      const keys = keysFor();
      if (keys.some((k) => values[k] === '+' || values[k] === '-')) measured = true;
      const failed = keys.filter((k) => values[k] === '-');
      if (!failed.length) continue;
      const row = element('div', 'incident');
      row.append(
        element('time', '', format.format(time)),
        element('span', '', failed.map((k) => names[k]).join('、')),
      );
      history.append(row);
    }
    if (!history.children.length)
      history.textContent = measured
        ? 'この期間に計測した項目で異常はありません。'
        : 'この期間の計測記録はありません。';
    document.querySelectorAll('.panel').forEach((p) => (p.hidden = false));
  }
  function unknown(message) {
    current = Object.fromEntries(keysFor().map((k) => [k, 'unknown']));
    overview(message);
    render();
  }
  async function refresh() {
    const refreshButton = $('#refresh');
    refreshButton.hidden = false;
    refreshButton.disabled = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: controller.signal });
      if (!res.ok) throw Error();
      const data = await res.json();
      const at = Date.parse(data?.checkedAt);
      if (
        ![1, 2].includes(data?.schemaVersion) ||
        !Number.isFinite(at) ||
        at > Date.now() + 5 * minute ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|\+00:00)$/.test(data.checkedAt) ||
        !data.checks ||
        typeof data.checks !== 'object' ||
        Array.isArray(data.checks)
      )
        throw Error();
      groups = data.schemaVersion === 2 ? products : legacy;

      $('#status-timestamp').hidden = false;
      $('#status-checked-at').dateTime = data.checkedAt;
      $('#status-checked-at').textContent = format.format(at);
      durations = data.elapsedMs || {};
      current = {};
      const latest = {};
      for (const key of keysFor()) {
        const value = data.checks[key];
        current[key] = typeof value === 'string' && Object.hasOwn(labels, value) ? value : 'unknown';
        if (value === 'operational' || value === 'degraded')
          latest[key] = value === 'operational' ? '+' : '-';
      }
      observations = [];
      if (Array.isArray(data.history))
        for (const row of data.history) {
          if (
            !Array.isArray(row) ||
            !Number.isInteger(row[0]) ||
            row[0] * 1000 >= at ||
            !row[1] ||
            typeof row[1] !== 'object'
          )
            continue;
          observations.push([row[0] * 1000, row[1]]);
        }
      observations.push([at, latest]);
      clearTimeout(expiry);
      const expire = () => unknown('最終確認から90分を超えています。現在の稼働状況は未計測です。');
      if (at + freshness <= Date.now()) {
        expire();
        return;
      }
      expiry = setTimeout(expire, at + freshness - Date.now());
      overview();
      render();
    } catch {
      unknown('最新の確認結果を取得できませんでした。現在の状態は未計測です。');
    } finally {
      clearTimeout(timer);
      refreshButton.disabled = false;
    }
  }
  document.querySelectorAll('.period button').forEach(
    (button) =>
      (button.onclick = () => {
        days = Number(button.dataset.days);
        document
          .querySelectorAll('.period button')
          .forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        render();
      }),
  );
  $('#expand').onclick = () => {
    if (groups.every(([id]) => expanded.has(id))) expanded.clear();
    else groups.forEach(([id]) => expanded.add(id));
    render();
  };
  $('#refresh').onclick = refresh;
  $('#status-description').textContent = '最新の確認結果を取得しています。';
  refresh();
})();
