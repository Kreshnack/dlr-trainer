'use strict';
/* Kleine Vorschaubilder für die Modul-Karten (nur Darstellung, keine echten Aufgaben). */
const Thumbs = (() => {
  const dots = (n, seed) => {
    const pos = [[6, 6], [15, 6], [24, 6], [6, 15], [15, 15], [24, 15], [6, 24], [15, 24], [24, 24]];
    const pick = pos.filter((_, i) => ((i * 7 + seed * 3) % 9) < n + 2).slice(0, n);
    return `<svg viewBox="0 0 30 30" width="34" height="34">${pick.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="#dbe7f5"/>`).join('')}</svg>`;
  };
  const shape = (cells, c = '#cfe3f7') => `<svg viewBox="0 0 66 66" width="54" height="54">${cells.map(([r, q]) => `<rect x="${q * 20 + 2}" y="${r * 20 + 2}" width="18" height="18" rx="3" fill="${c}"/>`).join('')}</svg>`;
  const cube = `<svg viewBox="-50 -52 100 104" width="84" height="84"><polygon points="-43,-25 0,-50 43,-25 0,0" fill="#3a6a9c" stroke="#0a1626" stroke-width="2"/><polygon points="-43,-25 0,0 0,50 -43,25" fill="#27527c" stroke="#0a1626" stroke-width="2"/><polygon points="0,0 43,-25 43,25 0,50" fill="#1b3f64" stroke="#0a1626" stroke-width="2"/><circle cx="0" cy="-25" r="8" fill="#f2a900"/><path d="M-30 -4l12 7M-30 4l12 7M-18 3v14" stroke="#5cc8ff" stroke-width="4.5" stroke-linecap="round" fill="none" transform="translate(0 5)"/><path d="M12 12l16 -9v18l-16 9z" fill="#fff"/></svg>`;

  const html = {
    rechnen: `<div class="t-big">384 − 127</div><div class="t-sub">= ?</div>`,
    logik: `<div class="t-mid">3 · 5 · 8 · 12 · <b>?</b></div><div class="t-opts"><i>15</i><i>16</i><i class="on">17</i><i>18</i></div>`,
    merken: `<div class="t-big t-spaced">7 2 9</div><div class="t-sub">dann rückwärts eintippen</div>`,
    nback: `<div class="t-ring">K</div><div class="t-sub">2-Back</div>`,
    gerade: `<div class="t-big t-spaced">42 · 18</div><div class="t-btn">Beide gerade</div>`,
    bourdon: `<div class="t-grid">${[3, 4, 5, 4, 3, 4].map((n, i) => dots(n, i)).join('')}</div>`,
    wuerfel: cube,
    rotation: `<div class="t-row">${shape([[0, 0], [1, 0], [1, 1], [2, 1]])}${shape([[0, 1], [1, 1], [1, 0], [2, 0]], '#8fb6dc')}</div>`,
    instrumente: `<div class="t-inst">${Instr.altimeter(3480)}</div>`,
    wfg: `<svg viewBox="0 0 160 90" width="170" height="96"><path d="M20 70 H70 V40 H110 V62 H140 V25" fill="none" stroke="#cfe3f7" stroke-width="5" stroke-linejoin="round"/><circle cx="20" cy="70" r="6" fill="#4fe0a0"/><path d="M133 30 L140 16 L147 30 Z" fill="#f2a900"/></svg>`,
    panel: `<div class="t-inst">${Instr.dial(200, 130)}</div>`,
    tracking: `<svg viewBox="0 0 120 70" width="150" height="88"><circle cx="76" cy="32" r="17" fill="rgba(242,169,0,.14)" stroke="#f2a900" stroke-width="3"/><circle cx="76" cy="32" r="2.5" fill="#f2a900"/><g stroke="#5cc8ff" stroke-width="2"><path d="M44 40h18M53 31v18"/></g></svg>`,
    multitask: `<div class="t-bars"><i style="width:62%"></i><i style="width:38%"></i><i style="width:75%"></i></div><div class="t-sub">Tracking · Instrumente · Audio</div>`,
    physik: `<div class="t-big">F = m · a</div><div class="t-sub">Mechanik, Druck, Strömung</div>`,
    englisch: `<div class="t-mid t-q">“Cleared for take-off”</div><div class="t-sub">Aviation English</div>`
  };
  return { html: (id) => `<div class="th th-${id}">${html[id] || ''}</div>` };
})();
