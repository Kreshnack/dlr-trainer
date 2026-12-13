/* Modul: Dreieckstest (SKT) – Dreiecke nach einer Regel links/rechts einsortieren; die Regel wechselt. */
(() => {
  const { rnd, pick } = U;
  const COL = { rot: '#e2574c', blau: '#3d8bd9', gelb: '#f2c230' };
  const RULES = [
    { id: 'spitze', txt: 'Spitze nach oben → links · Spitze nach unten → rechts', f: t => t.up },
    { id: 'farbe', txt: 'Rot oder blau → links · gelb → rechts', f: t => t.col !== 'gelb' },
    { id: 'punkte', txt: 'Ungerade Punktzahl → links · gerade → rechts', f: t => t.n % 2 === 1 },
    { id: 'kombi', txt: 'Rot UND Spitze oben → links · alles andere → rechts', f: t => t.col === 'rot' && t.up },
    { id: 'kombi2', txt: 'Mindestens 2 Punkte ODER gelb → links · sonst → rechts', f: t => t.n >= 2 || t.col === 'gelb' },
    { id: 'invers', txt: 'Blau → links · rot oder gelb → rechts, aber Spitze nach unten: umgekehrt', f: t => (t.col === 'blau') !== !t.up }
  ];
  const PACE = 2.4;

  function svg(t) {
    const pts = t.up ? '50,12 92,86 8,86' : '8,14 92,14 50,88';
    const spots = { 1: [[50, t.up ? 62 : 38]], 2: [[38, t.up ? 70 : 32], [62, t.up ? 70 : 32]], 3: [[50, t.up ? 48 : 30], [36, t.up ? 72 : 22], [64, t.up ? 72 : 22]] }[t.n];
    return `<svg viewBox="0 0 100 100" width="170" height="170" role="img" aria-label="Dreieck"><polygon points="${pts}" fill="${COL[t.col]}" stroke="#0a1626" stroke-width="2"/>${spots.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff"/>`).join('')}</svg>`;
  }
  const makeStim = () => ({ up: Math.random() < 0.5, col: pick(Object.keys(COL)), n: rnd(1, 3) });

  Modules.register({
    id: 'skt', group: 'aufmerksamkeit', title: 'Dreieckstest', testMinutes: 4, _stim: makeStim, _rules: RULES,
    blurb: 'Dreiecke nach einer Regel links oder rechts einsortieren. Die Regel wechselt immer wieder.',
    rules: [
      'Oben steht die aktuelle Regel. Du siehst ein Dreieck mit Farbe, Ausrichtung und Punkten.',
      'Entscheide nach der Regel: Linke Pfeiltaste (oder Knopf „Links“) oder rechte Pfeiltaste („Rechts“).',
      'Nach einigen Dreiecken wechselt die Regel. Beim Wechsel erscheint kurz „Neue Regel“. Lies sie sofort.',
      'Es zählt Tempo und Genauigkeit. Falsche Antworten kosten Punkte.'
    ],
    tip: 'Lies bei jedem Wechsel die Regel ganz. Die meisten Fehler passieren in den ersten Dreiecken nach einem Wechsel, weil die alte Regel noch im Kopf ist.',
    test: { duration: 180 },

    run(root, cfg, done) {
      const duration = cfg.duration || 180;
      const st = { c: 0, w: 0, left: 0, rule: null, stim: null, times: [], post: { n: 0, w: 0 } };
      let timer = null, to = null, since = 0, nextAt = 0, locked = false, t0 = 0;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div><div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="qtext" id="rule" style="min-height:3em"></div><div id="fig" style="margin:6px auto"></div>
        <div class="m-opts" style="grid-template-columns:1fr 1fr;max-width:420px;margin:0 auto"><button class="m-opt" type="button" data-s="L"><span class="k">←</span><span>Links</span></button><button class="m-opt" type="button" data-s="R"><span class="k">→</span><span>Rechts</span></button></div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function newRule() {
        let r; do { r = pick(RULES); } while (st.rule && r.id === st.rule.id);
        st.rule = r; since = 0; nextAt = rnd(6, 11); st.post = { n: 0, w: 0, open: true };
        $('#rule').innerHTML = `<span style="display:block"><small style="color:var(--amber);display:block">Neue Regel</small>${r.txt}</span>`;
      }
      function show() {
        if (since >= nextAt) newRule();
        st.stim = makeStim(); $('#fig').innerHTML = svg(st.stim); locked = false; t0 = performance.now();
      }
      function answer(side) {
        if (locked) return; locked = true;
        const ok = (side === 'L') === st.rule.f(st.stim);
        st.times.push((performance.now() - t0) / 1000); since++;
        if (st.post.open && st.post.n < 3) { st.post.n++; if (!ok) st.post.w++; if (st.post.n === 3) { st.left += st.post.w; } }
        ok ? st.c++ : st.w++;
        $('#c').textContent = st.c; $('#w').textContent = st.w;
        const btn = root.querySelector(`[data-s="${side}"]`); btn.classList.add(ok ? 'right' : 'wrong');
        to = setTimeout(() => { btn.classList.remove('right', 'wrong'); show(); }, ok ? 120 : 450);
      }
      const onClick = (e) => { const b = e.target.closest('.m-opt'); if (b) answer(b.dataset.s); };
      const onKey = (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); answer('L'); } else if (e.key === 'ArrowRight') { e.preventDefault(); answer('R'); } };
      root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
      function cleanup() { clearInterval(timer); clearTimeout(to); document.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); }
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
