(() => {
  const page = document.querySelector('.for-intro');
  if (!page) return;

  // Use the same bookmark for the two decks now grouped under Us.
  function followSection() {
    if (['#for-series-family', '#for-series-friends'].includes(location.hash)) {
      history.replaceState(history.state, '', '#for-series-us');
      document.getElementById('for-series-us').scrollIntoView({ behavior: 'instant' });
      return;
    }
    const target = document.getElementById(location.hash.slice(1));
    const details = target?.closest('details');
    if (details) {
      details.open = true;
      target.scrollIntoView({ behavior: 'instant' });
    }
  }
  window.addEventListener('hashchange', followSection);

  const sample = page.querySelector('.sample');
  const cards = sample.querySelectorAll('[data-series]');
  const flip = sample.querySelector('.sample-flip');
  const next = sample.querySelector('.sample-next');
  let current = 0;

  function showBack(back) {
    const card = cards[current];
    card.querySelector('[data-front]').hidden = back;
    card.querySelector('[data-back]').hidden = !back;
    flip.textContent = back ? '表に戻る' : '裏を見る';
  }

  flip.addEventListener('click', () => {
    showBack(cards[current].querySelector('[data-back]').hidden);
  });
  next.addEventListener('click', () => {
    cards[current].hidden = true;
    current = (current + 1) % cards.length;
    showBack(false);
    cards[current].hidden = false;
  });
  flip.hidden = false;
  next.hidden = false;
  followSection();

  // Without modal dialog support the links still open the original images.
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
    });
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
})();
