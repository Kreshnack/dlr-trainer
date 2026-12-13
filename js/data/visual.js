/* Bildaufgaben für Physik & Technik: Zahnräder und Wippe. Werden zufällig erzeugt, die Lösung wird immer berechnet. */
const VISUAL = (() => {
  const { rnd, pick, shuffle } = U;
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const INK = '#dfe8f2', BLUE = '#3d6a9a', AMB = '#f2a900';

  /* ---- Zahnräder ---- */
  function gearSvg(teeth, cx, cy, letter, spin) {
    const r = teeth * 1.5, circ = 2 * Math.PI * r, dash = circ / (teeth * 2);
    const arrow = spin ? `<g transform="translate(${cx} ${cy - r - 22})"><path d="M-14 0 A14 14 0 0 ${spin > 0 ? 1 : 0} 14 0" fill="none" stroke="${AMB}" stroke-width="3"/><path d="${spin > 0 ? 'M14 0 l-6 -5 M14 0 l-1 -8' : 'M-14 0 l6 -5 M-14 0 l1 -8'}" stroke="${AMB}" stroke-width="3" fill="none" stroke-linecap="round"/></g>` : '';
    return `<g><circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="none" stroke="${BLUE}" stroke-width="7" stroke-dasharray="${dash.toFixed(2)} ${dash.toFixed(2)}"/>
      <circle cx="${cx}" cy="${cy}" r="${r - 2}" fill="#1b3552" stroke="${INK}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="4" fill="${INK}"/>
      <text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="${Math.min(15, Math.round(r * 0.62))}" font-weight="700" fill="#fff">${teeth} Z</text>
      <text x="${cx}" y="${cy + r + 22}" text-anchor="middle" font-size="18" font-weight="800" fill="${AMB}">${letter}</text>${arrow}</g>`;
  }
  function gears() {
    const TEETH = [12, 16, 20, 24, 30, 36, 40, 48];
    for (;;) {
      const n = pick([3, 3, 4]); const t = [];
      while (t.length < n) { const x = pick(TEETH); if (t[t.length - 1] !== x) t.push(x); }
      const rs = t.map(x => x * 1.5), W = rs.reduce((a, r) => a + 2 * r, 0) + 40;
      if (W > 430 || t[0] === t[n - 1]) continue;
      let x = 20 + rs[0]; const cs = [x];
      for (let i = 1; i < n; i++) { x += rs[i - 1] + rs[i]; cs.push(x); }
      const H = 2 * Math.max(...rs) + 70, cy = H / 2 + 6, L = 'ABCD';
      const svg = `<svg viewBox="0 0 ${W} ${H + 12}" aria-label="Zahnräder">${t.map((z, i) => gearSvg(z, cs[i], cy, L[i], i === 0 ? 1 : 0)).join('')}</svg>`;
      const last = n - 1, sameDir = last % 2 === 0, ratio = t[0] / t[last];     // Umdrehungen von Rad X pro Umdrehung von A
      const X = L[last];
      if (Math.random() < 0.5) {
        // Zahlenaufgabe: A macht k Umdrehungen
        const g = gcd(t[0], t[last]), k = (t[last] / g) * rnd(1, 3), ans = k * t[0] / t[last];
        if (!Number.isInteger(ans) || ans < 1 || k > 40) continue;
        const cand = new Set([k * t[last] / t[0], ans + 1, ans - 1, ans * 2, Math.max(1, Math.round(ans / 2)), k]);
        cand.delete(ans);
        const wrong = shuffle([...cand].filter(v => Number.isInteger(v) && v >= 1)).slice(0, 3);
        if (wrong.length < 3) continue;
        const f = (v) => v + (v === 1 ? ' Umdrehung' : ' Umdrehungen');
        return { id: 'g:' + t.join('-') + ':' + k, q: `Rad A (${t[0]} Zähne) macht ${k} Umdrehungen. Wie viele Umdrehungen macht Rad ${X} (${t[last]} Zähne)?`, a: f(ans), w: wrong.map(f), svg };
      }
      const dir = (same, fast) => `${fast ? 'schneller' : 'langsamer'} und ${same ? 'im gleichen' : 'im entgegengesetzten'} Drehsinn wie A`;
      const fast = t[last] < t[0];
      const opts = [[true, true], [true, false], [false, true], [false, false]].map(([sm, fs]) => dir(sm, fs));
      const ans = dir(sameDir, fast);
      return { id: 'g:' + t.join('-') + ':d', q: `Rad A treibt die Kette an. Wie dreht sich Rad ${X} im Vergleich zu Rad A?`, a: ans, w: opts.filter(o => o !== ans), svg };
    }
  }

  /* ---- Wippe ---- */
  function box(x, w, h, label, hang) {
    return `<g><rect x="${x - w / 2}" y="${hang}" width="${w}" height="${h}" rx="4" fill="#2d5380" stroke="${INK}" stroke-width="2"/><text x="${x}" y="${hang + h / 2 + 6}" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${label}</text></g>`;
  }
  function seesaw() {
    const U_ = 34, CX = 220, BY = 150;      // Abstand pro Einheit, Mitte, Höhe des Balkens
    const side = () => { const n = pick([1, 1, 2]); const ds = shuffle([1, 2, 3, 4, 5]).slice(0, n); return ds.map(d => ({ d, m: rnd(1, 6) })); };
    const draw = (L, R) => {
      let s = `<line x1="${CX - 5.5 * U_}" y1="${BY}" x2="${CX + 5.5 * U_}" y2="${BY}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
        <polygon points="${CX},${BY + 3} ${CX - 22},${BY + 52} ${CX + 22},${BY + 52}" fill="${BLUE}" stroke="${INK}" stroke-width="2"/>`;
      for (let i = -5; i <= 5; i++) if (i) s += `<line x1="${CX + i * U_}" y1="${BY}" x2="${CX + i * U_}" y2="${BY + 11}" stroke="${AMB}" stroke-width="3"/><text x="${CX + i * U_}" y="${BY + 27}" text-anchor="middle" font-size="12" fill="#9fb4cb">${Math.abs(i)}</text>`;
      L.forEach(b => { s += box(CX - b.d * U_, 42, 32 + b.m * 3, b.q ? '?' : b.m + ' kg', BY - 6 - (32 + b.m * 3)); });
      R.forEach(b => { s += box(CX + b.d * U_, 42, 32 + b.m * 3, b.q ? '?' : b.m + ' kg', BY - 6 - (32 + b.m * 3)); });
      return `<svg viewBox="0 0 440 215" aria-label="Wippe">${s}</svg>`;
    };
    for (;;) {
      if (Math.random() < 0.5) {
        // Gleichgewicht herstellen: unbekannte Masse rechts
        const L = side(), tl = L.reduce((a, b) => a + b.m * b.d, 0), d = rnd(1, 5);
        if (tl % d || tl / d < 1 || tl / d > 24) continue;
        const ans = tl / d, cand = new Set([ans + 1, ans - 1, ans * 2, Math.round(ans / 2), tl, ans + 2]);
        cand.delete(ans);
        const wrong = shuffle([...cand].filter(v => Number.isInteger(v) && v >= 1)).slice(0, 3);
        if (wrong.length < 3) continue;
        return { id: 's:q:' + L.map(b => b.m + '@' + b.d).join(',') + ':' + d, q: 'Die Wippe ist im Gleichgewicht. Welche Masse muss rechts auf dem Platz mit der Nummer ' + d + ' stehen (Zeichen „?“)?', a: ans + ' kg', w: wrong.map(v => v + ' kg'), svg: draw(L, [{ d, m: 0, q: true }]) };
      }
      const L = side(), R = side(), tl = L.reduce((a, b) => a + b.m * b.d, 0), tr = R.reduce((a, b) => a + b.m * b.d, 0);
      if (Math.random() < 0.35 && tl !== tr) continue;
      const ans = tl > tr ? 'Sie neigt sich nach links.' : tl < tr ? 'Sie neigt sich nach rechts.' : 'Sie bleibt im Gleichgewicht.';
      const all = ['Sie neigt sich nach links.', 'Sie neigt sich nach rechts.', 'Sie bleibt im Gleichgewicht.', 'Das lässt sich ohne die Balkenlänge nicht sagen.'];
      return { id: 's:t:' + L.map(b => b.m + '@' + b.d).join(',') + '|' + R.map(b => b.m + '@' + b.d).join(','), q: 'Zahlen unter dem Balken = Abstand vom Drehpunkt. Wohin kippt die Wippe?', a: ans, w: all.filter(o => o !== ans), svg: draw(L, R) };
    }
  }
  return { gears, seesaw, make: () => (Math.random() < 0.5 ? gears() : seesaw()) };
})();
