/* Modul: Instrumenten-Panel (angelehnt an den DLR-Test „Dials“): sechs Zeigerinstrumente, drei davon in vorgegebener Reihenfolge ablesen. */
(() => {
  const { rnd, pick, shuffle } = U;
  /* Nur Skalen mit glatten Teilstrichen: Zahl alle max/10, Striche mit 1, 2, 5, 10 oder 20 Einheiten */
  const SCALES = [{ max: 50, ticks: 50 }, { max: 100, ticks: 50 }, { max: 200, ticks: 40 }, { max: 250, ticks: 50 }, { max: 500, ticks: 50 }, { max: 1000, ticks: 50 }];
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function makePanel() {
    const dials = shuffle(SCALES).map((sc, i) => {
      const m = sc.max, unit = m / sc.ticks, value = unit * rnd(3, sc.ticks - 3);
      return { letter: LETTERS[i], max: m, ticks: sc.ticks, unit, value, face: Math.random() < 0.5 ? 'dark' : 'light', shape: Math.random() < 0.5 ? 'round' : 'square' };
    });
    const ask = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3);
    return { dials, ask, key: dials.map(d => d.max + ':' + d.value).join(',') + '|' + ask.join('') };
  }

  Modules.register({
    id: 'panel', group: 'instrumente', title: 'Instrumenten-Panel', testMinutes: 4, _make: makePanel,
    blurb: 'Mehrere Zeigerinstrumente mit unterschiedlichen Skalen genau und schnell ablesen, in vorgegebener Reihenfolge.',
    rules: [
      'Du siehst ein Panel mit sechs Instrumenten A bis F. Jedes hat eine eigene Skala.',
      'Über dem Panel steht, welche drei Instrumente du in welcher Reihenfolge ablesen sollst, zum Beispiel „C, A, F“.',
      'Tippe die drei Werte direkt hintereinander ein, ohne Leerzeichen und ohne führende Nullen (also 9, nicht 009). Bestätige mit Enter.',
      'Pro Panel hast du nur wenige Sekunden. Es zählt jeder Wert einzeln. Falsche Werte kosten Punkte.'
    ],
    tip: 'Lies zuerst die Zahl, bei der die Nadel gerade vorbei ist, und zähle dann die kleinen Striche bis zur Nadel. Lege dir eine feste Methode zurecht und wechsle sie nicht mitten im Test.',
    test: { duration: 240 },

    run(root, cfg, done) {
      const duration = cfg.duration || 240, PER = 18;
      const st = { good: 0, bad: 0, panels: 0, task: null, t0: 0, tEnd: 0, log: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c">0</b><span>Panels erledigt</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="m-ctx" style="font-size:1.1rem">Lies ab: <b id="ask" style="color:var(--amber);font-size:1.4rem"></b></div>
        <div class="panelgrid" id="grid"></div>
        <form class="m-answer" id="form" autocomplete="off"><input id="ans" type="text" inputmode="numeric" aria-label="Drei Werte" autocomplete="off" placeholder="z. B. 9 45 120 → 945120" style="width:min(420px,70%);font-size:1.5rem"><button class="mbtn" type="submit">OK</button></form>
        <div class="m-bar" id="pbar" style="margin:12px auto 0;max-width:420px;height:4px"><i></i></div>
        <div class="m-hint" id="fb">Drei Werte direkt hintereinander, dann Enter</div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function next() {
        st.task = Store.fresh('panel', makePanel, t => t.key);
        $('#ask').textContent = st.task.ask.map(i => st.task.dials[i].letter).join(', ');
        $('#grid').innerHTML = st.task.dials.map(d => `<div class="pd"><span>${d.letter}</span>${Instr.dial(d.max, d.value, d)}</div>`).join('');
        $('#ans').value = ''; $('#ans').focus(); $('#fb').textContent = 'Drei Werte direkt hintereinander, dann Enter';
        st.t0 = performance.now(); st.tEnd = st.t0 + PER * 1000; locked = false;
      }
      function grade(raw) {
        if (locked) return; locked = true;
        const want = st.task.ask.map(i => st.task.dials[i].value);
        /* Ziffern direkt hintereinander: jeder Sollwert wird der Reihe nach vom Anfang der Eingabe abgelesen */
        let rest = raw.replace(/\D/g, ''), ok = 0; const got = [];
        want.forEach((w) => {
          const ws = String(w);
          if (rest.startsWith(ws)) { ok++; got.push(w); rest = rest.slice(ws.length); }
          else { got.push(rest.slice(0, ws.length) || '–'); rest = rest.slice(ws.length); }
        });
        if (rest) got.push('+' + rest);
        st.good += ok; st.bad += 3 - ok; st.panels++;
        $('#c').textContent = st.panels;
        st.log.push({ ask: st.task.ask.map(i => st.task.dials[i].letter).join(', '), want, got: raw.replace(/\D/g, ''), ok });
        to = setTimeout(next, 150);
      }
      $('#form').addEventListener('submit', (e) => { e.preventDefault(); grade($('#ans').value.trim()); });
      function cleanup() { clearInterval(timer); clearTimeout(to); }
      timer = setInterval(() => {
        const now = performance.now(), left = Math.max(0, endAt - now);
        $('#t').textContent = U.fmtTime(left / 1000);
        $('#bar').firstElementChild.style.width = (left / (duration * 1000) * 100) + '%';
        $('#bar').classList.toggle('low', left < 15000);
        if (!locked) {
          const pl = Math.max(0, st.tEnd - now);
          $('#pbar').firstElementChild.style.width = (pl / (PER * 1000) * 100) + '%';
          if (pl <= 0) grade($('#ans').value.trim());
        }
        if (left <= 0) {
          cleanup();
          const total = st.good + st.bad;
          const score = Math.max(0, st.good - st.bad * 0.5) / (duration / 6) * 100;
          done({ score, stats: [{ label: 'Werte richtig', value: st.good }, { label: 'Werte falsch', value: st.bad }, { label: 'Genauigkeit', value: (total ? Math.round(st.good / total * 100) : 0) + ' %' }, { label: 'Panels', value: st.panels }],
            notes: st.log.some(l => l.ok < 3) ? `<h4>Das lief schief</h4><table class="m-table"><thead><tr><th>Gefragt</th><th>Richtig wäre</th><th>Deine Antwort</th></tr></thead><tbody>${st.log.filter(l => l.ok < 3).slice(0, 15).map(l => `<tr><td>${l.ask}</td><td class="ok nm">${l.want.join('')}</td><td class="no nm">${l.got || '–'}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Alle Werte waren richtig.' });
        }
      }, 100);
      root._owt = { want: () => st.task.ask.map(i => st.task.dials[i].value) };
      next();
      return cleanup;
    }
  });
})();
