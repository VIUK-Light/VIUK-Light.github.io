(() => {
  const feature = document.querySelector('.feature');
  if (!feature || !document.documentElement.classList.contains('motion-ready')) return;

  // A second copy lets the topics loop without a gap. Both are decorative.
  const topics = feature.querySelector('.feature-topics');
  topics.append(topics.firstElementChild.cloneNode(true));

  const intro = feature.querySelector('.feature-intro');
  const mark = intro.querySelector('.feature-mark');
  // The count is below the copy on phones. Wait for the digits themselves.
  const scenes = [...feature.children, feature.querySelector('.feature-total')];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  });

  // Follow the site's pause control and the OS motion preference. When disabled
  // the static poster shows the final count and all five series immediately.
  function setMotion(enabled) {
    if (enabled) {
      scenes.forEach(scene => observer.observe(scene));
      intro.addEventListener('pointermove', moveMark);
      intro.addEventListener('pointerleave', resetMark);
    } else {
      observer.disconnect();
      scenes.forEach(scene => scene.classList.remove('in-view'));
      intro.removeEventListener('pointermove', moveMark);
      intro.removeEventListener('pointerleave', resetMark);
      resetMark();
    }
  }

  function moveMark(event) {
    if (event.pointerType !== 'mouse') return;
    const x = event.clientX / innerWidth - .5;
    const y = event.clientY / innerHeight - .5;
    mark.style.setProperty('--tilt', (x * 22 + y * 10) + 'deg');
    mark.style.setProperty('--lift', (-y * .09) + 'em');
  }
  function resetMark() {
    mark.style.removeProperty('--tilt');
    mark.style.removeProperty('--lift');
  }

  const root = document.documentElement;
  setMotion(!root.classList.contains('motion-reduced') && !root.classList.contains('motion-paused'));
  document.addEventListener('site-motion-change', event => setMotion(event.detail.enabled));
})();
