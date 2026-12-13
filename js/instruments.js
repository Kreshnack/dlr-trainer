'use strict';
/* Gezeichnete Flugzeug-Instrumente (SVG). Alle Zeiger werden aus dem Zahlenwert berechnet,
   die Anzeige ist also immer genau der Wert, nach dem gefragt wird. */
const Instr = (() => {
  const C = 110;
  const f = (n) => Number(n).toFixed(1);
  /* Winkel a in Grad, von oben im Uhrzeigersinn */
  const pt = (a, r) => [C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)];
  /* Winkel m in Grad, mathematisch (von rechts gegen den Uhrzeigersinn) */
  const pm = (m, r) => [C + r * Math.cos(m * Math.PI / 180), C - r * Math.sin(m * Math.PI / 180)];
  const wrap = (inner, label, defs = '') => `<svg viewBox="0 0 220 220" class="inst" role="img" aria-label="${label}">${defs}<circle cx="110" cy="110" r="106" fill="#0b141f" stroke="#3a5069" stroke-width="4"/>${inner}</svg>`;
  const line = (p, q, w = 2, c = '#dfe8f2') => `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const text = (p, t, size = 18, c = '#fff', rot = 0) => `<text x="${f(p[0])}" y="${f(p[1])}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="600" fill="${c}"${rot ? ` transform="rotate(${f(rot)} ${f(p[0])} ${f(p[1])})"` : ''}>${t}</text>`;
  const hand = (a, len, w, c = '#fff', tail = 16) => `<g transform="rotate(${f(a)} 110 110)"><path d="M${110 - w} ${110 + tail} L110 ${110 - len} L${110 + w} ${110 + tail} Z" fill="${c}" stroke="#0b141f" stroke-width="1.5" stroke-linejoin="round"/></g>`;
  const arc = (a1, a2, r, c, w) => { const p = pt(a1, r), q = pt(a2, r); return `<path d="M${f(p[0])} ${f(p[1])} A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${f(q[0])} ${f(q[1])}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
  const BAND = 'rgba(79,224,160,.92)';
  const hub = '<circle cx="110" cy="110" r="7" fill="#dfe8f2" stroke="#0b141f" stroke-width="2"/>';

  /* Höhenmesser: kurzer Zeiger = Tausender (ein Umlauf = 10.000 ft), langer Zeiger = Hunderter (ein Umlauf = 1.000 ft) */
  function altimeter(alt, band) {
    let s = '';
    if (band) { const a1 = (((band.lo % 1000) + 1000) % 1000) / 1000 * 360; s += arc(a1, a1 + (band.hi - band.lo) / 1000 * 360, 95, BAND, 8); }
    for (let i = 0; i < 50; i++) { const a = i * 7.2, maj = i % 5 === 0; s += line(pt(a, maj ? 82 : 91), pt(a, 100), maj ? 3 : 1.4); }
    for (let n = 0; n < 10; n++) s += text(pt(n * 36, 66), String(n), 22);
    s += text([110, 84], 'HÖHE', 11, '#8fa6bf') + text([110, 97], 'ft', 10, '#8fa6bf');
    s += hand((alt % 1000) / 1000 * 360, 88, 3.2, '#ffffff', 22);
    s += hand(alt / 10000 * 360, 52, 7, '#f2a900', 18);
    return wrap(s + hub, 'Höhenmesser');
  }

  /* Fahrtmesser: 0 bis 350 kt auf 300 Grad */
  const asiAngle = (v) => -150 + v / 350 * 300;
  function asi(kt, band) {
    let s = band ? arc(asiAngle(band.lo), asiAngle(band.hi), 95, BAND, 8) : '';
    for (let v = 0; v <= 350; v += 10) { const maj = v % 50 === 0; s += line(pt(asiAngle(v), maj ? 82 : 91), pt(asiAngle(v), 100), maj ? 3 : 1.4); }
    for (let v = 0; v <= 350; v += 50) s += text(pt(asiAngle(v), 66), String(v), 17);
    s += text([110, 80], 'FAHRT', 11, '#8fa6bf') + text([110, 93], 'kt', 10, '#8fa6bf');
    s += hand(asiAngle(kt), 86, 4.5, '#f2a900', 20);
    return wrap(s + hub, 'Fahrtmesser');
  }

  /* Kurskreisel: drehbare Kompassrose, Zahl unter der oberen Marke = Kurs */
  function heading(h, opt) {
    let card = '';
    for (let i = 0; i < 72; i++) {
      const a = i * 5, maj = i % 2 === 0;
      card += line(pt(a, maj ? 84 : 92), pt(a, 100), maj ? 2.6 : 1.3);
      if (a % 30 === 0) { const lab = a % 90 === 0 ? ['N', 'E', 'S', 'W'][a / 90] : String(a / 10); card += text(pt(a, 68), lab, a % 90 === 0 ? 22 : 17, a === 0 ? '#ff7a73' : '#fff', a); }
    }
    if (opt) card += `<g transform="rotate(${f(opt.bug)} 110 110)"><path d="M110 100 L103 84 L117 84 Z" fill="#5cc8ff" stroke="#0b141f" stroke-width="1.2"/></g>`;
    const band = opt ? arc(-opt.tol, opt.tol, 104, BAND, 5) : '';
    const plane = '<path d="M110 90 L115 110 L131 119 L131 125 L115 121 L113 135 L119 140 L119 145 L110 143 L101 145 L101 140 L107 135 L105 121 L89 125 L89 119 L105 110 Z" fill="#f2a900"/>';
    return wrap(`<g transform="rotate(${f(-h)} 110 110)">${card}</g>${band}${plane}<path d="M110 26 L102 8 L118 8 Z" fill="#f2a900" stroke="#0b141f" stroke-width="1.5"/>`, 'Kurskreisel');
  }

  /* Kompass mit festem Rand und beweglicher Nadel (Kurs 0–360, 0 = Nord oben) */
  function compass(h, band) {
    let s = band ? arc(band.lo, band.hi, 95, BAND, 8) : '';
    for (let i = 0; i < 72; i++) { const a = i * 5, maj = i % 2 === 0; s += line(pt(a, maj ? 82 : 91), pt(a, 100), maj ? 3 : 1.4); }
    for (let a = 0; a < 360; a += 30) { const lab = a % 90 === 0 ? ['N', 'E', 'S', 'W'][a / 90] : String(a / 10); s += text(pt(a, 66), lab, a % 90 === 0 ? 20 : 15, a === 0 ? '#ff7a73' : '#fff'); }
    s += text([110, 92], 'KURS', 11, '#8fa6bf') + hand(h, 86, 4.5, '#f2a900', 20);
    return wrap(s + hub, 'Kompass');
  }

  /* Steig-/Sinkrate: 0 links, nach oben = Steigen. 2000 ft/min = 150 Grad */
  const vsiAngle = (v) => 180 - v / 2000 * 150;
  function vsi(fpm) {
    let s = '';
    for (let v = -2000; v <= 2000; v += 100) { const maj = v % 500 === 0; s += line(pm(vsiAngle(v), maj ? 82 : 91), pm(vsiAngle(v), 100), maj ? 3 : 1.4); }
    s += text(pm(180, 66), '0', 18);
    for (const v of [500, 1000, 1500, 2000]) { const t = String(v / 100); s += text(pm(vsiAngle(v), 66), t, 17) + text(pm(vsiAngle(-v), 66), t, 17); }
    s += text([158, 84], 'UP', 11, '#8fa6bf') + text([158, 136], 'DN', 11, '#8fa6bf') + text([158, 104], '×100', 10, '#8fa6bf') + text([158, 117], 'ft/min', 10, '#8fa6bf');
    const tip = pm(vsiAngle(fpm), 86);
    s += line([110, 110], tip, 5, '#f2a900') + line([110, 110], pm(vsiAngle(fpm) + 180, 18), 5, '#f2a900');
    return wrap(s + hub, 'Variometer, Steig- und Sinkrate');
  }

  /* Schubanzeige: 0 bis 100 Prozent auf 270 Grad */
  const thrAngle = (v) => -135 + v / 100 * 270;
  function thrust(v, band) {
    let s = band ? arc(thrAngle(band.lo), thrAngle(band.hi), 95, BAND, 8) : '';
    for (let n = 0; n <= 100; n += 5) { const maj = n % 20 === 0; s += line(pt(thrAngle(n), maj ? 82 : 91), pt(thrAngle(n), 100), maj ? 3 : 1.4); }
    for (let n = 0; n <= 100; n += 20) s += text(pt(thrAngle(n), 66), String(n), 17);
    s += text([110, 150], 'SCHUB', 11, '#8fa6bf') + text([110, 164], '%', 10, '#8fa6bf');
    s += hand(thrAngle(v), 86, 4.5, '#f2a900', 20);
    return wrap(s + hub, 'Schubanzeige');
  }

  /* Freies Rundinstrument mit eigener Skala: 0 bis max auf 270 Grad, 50 kleine Teilstriche, Zahlen alle max/10 */
  const dialAngle = (v, max) => -135 + v / max * 270;
  function dial(max, value, opt = {}) {
    const light = opt.face === 'light', fg = light ? '#16222f' : '#dfe8f2', bg = light ? '#f2f5f8' : '#0b141f';
    const N = opt.ticks || 50, unit = max / N, per = N / 10;
    let s = '';
    for (let i = 0; i <= N; i++) { const maj = i % per === 0, a = dialAngle(i * unit, max); s += line(pt(a, maj ? 80 : 90), pt(a, 100), maj ? 3 : 1.3, fg); }
    s += hand(dialAngle(value, max), 88, 4.2, '#f2a900', 18);
    /* Zahlen über dem Zeiger, mit Rand in der Zifferblattfarbe: bleiben immer lesbar */
    let labs = '';
    for (let i = 0; i <= 10; i++) labs += text(pt(dialAngle(i * max / 10, max), 62), String(Math.round(i * max / 10)), max >= 1000 ? 12 : max >= 100 ? 14 : 16, fg);
    s += `<g stroke="${bg}" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round">${labs}</g>`;
    const frame = opt.shape === 'square'
      ? `<rect x="6" y="6" width="208" height="208" rx="26" fill="${bg}" stroke="#3a5069" stroke-width="4"/>`
      : `<circle cx="110" cy="110" r="106" fill="${bg}" stroke="#3a5069" stroke-width="4"/>`;
    return `<svg viewBox="0 0 220 220" class="inst" role="img" aria-label="Zeigerinstrument">${frame}${s}<circle cx="110" cy="110" r="7" fill="${fg}"/></svg>`;
  }
  /* Uhr des Wahrnehmungstests: 8 Positionen (1–8) im Uhrzeigersinn, Position 1 liegt bei Winkel start (Grad von oben).
     Nur einige Positionen sind beschriftet. Form rund oder eckig, Zifferblatt dunkel oder hell. */
  function owtClock(o) {
    const light = o.face === 'light', fg = light ? '#16222f' : '#e8f1fb', bg = light ? '#f2f5f8' : '#0b141f';
    let s = o.shape === 'square'
      ? `<rect x="5" y="5" width="90" height="90" rx="9" fill="${bg}" stroke="#3a5069" stroke-width="3"/>`
      : `<circle cx="50" cy="50" r="46" fill="${bg}" stroke="#3a5069" stroke-width="3"/>`;
    const q = (a, r) => [50 + r * Math.sin(a * Math.PI / 180), 50 - r * Math.cos(a * Math.PI / 180)];
    for (let p = 1; p <= 8; p++) {
      const a = o.start + (p - 1) * 45, t1 = q(a, 36), t2 = q(a, 42);
      s += `<line x1="${t1[0].toFixed(1)}" y1="${t1[1].toFixed(1)}" x2="${t2[0].toFixed(1)}" y2="${t2[1].toFixed(1)}" stroke="${fg}" stroke-width="2.4" stroke-linecap="round"/>`;
      if (o.labels.has(p)) { const l = q(a, 27); s += `<text x="${l[0].toFixed(1)}" y="${l[1].toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700" fill="${fg}">${p}</text>`; }
    }
    const h = q(o.start + (o.pos - 1) * 45, 33);
    s += `<line x1="50" y1="50" x2="${h[0].toFixed(1)}" y2="${h[1].toFixed(1)}" stroke="#f2a900" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="50" r="3.5" fill="${fg}"/>`;
    return `<svg viewBox="0 0 100 100" class="inst" role="img" aria-label="Uhr">${s}</svg>`;
  }
  return { altimeter, owtClock, asi, heading, compass, vsi, thrust, dial };
})();
