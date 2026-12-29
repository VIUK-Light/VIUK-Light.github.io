(() => {
  const topics = document.querySelector('.topics');
  const buttons = topics.querySelectorAll('button');
  const allCards = [...document.querySelectorAll('.cards article')];
  const controls = document.querySelector('.deck-controls');
  const indicators = controls.querySelectorAll('.progress i');
  const previous = controls.querySelector('.prev');
  const next = controls.querySelector('.next');
  let cards;
  let current = 0;

  function show(index) {
    current = index;
    allCards.forEach(card => {
      card.hidden = card !== cards[index];
      card.querySelector('details').open = false;
    });
    indicators.forEach((dot, i) => {
      dot.hidden = i >= cards.length;
      dot.classList.toggle('current', i === index);
    });
    previous.disabled = index === 0;
    next.querySelector('.next-label').textContent = index === cards.length - 1
      ? '最初の問いに戻る'
      : cards[index].dataset.next || '次の問いを見る';
  }

  function selectTopic(button) {
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    cards = allCards.filter(card => card.dataset.topic === button.dataset.topic);
    show(0);
  }

  buttons.forEach(button => button.addEventListener('click', () => selectTopic(button)));
  previous.addEventListener('click', () => {
    show(current - 1);
    if (previous.disabled) next.focus({ preventScroll: true });
  });
  next.addEventListener('click', () => show((current + 1) % cards.length));
  selectTopic(buttons[0]);
  topics.hidden = false;
  controls.hidden = false;

  const films = document.querySelectorAll('.movie video');
  // Restore the native player before requesting playback, even if the browser refuses it.
  function showControls(film) {
    if (film.controls) return;
    film.controls = true;
    film.parentElement.querySelector('.film-play')?.remove();
  }
  function startFilm(film) {
    showControls(film);
    film.play().catch(() => {});
    // Let the watch link's default fragment navigation finish before moving focus.
    requestAnimationFrame(() => film.focus({ preventScroll: true }));
  }
  films.forEach(film => {
    film.addEventListener('play', () => {
      showControls(film);
      for (const other of films) {
        if (other !== film && !other.paused) other.pause();
      }
    });
    if (!film.poster || !film.paused || film.error) return;
    const stage = document.createElement('div');
    stage.className = 'film-stage';
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'film-play';
    play.setAttribute('aria-label', film.getAttribute('aria-label').split('（')[0] + 'を再生');
    play.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 14 35 24 18 34Z"/></svg>';
    play.addEventListener('click', () => startFilm(film));
    film.addEventListener('error', () => showControls(film), { once: true });
    film.before(stage);
    stage.append(film, play);
    film.controls = false;
  });
  const video = document.querySelector('#intro-video video');
  const chapters = document.querySelector('.film-chapters');
  if (chapters && video.canPlayType('video/mp4; codecs="avc1.640029, mp4a.40.2"')) {
    let requestedTime = 0;
    let fetching = false;
    // A server without byte ranges can report only 0:00 as seekable.
    // Load the finite clip once in that case, leaving normal streaming alone.
    async function playChapter() {
      const ranges = video.seekable;
      if (requestedTime && video.readyState && /^https?:/.test(video.currentSrc) &&
          (!ranges.length || ranges.end(ranges.length - 1) < requestedTime)) {
        video.pause();
        if (fetching) return;
        fetching = true;
        try {
          // Avoid waiting on the paused player's partial cache entry.
          const response = await fetch(video.currentSrc, { cache: 'no-store' });
          if (!response.ok) throw new Error(response.statusText);
          const file = await response.blob();
          if (!requestedTime || [...films].some(other => other !== video && !other.paused)) return;
          video.src = URL.createObjectURL(file);
        } catch {
          video.focus();
          return;
        } finally {
          fetching = false;
        }
      }
      video.currentTime = requestedTime;
      video.play().catch(() => {});
    }
    for (const button of chapters.querySelectorAll('button')) {
      button.addEventListener('click', () => {
        requestedTime = Number(button.dataset.start);
        showControls(video);
        video.scrollIntoView({ block: 'nearest' });
        for (const other of films) {
          if (other !== video && !other.paused) other.pause();
        }
        if (!video.readyState) video.addEventListener('loadedmetadata', playChapter, { once: true });
        playChapter();
      });
    }
    chapters.hidden = false;
  }
  document.querySelector('.watch').addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    startFilm(video);
  });
})();

// Without native dialogs the screenshot links still open the original PNG.
(() => {
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'omoi-zoom';
  dialog.setAttribute('aria-label', '画面を拡大');
  dialog.setAttribute('aria-describedby', 'omoi-zoom-caption');
  dialog.innerHTML = `
    <div class="omoi-zoom-panel">
      <form method="dialog">
        <a>画像だけを開く</a>
        <button type="submit" autofocus>閉じる</button>
      </form>
      <figure>
        <div class="zoom-screen"></div>
        <figcaption id="omoi-zoom-caption"></figcaption>
      </figure>
    </div>`;
  const image = document.createElement('img');
  image.alt = '';
  const screen = dialog.querySelector('.zoom-screen');
  const caption = dialog.querySelector('figcaption');
  const original = dialog.querySelector('a');
  let opener;
  document.body.append(dialog);

  for (const link of document.querySelectorAll('main a[href$=".png"], main a[href^="data:image/png;"]')) {
    const thumbnail = link.querySelector('img');
    if (!thumbnail || link.hasAttribute('download')) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey) return;

      opener = link;
      const focus = link.dataset.zoom;
      original.href = focus ? thumbnail.src : link.href;
      if (!image.isConnected) screen.append(image);
      dialog.classList.toggle('zoom-question', Boolean(focus));
      if (focus) screen.tabIndex = 0;
      else screen.removeAttribute('tabindex');
      image.onload = () => {
        const overflow = screen.scrollHeight - screen.clientHeight;
        screen.scrollTop = focus === 'bottom' ? overflow : overflow / 2;
      };
      image.src = original.href;
      // The visible caption also serves as the dialog's accessible description.
      caption.textContent = thumbnail.alt || link.getAttribute('aria-label') || 'Omoiの画面';
      dialog.showModal();
      dialog.scrollTop = 0;
      event.preventDefault();
    });
  }

  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  // The contents list is several screens away on this long page, so its links
  // stay within reach once it has scrolled out of view.
  const contents = document.querySelector('.chapters');
  if (contents) {
    const bar = document.createElement('nav');
    bar.className = 'chapter-bar';
    bar.setAttribute('aria-label', '章を移動');
    bar.hidden = true;
    const list = document.createElement('div');
    const links = [...contents.querySelectorAll('a')].map(link => {
      const copy = link.cloneNode(true);
      list.append(copy);
      return copy;
    });
    bar.append(list);
    contents.after(bar);
    const sections = links.map(link => document.querySelector(link.hash));
    const resources = document.querySelector('#resources');
    let active;
    const update = () => {
      bar.hidden = contents.getBoundingClientRect().bottom > 0;
      if (bar.hidden) return;
      const line = window.innerHeight * .35;
      const reached = section => section.getBoundingClientRect().top <= line;
      const index = reached(resources) ? -1 : sections.findLastIndex(reached);
      if (index === active) return;
      active = index;
      links.forEach((link, i) => {
        if (i === index) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      if (index < 0) return;
      const link = links[index];
      list.scrollLeft = link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2;
    };
    let queued = false;
    window.addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; update(); });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();
