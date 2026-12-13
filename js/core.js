'use strict';
/* Kern: Hilfsfunktionen, Speicher, Bewertung (A–F), Modul-Verwaltung, kleine UI-Helfer. */

const U = {
  rnd: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  fmtTime(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  fmtNum: (n, d = 1) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: d }),
  esc: (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  reduced: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches,
  fmtDate: (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' ' +
    new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
};

/* ---------- Bewertung ---------- */
const Grade = {
  letters: ['A', 'B', 'C', 'D', 'E', 'F'],
  of(score) {
    if (score >= 92) return 'A';
    if (score >= 82) return 'B';
    if (score >= 70) return 'C';
    if (score >= 55) return 'D';
    if (score >= 40) return 'E';
    return 'F';
  },
  color: (g) => ({ A: '#1f9d63', B: '#5fae3a', C: '#d6a712', D: '#e48a1b', E: '#d85a2a', F: '#c4342d' }[g] || '#8a97a8'),
  label: (g) => ({ A: 'Sehr gut', B: 'Gut', C: 'Befriedigend', D: 'Ausreichend', E: 'Mangelhaft', F: 'Ungenügend' }[g] || '–')
};

/* ---------- Speicher: Ergebnisse + „schon gesehen“-Listen (damit sich Aufgaben nicht wiederholen) ---------- */
const Store = (() => {
  const KEY = 'dlr-trainer-v2';
  const MAX_SEEN = 4000;
  let state = null;
  let timer = null;

  function load() {
    if (state) return state;
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (d && typeof d === 'object') state = { results: d.results || [], seen: d.seen || {} };
    } catch (e) { /* ignorieren */ }
    if (!state) state = { results: [], seen: {} };
    return state;
  }
  function persist() {
    clearTimeout(timer);
    timer = setTimeout(flush, 400);
  }
  function flush() {
    try { localStorage.setItem(KEY, JSON.stringify(load())); } catch (e) { /* privater Modus */ }
  }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

  const seenSets = {}, lastBank = {};
  function setFor(mod) {
    if (!seenSets[mod]) seenSets[mod] = new Set(load().seen[mod] || []);
    return seenSets[mod];
  }
  function remember(mod, key) {
    const set = setFor(mod);
    set.add(key);
    const arr = load().seen[mod] || (load().seen[mod] = []);
    arr.push(key);
    if (arr.length > MAX_SEEN) { const old = arr.shift(); set.delete(old); }
    persist();
  }

  return {
    all: () => load().results,
    forModule: (id) => load().results.filter(r => r.mod === id),
    last: (id) => { const l = load().results.filter(r => r.mod === id); return l[l.length - 1] || null; },
    best: (id) => load().results.filter(r => r.mod === id).reduce((m, r) => (m && m.score >= r.score ? m : r), null),
    add(r) { load().results.push(r); load().results = load().results.slice(-600); persist(); },
    clearResults() { load().results = []; flush(); },
    clearAll() { state = { results: [], seen: {} }; Object.keys(seenSets).forEach(k => delete seenSets[k]); flush(); },
    flush,

    /* Erzeugt eine Aufgabe, die dieses Modul noch nie gezeigt hat (so gut es der Aufgabenraum erlaubt). */
    fresh(mod, gen, keyFn, tries = 80) {
      const set = setFor(mod);
      let t, k, n = 0;
      do { t = gen(); k = keyFn ? keyFn(t) : String(t); n++; } while (set.has(k) && n < tries);
      remember(mod, k);
      return t;
    },
    /* Wählt aus einer festen Fragenliste eine noch nicht gesehene. Erst wenn alle dran waren, geht es von vorn los. */
    fromBank(mod, bank) {
      const set = setFor(mod);
      let pool = bank.filter(q => !set.has(q.id));
      if (!pool.length) {
        bank.forEach(q => set.delete(q.id));
        load().seen[mod] = (load().seen[mod] || []).filter(k => set.has(k));
        pool = bank.filter(q => q.id !== lastBank[mod]);   // nicht dieselbe Frage direkt nochmal
      }
      const q = U.pick(pool);
      lastBank[mod] = q.id;
      remember(mod, q.id);
      return q;
    },
    seenCount: (mod) => setFor(mod).size
  };
})();

/* ---------- Module ---------- */
const GROUPS = [
  { id: 'zahlen', title: 'Zahlen & Gedächtnis' },
  { id: 'aufmerksamkeit', title: 'Aufmerksamkeit' },
  { id: 'raum', title: 'Raumvorstellung' },
  { id: 'instrumente', title: 'Instrumente & Koordination' },
  { id: 'wissen', title: 'Technik & Sprache' }
];
const TEST_ORDER = ['krn', 'rms', 'nback', 'skt', 'wuerfel', 'wfg', 'panel', 'multitask', 'physik', 'englisch'];

const Modules = {
  list: [],
  register(m) { this.list.push(m); },
  get(id) { return this.list.find(m => m.id === id); },
  inTestOrder() { return TEST_ORDER.map(id => this.get(id)).filter(Boolean); },
  byGroup(g) { return this.list.filter(m => m.group === g).sort((a, b) => TEST_ORDER.indexOf(a.id) - TEST_ORDER.indexOf(b.id)); }
};

/* ---------- Symbole ---------- */
const ICONS = {
  krn: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M8 16h1M12 16h1"/>',
  rms: '<path d="M4 9v6M8 6v12M12 3v18M16 7v10M20 10v4"/>',
  skt: '<path d="M12 4l8 14H4z"/><circle cx="12" cy="14" r="1.2"/>',
  nback: '<path d="M9 6L4 11l5 5"/><path d="M4 11h10a5 5 0 010 10h-3"/>',
  wuerfel: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  wfg: '<path d="M4 20V13h6V6h5V3"/><path d="M15 3l3 3-3 3"/><circle cx="4" cy="20" r="1.6"/>',
  panel: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M7 9l1.5-2.5M17 9l-1.5-2.5"/>',
  multitask: '<rect x="3" y="4" width="8" height="7" rx="1"/><rect x="13" y="4" width="8" height="7" rx="1"/><rect x="3" y="13" width="18" height="7" rx="1"/>',
  physik: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  englisch: '<path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/>'
};
const icon = (id, size = 24) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[id] || ''}</svg>`;

/* ---------- Töne und Sprache (für Multitasking) ---------- */
const Sound = {
  ctx: null,
  speechOk: 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  _init: (() => { try { if ('speechSynthesis' in window) { speechSynthesis.onvoiceschanged = () => Sound.pickVoice(); speechSynthesis.getVoices(); } } catch (e) { /* ignorieren */ } })(),
  beep(freq = 880, ms = 120, vol = 0.12) {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.value = vol;
      o.connect(g); g.connect(this.ctx.destination);
      o.start(); o.stop(this.ctx.currentTime + ms / 1000);
    } catch (e) { /* kein Ton möglich */ }
  },
  voice: null, held: [],
  pickVoice() {
    try {
      const vs = speechSynthesis.getVoices() || [];
      this.voice = vs.find(v => /^de(-|_)DE/i.test(v.lang)) || vs.find(v => /^de/i.test(v.lang)) || null;
    } catch (e) { this.voice = null; }
    return this.voice;
  },
  /* Eine Äußerung sprechen. Die Äußerung wird festgehalten (Chrome verliert sie sonst teils und bleibt stumm). */
  utter(text, rate, on) {
    try { speechSynthesis.resume(); } catch (e) { /* ignorieren */ }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; u.rate = rate || 1; u.volume = 1;
    const v = this.voice || this.pickVoice(); if (v) u.voice = v;
    this.held.push(u); if (this.held.length > 40) this.held.shift();
    if (on) { u.onstart = on.start; u.onend = on.end; u.onerror = on.error; }
    speechSynthesis.speak(u);
    return u;
  },
  speak(text, rate = 1.0) {
    if (!this.speechOk) return false;
    try { this.utter(text, rate); return true; } catch (e) { return false; }
  },
  /* Spricht text und ruft cb(ok) auf, wenn fertig. ok=false: Es ist kein Ton angekommen (keine Stimme oder blockiert). Gibt Abbruchfunktion zurück. */
  sayThen(text, rate, cb, maxMs = 20000) {
    let fin = false, started = false, tm = null, tm2 = null;
    const end = (ok) => { if (fin) return; fin = true; clearTimeout(tm); clearTimeout(tm2); cb(ok); };
    if (!this.speechOk) { setTimeout(() => end(false), 0); return () => { fin = true; }; }
    try {
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
      this.utter(text, rate, { start: () => { started = true; clearTimeout(tm2); }, end: () => end(started), error: () => end(false) });
      tm2 = setTimeout(() => { if (!started) end(false); }, 3000);   // nach 3 s noch nichts gesprochen: kein Ton
      tm = setTimeout(() => end(started), maxMs);
    } catch (e) { setTimeout(() => end(false), 0); }
    return () => { fin = true; clearTimeout(tm); clearTimeout(tm2); try { speechSynthesis.cancel(); } catch (e) { /* ignorieren */ } };
  },
  testHtml: '<div class="opt"><span class="opt-l">Ton</span><button type="button" class="btn btn-outline" id="soundtest">Ton testen</button> <span class="small" id="soundmsg"></span></div>',
  bindTest(root) {
    const btn = root.querySelector('#soundtest'), msg = root.querySelector('#soundmsg');
    if (!btn) return;
    btn.addEventListener('click', () => {
      this.pickVoice();
      if (!this.speechOk) { msg.textContent = 'Dein Browser kann keine Sprache ausgeben. Die Aufgaben werden dann als Text gezeigt.'; return; }
      msg.textContent = 'Ton wird abgespielt …';
      this.sayThen('Dreiundzwanzig plus fünfzehn', 0.95, (ok) => {
        msg.textContent = ok
          ? 'Hast du „Dreiundzwanzig plus fünfzehn“ gehört? Wenn nicht: Lautstärke und Ausgabegerät prüfen.'
          : 'Es kam kein Ton an' + (this.voice ? '. Prüfe Lautstärke und Ausgabegerät.' : ': Auf diesem Gerät ist keine deutsche Stimme installiert (Windows: Einstellungen, Zeit und Sprache, Sprache, Deutsch hinzufügen). Bis dahin werden die Aufgaben als Text gezeigt.');
      });
    });
  },
  stop() { try { if (this.speechOk) speechSynthesis.cancel(); } catch (e) { /* ignorieren */ } }
};

/* ---------- UI-Helfer ---------- */
const UI = {
  /* Runder Bewertungsring mit Buchstabe (wird nach dem Einfügen mit animateRings() animiert). */
  ring(score, grade, size = 160) {
    const r = 54, c = 2 * Math.PI * r;
    return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 140 140" role="img" aria-label="Note ${grade}, ${Math.round(score)} von 100 Punkten">
      <circle cx="70" cy="70" r="${r}" fill="none" stroke="rgba(120,140,165,.25)" stroke-width="9"/>
      <circle class="ring-fg" cx="70" cy="70" r="${r}" fill="none" stroke="${Grade.color(grade)}" stroke-width="9" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${c.toFixed(1)}" data-target="${(c * (1 - U.clamp(score, 0, 100) / 100)).toFixed(1)}" transform="rotate(-90 70 70)"/>
      <text x="70" y="82" text-anchor="middle" class="ring-letter" fill="${Grade.color(grade)}">${grade}</text>
    </svg>`;
  },
  animateRings(root) {
    root.querySelectorAll('.ring-fg').forEach(el => {
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.strokeDashoffset = el.dataset.target; }));
    });
    root.querySelectorAll('[data-count]').forEach(el => UI.countUp(el, Number(el.dataset.count), Number(el.dataset.dec || 0)));
  },
  countUp(el, to, dec = 0, ms = 900) {
    if (U.reduced) { el.textContent = U.fmtNum(to, dec); return; }
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = U.fmtNum(to * e, dec);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  },
  /* 3-2-1 vor dem Start. Gibt eine Abbruch-Funktion zurück. */
  countdown(root, from, done) {
    let n = from, timer = null, dead = false;
    root.innerHTML = `<div class="countdown"><div class="countdown-n" id="cdn">${n}</div><div class="countdown-t">Gleich geht es los</div></div>`;
    const el = root.querySelector('#cdn');
    const step = () => {
      if (dead) return;
      n--;
      if (n <= 0) { done(); return; }
      el.textContent = n; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      timer = setTimeout(step, 800);
    };
    el.classList.add('pop');
    timer = setTimeout(step, 800);
    return () => { dead = true; clearTimeout(timer); };
  },
  /* Standardstatistik-Kästchen */
  stats(list) {
    return `<div class="stat-grid">${list.map(s => `<div class="stat"><b>${s.value}</b><span>${s.label}</span></div>`).join('')}</div>`;
  }
};

/* Kleine Schnell-Auswahl für Segment-Knöpfe (Einstellungen). */
function bindSeg(container, onChange) {
  container.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    container.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    onChange(b.dataset.v);
  });
}
