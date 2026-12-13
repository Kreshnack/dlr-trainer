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
  function altimeter(alt) {
    let s = '';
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

  /* Künstlicher Horizont. pitch > 0 = Nase oben (Horizont rutscht nach unten), bank > 0 = Rechtsneigung (Horizont dreht nach links) */
  function attitude(pitch, bank) {
    const k = 2.2;
    let ladder = '';
    for (const p of [-30, -20, -10, 10, 20, 30]) {
      const y = 110 - p * k, w = Math.abs(p) % 20 === 0 ? 34 : 20;
      ladder += `<line x1="${110 - w}" y1="${f(y)}" x2="${110 + w}" y2="${f(y)}" stroke="#fff" stroke-width="2"/>`;
      if (Math.abs(p) % 20 === 0) ladder += text([110 - w - 12, y], String(Math.abs(p)), 11) + text([110 + w + 12, y], String(Math.abs(p)), 11);
    }
    let scale = '';
    for (const b of [-60, -45, -30, -20, -10, 10, 20, 30, 45, 60]) scale += line(pt(b, 86), pt(b, Math.abs(b) % 30 === 0 || Math.abs(b) === 45 ? 98 : 94), 2.4);
    scale += '<path d="M110 100 L104 114 L116 114 Z" fill="none"/>' + line(pt(0, 80), pt(0, 98), 3);
    const defs = '<defs><clipPath id="aiClip"><circle cx="110" cy="110" r="102"/></clipPath></defs>';
    const disc = `<g clip-path="url(#aiClip)"><g transform="rotate(${f(-bank)} 110 110)">
        <g transform="translate(0 ${f(pitch * k)})"><rect x="-200" y="-300" width="620" height="410" fill="#2f86dc"/><rect x="-200" y="110" width="620" height="400" fill="#8c5b2d"/><line x1="-200" y1="110" x2="420" y2="110" stroke="#fff" stroke-width="2.5"/>${ladder}</g>
        ${scale}</g></g>`;
    const fixed = '<path d="M38 110 H88 V120" fill="none" stroke="#f2a900" stroke-width="6" stroke-linejoin="round"/><path d="M182 110 H132 V120" fill="none" stroke="#f2a900" stroke-width="6" stroke-linejoin="round"/><circle cx="110" cy="110" r="5" fill="#f2a900"/><path d="M110 16 L102 4 L118 4 Z" fill="#f2a900" transform="translate(0 10)" stroke="#0b141f" stroke-width="1"/>';
    return wrap(disc + fixed, 'Künstlicher Horizont', defs);
  }

  /* Flugzeug von hinten mit Querlage (bank > 0 = rechter Flügel unten) */
  function planeBack(bank) {
    return `<svg viewBox="0 0 150 110" class="rear" role="img" aria-label="Flugzeug von hinten">
      <line x1="4" y1="55" x2="146" y2="55" stroke="#8c5b2d" stroke-width="2" stroke-dasharray="5 4"/>
      <g transform="rotate(${f(bank)} 75 55)" fill="#dfe8f2" stroke="#0b141f" stroke-width="1.5" stroke-linejoin="round">
        <path d="M12 52 L72 48 L78 48 L138 52 L138 58 L78 58 L72 58 L12 58 Z"/>
        <ellipse cx="75" cy="55" rx="8" ry="9"/>
        <path d="M72 46 L72 22 L78 22 L78 46 Z" fill="#f2a900"/>
        <path d="M58 30 L72 28 L72 33 L58 35 Z M78 28 L92 30 L92 35 L78 33 Z"/>
      </g></svg>`;
  }

  return { altimeter, asi, heading, vsi, thrust, attitude, planeBack };
})();
