/* Modul: Konzentration (Bourdon) – Gruppen mit genau vier Punkten finden und markieren. */
(() => {
  const { rnd, pick } = U;
  const COLS = 8, ROWS = 6, TARGET = 4;

  function makePage() {
    const cells = [];
    for (let i = 0; i < COLS * ROWS; i++) {
      const n = Math.random() < 0.24 ? TARGET : pick([3, 5, 5, 6, 3, 2]);
      const pos = U.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n);
      cells.push({ n, pos });
    }
    return cells;
  }
  const dotSvg = (c) => `<svg viewBox="0 0 30 30" aria-hidden="true">${c.pos.map(p => `<circle cx="${5 + (p % 3) * 10}" cy="${5 + Math.floor(p / 3) * 10}" r="2.6"/>`).join('')}</svg>`;

  Modules.register({
    id: 'bourdon', group: 'konzentration', title: 'Konzentration: Bourdon', testMinutes: 2,
    blurb: 'Konzentration und Sorgfalt: Aus vielen Punktgruppen alle mit genau vier Punkten herausfinden.',
    rules: [
      `Du siehst ein Feld mit vielen kleinen Punktgruppen.`,
      `Klicke jede Gruppe an, die genau ${TARGET} Punkte hat. Ein zweiter Klick nimmt die Markierung zurück.`,
      'Mit „Seite fertig“ (oder Enter) bekommst du ein neues Feld.',
      'Gewertet werden richtige Markierungen, falsche Markierungen und übersehene Gruppen.'
    ],
    tip: 'Arbeite zeilenweise von links nach rechts und lass dich nicht von ähnlichen Gruppen (3 oder 5 Punkte) täuschen.',
    options: [{ id: 'duration', label: 'Dauer', choices: [{ v: 60, label: '1 Min.' }, { v: 120, label: '2 Min.' }, { v: 180, label: '3 Min.' }] }],
    defaults: { duration: 120 },
    test: { duration: 120 },

    run(root, cfg, done) {
      const duration = cfg.duration || 120;
      const st = { hits: 0, fa: 0, miss: 0, pages: 0, page: null };
      let timer = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div><div class="m-box"><b id="pg">1</b><span>Seite</span></div><div class="m-box"><b id="h" class="good">0</b><span>Treffer</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="m-ctx">Markiere alle Gruppen mit genau <b style="color:var(--amber)">${TARGET} Punkten</b>.</div>
        <div class="bgrid" id="grid"></div>
        <button class="mbtn" id="next" type="button" style="margin-top:14px">Seite fertig</button></div>`;
      const $ = (s) => root.querySelector(s);
      const grid = $('#grid'), endAt = performance.now() + duration * 1000;

      function newPage() {
        st.page = makePage();
        grid.innerHTML = st.page.map((c, i) => `<button type="button" class="bcell" data-i="${i}" aria-label="Punktgruppe">${dotSvg(c)}</button>`).join('');
        $('#pg').textContent = st.pages + 1;
      }
      function score(final) {
        const marked = new Set([...grid.querySelectorAll('.bcell.on')].map(b => Number(b.dataset.i)));
        st.page.forEach((c, i) => {
          const m = marked.has(i), t = c.n === TARGET;
          if (m && t) st.hits++; else if (m && !t) st.fa++; else if (!m && t) st.miss++;
        });
        st.pages++;
        $('#h').textContent = st.hits;
      }
      grid.addEventListener('click', (e) => { const b = e.target.closest('.bcell'); if (b) b.classList.toggle('on'); });
      const nextPage = () => { score(); newPage(); };
      $('#next').addEventListener('click', nextPage);
      const onKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); nextPage(); } };
      document.addEventListener('keydown', onKey);

      function cleanup() { clearInterval(timer); document.removeEventListener('keydown', onKey); }
      timer = setInterval(() => {
        const left = Math.max(0, endAt - performance.now());
        $('#t').textContent = U.fmtTime(left / 1000);
        $('#bar').firstElementChild.style.width = (left / (duration * 1000) * 100) + '%';
        $('#bar').classList.toggle('low', left < 15000);
        if (left <= 0) {
          cleanup(); score(true);
          const expected = Math.max(4, Math.floor(duration / 35 * 11));
          const net = st.hits - st.fa - 0.5 * st.miss;
          done({ score: Math.max(0, net / expected * 100), stats: [{ label: 'Richtig markiert', value: st.hits }, { label: 'Falsch markiert', value: st.fa }, { label: 'Übersehen', value: st.miss }, { label: 'Seiten', value: st.pages }] });
        }
      }, 100);
      newPage();
      return cleanup;
    }
  });
})();
