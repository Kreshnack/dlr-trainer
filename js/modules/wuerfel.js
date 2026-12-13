/* Modul: Würfelnetze – Welcher Würfel lässt sich aus dem Netz falten?
   Das Netz wird mathematisch gefaltet (Drehmatrizen), die richtige Antwort ist daher immer korrekt. */
(() => {
  const { rnd, pick, shuffle } = U;

  /* ---- Seiten tragen 1 bis 6 Punkte. Die Lage der Punkte ist bei jeder Darstellung anders; entscheidend ist nur die Anzahl. ---- */
  /* Punktlagen in einer 40×40-Fläche; proj rechnet auf Bildschirmmaße um, damit sich Punkte auch in der Schrägansicht nicht berühren. */
  const dotPts = (n, proj, minD) => {
    for (let k = 0; k < 12; k++) {
      const pts = [];
      for (let tries = 0; tries < 600 && pts.length < n; tries++) {
        const x = 7 + Math.random() * 26, y = 7 + Math.random() * 26, P = proj(x, y);
        if (pts.every(q => Math.hypot(q.P[0] - P[0], q.P[1] - P[1]) >= minD)) pts.push({ x, y, P });
      }
      if (pts.length === n) return pts;
      minD *= 0.93;
    }
    return [];
  };
  /* ---- die elf Würfelnetze als [Zeile, Spalte] ---- */
  const NETS = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) NETS.push([[0, a], [1, 0], [1, 1], [1, 2], [1, 3], [2, b]]);
  [1, 2, 3].forEach(c => NETS.push([[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, c]]));
  NETS.push([[0, 0], [0, 1], [1, 1], [1, 2], [2, 2], [2, 3]]);
  NETS.push([[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [1, 4]]);

  /* ---- Falten: Drehmatrizen für den Schritt in die vier Nachbarrichtungen (Falten nach unten, bedruckte Seite außen) ---- */
  const MAT = {
    E: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    W: [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    N: [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    S: [[1, 0, 0], [0, 0, -1], [0, 1, 0]]
  };
  const DIRS = [['E', 0, 1], ['W', 0, -1], ['N', -1, 0], ['S', 1, 0]];
  const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const mul = (A, B) => A.map((_, i) => B[0].map((_, j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
  const key = (n) => n.join(',');

  /* Gibt je Zelle die Außennormale (Richtung der Würfelfläche) zurück, oder null, wenn das kein gültiges Netz ist. */
  function fold(cells) {
    const idx = new Map(cells.map((c, i) => [c[0] + ',' + c[1], i]));
    const R = new Array(cells.length).fill(null);
    R[0] = I3;
    const queue = [0];
    while (queue.length) {
      const i = queue.shift();
      for (const [d, dr, dc] of DIRS) {
        const j = idx.get((cells[i][0] + dr) + ',' + (cells[i][1] + dc));
        if (j === undefined || R[j]) continue;
        R[j] = mul(R[i], MAT[d]);
        queue.push(j);
      }
    }
    if (R.some(r => !r)) return null;
    const normals = R.map(r => [r[0][2], r[1][2], r[2][2]]);
    return new Set(normals.map(key)).size === 6 ? normals : null;
  }

  /* ---- Die 24 Drehungen des Würfels ---- */
  const ROT = [];
  (function () {
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const p of perms) for (let s = 0; s < 8; s++) {
      const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let r = 0; r < 3; r++) m[r][p[r]] = (s >> r) & 1 ? -1 : 1;
      const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      if (det === 1) ROT.push(m);
    }
  })();
  const SLOTS = [[0, 0, 1], [0, -1, 0], [1, 0, 0]];            // oben, links, rechts (Blick von (1,−1,1))
  const tmul = (Q, s) => [0, 1, 2].map(i => Q[0][i] * s[0] + Q[1][i] * s[1] + Q[2][i] * s[2]); // Q^T · s

  /* ---- Netz drehen/spiegeln und auf (0,0) verschieben ---- */
  function transform(cells) {
    let c = cells.map(x => x.slice());
    const k = rnd(0, 3), flip = Math.random() < 0.5;
    for (let i = 0; i < k; i++) c = c.map(([r, q]) => [q, -r]);
    if (flip) c = c.map(([r, q]) => [r, -q]);
    const mr = Math.min(...c.map(x => x[0])), mc = Math.min(...c.map(x => x[1]));
    c = c.map(([r, q]) => [r - mr, q - mc]);
    // Basiszelle (Index 0) bleibt die erste Zelle; die Faltung ist von der Wahl unabhängig
    return c;
  }

  /* ---- Aufgabe erzeugen ---- */
  function makeTask(level) {
    const cells = transform(pick(NETS));
    const normals = fold(cells);
    const perm = shuffle([0, 1, 2, 3, 4, 5]);                    // Symbol je Zelle
    const symAt = {};
    normals.forEach((n, i) => { symAt[key(n)] = perm[i]; });
    const opp = {};
    normals.forEach((n) => { opp[symAt[key(n)]] = symAt[key(n.map(v => -v))]; });

    const view = (Q) => SLOTS.map(s => symAt[key(tmul(Q, s))]);
    const validSet = new Set(ROT.map(Q => view(Q).join('')));
    const correct = view(pick(ROT));

    // alle ungültigen Dreiertupel aus verschiedenen Symbolen
    const invalid = [];
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
      if (a === b || b === c || a === c) continue;
      if (!validSet.has('' + a + b + c)) invalid.push([a, b, c]);
    }
    const cs = new Set(correct);
    const mirror = invalid.filter(t => t.every(x => cs.has(x)));
    const withOpp = invalid.filter(t => !t.every(x => cs.has(x)) && (opp[t[0]] === t[1] || opp[t[0]] === t[2] || opp[t[1]] === t[2]));
    const other = invalid.filter(t => !mirror.includes(t) && !withOpp.includes(t));
    const take = (arr, n) => shuffle(arr).slice(0, n);
    let wrong = [];
    if (level === 'leicht') wrong = [...take(withOpp, 2), ...take(other, 1)];
    else if (level === 'mittel') wrong = [...take(mirror, 1), ...take(withOpp, 1), ...take(other, 1)];
    else wrong = [...take(mirror, 2), ...take(other, 1)];
    for (const pool of [mirror, other, withOpp]) { while (wrong.length < 3) { const t = pool.find(x => !wrong.includes(x)); if (!t) break; wrong.push(t); } }
    const options = shuffle([{ t: correct, ok: true }, ...wrong.slice(0, 3).map(t => ({ t, ok: false }))]);
    const pat = [0, 1, 2, 3, 4, 5].map(n => dotPts(n + 1, (x, y) => [x, y], 11.5));   // feste Punktverteilung je Seite, überall gleich
    return { cells, perm, pat, options, answer: options.findIndex(o => o.ok), validCount: validSet.size, correct };
  }

  /* ---- Zeichnen ---- */
  function netSvg(task) {
    const rows = Math.max(...task.cells.map(c => c[0])) + 1, cols = Math.max(...task.cells.map(c => c[1])) + 1, s = 46, pad = 4;
    const g = task.cells.map(([r, c], i) => `<g transform="translate(${pad + c * s},${pad + r * s}) scale(${s / 40})"><rect width="40" height="40" fill="#1b3552" stroke="#7f98b5" stroke-width="1"/>${task.pat[task.perm[i]].map(d => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="4.2" fill="#fff"/>`).join('')}</g>`).join('');
    return `<svg class="net" viewBox="0 0 ${cols * s + pad * 2} ${rows * s + pad * 2}" style="max-width:${cols * s * 1.25}px" aria-label="Würfelnetz">${g}</svg>`;
  }
  function cubeSvg(t, pat) {
    const s = 52, h = 0.866 * s;
    const face = (P0, A, B, sym, fill) => {
      const pts = [P0, [P0[0] + A[0], P0[1] + A[1]], [P0[0] + A[0] + B[0], P0[1] + A[1] + B[1]], [P0[0] + B[0], P0[1] + B[1]]].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="${fill}" stroke="#08111c" stroke-width="2" stroke-linejoin="round"/>${pat[sym].map(d => `<circle cx="${(P0[0] + A[0] * d.x / 40 + B[0] * d.y / 40).toFixed(1)}" cy="${(P0[1] + A[1] * d.x / 40 + B[1] * d.y / 40).toFixed(1)}" r="3.3" fill="#fff"/>`).join('')}`;
    };
    return `<svg viewBox="-62 -62 124 124" class="cube" aria-hidden="true">
      ${face([-h, -s / 2], [h, -s / 2], [h, s / 2], t[0], '#2d5380')}
      ${face([-h, -s / 2], [h, s / 2], [0, s], t[1], '#1f3b5c')}
      ${face([0, 0], [h, -s / 2], [0, s], t[2], '#162c47')}</svg>`;
  }

  const PACE = { leicht: 18, mittel: 25, schwer: 22 };
  const CAP = { leicht: 75, mittel: 100, schwer: 100 };

  Modules.register({
    id: 'wuerfel', group: 'raum', title: 'Würfelnetze', testMinutes: 4,
    _fold: fold, _nets: NETS, _make: makeTask, _rot: ROT, _net: (t) => netSvg(t), _cube: (o, t) => cubeSvg(o, t.pat),
    blurb: 'Räumliches Vorstellungsvermögen: Ein Würfelnetz im Kopf zusammenfalten und den passenden Würfel erkennen.',
    rules: [
      'Links siehst du ein ausgebreitetes Würfelnetz mit sechs Seiten, die 1 bis 6 Punkte tragen. Die Punkte sind außen auf dem Würfel. Sie sind auf jeder Seite unregelmäßig verteilt, auf dem Netz und auf den Würfeln siehst du aber dieselbe Verteilung. Entscheidend ist die Anzahl.',
      'Stell dir vor, du faltest das Netz zu einem Würfel.',
      'Wähle den Würfel, der aus diesem Netz entstehen kann. Der Würfel darf dabei beliebig gedreht sein.',
      'Es sind jeweils drei sichtbare Seiten gezeigt: oben, links und rechts.'
    ],
    tip: 'Suche zuerst Seiten, die im Netz gegenüberliegen (durch eine Zelle getrennt in einer Reihe). Die können nie zusammen sichtbar sein. Dann prüfst du, welche Seiten an einer Ecke zusammenstoßen und in welcher Reihenfolge. Erkenne die Seiten an der Anzahl der Punkte und an ihrer Verteilung.',
    test: { level: 'schwer', duration: 240 },

    run(root, cfg, done) {
      const level = cfg.level || 'mittel', duration = cfg.duration || 180;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c">0</b><span>Beantwortet</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="m-ctx">Welcher Würfel lässt sich aus diesem Netz falten?</div>
        <div class="netbox" id="net"></div><div class="cubes" id="opts"></div><div class="m-hint">Tasten 1–4 oder anklicken</div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function next() {
        st.task = Store.fresh('wuerfel', () => makeTask(level), t => t.cells.map(c => c.join('')).join('|') + ':' + t.perm.join(''));
        $('#net').innerHTML = netSvg(st.task);
        $('#opts').innerHTML = st.task.options.map((o, i) => `<button class="cubebtn" type="button" data-i="${i}"><span class="k">${i + 1}</span>${cubeSvg(o.t, st.task.pat)}</button>`).join('');
        st.t0 = performance.now(); locked = false;
      }
      function choose(i) {
        if (locked) return; locked = true;
        const btns = root.querySelectorAll('.cubebtn'), ok = i === st.task.answer;
        st.times.push((performance.now() - st.t0) / 1000);
        btns[i].classList.add('picked');
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct + st.wrong;
        to = setTimeout(next, 200);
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
          const score = Math.min(CAP[level], Math.max(0, st.correct - st.wrong * 1) / (duration / PACE[level]) * 100);
          done({ score, stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Aufgabe', value: U.fmtNum(avg) + ' s' }] });
        }
      }, 100);
      next();
      return cleanup;
    }
  });
})();
