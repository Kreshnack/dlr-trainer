/* Modul: N-Back – Formen beobachten und „Treffer“ melden, wenn die aktuelle Form mit der von vor N Schritten übereinstimmt.
   Ablauf: erst 2-Back, dann 3-Back, dann 4-Back. */
(() => {
  const { rnd, pick } = U;
  const INK = '#e8f1fb';
  /* Acht gut unterscheidbare Formen (Zeichenfläche 100 × 100) */
  const star = (() => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, a = (i * 36 - 90) * Math.PI / 180; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); } return p.join(' '); })();
  const poly = (n, r, rot) => { const p = []; for (let i = 0; i < n; i++) { const a = (rot + i * 360 / n) * Math.PI / 180; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); } return p.join(' '); };
  const SHAPES = {
    kreis: `<circle cx="50" cy="50" r="40" fill="${INK}"/>`,
    quadrat: `<rect x="12" y="12" width="76" height="76" fill="${INK}"/>`,
    dreieck: `<polygon points="50,9 92,87 8,87" fill="${INK}"/>`,
    raute: `<polygon points="50,6 92,50 50,94 8,50" fill="${INK}"/>`,
    fuenfeck: `<polygon points="${poly(5, 44, -90)}" fill="${INK}"/>`,
    sechseck: `<polygon points="${poly(6, 44, 0)}" fill="${INK}"/>`,
    stern: `<polygon points="${star}" fill="${INK}"/>`,
    kreuz: `<polygon points="35,8 65,8 65,35 92,35 92,65 65,65 65,92 35,92 35,65 8,65 8,35 35,35" fill="${INK}"/>`
  };
  const KEYS = Object.keys(SHAPES);
  const SHOW = 800, ISI = 1000, COUNT = 30, PHASES = [2, 3, 4], WEIGHT = { 2: 0.25, 3: 0.35, 4: 0.4 };
  const draw = (k) => `<svg viewBox="0 0 100 100" role="img" aria-label="${k}">${SHAPES[k]}</svg>`;

  function makeSeq(n, count) {
    const s = [];
    for (let i = 0; i < count; i++) {
      if (i >= n && Math.random() < 0.33) s.push(s[i - n]);
      else { let l; do { l = pick(KEYS); } while (i >= n && l === s[i - n]); s.push(l); }
    }
    return s;
  }

  Modules.register({
    id: 'nback', group: 'zahlen', title: 'N-Back', testMinutes: 4, _shapes: SHAPES, _seq: makeSeq,
    blurb: 'Arbeitsgedächtnis unter Dauerbelastung: Formen erscheinen nacheinander, du meldest Wiederholungen. Erst 2-Back, dann 3-Back, dann 4-Back.',
    rules: [
      'Es erscheint nacheinander jeweils eine Form (Kreis, Quadrat, Dreieck, Raute, Fünfeck, Sechseck, Stern, Kreuz).',
      'Drücke „Treffer“ (oder die Leertaste), wenn die Form dieselbe ist wie die vor N Formen.',
      'Der Test hat drei Teile: zuerst 2-Back (du vergleichst mit der vorletzten Form), dann 3-Back, dann 4-Back. Jeder Teil hat 30 Formen, dazwischen gibt es eine kurze Ansage.',
      'Drückst du ohne Übereinstimmung, kostet das Punkte. 3-Back und 4-Back zählen mehr als 2-Back.'
    ],
    tip: 'Sprich dir die letzten Formen leise vor („Kreis, Stern, Kreuz …“) und „schiebe“ sie in Gedanken weiter. Bei 2-Back merkst du dir immer zwei, bei 4-Back vier.',
    test: {},

    run(root, cfg, done) {
      const phases = cfg.phases || PHASES, count = cfg.count || COUNT;
      const results = [];
      let timers = [], dead = false, pi = 0, seq = [], n = 2, st = null;
      const later = (f, ms) => timers.push(setTimeout(f, ms));
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="p">–</b><span>Form</span></div><div class="m-box"><b id="m">2-Back</b><span>Modus</span></div></div>
        <div class="m-bar"><i id="bar" style="width:0"></i></div>
        <div class="m-center"><div class="m-ctx" id="ctx"></div><div class="shp" id="l"></div>
        <button class="mbtn big" id="hit" type="button">Treffer</button><div class="m-hint">Leertaste = Treffer</div></div>`;
      const $ = (s) => root.querySelector(s);
      const shape = $('#l'), btn = $('#hit');
      const isTarget = (i) => i >= n && seq[i] === seq[i - n];

      function respond() {
        if (!st || st.i < 0 || st.responded || !shape.innerHTML) return;
        st.responded = true;
        if (isTarget(st.i)) st.hits++; else st.fa++;
        btn.classList.add('picked'); setTimeout(() => btn.classList.remove('picked'), 150);
      }
      const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); respond(); } };
      document.addEventListener('keydown', onKey);
      btn.addEventListener('click', respond);

      function intro() {
        n = phases[pi]; $('#m').textContent = n + '-Back'; $('#p').textContent = '–'; $('#bar').style.width = '0';
        shape.innerHTML = `<div style="text-align:center"><div style="font:800 3rem var(--body);color:var(--amber)">${n}-Back</div></div>`;
        $('#ctx').textContent = `Teil ${pi + 1} von ${phases.length}: Gleich wie vor ${n} Formen?`;
        later(begin, 3200);
      }
      function begin() {
        seq = Store.fresh('nback', () => makeSeq(n, count + n), s => n + s.join(''));
        st = { i: -1, hits: 0, fa: 0, targets: 0, responded: false };
        shape.innerHTML = '';
        show(0);
      }
      function show(i) {
        if (dead) return;
        if (i >= seq.length) return endPhase();
        st.i = i; st.responded = false;
        if (isTarget(i)) st.targets++;
        shape.innerHTML = draw(seq[i]);
        $('#p').textContent = (i + 1) + '/' + seq.length;
        $('#bar').style.width = ((i + 1) / seq.length * 100) + '%';
        later(() => { shape.innerHTML = ''; }, SHOW);
        later(() => show(i + 1), SHOW + ISI);
      }
      function endPhase() {
        results.push({ n, hits: st.hits, fa: st.fa, targets: st.targets });
        pi++;
        if (pi < phases.length) { shape.innerHTML = ''; later(intro, 600); } else finish();
      }
      function clear() { dead = true; timers.forEach(clearTimeout); timers = []; document.removeEventListener('keydown', onKey); }
      function finish() {
        clear();
        const part = results.map(r => ({ n: r.n, v: Math.max(0, (r.hits - r.fa) / Math.max(1, r.targets)) }));
        const wsum = part.reduce((a, p) => a + (WEIGHT[p.n] || 0.3), 0);
        const score = part.reduce((a, p) => a + p.v * (WEIGHT[p.n] || 0.3), 0) / wsum * 100;
        const tot = results.reduce((a, r) => ({ h: a.h + r.hits, t: a.t + r.targets, f: a.f + r.fa }), { h: 0, t: 0, f: 0 });
        done({
          score,
          stats: [{ label: 'Treffer gesamt', value: `${tot.h} von ${tot.t}` }, { label: 'Verpasst', value: tot.t - tot.h }, { label: 'Fehlalarme', value: tot.f }, { label: 'Teile', value: phases.map(x => x + '-Back').join(' · ') }],
          notes: `<h4>Die drei Teile</h4><table class="m-table"><thead><tr><th>Teil</th><th>Treffer</th><th>Fehlalarme</th><th>Punkte</th></tr></thead><tbody>${results.map((r, i) => `<tr><td>${r.n}-Back</td><td class="nm">${r.hits} von ${r.targets}</td><td class="nm">${r.fa}</td><td class="nm">${Math.round(part[i].v * 100)}</td></tr>`).join('')}</tbody></table>`
        });
      }
      root._nb = { st: () => st, seq: () => seq, n: () => n, results };
      later(intro, 400);
      return clear;
    }
  });
})();
