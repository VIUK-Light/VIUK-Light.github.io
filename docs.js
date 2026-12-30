(() => {
  // Product labels and links are authored in HTML, so each documentation set
  // stays correct before JavaScript runs and when scripting is unavailable.
  const compact = window.matchMedia('(max-width: 900px)');
  document.querySelectorAll('[data-doc-mobile-nav]').forEach((menu) => {
    const sync = () => { menu.open = !compact.matches; };
    sync();
    compact.addEventListener('change', sync);
    // On small screens the open contents cover the page they lead to.
    menu.addEventListener('click', (event) => {
      if (compact.matches && event.target.closest('a')) menu.open = false;
    });
  });

  // Long contents start at the current page.
  document.querySelectorAll('.docs-sidebar').forEach((sidebar) => {
    const current = sidebar.querySelector('[data-doc-link][aria-current]');
    if (!current || compact.matches) return;
    const below = current.getBoundingClientRect().bottom - sidebar.getBoundingClientRect().bottom;
    if (below > 0) sidebar.scrollTop += below + sidebar.clientHeight / 2;
  });

  const narrowToc = window.matchMedia('(max-width: 1199px)');
  document.querySelectorAll('.page-toc details').forEach((menu) => {
    const sync = () => { menu.open = !narrowToc.matches; };
    sync();
    narrowToc.addEventListener('change', sync);
  });

  document.querySelectorAll('[data-doc-filter]').forEach((input) => {
    const sidebar = input.closest('.docs-sidebar');
    const normalize = (text) => text.normalize('NFKC').toLocaleLowerCase('ja-JP');
    const links = Array.from(sidebar.querySelectorAll('[data-doc-link]'), (link) => ({
      link,
      text: normalize(`${link.textContent} ${link.dataset.docKeywords || ''}`),
    }));
    const groups = Array.from(sidebar.querySelectorAll('[data-doc-group]'));
    const status = sidebar.querySelector('[data-doc-search-status]');
    const filter = () => {
      const query = normalize(input.value).trim();
      const words = query.split(/\s+/);
      let count = 0;
      links.forEach(({ link, text }) => {
        const matches = words.every((word) => text.includes(word));
        link.hidden = !matches;
        if (matches) count += 1;
      });
      groups.forEach((group) => {
        group.hidden = !group.querySelector('[data-doc-link]:not([hidden])');
        // Folded shortcuts open while they match, and fold again without a query.
        if (group.matches('details')) group.open = Boolean(query) && !group.hidden;
      });
      if (status) status.textContent = query ? (count ? `${count}件の資料が見つかりました。` : '一致する資料はありません。別の言葉で検索してください。') : '';
    };
    input.addEventListener('input', filter);
    window.addEventListener('pageshow', filter);
    document.addEventListener('keydown', (event) => {
      const active = document.activeElement;
      const editing = active instanceof HTMLElement && (active.matches('input, textarea, select') || active.isContentEditable);
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !editing) {
        event.preventDefault();
        const menu = input.closest('details');
        if (menu) menu.open = true;
        input.focus();
      }
    });
  });

  // Progressive enhancement only: anchor navigation also works without this.
  const tocLinks = Array.from(document.querySelectorAll('.page-toc a[href^="#"]'));
  const sections = tocLinks.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    const visible = new Set();
    const footer = document.querySelector('.docs-footer');
    const updateCurrent = () => {
      // At the end, several links can land at the same scroll position. Keep
      // the selected heading while it fits and the footer is still in view.
      const nearEnd = location.hash && footer && footer.getBoundingClientRect().top <= window.innerHeight;
      const target = nearEnd ? sections.find((section) => section.matches(':target')) : null;
      const bounds = target?.getBoundingClientRect();
      const current = bounds && bounds.top >= 0 && bounds.bottom <= window.innerHeight
        ? target
        : sections.find((section) => visible.has(section.id));
      if (!current) return;
      tocLinks.forEach((link) => {
        if (decodeURIComponent(link.hash.slice(1)) === current.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.isIntersecting ? visible.add(entry.target.id) : visible.delete(entry.target.id));
      updateCurrent();
    }, { rootMargin: '-8% 0px -45% 0px' });
    sections.forEach((section) => observer.observe(section));
    if (footer) {
      // Layout shifts can move the footer or clip a heading without any scroll.
      const viewport = new IntersectionObserver(updateCurrent, { threshold: [0, 1] });
      viewport.observe(footer);
      sections.forEach((section) => viewport.observe(section));
      window.addEventListener('hashchange', updateCurrent);
    }
  }
})();
