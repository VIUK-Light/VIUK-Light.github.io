(() => {
  const page = document.querySelector('.for-intro');
  if (!page) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Set();

  function animate(element, frames, duration, delay = 0) {
    if (reduced.matches || !element.animate) return;
    const motion = element.animate(frames, {
      duration, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.78,.22,1)',
    });
    running.add(motion);
    const remove = () => running.delete(motion);
    motion.onfinish = remove;
    motion.oncancel = remove;
    return motion;
  }
  reduced.addEventListener('change', () => {
    if (reduced.matches) running.forEach(motion => motion.cancel());
  });

  // Old links to the two decks and the comparison now lead into the current page.
  const bookmarks = {
    'for-series-family': 'for-series-us',
    'for-series-friends': 'for-series-us',
    'series-family': 'for-series-us',
    'series-friends': 'for-series-us',
    'series-family-title': 'for-series-us',
    'series-friends-title': 'for-series-us',
    changes: 'series',
    'changes-title': 'series',
  };
  function followSection() {
    const id = location.hash.slice(1);
    const alias = Object.hasOwn(bookmarks, id) && bookmarks[id];
    const target = document.getElementById(alias || id);
    if (!target) return;
    if (alias) history.replaceState(history.state, '', '#' + alias);
    const details = target.closest('details');
    if (details) details.open = true;
    if (details || alias) target.scrollIntoView({ behavior: 'instant' });
  }
  window.addEventListener('hashchange', followSection);

  function installSample(sample) {
    const cards = sample.querySelectorAll('#sample-question [data-series]');
    const flip = sample.querySelector('.sample-flip');
    const next = sample.querySelector('.sample-next');
    let current = 0;

    // The live region updates immediately. Only the departing face is decorative.
    function turn(deal) {
      const old = cards[current];
      const back = !deal && old.querySelector('[data-back]').hidden;
      const deck = old.closest('.sample-card');
      deck.querySelector('[inert]')?.remove();
      const leaving = !reduced.matches && old.animate ? old.cloneNode(true) : null;
      if (deal) {
        old.hidden = true;
        current = (current + 1) % cards.length;
      }
      const card = cards[current];
      card.querySelector('[data-front]').hidden = back;
      card.querySelector('[data-back]').hidden = !back;
      card.hidden = false;
      flip.textContent = back ? '表に戻る' : '裏を見る';
      if (!leaving) return;
      leaving.inert = true;
      leaving.setAttribute('aria-hidden', 'true');
      deck.append(leaving);
      const direction = back ? 1 : -1;
      const out = deal
        ? [{ transform: 'none' }, { transform: 'translate(-27%, -7%) rotate(-13deg)', opacity: 0 }]
        : [{ transform: 'perspective(900px) rotateY(0)' },
           { transform: 'perspective(900px) rotateY(' + (direction * -90) + 'deg)' }];
      const arrival = deal
        ? [{ transform: 'translateY(10px) rotate(4deg) scale(.94)' }, { transform: 'none' }]
        : [{ transform: 'perspective(900px) rotateY(' + (direction * 90) + 'deg)' },
           { transform: 'perspective(900px) rotateY(0)' }];
      const departure = animate(leaving, out, deal ? 300 : 150);
      const removeFace = () => leaving.remove();
      departure.finished.then(removeFace, removeFace);
      animate(card, arrival, deal ? 420 : 260, deal ? 0 : 150);
      animate(flip, [{ opacity: 0 }, { opacity: 1 }], 180, 160);
    }
    flip.addEventListener('click', () => turn(false));
    next.addEventListener('click', () => turn(true));
    flip.hidden = next.hidden = false;
  }
  const sample = page.querySelector('.sample');
  if (sample) installSample(sample);

  page.querySelectorAll('.try-it').forEach(round => {
    const choices = round.querySelector('.try-choices');
    const result = round.querySelector('.try-result');
    const buttons = choices.querySelectorAll('button');
    result.textContent = '';
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        const score = document.createElement('strong');
        score.textContent = button.dataset.outcome ?? button.dataset.score + '点';
        result.replaceChildren(score, button.dataset.reply);
        if (result.getBoundingClientRect().bottom > window.innerHeight) {
          result.scrollIntoView({ block: 'nearest' });
        }
        animate(score, [
          { opacity: 0, transform: 'translateY(10px) scale(.8)' },
          { transform: 'translateY(-3px) scale(1.08)', offset: .65 },
          { opacity: 1, transform: 'none' },
        ], 420);
      });
    });
    choices.hidden = false;
  });
  const clock = page.querySelector('.clock-trial');
  if (clock) {
    const button = clock.querySelector('button');
    const result = clock.querySelector('[role="status"]');
    let deadline;
    let timer;
    function finish(message) {
      clearTimeout(timer);
      deadline = null;
      button.textContent = 'もう一度試す';
      result.textContent = message;
    }
    function timeUp() {
      finish('時間切れ。30秒を過ぎたので0点です。');
    }
    function stop() {
      // Us measures the time left in tenths, rounding up. A late press never scores.
      const left = Math.ceil((deadline - performance.now()) / 100);
      if (left <= 0) return timeUp();
      const points = left <= 20 ? 3 : left <= 50 ? 2 : left <= 100 ? 1 : 0;
      finish('残り' + (left / 10).toFixed(1) + '秒で押しました。' + points + '点です。');
    }
    button.addEventListener('click', () => {
      if (deadline) return stop();
      deadline = performance.now() + 30000;
      button.textContent = '今だ！';
      result.textContent = '計測中。30秒になる直前に押してください。';
      timer = setTimeout(timeUp, 30000);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && deadline) finish('画面を離れたので計測を中止しました。');
    });
    clock.hidden = false;
  }
  followSection();

  // The sticky index follows both scrolling and jumps, without changing history.
  const menus = ['.chapter-nav a[href^="#for-series-"]', '.walk-index a'].map(selector =>
    Array.from(page.querySelectorAll(selector), link => ({
      link, section: document.getElementById(link.hash.slice(1)),
    }))
  );
  let queued = false;
  function markPosition() {
    queued = false;
    const line = window.innerHeight * .42;
    for (const menu of menus) {
      for (const { link, section } of menu) {
        const bounds = section.getBoundingClientRect();
        const current = bounds.top <= line && bounds.bottom > line;
        if (current === link.hasAttribute('aria-current')) continue;
        if (current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  }
  function queuePosition() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(markPosition);
  }
  if (menus.some(menu => menu.length)) {
    window.addEventListener('scroll', queuePosition, { passive: true });
    window.addEventListener('resize', queuePosition);
    page.addEventListener('toggle', queuePosition, true);
    markPosition();
  }

  // Screens enter once. No content depends on the observer to become visible.
  if ('IntersectionObserver' in window) {
    const appear = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        appear.unobserve(target);
        if (target.matches(':focus-within')) continue;
        const second = target.matches('.pair figure + figure');
        const start = target.matches('h3') ? 'translateY(26px)' :
          'translateY(34px) rotate(' + (second ? 3 : -3) + 'deg) scale(.96)';
        animate(target, [{ transform: start, opacity: .25 }, { transform: 'none', opacity: 1 }],
          650, second ? 110 : 0);
      }
    }, { threshold: .08 });
    page.querySelectorAll('.chapter-cover :is(h1,h3), .for-screens figure').forEach(el => appear.observe(el));
  }

  // Browsers without modal dialog support can still open each linked PNG.
  const viewer = page.querySelector('.for-viewer');
  if (!viewer?.showModal) return;
  const preview = viewer.querySelector('img');
  const caption = viewer.querySelector('p');
  page.querySelectorAll('.for-screens a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      preview.src = link.href;
      preview.alt = link.querySelector('img').alt;
      caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
      viewer.showModal();
      preview.parentElement.scrollTop = 0;
      animate(preview, [{ transform: 'scale(.93)', opacity: .5 }, { transform: 'scale(1)', opacity: 1 }], 240);
    });
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
})();
