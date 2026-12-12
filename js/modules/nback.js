/* Modul: N-Back – Buchstaben beobachten und „Treffer“ melden, wenn der aktuelle Buchstabe mit dem von vor N Schritten übereinstimmt. */
(() => {
  const { rnd, pick } = U;
  const LETTERS = 'BDFGKLMNPRSTVZ'.split('');
  const SHOW = 1000, ISI = 1400, COUNT = 30;

  function makeSeq(n, count) {
    const s = [];
    for (let i = 0; i < count; i++) {
      if (i >= n && Math.random() < 0.3) s.push(s[i - n]);
      else { let l; do { l = pick(LETTERS); } while (i >= n && l === s[i - n]); s.push(l); }
    }
    return s;
  }
  const CAP = { 1: 75, 2: 100, 3: 100 };

  Modules.register({
    id: 'nback', group: 'gedaechtnis', title: 'N-Back', testMinutes: 2,
    blurb: 'Arbeitsgedächtnis unter Dauerbelastung: Ein Buchstabe nach dem anderen erscheint, du meldest Wiederholungen.',
    rules: [
      'Es erscheint nacheinander jeweils ein Buchstabe.',
      'Drücke „Treffer“ (oder die Leertaste), wenn der Buchstabe derselbe ist wie der vor N Buchstaben.',
      'Bei 2-Back vergleichst du also immer mit dem vorletzten Buchstaben.',
      'Drückst du ohne Übereinstimmung, kostet das Punkte.'
    ],
    tip: 'Sprich dir die letzten Buchstaben leise vor und „schiebe“ sie in Gedanken weiter. Bei 2-Back merkst du dir immer zwei.',
    options: [{ id: 'n', label: 'Schwierigkeit', choices: [{ v: 1, label: '1-Back', sub: 'max. Note C' }, { v: 2, label: '2-Back' }, { v: 3, label: '3-Back', sub: 'sehr schwer' }] }],
    defaults: { n: 2 },
    test: { n: 2 },

    run(root, cfg, done) {
      const n = cfg.n || 2;
      const count = cfg.count || COUNT;
      const seq = Store.fresh('nback', () => makeSeq(n, count + n), s => n + s.join(''));
      const isTarget = (i) => i >= n && seq[i] === seq[i - n];
      const st = { i: -1, hits: 0, fa: 0, targets: 0, responded: false };
      let timers = [];
      const later = (f, ms) => timers.push(setTimeout(f, ms));
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="p">0/${seq.length}</b><span>Reiz</span></div><div class="m-box"><b>${n}-Back</b><span>Modus</span></div></div>
        <div class="m-bar"><i id="bar" style="width:0"></i></div>
        <div class="m-center"><div class="m-ctx">Gleich wie vor ${n} Buchstaben?</div><div class="digit nb" id="l"></div>
        <button class="mbtn big" id="hit" type="button">Treffer</button><div class="m-hint">Leertaste = Treffer</div></div>`;
      const $ = (s) => root.querySelector(s);
      const letter = $('#l'), btn = $('#hit');

      function respond() {
        if (st.i < 0 || st.responded || !letter.textContent) return;
        st.responded = true;
        if (isTarget(st.i)) { st.hits++; btn.classList.add('ok'); } else { st.fa++; btn.classList.add('no'); }
        setTimeout(() => btn.classList.remove('ok', 'no'), 250);
      }
      const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); respond(); } };
      document.addEventListener('keydown', onKey);
      btn.addEventListener('click', respond);

      function show(i) {
        if (i >= seq.length) return finish();
        st.i = i; st.responded = false;
        if (isTarget(i)) st.targets++;
        letter.textContent = seq[i]; letter.classList.remove('in'); void letter.offsetWidth; letter.classList.add('in');
        $('#p').textContent = (i + 1) + '/' + seq.length;
        $('#bar').style.width = ((i + 1) / seq.length * 100) + '%';
        later(() => { letter.textContent = ''; }, SHOW);
        later(() => show(i + 1), SHOW + ISI);
      }
      function clear() { timers.forEach(clearTimeout); timers = []; document.removeEventListener('keydown', onKey); }
      function finish() {
        clear();
        const misses = st.targets - st.hits;
        const score = Math.min(CAP[n] || 100, Math.max(0, (st.hits - st.fa * 0.7) / Math.max(1, st.targets) * 100));
        done({
          score,
          stats: [{ label: 'Treffer', value: `${st.hits} von ${st.targets}` }, { label: 'Verpasst', value: misses }, { label: 'Fehlalarme', value: st.fa }, { label: 'Modus', value: n + '-Back' }]
        });
      }
      later(() => show(0), 800);
      return clear;
    }
  });
})();
