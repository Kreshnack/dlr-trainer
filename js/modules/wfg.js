/* Modul: Kurvenzählen (angelehnt an den DLR-Test „Pfadfigur“): Links- oder Rechtskurven einer Route zählen. */
(() => {
  const { rnd, pick, shuffle } = U;
  const W = 11, H = 8;
  const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];     // Norden, Osten, Süden, Westen (y wächst nach unten)

  /* Zufällige, sich nicht kreuzende Route mit 90°-Kurven. Gezählt wird aus Sicht der Fahrenden. */
  function makeRoute(nTurns) {
    for (let tries = 0; tries < 400; tries++) {
      let x = rnd(2, W - 3), y = rnd(2, H - 3), d = rnd(0, 3);
      const pts = [[x, y]], seen = new Set([x + ',' + y]);
      let left = 0, right = 0, ok = true;
      for (let seg = 0; seg <= nTurns && ok; seg++) {
        const len = rnd(1, 3);
        for (let k = 0; k < len; k++) {
          x += DIRS[d][0]; y += DIRS[d][1];
          if (x < 0 || y < 0 || x >= W || y >= H || seen.has(x + ',' + y)) { ok = false; break; }
          seen.add(x + ',' + y);
        }
        if (!ok) break;
        pts.push([x, y]);
        if (seg < nTurns) { const turnRight = Math.random() < 0.5; d = (d + (turnRight ? 1 : 3)) % 4; turnRight ? right++ : left++; }
      }
      if (ok && left > 0 && right > 0) return { pts, left, right, dir: d };
    }
    return makeRoute(nTurns);
  }

  function makeTask() {
    const r = makeRoute(rnd(7, 12));
    const askLeft = Math.random() < 0.5;
    const ans = askLeft ? r.left : r.right;
    const cands = [ans + 1, ans - 1, ans + 2, ans - 2, askLeft ? r.right : r.left, r.left + r.right].filter(v => v >= 0 && v !== ans);
    const opts = shuffle([ans, ...shuffle([...new Set(cands)]).slice(0, 3)]);
    return { route: r, askLeft, ans, opts, key: r.pts.map(p => p.join('.')).join('-') };
  }

  function svg(r) {
    const s = 44, pad = 20, w = (W - 1) * s + pad * 2, h = (H - 1) * s + pad * 2;
    const P = r.pts.map(([x, y]) => [pad + x * s, pad + y * s]);
    const path = P.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    const [ex, ey] = P[P.length - 1], [bx, by] = P[P.length - 2];
    const ang = Math.atan2(ey - by, ex - bx) * 180 / Math.PI;
    return `<svg viewBox="0 0 ${w} ${h}" class="wfg" role="img" aria-label="Route">
      <path d="${path}" fill="none" stroke="#cfe3f7" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${P[0][0]}" cy="${P[0][1]}" r="8" fill="#4fe0a0"/>
      <g transform="translate(${ex} ${ey}) rotate(${ang})"><path d="M-9 -10 L11 0 L-9 10 Z" fill="#f2a900"/></g></svg>`;
  }

  Modules.register({
    id: 'wfg', group: 'raum', title: 'Kurvenzählen', testMinutes: 3, _make: makeTask, _route: makeRoute,
    blurb: 'Räumliche Orientierung: Links- oder Rechtskurven einer Route zählen, so wie die Fahrenden sie erleben.',
    rules: [
      'Du siehst eine Route. Der grüne Punkt ist der Start, der gelbe Pfeil das Ziel.',
      'Stell dir vor, du fährst die Route vom Start zum Ziel. Gezählt werden die Kurven aus deiner Sicht, nicht die auf dem Bild.',
      'Oben steht ein großes L (Linkskurven zählen) oder ein großes R (Rechtskurven zählen). Wähle die richtige Anzahl.',
      'Falsche Antworten kosten Punkte. Die Routen werden zufällig erzeugt und wiederholen sich nicht.'
    ],
    tip: 'Fahre die Route mit dem Finger nach und zähle laut nur die gefragte Kurvenart. Achte darauf, dass sich links und rechts mit der Fahrtrichtung ändern, nicht mit dem Bild.',
    extra: '<div class="tipbox" style="margin:14px 0"><b>Wichtig: Was bedeuten L und R?</b><p><b style="color:#d98a00;font-size:1.3em">L</b> = zähle die <b>Linkskurven</b> der Route.<br><b style="color:#d98a00;font-size:1.3em">R</b> = zähle die <b>Rechtskurven</b> der Route.<br>Gezählt wird aus Sicht der Fahrenden vom grünen Start bis zum gelben Pfeil. Dann wählst du die passende Zahl.</p></div>',
    test: { duration: 180 },

    run(root, cfg, done) {
      const duration = cfg.duration || 180;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="qtext" id="q" style="min-height:1.2em"></div><div class="wfgbox" id="fig"></div>
        <div class="m-opts" id="opts" style="max-width:560px;margin-left:auto;margin-right:auto"></div><div class="m-hint">Anklicken oder Tasten 1–4 (von links nach rechts)</div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;
      function next() {
        st.task = Store.fresh('wfg', makeTask, t => t.key);
        $('#q').innerHTML = `<span style="font-size:3.2rem;font-weight:800;color:var(--amber);line-height:1">${st.task.askLeft ? 'L' : 'R'}</span>`;
        $('#fig').innerHTML = svg(st.task.route);
        $('#opts').innerHTML = st.task.opts.map((o, i) => `<button class="m-opt" type="button" data-i="${i}"><span style="width:100%;text-align:center;font-size:1.4rem">${o}</span></button>`).join('');
        st.t0 = performance.now(); locked = false;
      }
      function choose(i) {
        if (locked) return; locked = true;
        const btns = root.querySelectorAll('.m-opt'), ok = st.task.opts[i] === st.task.ans;
        st.times.push((performance.now() - st.t0) / 1000);
        btns[i].classList.add(ok ? 'right' : 'wrong');
        if (!ok) btns[st.task.opts.indexOf(st.task.ans)].classList.add('right');
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        to = setTimeout(next, ok ? 200 : 1100);
      }
      const onClick = (e) => { const b = e.target.closest('.m-opt'); if (b) choose(Number(b.dataset.i)); };
      const onKey = (e) => { const n = Number(e.key); if (n >= 1 && n <= 4) choose(n - 1); };
      root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
      function cleanup() { clearInterval(timer); clearTimeout(to); document.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); }
      timer = setInterval(() => {
        const left = Math.max(0, endAt - performance.now());
        $('#t').textContent = U.fmtTime(left / 1000);
        $('#bar').firstElementChild.style.width = (left / (duration * 1000) * 100) + '%';
        $('#bar').classList.toggle('low', left < 15000);
        if (left <= 0) {
          cleanup();
          const total = st.correct + st.wrong, avg = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0;
          const score = Math.max(0, st.correct - st.wrong) / (duration / 16) * 100;
          done({ score, stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Route', value: U.fmtNum(avg) + ' s' }] });
        }
      }, 100);
      next();
      return cleanup;
    }
  });
})();
