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
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  });

  /* The opening screen is a small 3D scene seen by a camera that scrolling moves
     forward. Something at depth z appears at 1 / (z - camera) of its size, so the
     nearest sheet grows first and each one passes the camera in turn. */
  const intro = feature.querySelector('.feature-intro');
  const stage = intro.querySelector('.feature-stage');
  const cut = intro.querySelector('.feature-cut');
  const copy = intro.querySelector('.feature-copy');
  const cards = [...cut.querySelectorAll('.feature-cards p')];
  const sheets = [...cut.querySelectorAll('.feature-layer')].reverse();
  const unit = cut.querySelector('svg').viewBox.baseVal;
  // The camera aims at the middle of the stroke, where every sheet is open.
  const aim = { x: 46.2, y: 88.7 };
  const GAP = .024;
  const END = 1.16;
  const cardDepth = [2.5, 2.9, 2.7, 3.5, 2.75, 2.95, 3.4, 3.6, 3.3];
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  let frame = 0;
  let enabled = false;

  function draw() {
    frame = 0;
    const box = intro.getBoundingClientRect();
    if (!enabled || box.bottom < 0) return;
    const view = stage.getBoundingClientRect().height;
    const progress = Math.min(1, Math.max(0, -box.top / (box.height - view)));
    const camera = END * (1 - (1 - progress) ** 1.7);

    look.x += (look.toX - look.x) * .09;
    look.y += (look.toY - look.y) * .09;
    if (Math.abs(look.toX - look.x) + Math.abs(look.toY - look.y) > .002) queue();

    // offset* values stay in CSS pixels under the desktop presentation scale.
    const px = cut.offsetWidth / unit.width;
    const fromX = cut.offsetLeft + (aim.x - unit.x) * px;
    const fromY = cut.offsetTop + (aim.y - unit.y) * px;
    const pan = Math.min(1, progress / .7);
    const ease = pan * pan * (3 - 2 * pan);
    const moveX = (stage.offsetWidth / 2 - fromX) * ease;
    const moveY = (stage.offsetHeight / 2 - fromY) * ease;

    sheets.forEach((sheet, k) => {
      const distance = 1 + GAP * k - camera;
      const passed = distance < .02;
      sheet.style.visibility = passed ? 'hidden' : '';
      if (passed) return;
      const x = aim.x + moveX / px - look.x * k * 5;
      const y = aim.y + moveY / px - look.y * k * 5;
      sheet.setAttribute('transform', `translate(${x} ${y}) scale(${1 / distance}) translate(${-aim.x} ${-aim.y})`);
    });

    // The headline is printed on the first sheet, so it leaves with it.
    const near = 1 - camera;
    copy.style.visibility = near < .1 ? 'hidden' : '';
    if (near >= .1) {
      const originX = fromX - copy.offsetLeft - copy.offsetParent.offsetLeft;
      const originY = fromY - copy.offsetTop - copy.offsetParent.offsetTop;
      copy.style.transformOrigin = `${originX}px ${originY}px`;
      copy.style.transform = `translate(${moveX}px, ${moveY}px) scale(${1 / near})`;
    }

    cards.forEach((card, i) => {
      const z = cardDepth[i];
      card.style.setProperty('--s', (z - END) / (z - camera));
      card.style.setProperty('--vx', moveX - look.x * z * 14 + 'px');
      card.style.setProperty('--vy', moveY - look.y * z * 14 + 'px');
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
        sheet.style.visibility = '';
        sheet.setAttribute('transform', `translate(${aim.x} ${aim.y}) scale(${1 / (1 + GAP * k)}) translate(${-aim.x} ${-aim.y})`);
      });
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
