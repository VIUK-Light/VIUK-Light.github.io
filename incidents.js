(() => {
  const feed = 'https://viuk-light-dashboard.omoi-live.workers.dev/public/incidents';
  const phases = {
    detected: '自動検知・確認待ち',
    investigating: '調査中',
    identified: '原因特定',
    monitoring: '復旧確認中',
    resolved: '解決済み',
  };
  const impacts = {
    unconfirmed: '影響を確認中',
    degraded: '動作の遅延',
    partial: '一部機能の停止',
    major: 'サービス停止',
    maintenance: 'メンテナンス',
  };
  const seriesNames = {
    couples: 'Couples',
    us: 'Us',
    adults: 'Adults',
    selfCare: 'Self-Care',
    teens: 'Teens',
  };
  function affectedProducts(ids) {
    const series = ids.filter((id) => Object.hasOwn(seriesNames, id)).map((id) => seriesNames[id]);
    return [
      ids.includes('omoi') && 'Omoi',
      series.length && 'Omoi for Series（' + series.join('、') + '）',
      ids.includes('website') && '公式サイト',
    ]
      .filter(Boolean)
      .join('、');
  }
  const $ = (id) => document.getElementById(id);
  const format = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tokyo',
    hourCycle: 'h23',
  });
  function node(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function time(at) {
    const el = node('time', format.format(at));
    el.dateTime = new Date(at).toISOString();
    return el;
  }
  function entry(item, past, expanded) {
    const latest = item.updates[0];
    const el = node(past ? 'details' : 'article');
    el.dataset.notice = item.id;
    const heading = node(past ? 'summary' : 'h3');
    if (past) {
      heading.append(time(item.updates.at(-1).at), '　');
      el.open = expanded.has(item.id);
    }
    heading.append(node('strong', item.title));
    const affected = affectedProducts(item.affected);
    el.append(heading, node('p', past ? affected : affected + '　' + impacts[item.impact]));
    const list = node('ol');
    for (const change of item.updates) {
      const row = node('li');
      row.append(node('strong', phases[change.stage]), '　', time(change.at), node('p', change.message));
      list.append(row);
    }
    el.append(list);
    if (!past) el.dataset.impact = item.impact;
    if (latest.stage === 'resolved') heading.append('　解決済み');
    return el;
  }

  let pages = 1,
    previous = '',
    fetching = false,
    queued = false,
    socket,
    reconnect,
    stopped = false;
  const older = $('older');
  function display(active, past, more) {
    const key = JSON.stringify([active, past, more]);
    if (key === previous) return;
    const expanded = new Set(
      Array.from(document.querySelectorAll('#past-list details[open]'), (d) => d.dataset.notice),
    );
    const open = active.map((i) => entry(i, false, expanded));
    const history = past.map((i) => entry(i, true, expanded));
    $('open-list').replaceChildren(...open);
    $('open-incidents').hidden = !open.length;
    $('response-summary').hidden = !open.length;
    $('response-summary').textContent = active.every((item) => item.impact === 'maintenance')
      ? 'メンテナンス中です'
      : '現在問題が発生しています';
    $('past-list').replaceChildren(...history);
    if (!history.length) $('past-list').textContent = '解決済みの障害はありません。';
    older.hidden = !more;
    previous = key;
  }

  async function load() {
    if (stopped || document.hidden) return;
    if (fetching) {
      queued = true;
      return;
    }
    fetching = true;
    older.disabled = true;
    try {
      const active = [],
        past = [];
      let cursor = 0,
        more = false;
      for (let i = 0; i < pages; i++) {
        const res = await fetch(feed + (cursor ? '?before=' + cursor : ''), {
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) throw Error();
        const items = await res.json();
        if (!Array.isArray(items)) throw Error();
        const closed = items.filter((item) => item.updates[0].stage === 'resolved');
        if (!cursor) active.push(...items.filter((item) => item.updates[0].stage !== 'resolved'));
        past.push(...closed);
        more = closed.length === 10;
        if (!more) break;
        cursor = closed.at(-1).updates[0].at;
      }
      display(active, past, more);
      $('notice-error').hidden = true;
      document.dispatchEvent(new CustomEvent('incidents-loaded', { detail: !active.length }));
    } catch {
      $('notice-error').textContent = previous
        ? '対応状況を更新できません。前回取得した内容を表示しています。'
        : '対応状況を取得できません。自動的に再試行します。';
      $('notice-error').hidden = false;
      document.dispatchEvent(new CustomEvent('incidents-loaded', { detail: false }));
      if (!previous) $('past-list').textContent = '履歴を取得できませんでした。';
    } finally {
      fetching = false;
      older.disabled = false;
      if (queued) {
        queued = false;
        void load();
      }
    }
  }

  // Push only invalidates the public feed. Fetch after reconnect to catch missed updates.
  function connect() {
    if (stopped || document.hidden || socket) return;
    try {
      socket = new WebSocket(feed.replace('https:', 'wss:'));
      socket.onopen = load;
      socket.onmessage = ({ data }) => {
        if (data !== 'sample') void load();
        // Publication changes can also resolve or reopen a failure in the history.
        if (data === 'sample' || data === 'changed') document.dispatchEvent(new Event('sample-ready'));
      };
      socket.onclose = () => {
        socket = null;
        if (!stopped && !document.hidden) reconnect = setTimeout(connect, 15000);
      };
    } catch {
      socket = null;
    }
  }
  function disconnect() {
    clearTimeout(reconnect);
    if (socket) {
      socket.onclose = null;
      socket.close();
      socket = null;
    }
  }
  function resume() {
    if (!document.hidden) {
      connect();
      void load();
    }
  }
  window.addEventListener('pagehide', () => {
    stopped = true;
    disconnect();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      stopped = false;
      resume();
    }
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? disconnect() : resume()));
  older.onclick = () => {
    pages++;
    void load();
  };
  $('refresh').addEventListener('click', load);
  setInterval(() => {
    if (socket?.readyState !== WebSocket.OPEN || !$('notice-error').hidden) void load();
  }, 15000);
  setInterval(() => {
    if (socket?.readyState === WebSocket.OPEN) void load();
  }, 120000);
  resume();
})();
