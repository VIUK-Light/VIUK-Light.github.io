(() => {
  const cards = [...document.querySelectorAll('.cards article')];
  const controls = document.querySelector('.deck-controls');
  const indicators = controls.querySelectorAll('.progress i');
  const previous = controls.querySelector('.prev');
  const next = controls.querySelector('.next');
  let current = 0;

  function show(index) {
    current = index;
    cards.forEach((card, i) => {
      card.hidden = i !== index;
      indicators[i].classList.toggle('current', i === index);
      card.querySelector('details').open = false;
    });
    previous.disabled = index === 0;
    next.querySelector('.next-label').textContent = index === cards.length - 1 ? '最初の問いに戻る' : '次の問いを見る';
  }

  previous.addEventListener('click', () => {
    show(current - 1);
    if (previous.disabled) next.focus({ preventScroll: true });
  });
  next.addEventListener('click', () => show((current + 1) % cards.length));
  show(0);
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
