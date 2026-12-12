/* Modul: Figuren drehen – Welche Figur ist nur gedreht und nicht gespiegelt? */
(() => {
  const { rnd, pick, shuffle } = U;
  const GRID = 5;

  const norm = (cells) => {
    const mr = Math.min(...cells.map(c => c[0])), mc = Math.min(...cells.map(c => c[1]));
    return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const str = (cells) => norm(cells).map(c => c.join('')).join('|');
  const rot = (cells) => norm(cells.map(([r, c]) => [c, -r]));
  const mirror = (cells) => norm(cells.map(([r, c]) => [r, -c]));
  const rotN = (cells, k) => { let c = cells; for (let i = 0; i < k; i++) c = rot(c); return c; };

  function randomShape(n) {
    for (let tries = 0; tries < 200; tries++) {
      const cells = [[0, 0]], set = new Set(['0,0']);
      while (cells.length < n) {
        const [r, c] = pick(cells), [dr, dc] = pick([[0, 1], [0, -1], [1, 0], [-1, 0]]);
        const k = (r + dr) + ',' + (c + dc);
        if (!set.has(k)) { set.add(k); cells.push([r + dr, c + dc]); }
      }
      const s = norm(cells);
      const h = Math.max(...s.map(c => c[0])) + 1, w = Math.max(...s.map(c => c[1])) + 1;
      if (h > 4 || w > 4) continue;
      const rots = new Set([0, 1, 2, 3].map(k => str(rotN(s, k))));
      if (rots.has(str(mirror(s)))) continue;            // nur Figuren, die sich von ihrem Spiegelbild unterscheiden
      return s;
    }
    return norm([[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 2]]);
  }

  function makeTask(level) {
    const n = { leicht: 6, mittel: 7, schwer: 8 }[level];
    const shape = randomShape(n);
    const turn = pick([1, 2, 3]);
    const right = rotN(shape, turn);
    const m = mirror(shape);
    const ks = shuffle([0, 1, 2, 3]);
    const wrong = []; const seen = new Set([str(right)]);
    for (const k of ks) { const w = rotN(m, k); if (!seen.has(str(w))) { seen.add(str(w)); wrong.push(w); } if (wrong.length === 3) break; }
    if (wrong.length < 3) return makeTask(level);
    const options = shuffle([{ c: right, ok: true }, ...wrong.map(c => ({ c, ok: false }))]);
    return { shape, options, answer: options.findIndex(o => o.ok) };
  }

  function svg(cells, size = 4) {
    const s = 22;
    return `<svg viewBox="0 0 ${size * s} ${size * s}" class="fig" aria-hidden="true">${cells.map(([r, c]) => `<rect x="${c * s + 1}" y="${r * s + 1}" width="${s - 2}" height="${s - 2}" rx="3" fill="#cfe3f7"/>`).join('')}</svg>`;
  }

  const PACE = { leicht: 9, mittel: 13, schwer: 18 };
  const CAP = { leicht: 75, mittel: 100, schwer: 100 };

  Modules.register({
    id: 'rotation', group: 'raum', title: 'Figuren drehen', testMinutes: 3,
    _make: makeTask, _norm: norm, _str: str, _rotN: rotN, _mirror: mirror,
    blurb: 'Mentale Rotation: Erkenne, welche Figur nur gedreht ist und welche zusätzlich gespiegelt wurde.',
    rules: [
      'Links siehst du eine Figur aus Quadraten.',
      'Unter den vier Antworten ist genau eine, die nur gedreht ist. Die anderen sind Spiegelbilder, auch wenn sie ähnlich aussehen.',
      'Wähle die Figur, die du durch reines Drehen auf die Ausgangsfigur bringen kannst.',
      'Drehen ist hier nur in der Ebene erlaubt, also nicht umklappen.'
    ],
    tip: 'Such eine auffällige Stelle der Figur (zum Beispiel eine Ecke oder eine Lücke) und verfolge sie von der Ausgangsfigur zu jeder Antwort.',
    options: [
      { id: 'level', label: 'Schwierigkeit', choices: [{ v: 'leicht', label: 'Leicht', sub: '6 Felder, max. Note C' }, { v: 'mittel', label: 'Mittel', sub: '7 Felder' }, { v: 'schwer', label: 'Schwer', sub: '8 Felder' }] },
      { id: 'duration', label: 'Dauer', choices: [{ v: 90, label: '1,5 Min.' }, { v: 150, label: '2,5 Min.' }, { v: 210, label: '3,5 Min.' }] }
    ],
    defaults: { level: 'mittel', duration: 150 },
    test: { level: 'mittel', duration: 180 },

    run(root, cfg, done) {
      const level = cfg.level || 'mittel', duration = cfg.duration || 150;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="m-ctx">Welche Figur ist nur gedreht (nicht gespiegelt)?</div>
        <div class="figref" id="ref"></div><div class="cubes" id="opts"></div><div class="m-hint">Tasten 1–4 oder anklicken</div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;
      function next() {
        st.task = Store.fresh('rotation', () => makeTask(level), t => str(t.shape));
        $('#ref').innerHTML = svg(st.task.shape);
        $('#opts').innerHTML = st.task.options.map((o, i) => `<button class="cubebtn" type="button" data-i="${i}"><span class="k">${i + 1}</span>${svg(o.c)}</button>`).join('');
        st.t0 = performance.now(); locked = false;
      }
      function choose(i) {
        if (locked) return; locked = true;
        const btns = root.querySelectorAll('.cubebtn'), ok = i === st.task.answer;
        st.times.push((performance.now() - st.t0) / 1000);
        btns[i].classList.add(ok ? 'right' : 'wrong');
        if (!ok) btns[st.task.answer].classList.add('right');
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        to = setTimeout(next, ok ? 200 : 800);
      }
      const onClick = (e) => { const b = e.target.closest('.cubebtn'); if (b) choose(Number(b.dataset.i)); };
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
          const score = Math.min(CAP[level], Math.max(0, st.correct - st.wrong * 0.33) / (duration / PACE[level]) * 100);
          done({ score, stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Aufgabe', value: U.fmtNum(avg) + ' s' }] });
        }
      }, 100);
      next();
      return cleanup;
    }
  });
})();
