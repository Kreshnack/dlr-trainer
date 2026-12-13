/* Modul: Kopfrechnen unter Zeitdruck. Aufgaben werden zufällig erzeugt und wiederholen sich nicht. */
(() => {
  const { rnd, pick } = U;

  const gens = {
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
        const kt = pick([120, 180, 240, 300, 360, 420, 480]), min = pick([5, 10, 15, 20, 25, 30, 40, 45]);
        return { q: `${kt} kt · ${min} min`, ctx: 'Wie viele nautische Meilen (nm) in dieser Zeit?', a: (kt / 60) * min };
      }
    ],
    schwer: [
      () => { const a = rnd(13, 49), b = rnd(11, 29); return { q: `${a} × ${b}`, a: a * b }; },
      () => { const b = rnd(12, 25), r = rnd(12, 60); return { q: `${b * r} ÷ ${b}`, a: r }; },
      () => { const p = pick([5, 10, 15, 20, 25, 30, 35, 40, 60, 75]), n = rnd(2, 60) * 20; return { q: `${p} % von ${n}`, a: (n * p) / 100 }; },
      () => { const lh = rnd(2, 24) * 100, h = pick([2, 3, 4, 5, 6, 7, 8, 9]); return { q: `${lh} l/h · ${h} h`, ctx: 'Wie viele Liter Treibstoff werden verbraucht?', a: lh * h }; },
      () => { const n1 = rnd(3, 9), k = rnd(4, 15), n2 = rnd(n1 + 1, 14); return { q: `${n1} Teile wiegen ${n1 * k} kg`, ctx: `Wie viel kg wiegen ${n2} Teile?`, a: n2 * k }; }
    ]
  };
  // Testaufgaben: bewusst schwer (zweistellig mal zweistellig, Klammern, Prozent, Treibstoff, Flugstrecke, Dreisatz)
  gens.test = [
    () => { const a = rnd(23, 89), b = rnd(12, 48); return { q: `${a} × ${b}`, a: a * b }; },
    () => { const a = rnd(12, 49), b = rnd(12, 49), c = rnd(3, 9); return { q: `(${a} + ${b}) × ${c}`, a: (a + b) * c }; },
    () => { const b = rnd(13, 29), r = rnd(15, 79); return { q: `${b * r} ÷ ${b}`, a: r }; },
    () => { const p = pick([15, 35, 45, 65, 85]), n = rnd(3, 60) * 20; return { q: `${p} % von ${n}`, a: (n * p) / 100 }; },
    () => { const lh = rnd(8, 49) * 50, h = pick([1.5, 2.5, 3.5, 4.5, 5.5, 6.5]); return { q: `${lh} l/h · ${U.fmtNum(h)} h`, ctx: 'Wie viele Liter Treibstoff werden verbraucht?', a: lh * h }; },
    () => { const kt = pick([150, 210, 270, 330, 390, 450, 510, 570]), min = 2 * rnd(2, 22); return { q: `${kt} kt · ${min} min`, ctx: 'Wie viele nautische Meilen (nm) in dieser Zeit?', a: (kt / 60) * min }; },
    () => { const n1 = rnd(3, 9), k = rnd(6, 19), n2 = rnd(n1 + 2, 17); return { q: `${n1} Teile wiegen ${n1 * k} kg`, ctx: `Wie viel kg wiegen ${n2} Teile?`, a: n2 * k }; },
    () => { const a = rnd(120, 480), b = rnd(120, 480), c = rnd(15, 99); return { q: `${a} + ${b} − ${c}`, a: a + b - c }; }
  ];
  // Aufgabenzeit, die für volle Punktzahl nötig ist (Sekunden pro richtige Aufgabe)
  const PACE = { leicht: 4, mittel: 7, schwer: 10, test: 7 };
  const CAP = { leicht: 75, mittel: 100, schwer: 100, test: 100 };

  Modules.register({
    id: 'rechnen', group: 'rechnen', title: 'Kopfrechnen', testMinutes: 3, _gens: gens,
    blurb: 'Rechnen unter Zeitdruck, ohne Taschenrechner: Grundrechenarten, Prozent, Dreisatz sowie Flug- und Treibstoffaufgaben.',
    rules: [
      'Du siehst eine Aufgabe und tippst das Ergebnis ein. Mit Enter bestätigst du.',
      'So viele Aufgaben wie möglich richtig lösen, bis die Zeit abläuft.',
      'Falsche Antworten kosten Punkte. Es zählt Tempo und Genauigkeit.',
      'Ohne Taschenrechner und ohne Zettel.'
    ],
    tip: 'Rechne in Schritten (zum Beispiel 47 × 6 = 40 × 6 + 7 × 6) und lass dich von einer schwierigen Aufgabe nicht aufhalten. Leer lassen und Enter überspringt sie.',
    test: { level: 'test', duration: 180 },

    run(root, cfg, done) {
      const level = cfg.level || 'mittel', duration = cfg.duration || 120;
      const st = { correct: 0, wrong: 0, mistakes: [], task: null, t0: 0, times: [] };
      let timer = null;
      root.innerHTML = `
        <div class="m-hud">
          <div class="m-box"><b id="t">${duration}</b><span>Sekunden</span></div>
          <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div>
          <div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div>
        </div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center" id="box">
          <div class="m-q" id="q"></div><div class="m-ctx" id="ctx"></div>
          <form class="m-answer" id="form" autocomplete="off">
            <input id="ans" type="text" inputmode="numeric" aria-label="Deine Antwort" autocomplete="off">
            <button class="mbtn" type="submit">OK</button>
          </form>
          <div class="m-hint">Enter = bestätigen · leer lassen = überspringen</div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const input = $('#ans'), box = $('#box');
      const endAt = performance.now() + duration * 1000;

      function next() {
        st.task = Store.fresh('rechnen', () => pick(gens[level])(), t => t.q);
        $('#q').textContent = st.task.q; $('#ctx').textContent = st.task.ctx || '';
        st.t0 = performance.now(); input.value = ''; input.focus();
      }
      function flash(c) { box.classList.remove('flash-ok', 'flash-bad'); void box.offsetWidth; box.classList.add(c); setTimeout(() => box.classList.remove(c), 260); }

      $('#form').addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = input.value.trim().replace(',', '.');
        const val = raw === '' ? null : Number(raw);
        st.times.push((performance.now() - st.t0) / 1000);
        if (val !== null && val === st.task.a) { st.correct++; flash('flash-ok'); }
        else { st.wrong++; flash('flash-bad'); st.mistakes.push({ q: st.task.q, ctx: st.task.ctx || '', given: raw === '' ? '–' : raw, right: st.task.a }); }
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        next();
      });

      timer = setInterval(() => {
        const left = Math.max(0, endAt - performance.now());
        $('#t').textContent = Math.ceil(left / 1000);
        $('#bar').firstElementChild.style.width = (left / (duration * 1000) * 100) + '%';
        $('#bar').classList.toggle('low', left < 10000);
        if (left <= 0) finish();
      }, 100);

      function finish() {
        clearInterval(timer); timer = null;
        const total = st.correct + st.wrong;
        const avg = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0;
        const target = duration / PACE[level];
        const net = Math.max(0, st.correct - st.wrong * (level === 'test' ? 1 : 0.5));   // streng: ein Fehler hebt eine richtige Antwort auf
        const score = Math.min(CAP[level], net / target * 100);
        done({
          score,
          stats: [
            { label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong },
            { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' },
            { label: 'Ø pro Aufgabe', value: U.fmtNum(avg) + ' s' }
          ],
          notes: st.mistakes.length ? `<h4>Das lief schief</h4><table class="m-table"><thead><tr><th>Aufgabe</th><th>Deine Antwort</th><th>Richtig</th></tr></thead><tbody>${st.mistakes.slice(0, 12).map(m => `<tr><td>${m.q}${m.ctx ? `<br><small>${m.ctx}</small>` : ''}</td><td class="no nm">${U.esc(m.given)}</td><td class="ok nm">${m.right}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Keine falsche Antwort in dieser Runde.'
        });
      }
      next();
      return () => { if (timer) clearInterval(timer); };
    }
  });
})();
