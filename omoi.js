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
