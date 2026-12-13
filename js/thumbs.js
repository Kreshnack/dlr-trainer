'use strict';
/* Kleine Vorschaubilder für die Modul-Karten (nur Darstellung, keine echten Aufgaben). */
const Thumbs = (() => {
  const dots = (n, seed) => {
    const pos = [[6, 6], [15, 6], [24, 6], [6, 15], [15, 15], [24, 15], [6, 24], [15, 24], [24, 24]];
    const pick = pos.filter((_, i) => ((i * 7 + seed * 3) % 9) < n + 2).slice(0, n);
    return `<svg viewBox="0 0 30 30" width="34" height="34">${pick.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="#dbe7f5"/>`).join('')}</svg>`;
  };
  const shape = (cells, c = '#cfe3f7') => `<svg viewBox="0 0 66 66" width="54" height="54">${cells.map(([r, q]) => `<rect x="${q * 20 + 2}" y="${r * 20 + 2}" width="18" height="18" rx="3" fill="${c}"/>`).join('')}</svg>`;
  const cube = `<svg viewBox="-50 -52 100 104" width="84" height="84"><polygon points="-43,-25 0,-50 43,-25 0,0" fill="#3a6a9c" stroke="#0a1626" stroke-width="2"/><polygon points="-43,-25 0,0 0,50 -43,25" fill="#27527c" stroke="#0a1626" stroke-width="2"/><polygon points="0,0 43,-25 43,25 0,50" fill="#1b3f64" stroke="#0a1626" stroke-width="2"/><circle cx="-7" cy="-28" r="4.5" fill="#fff"/><circle cx="8" cy="-22" r="4.5" fill="#fff"/><circle cx="-30" cy="10" r="4.5" fill="#fff"/><circle cx="-16" cy="22" r="4.5" fill="#fff"/><circle cx="-25" cy="32" r="4.5" fill="#fff"/><circle cx="22" cy="10" r="4.5" fill="#fff"/></svg>`;

  const html = {
    krn: `<div class="t-big">🔊</div><div class="t-sub">„dreiundvierzig plus siebzehn …“</div>`,
    rms: `<div class="t-big t-spaced">7 · 2 · 9 · 4</div><div class="t-sub">gehört, rückwärts eintippen</div>`,
    skt: `<svg viewBox="0 0 120 70" width="150" height="88"><polygon points="30,55 60,10 90,55" fill="#e2574c"/><circle cx="60" cy="42" r="3.5" fill="#fff"/><circle cx="50" cy="48" r="3.5" fill="#fff"/></svg><div class="t-sub">Regel wechselt</div>`,
    nback: `<svg viewBox="0 0 100 100" width="84" height="84"><polygon points="50,6 92,50 50,94 8,50" fill="#e8f1fb"/></svg><div class="t-sub">2-Back · 3-Back · 4-Back</div>`,
    wuerfel: cube,
    wfg: `<svg viewBox="0 0 160 90" width="170" height="96"><path d="M20 70 H70 V40 H110 V62 H140 V25" fill="none" stroke="#cfe3f7" stroke-width="5" stroke-linejoin="round"/><circle cx="20" cy="70" r="6" fill="#4fe0a0"/><path d="M133 30 L140 16 L147 30 Z" fill="#f2a900"/></svg>`,
    panel: `<div class="t-clocks">${[1, 5, 3, 7, 2, 8].map((p, i) => Instr.owtClock({ shape: i % 2 ? 'square' : 'round', face: i % 3 ? 'dark' : 'light', start: 0, labels: new Set([1, 3, 6]), pos: p })).join('')}</div>`,
    multitask: `<div class="t-bars"><i style="width:62%"></i><i style="width:38%"></i><i style="width:75%"></i></div><div class="t-sub">Fahrt · Kurs · Höhe · Audio</div>`,
    physik: `<div class="t-big">F = m · a</div><div class="t-sub">Mechanik, Druck, Strömung</div>`,
    englisch: `<div class="t-mid t-q">“Cleared for take-off”</div><div class="t-sub">Aviation English</div>`
  };
  return { html: (id) => `<div class="th th-${id}">${html[id] || ''}</div>` };
})();
