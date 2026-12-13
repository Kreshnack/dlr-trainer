/* Modul: Kopfrechnen (KRN) – Aufgaben werden vorgelesen, das Ergebnis wird eingetippt. */
(() => {
  const { rnd, pick } = U;
  const N = 15, LIMIT = 25;                      // Aufgaben, Sekunden pro Aufgabe (nach dem Vorlesen)
  const OPS = { '+': 'plus', '−': 'minus', '×': 'mal', '÷': 'geteilt durch' };

  function makeTask() {
    for (;;) {
      let cur = rnd(12, 70); const steps = [{ op: null, n: cur }]; const steps_n = rnd(3, 4);
      let ok = true;
      for (let i = 0; i < steps_n && ok; i++) {
        const ops = ['+', '−', '×', '÷'].filter(o => !(o === '×' && cur > 120));
        const op = pick(ops); let n;
        if (op === '+') n = rnd(11, 60);
        else if (op === '−') { if (cur < 14) { ok = false; break; } n = rnd(7, Math.min(60, cur - 2)); }
        else if (op === '×') n = rnd(2, 9);
        else { const d = [2, 3, 4, 5, 6, 7, 8, 9, 12].filter(x => cur % x === 0 && cur / x >= 4); if (!d.length) { ok = false; break; } n = pick(d); }
        cur = op === '+' ? cur + n : op === '−' ? cur - n : op === '×' ? cur * n : cur / n;
        steps.push({ op, n });
      }
      if (!ok || cur < 1 || cur > 900) continue;
      const text = steps.map(s => s.op ? `${OPS[s.op]} ${s.n}` : String(s.n)).join(', ');
      const shown = steps.map(s => s.op ? `${s.op} ${s.n}` : String(s.n)).join('  ');
      return { text, shown, ans: cur, key: shown };
    }
  }

  Modules.register({
    id: 'krn', group: 'zahlen', title: 'Kopfrechnen', testMinutes: 8, _make: makeTask,
    blurb: 'Hörrechnen wie im Test: Die Aufgabe wird vorgelesen, du rechnest im Kopf und tippst das Ergebnis ein.',
    rules: [
      `Du hörst ${N} Rechenaufgaben. Jede wird nur einmal vorgelesen.`,
      'Gerechnet wird der Reihe nach von links nach rechts, ohne Punkt-vor-Strich.',
      `Nach dem Vorlesen hast du ${LIMIT} Sekunden, um das Ergebnis einzutippen. Dann geht es automatisch weiter.`,
      'Ohne Zettel und ohne Taschenrechner. Falsche Antworten kosten Punkte. Kopfhörer sind hilfreich.'
    ],
    tip: 'Behalte nur das Zwischenergebnis im Kopf, nicht die ganze Aufgabe. Rechne beim Zuhören schon mit, statt zu warten, bis alles gesagt ist.',
    extra: Sound.testHtml,
    afterIntro(root) { Sound.bindTest(root); },
    test: {},

    run(root, cfg, done) {
      const st = { i: 0, correct: 0, wrong: 0, mistakes: [], task: null };
      let timer = null, cancel = null, over = false, t0 = 0, fallback = false;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="n">1 / ${N}</b><span>Aufgabe</span></div><div class="m-box"><b id="t">–</b><span>Sekunden</span></div>
        <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="m-q" id="q" style="font-size:2.2rem">🔊</div><div class="m-ctx" id="ctx">Hör gut zu …</div>
        <form class="m-answer" id="form" autocomplete="off"><input id="ans" type="text" inputmode="numeric" aria-label="Deine Antwort" autocomplete="off" disabled><button class="mbtn" type="submit">OK</button></form>
        <div class="m-hint">Enter = bestätigen</div></div>`;
      const $ = (s) => root.querySelector(s), input = $('#ans');

      function next() {
        if (st.i >= N) return finish();
        st.task = Store.fresh('krn', makeTask, t => t.key);
        $('#n').textContent = (st.i + 1) + ' / ' + N; $('#t').textContent = '–';
        $('#bar').firstElementChild.style.width = '100%'; input.value = ''; input.disabled = true;
        $('#q').textContent = '🔊'; $('#ctx').textContent = 'Hör gut zu …';
        cancel = Sound.sayThen(st.task.text, 0.95, (ok) => {
          if (over) return;
          if (!ok) { fallback = true; $('#q').textContent = st.task.shown; $('#ctx').textContent = 'Kein Ton angekommen: Die Aufgabe steht als Text da. Im Test hörst du sie nur.'; }
          else $('#q').textContent = '?';
          start();
        });
      }
      function start() {
        input.disabled = false; input.focus(); t0 = performance.now(); $('#ctx').textContent = fallback ? $('#ctx').textContent : 'Dein Ergebnis?';
        timer = setInterval(() => {
          const left = Math.max(0, LIMIT * 1000 - (performance.now() - t0));
          $('#t').textContent = Math.ceil(left / 1000);
          $('#bar').firstElementChild.style.width = (left / (LIMIT * 10)) + '%';
          $('#bar').classList.toggle('low', left < 5000);
          if (left <= 0) submit();
        }, 100);
      }
      function submit() {
        clearInterval(timer); timer = null; if (over) return;
        const raw = input.value.trim().replace(',', '.'), val = raw === '' ? null : Number(raw);
        if (val !== null && val === st.task.ans) st.correct++;
        else { st.wrong++; st.mistakes.push({ q: st.task.shown, given: raw === '' ? '–' : raw, right: st.task.ans }); }
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        input.disabled = true; st.i++;
        setTimeout(next, 700);
      }
      $('#form').addEventListener('submit', (e) => { e.preventDefault(); if (!input.disabled) submit(); });
      function finish() {
        over = true;
        const score = Math.max(0, st.correct - 0.25 * st.wrong) / N * 100;
        done({
          score,
          stats: [{ label: 'Richtig', value: st.correct + ' / ' + N }, { label: 'Falsch oder leer', value: st.wrong }, { label: 'Genauigkeit', value: Math.round(st.correct / N * 100) + ' %' }],
          notes: st.mistakes.length ? `<h4>Das lief schief</h4><table class="m-table"><thead><tr><th>Aufgabe (der Reihe nach)</th><th>Deine Antwort</th><th>Richtig</th></tr></thead><tbody>${st.mistakes.slice(0, 15).map(m => `<tr><td>${m.q}</td><td class="no nm">${U.esc(m.given)}</td><td class="ok nm">${m.right}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Keine falsche Antwort in dieser Runde.'
        });
      }
      next();
      return () => { over = true; clearInterval(timer); if (cancel) cancel(); Sound.stop(); };
    }
  });
})();
