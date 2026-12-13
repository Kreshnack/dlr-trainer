/* Modul: Kurvenzählen (angelehnt an den DLR-Test „Pfadfigur“): Links- oder Rechtskurven einer Route zählen. */
(() => {
  const { rnd, pick, shuffle } = U;
  const VW = 520, VH = 380, MARGIN = 28;

  function segDist(a, b, c, d) {   // kleinster Abstand zweier Strecken ab und cd (0 bei Kreuzung)
    const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return 0;
    const pd = (p, s1, s2) => { const dx = s2[0] - s1[0], dy = s2[1] - s1[1], l2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((p[0] - s1[0]) * dx + (p[1] - s1[1]) * dy) / l2)); return Math.hypot(p[0] - s1[0] - t * dx, p[1] - s1[1] - t * dy); };
    return Math.min(pd(a, c, d), pd(b, c, d), pd(c, a, b), pd(d, a, b));
  }

  /* Zufällige, sich nicht kreuzende Linie aus schrägen Strecken mit beliebigen Kurvenwinkeln.
     Gezählt wird aus Sicht der Fahrenden: Drehung gegen den Uhrzeigersinn auf dem Bild = Linkskurve. */
  function makeRoute(nTurns) {
    for (let tries = 0; tries < 1500; tries++) {
      let x = rnd(110, VW - 110), y = rnd(90, VH - 90), ang = Math.random() * 360;
      const pts = [[x, y]]; let left = 0, right = 0, ok = true;
      for (let seg = 0; seg <= nTurns && ok; seg++) {
        const len = rnd(55, 115), rad = ang * Math.PI / 180;
        x += Math.cos(rad) * len; y += Math.sin(rad) * len;
        x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10;
        if (x < MARGIN || y < MARGIN || x > VW - MARGIN || y > VH - MARGIN) { ok = false; break; }
        const n = pts.length;
        for (let i = 0; i < n - 2; i++) if (segDist(pts[i], pts[i + 1], pts[n - 1], [x, y]) < 16) { ok = false; break; }
        if (!ok) break;
        pts.push([x, y]);
        if (seg < nTurns) {
          const turn = rnd(32, 125), right_ = Math.random() < 0.5;   // y zeigt nach unten: positiver Winkel = Drehung im Uhrzeigersinn = rechts
          ang += right_ ? turn : -turn; right_ ? right++ : left++;
        }
      }
      if (ok && left > 0 && right > 0) return { pts, left, right };
    }
    return makeRoute(nTurns);
  }

  function makeTask() {
    const r = makeRoute(rnd(6, 10));
    const askLeft = Math.random() < 0.5;
    const ans = askLeft ? r.left : r.right;
    const cands = [ans + 1, ans - 1, ans + 2, ans - 2, askLeft ? r.right : r.left, r.left + r.right].filter(v => v >= 0 && v !== ans);
    const opts = shuffle([ans, ...shuffle([...new Set(cands)]).slice(0, 3)]);
    return { route: r, askLeft, ans, opts, key: r.pts.map(p => p.join('.')).join('-') };
  }

  function svg(r) {
    const P = r.pts, path = P.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    const [ex, ey] = P[P.length - 1], [bx, by] = P[P.length - 2];
    const ang = Math.atan2(ey - by, ex - bx) * 180 / Math.PI;
    return `<svg viewBox="0 0 ${VW} ${VH}" class="wfg" role="img" aria-label="Linie">
      <path d="${path}" fill="none" stroke="#cfe3f7" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      <g transform="translate(${ex} ${ey}) rotate(${ang})"><path d="M-9 -10 L11 0 L-9 10 Z" fill="#f2a900"/></g></svg>`;
  }

  Modules.register({
    id: 'wfg', group: 'raum', title: 'Kurvenzählen', testMinutes: 3, _make: makeTask, _route: makeRoute,
    blurb: 'Räumliche Orientierung: Links- oder Rechtskurven einer Route zählen, so wie die Fahrenden sie erleben.',
    rules: [
      'Du siehst eine Linie mit schrägen Abschnitten. Sie beginnt einfach irgendwo, der gelbe Pfeil zeigt das Ende und die Richtung.',
      'Stell dir vor, du fährst die Linie bis zum Pfeil entlang. Gezählt werden die Kurven aus deiner Sicht, nicht die auf dem Bild.',
      'Oben steht ein großes L (Linkskurven zählen) oder ein großes R (Rechtskurven zählen). Wähle die richtige Anzahl.',
      'Falsche Antworten kosten Punkte. Die Routen werden zufällig erzeugt und wiederholen sich nicht.'
    ],
    tip: 'Fahre die Linie mit dem Finger nach und zähle laut nur die gefragte Kurvenart. Achte darauf, dass sich links und rechts mit der Fahrtrichtung ändern, nicht mit dem Bild.',
    extra: '<div class="tipbox" style="margin:14px 0"><b>Wichtig: Was bedeuten L und R?</b><p><b style="color:#d98a00;font-size:1.3em">L</b> = zähle die <b>Linkskurven</b> der Route.<br><b style="color:#d98a00;font-size:1.3em">R</b> = zähle die <b>Rechtskurven</b> der Route.<br>Gezählt wird aus Sicht der Fahrenden vom Anfang der Linie bis zum gelben Pfeil. Jeder Knick zählt, ob flach oder spitz. Dann wählst du die passende Zahl.</p></div>',
    test: { duration: 180 },

    run(root, cfg, done) {
      const duration = cfg.duration || 180;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c">0</b><span>Beantwortet</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="qtext" id="q" style="min-height:1.2em"></div><div class="wfgbox" id="fig"></div>
        <div class="m-opts wfgopts" id="opts" style="max-width:560px;margin-left:auto;margin-right:auto"></div><div class="m-hint">Anklicken oder Tasten 1–4 (von links nach rechts)</div></div>`;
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
        btns[i].classList.add('picked');
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct + st.wrong;
        to = setTimeout(next, 200);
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
