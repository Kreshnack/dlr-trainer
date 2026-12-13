/* Modul: Dreieckstest (SKT) – Dreiecke nach einer Regel links/rechts einsortieren; die Regel wechselt und wird nur kurz gezeigt. */
(() => {
  const { rnd, pick, shuffle } = U;
  const COL = { rot: '#e2574c', blau: '#3d8bd9', gelb: '#f2c230', grün: '#3fb77a' };
  const L = ' → links · sonst → rechts';
  const RULES = [
    { id: 'spitze', txt: 'Spitze nach oben' + L, f: t => t.up },
    { id: 'farbe', txt: 'Rot oder blau' + L, f: t => t.col === 'rot' || t.col === 'blau' },
    { id: 'punkte', txt: 'Ungerade Punktzahl' + L, f: t => t.n % 2 === 1 },
    { id: 'kombi', txt: 'Rot UND Spitze nach oben' + L, f: t => t.col === 'rot' && t.up },
    { id: 'kombi2', txt: 'Mindestens 3 Punkte ODER gelb' + L, f: t => t.n >= 3 || t.col === 'gelb' },
    { id: 'nichtgruen', txt: 'Alles außer grün' + L, f: t => t.col !== 'grün' },
    { id: 'gross', txt: 'Groß UND gerade Punktzahl' + L, f: t => t.big && t.n % 2 === 0 },
    { id: 'unten', txt: 'Spitze nach unten UND (blau ODER grün)' + L, f: t => !t.up && (t.col === 'blau' || t.col === 'grün') },
    { id: 'klein', txt: 'Klein ODER (rot UND Spitze nach unten)' + L, f: t => !t.big || (t.col === 'rot' && !t.up) },
    { id: 'zwei', txt: 'Genau 2 Punkte ODER grün' + L, f: t => t.n === 2 || t.col === 'grün' },
    { id: 'grossoben', txt: 'Groß UND Spitze nach oben, aber nicht gelb' + L, f: t => t.big && t.up && t.col !== 'gelb' }
  ];
  const PACE = 2.0, SHOW_MS = 4500;

  function svg(t) {
    const pts = t.up ? '50,12 92,86 8,86' : '8,14 92,14 50,88';
    const y = (a, b) => (t.up ? a : b);
    const spots = { 1: [[50, y(62, 36)]], 2: [[38, y(70, 30)], [62, y(70, 30)]], 3: [[50, y(48, 28)], [36, y(72, 20)], [64, y(72, 20)]], 4: [[38, y(54, 30)], [62, y(54, 30)], [28, y(76, 20)], [72, y(76, 20)]] }[t.n];
    const sz = t.big ? 170 : 105;
    return `<svg viewBox="0 0 100 100" width="${sz}" height="${sz}" role="img" aria-label="Dreieck"><polygon points="${pts}" fill="${COL[t.col]}" stroke="#0a1626" stroke-width="2"/>${spots.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${t.n === 4 ? 5 : 6}" fill="#fff"/>`).join('')}</svg>`;
  }
  const makeStim = () => ({ up: Math.random() < 0.5, col: pick(Object.keys(COL)), n: rnd(1, 4), big: Math.random() < 0.5 });

  Modules.register({
    id: 'skt', group: 'aufmerksamkeit', title: 'Dreieckstest', testMinutes: 4, _stim: makeStim, _rules: RULES,
    blurb: 'Dreiecke nach einer Regel links oder rechts einsortieren. Die Regel wechselt und ist nur kurz zu sehen.',
    rules: [
      'Du siehst ein Dreieck mit Farbe, Ausrichtung, Größe und Punkten. Eine Regel sagt, ob es nach links oder rechts gehört.',
      'Entscheide mit der linken oder rechten Pfeiltaste (oder den Knöpfen „Links“ und „Rechts“).',
      'Die Regel erscheint bei jedem Wechsel nur wenige Sekunden. Danach musst du sie dir merken.',
      'Die Regeln wechseln nach etwa 12 bis 20 Sekunden und sind teils kombiniert (UND, ODER). Falsche Antworten kosten Punkte.'
    ],
    tip: 'Lies jede neue Regel ganz und sprich sie dir kurz innerlich vor. Die meisten Fehler passieren in den ersten Dreiecken nach einem Wechsel, weil die alte Regel noch im Kopf ist.',
    test: { duration: 180 },

    run(root, cfg, done) {
      const duration = cfg.duration || 180;
      const st = { c: 0, w: 0, left: 0, rule: null, stim: null, times: [], post: { n: 0, w: 0 }, bag: [], recent: [] };
      let timer = null, to = null, hideT = null, nextAt = 0, count = 0, locked = false, t0 = 0;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div><div class="m-box"><b id="c">0</b><span>Beantwortet</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="qtext" id="rule" style="min-height:3.4em"></div><div id="fig" style="margin:6px auto;min-height:175px;display:flex;align-items:center;justify-content:center"></div>
        <div class="m-opts" style="grid-template-columns:1fr 1fr;max-width:420px;margin:0 auto"><button class="m-opt" type="button" data-s="L"><span class="k">←</span><span>Links</span></button><button class="m-opt" type="button" data-s="R"><span class="k">→</span><span>Rechts</span></button></div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function drawRule() {   // Regel ohne Wiederholung: erst alle durch, nie eine der letzten vier
        if (!st.bag.length) st.bag = shuffle(RULES.slice());
        let i = st.bag.findIndex(r => !st.recent.includes(r.id)); if (i < 0) i = 0;
        const r = st.bag.splice(i, 1)[0]; st.recent.push(r.id); if (st.recent.length > 4) st.recent.shift();
        return r;
      }
      function newRule() {
        st.rule = drawRule(); nextAt = performance.now() + rnd(12, 20) * 1000; count = 0; st.post = { n: 0, w: 0, open: true };
        $('#rule').innerHTML = `<span style="display:block"><small style="color:var(--amber);display:block">Neue Regel</small>${st.rule.txt}</span>`;
        clearTimeout(hideT);
        hideT = setTimeout(() => { $('#rule').innerHTML = '<span style="display:block;color:rgba(255,255,255,.45)"><small style="display:block">Regel läuft</small>Merk dir die Regel</span>'; }, SHOW_MS);
      }
      function show() {
        if (performance.now() >= nextAt && count >= 6) newRule();
        st.stim = makeStim(); $('#fig').innerHTML = svg(st.stim); locked = false; t0 = performance.now();
      }
      function answer(side) {
        if (locked) return; locked = true;
        const ok = (side === 'L') === st.rule.f(st.stim);
        st.times.push((performance.now() - t0) / 1000); count++;
        if (st.post.open && st.post.n < 3) { st.post.n++; if (!ok) st.post.w++; if (st.post.n === 3) st.left += st.post.w; }
        ok ? st.c++ : st.w++;
        $('#c').textContent = st.c + st.w;
        const btn = root.querySelector(`[data-s="${side}"]`); btn.classList.add('picked');
        to = setTimeout(() => { btn.classList.remove('picked'); show(); }, 120);
      }
      const onClick = (e) => { const b = e.target.closest('.m-opt'); if (b) answer(b.dataset.s); };
      const onKey = (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); answer('L'); } else if (e.key === 'ArrowRight') { e.preventDefault(); answer('R'); } };
      root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
      function cleanup() { clearInterval(timer); clearTimeout(to); clearTimeout(hideT); document.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); }
      timer = setInterval(() => {
        const left = Math.max(0, endAt - performance.now());
        $('#t').textContent = U.fmtTime(left / 1000); $('#bar').firstElementChild.style.width = (left / (duration * 10)) + '%'; $('#bar').classList.toggle('low', left < 15000);
        if (left <= 0) {
          cleanup();
          const tot = st.c + st.w, avg = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0;
          done({
            score: Math.max(0, st.c - st.w) / (duration / PACE) * 100,
            stats: [{ label: 'Richtig', value: st.c }, { label: 'Falsch', value: st.w }, { label: 'Genauigkeit', value: (tot ? Math.round(st.c / tot * 100) : 0) + ' %' }, { label: 'Ø pro Dreieck', value: U.fmtNum(avg) + ' s' }],
            notes: `<h4>Nach Regelwechseln</h4>Fehler direkt nach einem Wechsel (die ersten 3 Dreiecke): <b>${st.left}</b>.`
          });
        }
      }, 100);
      newRule(); show();
      return cleanup;
    }
  });
})();
