(() => {
  const film = document.querySelector('.release-film');
  const player = film.querySelector('video');
  const versions = film.querySelector('.film-versions');
  const duration = film.querySelector('#film-duration');

  // The links still open each MP4 directly when scripts are unavailable.
  for (const link of versions.querySelectorAll('a')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = link.textContent;
    button.setAttribute('aria-controls', player.id);
    button.setAttribute('aria-pressed', String(player.src === link.href));
    button.addEventListener('click', () => {
      if (player.src === link.href) return;
      player.pause();
      player.poster = link.dataset.poster;
      player.src = link.getAttribute('href');
      player.querySelector('a').href = link.href;

      versions.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      document.getElementById(player.getAttribute('aria-describedby')).hidden = true;
      document.getElementById(link.dataset.summary).hidden = false;
      player.setAttribute('aria-describedby', link.dataset.summary);
      duration.textContent = button.textContent;
    });
    link.replaceWith(button);
  }
})();
