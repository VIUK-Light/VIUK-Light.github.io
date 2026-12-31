(() => {
  const feature = document.querySelector('.feature');
  if (!feature || !document.documentElement.classList.contains('motion-ready')) return;

  // A second copy lets the topics loop without a gap. Both are decorative.
  const topics = feature.querySelector('.feature-topics');
  topics.append(topics.firstElementChild.cloneNode(true));

  // The count is below the copy on phones. Wait for the digits themselves.
  const scenes = [...feature.children, feature.querySelector('.feature-total')];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const { target, isIntersecting } = entry;
      // Entrances play once, so scrolling back and forth does not repeat them.
      if (!isIntersecting && target.classList.contains('in-view')) target.classList.add('seen');
      target.classList.toggle('in-view', isIntersecting);
    }
  });

  /* Scrolling moves through the cut-out question mark. Large areas must not flash
     (WCAG 2.3.1), however fast the page is scrolled or shaken back and forth:
     - the coloured edges stay thin instead of growing into full-screen bands
     - the cards and headline stay almost still, so each spot changes only once
     - the view has a top speed, and rests before it moves the other way
     Keep all three when changing this scene. */
  const intro = feature.querySelector('.feature-intro');
  const stage = intro.querySelector('.feature-stage');
  const cut = intro.querySelector('.feature-cut');
  const copy = intro.querySelector('.feature-copy');
  const cards = [...cut.querySelectorAll('.feature-cards p')];
  const sheets = [...cut.querySelectorAll('.feature-layer')].reverse();
  const unit = cut.querySelector('svg').viewBox.baseVal;
  // The view closes in on the middle of the stroke, where every sheet is open.
  const aim = { x: 46.2, y: 88.7 };
  const GAP = .024;
  const EDGE = 5;
  const ZOOM = 18; // The opening is wider than the screen from here on.
  const OPEN = .6; // Top speeds, as a share of the whole passage per second.
  const CLOSE = 1;
  const REST = 500; // Milliseconds of stillness before changing direction.
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  let frame = 0;
  let enabled = false;
  let shown = null;
  let last = 0;
  let heading = 0;
  let moved = 0;

  function draw(now) {
    frame = 0;
    const box = intro.getBoundingClientRect();
    if (!enabled) return;
    const view = stage.getBoundingClientRect().height;
    const target = Math.min(1, Math.max(0, -box.top / (box.height - view)));
    const elapsed = Math.min(50, now - last);
    last = now;
    if (shown === null) shown = target;
    const way = Math.sign(target - shown);
    if (way && (way === heading || now - moved > REST)) {
      const step = (target - shown) * (1 - Math.exp(-elapsed / 160));
      shown += Math.min(OPEN * elapsed / 1000, Math.max(-CLOSE * elapsed / 1000, step));
      if (Math.abs(target - shown) < .0005) shown = target;
      heading = way;
      moved = now;
    }

    look.x += (look.toX - look.x) * .06;
    look.y += (look.toY - look.y) * .06;
    if (shown !== target || Math.abs(look.toX - look.x) + Math.abs(look.toY - look.y) > .002) queue();

    // offset* values stay in CSS pixels under the desktop presentation scale.
    const px = cut.offsetWidth / unit.width;
    const fromX = cut.offsetLeft + (aim.x - unit.x) * px;
    const fromY = cut.offsetTop + (aim.y - unit.y) * px;
    const travel = Math.min(1, shown / .9);
    const zoom = ZOOM ** travel;
    const pan = Math.min(1, travel / .85);
    const ease = pan * pan * (3 - 2 * pan);
    const middleX = stage.offsetWidth / 2 - fromX;
    const middleY = stage.offsetHeight / 2 - fromY;
    const moveX = middleX * ease;
    const moveY = middleY * ease;
    const spread = 1 - .65 * travel;

    cut.style.setProperty('--zoom', zoom);
    sheets.forEach((sheet, k) => {
      sheet.style.visibility = travel === 1 ? 'hidden' : '';
      sheet.style.strokeWidth = EDGE * k * spread / zoom;
      const x = aim.x + moveX / px - look.x * k * 4 * spread;
      const y = aim.y + moveY / px - look.y * k * 4 * spread;
      sheet.setAttribute('transform', `translate(${x} ${y}) scale(${zoom / (1 + GAP * k * spread)}) translate(${-aim.x} ${-aim.y})`);
    });

    // The headline fades in place before the opening reaches it.
    const visible = Math.max(0, 1 - travel / .16);
    copy.style.opacity = visible;
    copy.style.visibility = visible ? '' : 'hidden';

    cards.forEach(card => {
      card.style.setProperty('--s', .95 + .05 * travel);
      card.style.setProperty('--vx', middleX - look.x * 16 + 'px');
      card.style.setProperty('--vy', middleY - look.y * 16 + 'px');
    });
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function moveLook(event) {
    if (event.pointerType !== 'mouse') return;
    look.toX = event.clientX / innerWidth * 2 - 1;
    look.toY = event.clientY / innerHeight * 2 - 1;
    queue();
  }
  function resetLook() {
    look.toX = look.toY = 0;
    queue();
  }

  // The scene needs extra page height. Keep whatever is being read in place when
  // that height appears or goes away.
  function setDepth(on) {
    const next = intro.nextElementSibling;
    const before = next.getBoundingClientRect().top;
    intro.classList.toggle('is-deep', on);
    const shift = next.getBoundingClientRect().top - before;
    if (before <= innerHeight / 2 && shift) scrollBy({ top: shift, behavior: 'instant' });
    else if (!on && scrollY && before > innerHeight / 2) scrollTo({ top: 0, behavior: 'instant' });
  }

  // Follow the site's pause control and the OS motion preference. When disabled
  // the static poster shows the final count and all series immediately.
  function setMotion(on) {
    enabled = on;
    shown = null;
    heading = 0;
    setDepth(on);
    if (on) {
      scenes.forEach(scene => observer.observe(scene));
      addEventListener('scroll', queue, { passive: true });
      addEventListener('resize', queue, { passive: true });
      intro.addEventListener('pointermove', moveLook);
      intro.addEventListener('pointerleave', resetLook);
      queue();
    } else {
      observer.disconnect();
      scenes.forEach(scene => scene.classList.remove('in-view'));
      removeEventListener('scroll', queue);
      removeEventListener('resize', queue);
      intro.removeEventListener('pointermove', moveLook);
      intro.removeEventListener('pointerleave', resetLook);
      intro.classList.remove('is-opening');
      sheets.forEach((sheet, k) => {
        sheet.removeAttribute('style');
        sheet.setAttribute('transform', `translate(${aim.x} ${aim.y}) scale(${1 / (1 + GAP * k)}) translate(${-aim.x} ${-aim.y})`);
      });
      cut.removeAttribute('style');
      copy.removeAttribute('style');
      cards.forEach(card => card.removeAttribute('style'));
    }
  }

  const root = document.documentElement;
  const moving = !root.classList.contains('motion-reduced') && !root.classList.contains('motion-paused');
  if (moving && scrollY < innerHeight / 2) {
    intro.classList.add('is-opening');
    sheets.at(-1).addEventListener('animationend', () => intro.classList.remove('is-opening'), { once: true });
  }
  setMotion(moving);
  document.addEventListener('site-motion-change', event => setMotion(event.detail.enabled));
})();
