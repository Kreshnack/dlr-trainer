/* Modul: Zahlenreihen und Logik – die nächste Zahl der Reihe finden. */
(() => {
  const { rnd, pick } = U;
  const build = (len, f) => Array.from({ length: len }, (_, i) => f(i));

  const T = {
    arith() { const d = pick([-1, 1]) * rnd(2, 15); const a = d < 0 ? rnd(Math.abs(d) * 7 + 3, Math.abs(d) * 7 + 60) : rnd(3, 70); return build(7, i => a + d * i); },
    geom() { const a = rnd(2, 5), r = pick([2, 3]); return build(6, i => a * Math.pow(r, i)); },
    alt2() {
      const a = rnd(2, 40), p = rnd(2, 12), b = rnd(60, 120), q = pick([-1, 1]) * rnd(3, 15);
      return build(8, i => (i % 2 === 0 ? a + p * (i / 2) : b + q * ((i - 1) / 2)));
    },
    diffinc() { const a = rnd(1, 20), d0 = rnd(1, 4), k = rnd(1, 3); const arr = [a]; for (let i = 1; i < 7; i++) arr.push(arr[i - 1] + d0 + k * (i - 1)); return arr; },
    sqplus() { const s = rnd(1, 6), c = rnd(-4, 6); return build(7, i => (s + i) * (s + i) + c); },
    fib() { const x = [rnd(1, 6), rnd(2, 9)]; for (let i = 2; i < 7; i++) x.push(x[i - 1] + x[i - 2]); return x; },
    double() { const c = pick([-2, -1, 1, 2, 3]), x = [rnd(2, 6)]; for (let i = 1; i < 6; i++) x.push(2 * x[i - 1] + c); return x; },
    alternop() { const a = rnd(2, 9), s = rnd(2, 6); const x = [s]; for (let i = 1; i < 7; i++) x.push(i % 2 ? x[i - 1] + a : x[i - 1] * 2); return x; },
    primes() { const P = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61]; const s0 = rnd(0, 9); return P.slice(s0, s0 + 7); },
    third() { const x = [rnd(1, 9)]; let d = rnd(1, 3), e = rnd(1, 2); for (let i = 1; i < 7; i++) { x.push(x[i - 1] + d); d += e; e += 1; } return x; },
    fibplus() { const c = pick([-2, -1, 1, 2, 3]), x = [rnd(1, 5), rnd(2, 7)]; for (let i = 2; i < 7; i++) x.push(x[i - 1] + x[i - 2] + c); return x; },
    interleave() { const s0 = rnd(1, 4), t0 = rnd(1, 3); return build(8, i => (i % 2 === 0 ? Math.pow(s0 + i / 2, 2) : Math.pow(t0 + (i - 1) / 2, 3))); },
    mulalt() { let x; do { const a = rnd(2, 7), c = rnd(1, 5); x = [a]; for (let i = 1; i < 7; i++) x.push(i % 2 ? x[i - 1] * 2 : x[i - 1] - c); } while (x.some(v => v <= 0)); return x; },
    cubes() { const s = rnd(1, 3); return build(6, i => Math.pow(s + i, 3)); },
    twostep() { const a = rnd(2, 9), b = rnd(2, 9), s = rnd(1, 30); const x = [s]; for (let i = 1; i < 8; i++) x.push(x[i - 1] + (i % 2 ? a : a + b)); return x; }
  };
  const LEVELS = {
    leicht: [T.arith, T.geom, T.twostep],
    mittel: [T.arith, T.geom, T.alt2, T.diffinc, T.sqplus, T.fib, T.double],
    schwer: [T.alt2, T.diffinc, T.fib, T.double, T.alternop, T.cubes, T.twostep, T.sqplus]
  };
  LEVELS.test = [T.alt2, T.diffinc, T.fib, T.fibplus, T.double, T.alternop, T.cubes, T.twostep, T.sqplus, T.primes, T.third, T.interleave, T.mulalt];   // nur schwere Typen, gemischt
  const PACE = { leicht: 12, mittel: 20, schwer: 28, test: 26 };
  const CAP = { leicht: 75, mittel: 100, schwer: 100, test: 100 };

  function makeTask(level) {
    const arr = pick(LEVELS[level])();
    const ans = arr[arr.length - 1], seq = arr.slice(0, -1);
    const last = seq[seq.length - 1], dif = last - seq[seq.length - 2];
    const cand = U.shuffle([ans + 1, ans - 1, ans + 2, ans - 2, last + dif, last + 2 * dif, ans + 10, ans - 10, ans * 2, last + 1, last - 1])
      .filter((v, i, a) => v !== ans && a.indexOf(v) === i && v > -1000);
    const options = U.shuffle([ans, ...cand.slice(0, 3)]);
    return { seq, ans, options };
  }

  Modules.register({
    id: 'logik', group: 'rechnen', title: 'Zahlenreihen & Logik', testMinutes: 5, _make: (l) => makeTask(l),
    blurb: 'Regeln in Zahlenreihen erkennen und die nächste Zahl bestimmen.',
    rules: [
      'Du siehst eine Zahlenreihe mit einer fehlenden Zahl am Ende.',
      'Wähle aus vier Möglichkeiten die passende Zahl (Maus oder Tasten 1 bis 4).',
      'Hinter den Reihen stecken zum Beispiel feste Schritte, wechselnde Regeln, Quadratzahlen oder Summen der letzten Zahlen.',
      'Falsche Antworten kosten etwas Punkte. Rate nur, wenn du die Regel nicht findest.'
    ],
    tip: 'Prüfe zuerst die Unterschiede zwischen den Zahlen. Wenn sie sich nicht gleichmäßig ändern, schau auf jede zweite Zahl getrennt.',
    test: { level: 'test', duration: 300 },

    run(root, cfg, done) {
      const level = cfg.level || 'mittel', duration = cfg.duration || 180;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="m-ctx">Welche Zahl setzt die Reihe fort?</div>
        <div class="m-q seq" id="q"></div><div class="m-opts" id="opts"></div>
        <div class="m-hint">Tasten 1–4 oder anklicken</div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function next() {
        st.task = Store.fresh('logik', () => makeTask(level), t => t.seq.join(','));
        $('#q').innerHTML = st.task.seq.join(' &nbsp;·&nbsp; ') + ' &nbsp;·&nbsp; <span class="qm">?</span>';
        $('#opts').innerHTML = st.task.options.map((o, i) => `<button class="m-opt" type="button" data-i="${i}"><span class="k">${i + 1}</span>${o}</button>`).join('');
        st.t0 = performance.now(); locked = false;
      }
      function choose(i) {
        if (locked) return; locked = true;
        const btn = root.querySelectorAll('.m-opt')[i], ok = st.task.options[i] === st.task.ans;
        st.times.push((performance.now() - st.t0) / 1000);
        btn.classList.add(ok ? 'right' : 'wrong');
        if (!ok) root.querySelectorAll('.m-opt').forEach((b, k) => { if (st.task.options[k] === st.task.ans) b.classList.add('right'); });
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        to = setTimeout(next, ok ? 180 : 600);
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
          const total = st.correct + st.wrong;
          const avg = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0;
          const target = duration / PACE[level];
          const score = Math.min(CAP[level], Math.max(0, st.correct - st.wrong * (level === 'test' ? 1 : 0.35)) / target * 100);
          done({
            score,
            stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Reihe', value: U.fmtNum(avg) + ' s' }]
          });
        }
      }, 100);
      next();
      return cleanup;
    }
  });
})();
