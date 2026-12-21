(() => {
  const url = 'https://raw.githubusercontent.com/VIUK-Light/VIUK-Light.github.io/status-data/status-data.json';
  const freshnessMs = 90 * 60 * 1000;
  const clockToleranceMs = 5 * 60 * 1000;
  const labels = { operational: '正常', degraded: '応答を確認できず', unknown: '未計測' };
  const summary = document.getElementById('status-summary');
  const description = document.getElementById('status-description');
  const timestamp = document.getElementById('status-timestamp');
  const when = document.getElementById('status-checked-at');
  const badges = [...document.querySelectorAll('[data-status-check]')];
  const formatter = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Tokyo',
  });
  const setBadge = (element, state, label = labels[state]) => {
    element.dataset.state = state;
    element.textContent = label;
  };

  description.textContent = '最新の確認結果を取得しています。';
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  async function readStatus() {
    try {
      const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('status snapshot unavailable');
      const snapshot = await response.json();
      if (snapshot?.schemaVersion !== 1 || typeof snapshot.checkedAt !== 'string' ||
          !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|\+00:00)$/.test(snapshot.checkedAt) ||
          !snapshot.checks || typeof snapshot.checks !== 'object' || Array.isArray(snapshot.checks)) {
        throw new Error('invalid status snapshot');
      }
      const checkedAt = Date.parse(snapshot.checkedAt);
      const age = Date.now() - checkedAt;
      if (!Number.isFinite(checkedAt) || age < -clockToleranceMs) throw new Error('invalid observation time');
      when.dateTime = new Date(checkedAt).toISOString();
      when.textContent = formatter.format(checkedAt);
      timestamp.hidden = false;
      const expire = () => {
        setBadge(summary, 'unknown');
        badges.forEach((badge) => setBadge(badge, 'unknown'));
        description.textContent = '最終確認から90分を超えています。現在の稼働状況は未計測です。';
      };
      if (age >= freshnessMs) {
        expire();
        return;
      }
      // An open tab must not keep displaying a stale green result. No extra requests.
      const expiryDelay = freshnessMs - age;
      setTimeout(expire, expiryDelay);

      const states = badges.map((badge) => {
        const value = snapshot.checks[badge.dataset.statusCheck];
        const state = value === 'operational' || value === 'degraded' ? value : 'unknown';
        setBadge(badge, state);
        return state;
      });
      if (states.includes('degraded')) {
        setBadge(summary, 'degraded', '一部の応答を確認できず');
        description.textContent = '前回の計測で、応答を確認できなかった項目があります。';
      } else if (states.length > 0 && states.every((state) => state === 'operational')) {
        setBadge(summary, 'operational', '確認項目はすべて正常');
        description.textContent = '前回の計測では、下記の項目から正常な応答を確認しました。';
      } else {
        setBadge(summary, 'unknown', states.includes('operational') ? '一部未計測' : '未計測');
        description.textContent = '確認結果のない項目があります。';
      }
    } catch {
      description.textContent = '最新の確認結果を取得できませんでした。各項目の稼働状況は未計測です。';
    } finally {
      clearTimeout(timeoutId);
    }
  }
  void readStatus();
})();
