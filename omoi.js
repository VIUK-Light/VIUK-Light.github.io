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
  films.forEach(film => {
    film.addEventListener('play', () => {
      for (const other of films) {
        if (other !== film && !other.paused) other.pause();
      }
    });
  });
  const video = document.querySelector('#intro-video video');
  document.querySelector('.watch').addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    // The anchor still leads to the native controls when playback is unavailable.
    video.focus({ preventScroll: true });
    video.play().catch(() => {});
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
        <figcaption id="omoi-zoom-caption"></figcaption>
      </figure>
    </div>`;
  const image = document.createElement('img');
  image.alt = '';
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
      original.href = link.href;
      if (!image.isConnected) caption.before(image);
      image.src = link.href;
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
})();
