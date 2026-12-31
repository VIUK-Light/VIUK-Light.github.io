(() => {
  const url = 'https://viuk-light-dashboard.omoi-live.workers.dev/public/status';
  const minute = 60000;
  const day = 1440 * minute;
  const jst = 540 * minute;
  const interval = 5 * minute;
  const historyDays = 90;
  const midnight = (time) => Math.floor((time + jst) / day) * day - jst;
  const dateValue = (time) => new Date(time + jst).toISOString().slice(0, 10);
  const freshness = 2 * interval;
  const $ = (selector) => document.querySelector(selector);
  const labels = { operational: '正常', degraded: '応答を確認できず', unknown: '未計測' };
  // The same categories as the team dashboard. Snapshots without one keep the general label.
  const faultLabels = {
    down: '停止・接続エラー',
    slow: '応答遅延',
    mismatch: '通信仕様の不一致',
    other: '内容・動作の異常',
  };
  const historyLabels = { ...labels, resolved: '解決済み' };
  const names = {
    website: '公式サイト表示',
    omoi: 'サイト表示',
    omoiLive: '内部システム（Live API）',
    omoiData: '質問データ',
    level2: '質問データ · 低',
    level3: '質問データ · 中',
    level4: '質問データ · 高',
    pickup: '今月のピックアップ',
    catalog: '質問データベース画面',
    custom: '問いの選択画面',
    cards: '質問カード画面',
    worksheet: 'ワークシート画面',
    printCards: 'カード印刷画面',
    school: '学校・若者向けの問い選択画面',
    teacher: '授業モード · 教師用準備画面',
    preview: '授業モード · セット確認画面',
    kids: 'Omoi Kids · トップページ',
    kidsCards: 'Omoi Kids · カードデータ',
    schoolHome: 'Omoi School · トップページ',
    kidsSchool: 'Omoi Kids for school · 授業画面',
    lessonLibrary: '授業準備 · テンプレート画面',
    lessonTemplates: '授業準備 · テンプレートデータ',
    lessonCards: '授業準備 · 問いの編集機能',
    lessonEditor: '授業準備 · セット編集画面の配信',
    lessonDecks: '授業準備 · 端末への保存機能',
    sharedLessons: '授業準備 · 共有リンク・QRコードの発行機能',
    lessonStorage: '授業準備 · 共有先ストレージの接続',
    kidsPreparation: '授業準備 · Kids の授業準備機能',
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
    couples: 'Couples · 質問データ',
    us: 'Us · 質問データ',
    usEveryone: 'Us · みんな向け質問データ',
    adults: 'Adults · 質問データ',
    selfCare: 'Self-Care · 質問データ',
    teens: 'Teens · トップページ・物語データ',
  };
  const seriesCommon = ['omoiFor', 'omoiForData', 'omoiForLive'];
  const official = ['website', '公式サイト', ['website']];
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
    ['series', 'Omoi for Series', [...seriesCommon, 'couples', 'us', 'usEveryone', 'adults', 'selfCare']],
    official,
  ];
  // Earlier snapshots only included an aggregate for the series and Omoi questions.
  const legacy = [
    ['omoi', 'Omoi', ['omoi', 'omoiLive', 'omoiData']],
    ['series', 'Omoi for Series', seriesCommon],
    official,
  ];
  // Columns are reserved before launch. Only actual samples activate new checks.
  const additions = {
    omoi: [
      'kids', 'kidsCards', 'schoolHome', 'kidsSchool',
      'lessonLibrary', 'lessonTemplates', 'lessonCards', 'lessonEditor',
      'lessonDecks', 'sharedLessons', 'lessonStorage', 'kidsPreparation',
    ],
    series: ['teens'],
  };
  const firstSample = new Map();
  let groups = products;
  function activeProducts(data, at) {
    firstSample.clear();
    if (data.schemaVersion === 1) return legacy;
    return products.map(([id, name, keys]) => {
      const active = [...keys];
      for (const key of additions[id] || []) {
        let first = Object.hasOwn(data.checks, key) ? at : Infinity;
        for (const [time, values] of observations) {
          const code = verdict(values, key);
          if (code === '+' || code === '-') first = Math.min(first, time);
        }
        if (!Number.isFinite(first)) continue;
        firstSample.set(key, first);
        active.push(key);
      }
      return [id, name, active];
    });
  }
  let days = 1;
  let picked = null;
  let observations = [];
  let resolved = {};
  let columns = {};
  // Keep long histories packed. Older snapshots supplied objects keyed by check.
  const verdict = (values, key) => typeof values === 'string' ? values[columns[key]] : values[key];
  let current = {};
  let durations = {};
  let faults = {};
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
  const lastChecked = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'long',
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
  function state(keys, readings = current) {
    if (keys.some((k) => readings[k] === 'degraded')) return 'degraded';
    if (keys.some((k) => readings[k] === 'resolved')) return 'resolved';
    return keys.every((k) => readings[k] === 'operational') ? 'operational' : 'unknown';
  }
  function dayResult(key, buckets) {
    const windows = Array.isArray(resolved[key])
      ? resolved[key].filter((w) => Array.isArray(w) && Number.isFinite(w[0]) && Number.isFinite(w[1]))
      : [];
    let result = 'unknown';
    for (const { samples } of buckets) {
      for (const [time, values] of samples) {
        const code = verdict(values, key);
        if (code === '+' && result === 'unknown') result = 'operational';
        if (code !== '-') continue;
        // Every failure must belong to a published resolution, including any later recurrence.
        if (!windows.some(([start, end]) => start <= time && time < end)) return 'degraded';
        result = 'resolved';
      }
    }
    return result;
  }
  const faultLabel = (key) =>
    current[key] === 'degraded' && Object.hasOwn(faultLabels, faults[key]) ? faultLabels[faults[key]] : null;
  const keysFor = () => [...new Set(groups.flatMap((g) => g[2]))];
  function failedChecks(isFailed, reason = () => null) {
    return groups
      .flatMap(([id, name, keys]) => {
        const failed = keys.filter(isFailed).map((key) => {
          const why = reason(key);
          return names[key] + (why ? '：' + why : '');
        });
        if (!failed.length || id === 'website') return failed;
        return name + '（' + failed.join('、') + '）';
      })
      .join('、');
  }
  let clear = false;
  document.addEventListener('incidents-loaded', (event) => {
    clear = event.detail;
    if ($('.status-summary').dataset.state === 'operational') overview();
  });
  function overview(message) {
    const keys = keysFor();
    const overall = state(keys);
    const count = (value) => keys.filter((k) => current[k] === value).length;
    $('.status-summary').dataset.state = overall;
    $('#status-summary').textContent =
      overall === 'operational'
        ? clear
          ? '完全に稼働中です'
          : '自動計測では異常はありません'
        : overall === 'degraded'
          ? '現在問題が発生しています'
          : count('operational')
            ? '一部未計測'
            : '未計測';
    $('#status-description').textContent =
      message ||
      (overall === 'operational'
        ? clear
          ? '現在、確認されている障害はありません。'
          : ''
        : overall === 'degraded'
          ? failedChecks((k) => current[k] === 'degraded', faultLabel)
          : '正常 ' + count('operational') + '件　未計測 ' + count('unknown') + '件');
  }
  function intervalStats(start, now) {
    const count = days === 1 ? day / interval : historyDays;
    const width = days === 1 ? interval : day;
    const buckets = Array.from({ length: count }, (_, i) => ({ at: start + i * width, samples: [] }));
    for (const sample of observations) {
      const [time] = sample;
      if (time < start || time >= start + days * day || time > now) continue;
      buckets[Math.floor((time - start) / width)].samples.push(sample);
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
        for (const [, values] of samples) {
          const code = verdict(values, k);
          if (code === '+') {
            pass++;
            totals[i][0]++;
            seen = true;
          }
          if (code === '-') {
            fail++;
            totals[i][1]++;
            seen = true;
          }
        }
        // A product was complete before a new check started. Its own empty bars stay gray.
        if (!seen && (keys.length === 1 || !firstSample.has(k) || at >= firstSample.get(k))) missing = true;
      });
      const color = fail ? (pass ? 'partial' : 'degraded') : missing ? 'unknown' : 'operational';
      return { at, pass, fail, color };
    });
    const rate = totals.reduce((sum, [ok, bad]) => sum + ok / (ok + bad), 0) / keys.length;
    return { bars, rate: Number.isFinite(rate) ? (100 * rate).toFixed(2) + '%' : '—' };
  }
  function graph(name, keys, buckets, rateLabel) {
    const { bars, rate } = series(keys, buckets);
    const chart = element('div', 'chart');
    if (days === 1) chart.classList.add('five-minute');
    const hint = element('span', 'hint');
    hint.hidden = true;
    chart.tabIndex = 0;
    chart.setAttribute('role', 'slider');
    chart.setAttribute('aria-label', name + 'の計測履歴');
    chart.setAttribute('aria-valuemin', 1);
    chart.setAttribute('aria-valuemax', bars.length);
    const now = Date.now();
    let index = bars.findLastIndex(({ at }) => at <= now);
    if (index < 0) index = 0;
    for (const { at, color } of bars) chart.append(element('i', color + (at > now ? ' future' : '')));
    chart.append(hint);
    function select(i, visible = true) {
      chart.children[index].classList.remove('picked');
      index = Math.max(0, Math.min(i, bars.length - 1));
      const { at, pass, fail, color } = bars[index];
      const time =
        days === 1
          ? format.format(at) +
            ' 〜 ' +
            (index === bars.length - 1 ? '24:00' : format.format(at + interval).split(' ').pop())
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
    chart.onclick = (e) => {
      point(e);
      if (days > 1) chooseDay(bars[index].at);
    };
    chart.onfocus = () => select(index);
    chart.onblur = () => select(index, false);
    chart.onpointerleave = (e) => {
      if (e.pointerType === 'mouse') select(index, false);
    };
    chart.onkeydown = (e) => {
      if (days > 1 && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        chooseDay(bars[index].at);
        $('#status-date').focus();
        return;
      }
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
    const metric = element('span', 'metric');
    metric.append(element('span', 'metric-label', rateLabel), element('span', 'rate', rate));
    return [chart, metric];
  }
  function updateExpand() {
    $('#expand').textContent = groups.every(([id]) => expanded.has(id)) ? 'すべて閉じる' : 'すべて開く';
  }
  function product([id, name, allKeys], buckets, readings) {
    const keys = readings === current ? allKeys : allKeys.filter(
      (key) => !firstSample.has(key) || firstSample.get(key) < buckets[0].at + day,
    );
    const product = element('div', 'product');
    const line = element('div', 'product-row');
    const toggle = element('button', 'product-name');
    const status = state(keys, readings);
    toggle.append(element('strong', '', name), element('span', 'check-count', keys.length + '項目'));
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
    line.append(
      toggle,
      element('span', 'state ' + status, status === 'degraded' ? '異常' : historyLabels[status]),
      ...graph(name, keys, buckets, '稼働率'),
    );
    product.append(line, details);
    const headings = {
      omoi: '基本サービス',
      level2: '質問データ',
      catalog: 'カード・教材',
      school: '学校・若者向け',
      entry: 'Omoi Live',
      dashboard: '授業モード',
      omoiFor: '共通機能',
      couples: 'Couples',
      us: 'Us',
      adults: 'Adults',
      selfCare: 'Self-Care',
      kids: 'Omoi Kids',
      schoolHome: 'Omoi School',
      kidsSchool: 'Omoi Kids for school',
      lessonLibrary: '授業準備',
      teens: 'Teens',
    };
    for (const key of keys) {
      if (groups !== legacy && headings[key])
        details.append(element('h3', 'category', headings[key]));
      const row = element('div', 'component');
      // Keep the full name in the incident log, where the section heading is absent.
      const shortName = names[key].split(' · ').at(-1);
      const label = element('div', 'title', shortName);
      const badge = element('span', 'state ' + readings[key],
        readings !== current && readings[key] === 'degraded' ? '異常あり'
          : (readings === current && faultLabel(key)) || historyLabels[readings[key]]);
      badge.dataset.statusCheck = key;
      badge.dataset.state = readings[key];
      const meta = element('span', 'meta');
      meta.append(badge);
      if (readings === current && current[key] !== 'unknown' && Number.isSafeInteger(durations[key]) && durations[key] >= 0)
        meta.append(element('span', 'duration', durations[key] + ' ms'));
      row.append(label, meta, ...graph(name + ' ' + names[key], [key], buckets, '成功率'));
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
    const today = midnight(now);
    const earliest = today - (historyDays - 1) * day;
    if (picked !== null && picked < earliest) picked = earliest;
    const selected = picked ?? today;
    const start = days === 1 ? selected : earliest;
    const buckets = intervalStats(start, now);
    const picker = $('#status-date');
    picker.min = dateValue(earliest);
    picker.max = dateValue(today);
    picker.value = dateValue(selected);
    $('.day-picker').hidden = days !== 1;
    $('#previous-day').disabled = selected <= earliest;
    $('#next-day').disabled = $('#today').disabled = selected >= today;
    document.querySelectorAll('.period button').forEach((b) =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.days) === days)));
    const note = $('#date-note');
    note.textContent = days !== 1
      ? '日付の棒を選ぶと、その日の記録を表示します。'
      : buckets.some((b) => b.samples.length) ? '' : 'この日の計測記録はありません。';
    note.hidden = !note.textContent;
    const axis = $('.axis').children;
    axis[0].textContent = days === 1 ? '0:00' : date.format(earliest);
    axis[1].textContent = days === 1 ? '12:00' : date.format(buckets[Math.floor(historyDays / 2)].at);
    axis[2].textContent = days === 1 ? '24:00' : '今日';
    let readings = current;
    if (days === 1 && selected < today) {
      readings = Object.fromEntries(keysFor().map((key) => [key, dayResult(key, buckets)]));
    }
    $('.state-label').textContent = readings === current ? '現在の状態' : (today - selected) / day + '日前の結果';
    $('#products').replaceChildren(...groups.map((g) => product(g, buckets, readings)));
    updateExpand();
    const history = $('#history');
    history.replaceChildren();
    for (const [time, values] of observations.slice().reverse()) {
      if (time < start || time >= start + days * day || time > now) continue;
      if (typeof values === 'string' && !values.includes('-')) continue;
      const failed = failedChecks((k) => verdict(values, k) === '-');
      if (!failed) continue;
      const row = element('div', 'incident');
      row.append(element('time', '', format.format(time)), element('span', '', failed));
      history.append(row);
    }
    $('#products').closest('.panel').hidden = false;
    history.closest('.panel').hidden = !history.children.length;
  }
  function unknown(message) {
    current = Object.fromEntries(keysFor().map((k) => [k, 'unknown']));
    overview(message);
    render();
  }
  let loading = false,
    queued = false;
  async function refresh() {
    if (loading) {
      queued = true;
      return;
    }
    loading = true;
    const refreshButton = $('#refresh');
    refreshButton.hidden = false;
    refreshButton.disabled = true;
    refreshButton.textContent = '読込中…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        signal: controller.signal,
      });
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

      $('#status-timestamp').hidden = false;
      $('#status-checked-at').dateTime = data.checkedAt;
      $('#status-checked-at').textContent = lastChecked.format(at);
      durations = data.elapsedMs || {};
      faults = data.faults || {};
      observations = [];
      resolved = data.resolved ?? {};
      columns = Array.isArray(data.columns) ? Object.fromEntries(data.columns.map((key, i) => [key, i])) : {};
      if (Array.isArray(data.history))
        for (const row of data.history) {
          if (!Array.isArray(row) || !Number.isInteger(row[0]) || row[0] * 1000 >= at || !row[1]) continue;
          const values = row[1];
          if (typeof values === 'object' || (typeof values === 'string' && Array.isArray(data.columns)))
            observations.push([row[0] * 1000, values]);
        }
      groups = activeProducts(data, at);
      current = {};
      const latest = {};
      for (const key of keysFor()) {
        const value = data.checks[key];
        current[key] = typeof value === 'string' && Object.hasOwn(labels, value) ? value : 'unknown';
        if (value === 'operational' || value === 'degraded')
          latest[key] = value === 'operational' ? '+' : '-';
      }
      observations.push([at, latest]);
      clearTimeout(expiry);
      const expire = () => unknown('最新の稼働状況を確認できません。');
      if (at + freshness <= Date.now()) {
        expire();
        return;
      }
      expiry = setTimeout(expire, at + freshness - Date.now());
      overview();
      render();
    } catch {
      unknown('最新の結果を取得できませんでした。');
    } finally {
      clearTimeout(timer);
      refreshButton.disabled = false;
      refreshButton.textContent = '再読み込み';
      loading = false;
      if (queued) {
        queued = false;
        void refresh();
      }
    }
  }
  function chooseDay(time) {
    const today = midnight(Date.now());
    if (Number.isFinite(time) && time >= today - (historyDays - 1) * day && time <= today) {
      picked = time === today ? null : time;
      days = 1;
    }
    render();
  }
  $('#previous-day').onclick = () => chooseDay((picked ?? midnight(Date.now())) - day);
  $('#next-day').onclick = () => chooseDay((picked ?? midnight(Date.now())) + day);
  $('#today').onclick = () => chooseDay(midnight(Date.now()));
  $('#status-date').onchange = (e) => chooseDay(Date.parse(e.target.value + 'T00:00:00+09:00'));
  document.querySelectorAll('.period button').forEach((button) => {
    button.onclick = () => {
      days = Number(button.dataset.days);
      render();
    };
  });
  function atMidnight() {
    const now = Date.now();
    setTimeout(() => {
      render();
      atMidnight();
    }, midnight(now) + day - now);
  }
  atMidnight();
  $('#expand').onclick = () => {
    if (groups.every(([id]) => expanded.has(id))) expanded.clear();
    else groups.forEach(([id]) => expanded.add(id));
    render();
  };
  // A scheduled sample invalidates the graph. Poll as a fallback for missed notifications.
  const refreshVisible = () => {
    if (!document.hidden) void refresh();
  };
  document.addEventListener('sample-ready', refreshVisible);
  document.addEventListener('visibilitychange', refreshVisible);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refreshVisible();
  });
  setInterval(refreshVisible, interval);
  $('#refresh').onclick = refresh;
  $('#status-description').textContent = '最新の確認結果を取得しています。';
  refresh();
})();
