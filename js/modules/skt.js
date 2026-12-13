/* Modul: Dreieckstest (SKT) – Dreiecke nach einer Regel links/rechts einsortieren; die Regel wechselt und wird nur kurz gezeigt. */
(() => {
  const { rnd, pick, shuffle } = U;
  const COL = { rot: '#e2574c', blau: '#3d8bd9', gelb: '#f2c230', grün: '#3fb77a' };
  const SIDES = ['Links', 'Mitte', 'Rechts'];
  /* Jede Regel sortiert ein Dreieck in genau eine von drei Möglichkeiten: 0 = links, 1 = Mitte, 2 = rechts */
  const RULES = [
    { id: 'farbe', txt: 'Rot → links · Blau → Mitte · Gelb oder grün → rechts', f: t => t.col === 'rot' ? 0 : t.col === 'blau' ? 1 : 2 },
    { id: 'punkte', txt: '1 Punkt → links · 2 oder 3 Punkte → Mitte · 4 Punkte → rechts', f: t => t.n === 1 ? 0 : t.n <= 3 ? 1 : 2 },
    { id: 'spitze', txt: 'Spitze oben und groß → links · Spitze oben und klein → Mitte · Spitze unten → rechts', f: t => t.up ? (t.big ? 0 : 1) : 2 },
    { id: 'gerade', txt: 'Gelb → Mitte · sonst: gerade Punktzahl → links, ungerade → rechts', f: t => t.col === 'gelb' ? 1 : t.n % 2 === 0 ? 0 : 2 },
    { id: 'rotgross', txt: 'Rot oder blau und groß → links · rot oder blau und klein → Mitte · gelb oder grün → rechts', f: t => t.col === 'rot' || t.col === 'blau' ? (t.big ? 0 : 1) : 2 },
    { id: 'gruen', txt: 'Grün → links · nicht grün mit Spitze unten → Mitte · nicht grün mit Spitze oben → rechts', f: t => t.col === 'grün' ? 0 : !t.up ? 1 : 2 },
    { id: 'mehrfach', txt: 'Mindestens 3 Punkte → links · genau 2 Punkte → Mitte · genau 1 Punkt → rechts', f: t => t.n >= 3 ? 0 : t.n === 2 ? 1 : 2 },
    { id: 'klein', txt: 'Klein → links · groß mit Spitze oben → Mitte · groß mit Spitze unten → rechts', f: t => !t.big ? 0 : t.up ? 1 : 2 },
    { id: 'kaltwarm', txt: 'Blau oder grün → links · gelb → Mitte · rot → rechts', f: t => t.col === 'blau' || t.col === 'grün' ? 0 : t.col === 'gelb' ? 1 : 2 },
    { id: 'gelb', txt: 'Gelb → links · nicht gelb mit 1 oder 2 Punkten → Mitte · nicht gelb mit 3 oder 4 Punkten → rechts', f: t => t.col === 'gelb' ? 0 : t.n <= 2 ? 1 : 2 },
    { id: 'unten', txt: 'Spitze unten und gerade → links · Spitze oben und ungerade → Mitte · alles andere → rechts', f: t => !t.up && t.n % 2 === 0 ? 0 : t.up && t.n % 2 === 1 ? 1 : 2 }
  ];
  const N_TASKS = 45, LIMIT = 4000;     // 45 Dreiecke, je 4 Sekunden
  const SHOW_MS = 4500;

  function svg(t) {
    const pts = t.up ? '50,12 92,86 8,86' : '8,14 92,14 50,88';
    const y = (a, b) => (t.up ? a : b);
    const spots = { 1: [[50, y(62, 36)]], 2: [[38, y(70, 30)], [62, y(70, 30)]], 3: [[50, y(48, 28)], [36, y(72, 20)], [64, y(72, 20)]], 4: [[38, y(54, 30)], [62, y(54, 30)], [28, y(76, 20)], [72, y(76, 20)]] }[t.n];
    const sz = t.big ? 170 : 105;
    return `<svg viewBox="0 0 100 100" width="${sz}" height="${sz}" role="img" aria-label="Dreieck"><polygon points="${pts}" fill="${COL[t.col]}" stroke="#0a1626" stroke-width="2"/>${spots.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${t.n === 4 ? 5 : 6}" fill="#fff"/>`).join('')}</svg>`;
  }
  const makeStim = () => ({ up: Math.random() < 0.5, col: pick(Object.keys(COL)), n: rnd(1, 4), big: Math.random() < 0.5 });

  Modules.register({
    id: 'skt', group: 'aufmerksamkeit', title: 'Dreieckstest', testMinutes: 3, _stim: makeStim, _rules: RULES,
    blurb: 'Dreiecke nach einer Regel nach links, in die Mitte oder nach rechts einsortieren. Die Regel wechselt und ist nur kurz zu sehen.',
    rules: [
      'Du siehst ein Dreieck mit Farbe, Ausrichtung, Größe und Punkten. Eine Regel sagt, ob es nach links, in die Mitte oder nach rechts gehört.',
      'Entscheide mit den Pfeiltasten ← ↓ → (oder 1, 2, 3) oder den drei Knöpfen.',
      'Die Regel erscheint bei jedem Wechsel nur wenige Sekunden. Danach musst du sie dir merken.',
      'Es sind 45 Dreiecke. Für jedes hast du 4 Sekunden, danach geht es von selbst weiter (ohne Antwort gibt es keine Punkte). Die Regel wechselt alle 6 bis 10 Dreiecke. Falsche Antworten kosten Punkte.'
    ],
    tip: 'Lies jede neue Regel ganz und sprich sie dir kurz innerlich vor. Die meisten Fehler passieren in den ersten Dreiecken nach einem Wechsel, weil die alte Regel noch im Kopf ist.',
    test: {},

    run(root, cfg, done) {
      const st = { rule: null, since: 0, nextAt: 0, bag: [], recent: [], post: { n: 0, w: 0, open: false }, left: 0 };
      let hideT = null;
      function drawRule() {   // Regel ohne Wiederholung: erst alle durch, nie eine der letzten vier
        if (!st.bag.length) st.bag = shuffle(RULES.slice());
        let i = st.bag.findIndex(r => !st.recent.includes(r.id)); if (i < 0) i = 0;
        const r = st.bag.splice(i, 1)[0]; st.recent.push(r.id); if (st.recent.length > 4) st.recent.shift();
        return r;
      }
      const keyMap = { ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, '1': 0, '2': 1, '3': 2 };
      return Runner.mc(root, {
        n: N_TASKS, limit: LIMIT,
        layout: `<div class="qtext" id="rule" style="min-height:4.2em"></div><div id="fig" style="margin:6px auto;min-height:175px;display:flex;align-items:center;justify-content:center"></div>
          <div class="m-opts m-opts3"><button class="m-opt" type="button" data-s="0"><span class="k">←</span><span>Links</span></button><button class="m-opt" type="button" data-s="1"><span class="k">↓</span><span>Mitte</span></button><button class="m-opt" type="button" data-s="2"><span class="k">→</span><span>Rechts</span></button></div>
          <div class="m-hint">Pfeiltasten ← ↓ → oder 1 2 3</div>`,
        make(i) {
          let changed = false;
          if (!st.rule || (st.since >= st.nextAt)) { st.rule = drawRule(); st.since = 0; st.nextAt = rnd(6, 10); st.post = { n: 0, w: 0, open: true }; changed = true; }
          st.since++;
          return Object.assign(makeStim(), { rule: st.rule, changed });
        },
        show(t, $) {
          if (t.changed) {
            $('#rule').innerHTML = `<span style="display:block"><small style="color:var(--amber);display:block">Neue Regel</small>${t.rule.txt}</span>`;
            clearTimeout(hideT);
            hideT = setTimeout(() => { const el = $('#rule'); if (el) el.innerHTML = '<span style="display:block;color:rgba(255,255,255,.45)"><small style="display:block">Regel läuft</small>Merk dir die Regel</span>'; }, SHOW_MS);
          }
          $('#fig').innerHTML = svg(t);
        },
        pick: (el) => { const b = el.closest('.m-opt'); return b ? Number(b.dataset.s) : -1; },
        keyIdx: (e) => (e.key in keyMap ? keyMap[e.key] : null),
        isRight: (t, i) => t.rule.f(t) === i,
        mark: (i, r) => { const b = r.querySelector(`[data-s="${i}"]`); b.classList.add('picked'); setTimeout(() => b.classList.remove('picked'), 150); },
        cleanup() { clearTimeout(hideT); },
        finish(res, s) {
          let afterChange = 0;
          res.forEach((r, i) => { if (r.task.changed) for (let k = i; k < Math.min(i + 3, res.length); k++) if (!res[k].ok) afterChange++; });
          return { score: Runner.score(s.c, s.w, s.n, 3), stats: Runner.stats(s),
            notes: `<h4>Nach Regelwechseln</h4>Fehler oder verpasste Dreiecke direkt nach einem Wechsel (die ersten 3 Dreiecke): <b>${afterChange}</b>.` };
        }
      }, done);
    }
  });
})();
