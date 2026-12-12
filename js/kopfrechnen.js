/* Übung: Kopfrechnen unter Zeitdruck. Alle Aufgaben werden zufällig selbst erzeugt. */
const Kopfrechnen = (() => {
  const ID = 'kopfrechnen';

  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[rnd(0, arr.length - 1)];

  /* Aufgaben-Generatoren je Stufe. Antworten sind immer ganze Zahlen. */
  const generators = {
    leicht: [
      () => { const a = rnd(11, 99), b = rnd(11, 99); return { q: `${a} + ${b}`, a: a + b }; },
      () => { const a = rnd(30, 99), b = rnd(11, a - 1); return { q: `${a} − ${b}`, a: a - b }; },
      () => { const a = rnd(2, 12), b = rnd(2, 9); return { q: `${a} × ${b}`, a: a * b }; }
    ],
    mittel: [
      () => { const a = rnd(100, 999), b = rnd(100, 999); return { q: `${a} + ${b}`, a: a + b }; },
      () => { const a = rnd(200, 999), b = rnd(100, a - 1); return { q: `${a} − ${b}`, a: a - b }; },
      () => { const a = rnd(12, 99), b = rnd(3, 9); return { q: `${a} × ${b}`, a: a * b }; },
      () => { const b = rnd(3, 12), r = rnd(11, 99); return { q: `${b * r} ÷ ${b}`, a: r }; },
      () => {
        const kt = pick([120, 180, 240, 300, 360, 420, 480]), min = pick([5, 10, 15, 20, 25, 30]);
        return { q: `${kt} kt · ${min} min`, ctx: 'Wie viele nautische Meilen (nm) in dieser Zeit?', a: (kt / 60) * min };
      }
    ],
    schwer: [
      () => { const a = rnd(13, 49), b = rnd(11, 29); return { q: `${a} × ${b}`, a: a * b }; },
      () => { const b = rnd(12, 25), r = rnd(12, 60); return { q: `${b * r} ÷ ${b}`, a: r }; },
      () => {
        const p = pick([5, 10, 15, 20, 25, 30, 35, 40, 60, 75]), n = rnd(2, 40) * 20;
        return { q: `${p} % von ${n}`, a: (n * p) / 100 };
      },
      () => {
        const lh = rnd(2, 24) * 100, h = pick([2, 3, 4, 5, 6, 7, 8, 9]);
        return { q: `${lh} l/h · ${h} h`, ctx: 'Wie viele Liter Treibstoff werden verbraucht?', a: lh * h };
      },
      () => {
        const n1 = rnd(3, 9), k = rnd(4, 15), n2 = rnd(n1 + 1, 14);
        return { q: `${n1} Teile wiegen ${n1 * k} kg`, ctx: `Wie viel kg wiegen ${n2} Teile?`, a: n2 * k };
      }
    ]
  };

  const LEVELS = [
    { id: 'leicht', label: 'Leicht', sub: '+ − × klein' },
    { id: 'mittel', label: 'Mittel', sub: '3-stellig, ÷, nm' },
    { id: 'schwer', label: 'Schwer', sub: '%, Dreisatz, l/h' }
  ];
  const DURATIONS = [
    { s: 60, label: '1 Min.' },
    { s: 120, label: '2 Min.' },
    { s: 180, label: '3 Min.' }
  ];

  function nextTask(level, last) {
    let t, tries = 0;
    do { t = pick(generators[level])(); tries++; } while (last && t.q === last.q && tries < 10);
    return t;
  }

  const fmt = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

  function summary() {
    const list = Store.results(ID);
    if (!list.length) return 'Noch keine Runde gespielt';
    const last = list[list.length - 1];
    return `${list.length} Runde${list.length === 1 ? '' : 'n'} · zuletzt ${last.correct} richtig`;
  }

  function mount(root) {
    let level = 'mittel';
    let duration = 120;
    let timer = null;
    let onKey = null;

    function cleanup() {
      if (timer) clearInterval(timer);
      timer = null;
      if (onKey) document.removeEventListener('keydown', onKey);
      onKey = null;
    }

    function showSetup() {
      cleanup();
      root.innerHTML = `
        <a class="back" href="#/">← Zurück zur Übersicht</a>
        <h1>Kopfrechnen</h1>
        <p class="lead">So viele Aufgaben wie möglich richtig lösen – ohne Taschenrechner, ohne Zettel. Mit Enter bestätigst du die Antwort.</p>
        <div class="panel">
          <div class="field"><span class="lbl">Schwierigkeit</span>
            <div class="seg" id="lv">${LEVELS.map(l => `<button type="button" data-v="${l.id}" aria-pressed="${l.id === level}">${l.label}<small>${l.sub}</small></button>`).join('')}</div>
          </div>
          <div class="field"><span class="lbl">Dauer</span>
            <div class="seg" id="du">${DURATIONS.map(d => `<button type="button" data-v="${d.s}" aria-pressed="${d.s === duration}">${d.label}</button>`).join('')}</div>
          </div>
          <button class="btn block" id="start" type="button">Runde starten</button>
        </div>
        <p class="note">Tipp: Falsche Antworten und leere Eingaben zählen als Fehler. Es geht um Tempo <em>und</em> Genauigkeit.</p>`;
      root.querySelector('#lv').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        level = b.dataset.v;
        root.querySelectorAll('#lv button').forEach(x => x.setAttribute('aria-pressed', x === b));
      });
      root.querySelector('#du').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        duration = Number(b.dataset.v);
        root.querySelectorAll('#du button').forEach(x => x.setAttribute('aria-pressed', x === b));
      });
      root.querySelector('#start').addEventListener('click', startRound);
    }

    function startRound() {
      cleanup();
      const state = { correct: 0, wrong: 0, mistakes: [], task: null, taskStart: 0, times: [] };
      root.innerHTML = `
        <div class="hud">
          <div class="box"><b id="t">${duration}</b><span>Sekunden</span></div>
          <div class="box"><b id="c" class="good">0</b><span>Richtig</span></div>
          <div class="box"><b id="w" class="bad">0</b><span>Falsch</span></div>
        </div>
        <div class="bar" id="bar"><i></i></div>
        <div class="panel" id="stage">
          <div class="task"><div class="q" id="q"></div><div class="ctx" id="ctx"></div></div>
          <form class="answer-row" id="form" autocomplete="off">
            <input id="ans" type="text" inputmode="numeric" pattern="[0-9]*" aria-label="Deine Antwort" autocomplete="off" autofocus>
            <button class="btn" type="submit">OK</button>
          </form>
          <div class="hint">Enter = bestätigen · leer lassen = überspringen</div>
        </div>
        <div class="row"><button class="btn ghost" id="abort" type="button">Abbrechen</button></div>`;

      const $ = (id) => root.querySelector('#' + id);
      const input = $('ans'), stage = $('stage');
      const endAt = performance.now() + duration * 1000;

      function showTask() {
        state.task = nextTask(level, state.task);
        $('q').textContent = state.task.q;
        $('ctx').textContent = state.task.ctx || '';
        state.taskStart = performance.now();
        input.value = '';
        input.focus();
      }

      function flash(cls) {
        stage.classList.remove('flash-ok', 'flash-bad');
        void stage.offsetWidth;
        stage.classList.add(cls);
        setTimeout(() => stage.classList.remove(cls), 250);
      }

      $('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = input.value.trim().replace(',', '.');
        const val = raw === '' ? null : Number(raw);
        const ok = val !== null && Number.isFinite(val) && val === state.task.a;
        state.times.push((performance.now() - state.taskStart) / 1000);
        if (ok) { state.correct++; flash('flash-ok'); }
        else {
          state.wrong++; flash('flash-bad');
          state.mistakes.push({ q: state.task.q, ctx: state.task.ctx || '', given: raw === '' ? '–' : raw, right: state.task.a });
        }
        $('c').textContent = state.correct;
        $('w').textContent = state.wrong;
        showTask();
      });

      $('abort').addEventListener('click', showSetup);

      timer = setInterval(() => {
        const left = Math.max(0, endAt - performance.now());
        $('t').textContent = Math.ceil(left / 1000);
        $('bar').firstElementChild.style.width = (left / (duration * 1000) * 100) + '%';
        $('bar').classList.toggle('low', left < 10000);
        if (left <= 0) finish(state);
      }, 100);

      showTask();
    }

    function finish(state) {
      cleanup();
      const total = state.correct + state.wrong;
      const quote = total ? Math.round(state.correct / total * 100) : 0;
      const avg = state.times.length ? state.times.reduce((a, b) => a + b, 0) / state.times.length : 0;
      const before = Store.results(ID).filter(r => r.level === level && r.duration === duration);
      const bestBefore = before.reduce((m, r) => Math.max(m, r.correct), 0);
      Store.addResult(ID, { t: Date.now(), level, duration, correct: state.correct, wrong: state.wrong, avg: Number(avg.toFixed(2)) });

      let cmp = '';
      if (!before.length) cmp = 'Das ist deine erste Runde mit dieser Einstellung – ab jetzt hast du einen Vergleichswert.';
      else if (state.correct > bestBefore) cmp = `🏆 Neuer Bestwert! Bisher: ${bestBefore} richtig.`;
      else cmp = `Dein Bestwert bei dieser Einstellung: ${bestBefore} richtig.`;

      const levelLabel = LEVELS.find(l => l.id === level).label;
      const mistakes = state.mistakes.length ? `
        <div class="panel"><h2>Das lief schief</h2>
          <table><thead><tr><th>Aufgabe</th><th>Deine Antwort</th><th>Richtig</th></tr></thead><tbody>
            ${state.mistakes.map(m => `<tr><td>${m.q}${m.ctx ? `<br><span class="note">${m.ctx}</span>` : ''}</td><td class="num bad">${m.given}</td><td class="num good">${m.right}</td></tr>`).join('')}
          </tbody></table></div>` : '';

      root.innerHTML = `
        <h1>Ergebnis</h1>
        <p class="lead">${levelLabel} · ${duration / 60} Minute${duration === 60 ? '' : 'n'}</p>
        <div class="result-grid">
          <div class="box"><b class="good">${state.correct}</b><span>Richtig</span></div>
          <div class="box"><b class="bad">${state.wrong}</b><span>Falsch</span></div>
          <div class="box"><b class="${quote >= 90 ? 'good' : quote >= 70 ? 'warn' : 'bad'}">${quote} %</b><span>Genauigkeit</span></div>
          <div class="box"><b>${fmt(avg)} s</b><span>Ø pro Aufgabe</span></div>
        </div>
        <div class="panel"><p style="margin:0">${cmp}</p></div>
        ${mistakes}
        <div class="row">
          <button class="btn" id="again" type="button">Nochmal</button>
          <button class="btn ghost" id="setup" type="button">Einstellungen ändern</button>
          <a class="btn ghost" href="#/" style="text-decoration:none">Übersicht</a>
        </div>`;
      root.querySelector('#again').addEventListener('click', startRound);
      root.querySelector('#setup').addEventListener('click', showSetup);
    }

    showSetup();
    return cleanup;
  }

  return { id: ID, mount, summary };
})();
