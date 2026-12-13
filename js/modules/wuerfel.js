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

  const N_TASKS = 12, READ_MS = 5000, LIMIT = 10000;   // 12 Netze, je 5 Sekunden Netz ansehen, danach 10 Sekunden zum Antworten

  Modules.register({
    id: 'wuerfel', group: 'raum', title: 'Würfelnetze', testMinutes: 3,
    _fold: fold, _nets: NETS, _make: makeTask, _rot: ROT, _net: (t) => netSvg(t), _cube: (o, t) => cubeSvg(o, t.pat),
    blurb: 'Räumliches Vorstellungsvermögen: Ein Würfelnetz im Kopf zusammenfalten und den passenden Würfel erkennen.',
    rules: [
      'Du siehst ein ausgebreitetes Würfelnetz mit sechs Seiten, die 1 bis 6 Punkte tragen. Die Punkte sind außen auf dem Würfel. Sie sind auf jeder Seite unregelmäßig verteilt, auf dem Netz und auf den Würfeln siehst du aber dieselbe Verteilung. Entscheidend ist die Anzahl.',
      'Das Netz ist immer genau 5 Sekunden zu sehen, danach verschwindet es. Stell dir vor, du faltest es zu einem Würfel.',
      'Danach erscheinen vier Würfel. Wähle den, der aus dem Netz entstehen kann (er darf beliebig gedreht sein). Du hast dafür 10 Sekunden, es sind 12 Netze.',
      'Es sind jeweils drei sichtbare Seiten gezeigt: oben, links und rechts.'
    ],
    tip: 'Suche zuerst Seiten, die im Netz gegenüberliegen (durch eine Zelle getrennt in einer Reihe). Die können nie zusammen sichtbar sein. Dann prüfst du, welche Seiten an einer Ecke zusammenstoßen und in welcher Reihenfolge. Erkenne die Seiten an der Anzahl der Punkte und an ihrer Verteilung.',
    test: { level: 'schwer' },

    run(root, cfg, done) {
      const level = cfg.level || 'schwer';
      return Runner.mc(root, {
        n: N_TASKS, limit: LIMIT, read: { ms: READ_MS },
        layout: `<div class="m-ctx" id="ctx"></div><div class="netbox" id="net"></div><div class="cubes" id="opts" style="visibility:hidden"></div><div class="m-hint" id="hint"></div>`,
        make: () => Store.fresh('wuerfel', () => makeTask(level), t => t.cells.map(c => c.join('')).join('|') + ':' + t.perm.join('')),
        show(t, $) {
          $('#ctx').textContent = 'Präge dir das Netz ein: Es verschwindet gleich.';
          $('#net').innerHTML = netSvg(t); $('#net').style.visibility = 'visible';
          $('#opts').innerHTML = t.options.map((o, i) => `<button class="cubebtn" type="button" data-i="${i}"><span class="k">${i + 1}</span>${cubeSvg(o.t, t.pat)}</button>`).join('');
          $('#opts').style.visibility = 'hidden'; $('#hint').textContent = '';
        },
        read: { ms: READ_MS, leave(t, $) { $('#net').style.visibility = 'hidden'; } },
        open(t, $) { $('#ctx').textContent = 'Welcher Würfel lässt sich aus dem Netz falten?'; $('#opts').style.visibility = 'visible'; $('#hint').textContent = 'Tasten 1–4 oder anklicken'; },
        pick: (el) => { const b = el.closest('.cubebtn'); return b ? Number(b.dataset.i) : -1; },
        isRight: (t, i) => i === t.answer,
        mark: (i, r) => r.querySelectorAll('.cubebtn')[i].classList.add('picked'),
        finish(res, s) {
          return { score: Math.min(100, Runner.score(s.c, s.w, s.n, 4)), stats: Runner.stats(s) };
        }
      }, done);
    }
  });
})();
