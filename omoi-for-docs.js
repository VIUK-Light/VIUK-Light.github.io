(() => {
  // The complete list and a scoring example remain available without this script.
  const filter = document.getElementById('reading-filter');
  if (filter) {
    const { series, topic } = filter.elements;
    const status = filter.querySelector('[role="status"]');
    const normalize = (value) => value.normalize('NFKC').toLowerCase()
      .replace(/友だち|友達|ともだち/g, '友人');
    const cards = Array.from(document.querySelectorAll('#reading-list [data-series]'), (card) => ({
      card,
      details: card.querySelector('details'),
      text: normalize(card.querySelector('a').textContent),
      topics: Array.from(card.querySelectorAll('li a'), (link) => ({ link, text: normalize(link.textContent) })),
    }));

    const search = () => {
      const words = normalize(topic.value).split(/[\s、,]+/).filter(Boolean);
      let count = 0;
      for (const { card, details, text, topics } of cards) {
        const matches = (!series.value || series.value === card.dataset.series)
          && words.every((word) => text.includes(word) || topics.some((item) => item.text.includes(word)));
        card.hidden = !matches;
        if (details) {
          let found = false;
          for (const item of topics) {
            const hit = matches && words.some((word) => item.text.includes(word));
            item.link.toggleAttribute('data-match', hit);
            if (hit) found = true;
          }
          details.open = found;
        }
        if (matches) count++;
      }
      status.textContent = count
        ? `全${cards.length}件のうち${count}件を表示しています。`
        : '該当する質問集がありません。言葉を減らすか、シリーズを変えてください。';
    };
    filter.addEventListener('input', search);
    filter.addEventListener('submit', (event) => event.preventDefault());
    filter.addEventListener('reset', () => requestAnimationFrame(search));
    window.addEventListener('pageshow', search);
    search();
    filter.hidden = false;
  }

  const score = document.getElementById('us-score');
  if (score) {
    const calculate = () => {
      const players = Number(score.elements.players.value);
      for (const result of score.querySelectorAll('[data-points]')) {
        const mode = result.dataset.points;
        const turns = players * Number(score.elements[mode].value);
        // A shared device gets one team guess. In Live each non-lead player guesses.
        const maximum = turns * (mode === 'live' ? players - 1 : 1);
        const target = Math.floor(maximum / 2) + 1;
        result.textContent = `全${turns}問・${maximum}点満点のうち、${target}点以上で勝ち`;
      }
    };
    score.addEventListener('input', calculate);
    window.addEventListener('pageshow', calculate);
    calculate();
    score.hidden = false;
  }
})();
