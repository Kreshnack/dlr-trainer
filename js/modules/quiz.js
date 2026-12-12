/* Module: Physik & Technik und Englisch – Wissensfragen. Jede Frage kommt erst wieder, wenn alle anderen einmal dran waren. */
(() => {
  function quiz(def) {
    Modules.register({
      id: def.id, group: 'wissen', title: def.title, testMinutes: def.testMinutes, blurb: def.blurb,
      rules: def.rules, tip: def.tip, _bank: def.bank,
      options: [{ id: 'duration', label: 'Dauer', choices: [{ v: 180, label: '3 Min.' }, { v: 300, label: '5 Min.' }, { v: 420, label: '7 Min.' }] }],
      defaults: { duration: 300 },
      test: { duration: def.testMinutes * 60 },

      run(root, cfg, done) {
        const duration = cfg.duration || 300;
        const st = { correct: 0, wrong: 0, q: null, opts: [], t0: 0, mistakes: [], times: [] };
        let timer = null, locked = false, to = null;
        root.innerHTML = `
          <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
          <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
          <div class="m-bar" id="bar"><i></i></div>
          <div class="m-center"><div class="qtext" id="q"></div><div class="m-opts qopts" id="opts"></div><div class="m-hint">Tasten 1–4 oder anklicken</div></div>`;
        const $ = (s) => root.querySelector(s);
        const endAt = performance.now() + duration * 1000;

        function next() {
          st.q = Store.fromBank(def.id, def.bank);
          st.opts = U.shuffle([{ t: st.q.a, ok: true }, ...st.q.w.map(t => ({ t, ok: false }))]);
          $('#q').textContent = st.q.q;
          $('#opts').innerHTML = st.opts.map((o, i) => `<button class="m-opt" type="button" data-i="${i}"><span class="k">${i + 1}</span><span>${U.esc(o.t)}</span></button>`).join('');
          st.t0 = performance.now(); locked = false;
        }
        function choose(i) {
          if (locked) return; locked = true;
          const btns = root.querySelectorAll('.m-opt'), ok = st.opts[i].ok;
          st.times.push((performance.now() - st.t0) / 1000);
          btns[i].classList.add(ok ? 'right' : 'wrong');
          if (!ok) { btns[st.opts.findIndex(o => o.ok)].classList.add('right'); st.mistakes.push({ q: st.q.q, a: st.q.a }); }
          ok ? st.correct++ : st.wrong++;
          $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
          to = setTimeout(next, ok ? 250 : 1100);
        }
        const onClick = (e) => { const b = e.target.closest('.m-opt'); if (b) choose(Number(b.dataset.i)); };
        const onKey = (e) => { const n = Number(e.key); if (n >= 1 && n <= 4) choose(n - 1); };
        root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
        function cleanup() { clearInterval(timer); clearTimeout(to); document.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); }
        timer = setInterval(() => {
          const left = Math.max(0, endAt - performance.now());
          $('#t').textContent = U.fmtTime(left / 1000);
          $('#bar').firstElementChild.style.width = (left / (duration * 1000) * 100) + '%';
          $('#bar').classList.toggle('low', left < 15000);
          if (left <= 0) {
            cleanup();
            const total = st.correct + st.wrong, avg = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0;
            const score = Math.max(0, st.correct - st.wrong * 0.25) / (duration / def.pace) * 100;
            done({
              score,
              stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Frage', value: U.fmtNum(avg) + ' s' }],
              notes: st.mistakes.length ? `<h4>Das solltest du nachschlagen</h4><table class="m-table"><thead><tr><th>Frage</th><th>Richtige Antwort</th></tr></thead><tbody>${st.mistakes.slice(0, 12).map(m => `<tr><td>${U.esc(m.q)}</td><td class="ok">${U.esc(m.a)}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Keine falsche Antwort in dieser Runde.'
            });
          }
        }, 100);
        next();
        return cleanup;
      }
    });
  }

  quiz({
    id: 'physik', title: 'Physik & Technik', testMinutes: 5, pace: 16, bank: BANK_PHYSIK,
    blurb: `Physikalisches und technisches Grundwissen: Mechanik, Druck, Strömung, Wärme, Elektrik und Navigation (${BANK_PHYSIK.length} Fragen).`,
    rules: ['Du bekommst Fragen mit vier Antworten, genau eine ist richtig.', 'Beantworte so viele Fragen wie möglich, bis die Zeit abläuft.', 'Falsche Antworten kosten etwas Punkte. Rate nur, wenn du eine Antwort ausschließen kannst.', 'Eine Frage erscheint erst wieder, wenn alle anderen einmal dran waren. Rechnen ist ohne Taschenrechner gedacht.'],
    tip: 'Schreibe bei Rechenfragen kurz die Formel hin und achte auf die Einheiten. Oft lässt sich schon durch Abschätzen eine Antwort ausschließen.'
  });
  quiz({
    id: 'englisch', title: 'Englisch', testMinutes: 5, pace: 12, bank: BANK_ENGLISCH,
    blurb: `Aviation English und Grundlagen: Begriffe, Abkürzungen, Funkphraseologie, Grammatik und Leseverständnis (${BANK_ENGLISCH.length} Fragen).`,
    rules: ['Du bekommst Fragen auf Englisch mit vier Antworten, genau eine ist richtig.', 'Beantworte so viele Fragen wie möglich, bis die Zeit abläuft.', 'Falsche Antworten kosten etwas Punkte.', 'Eine Frage erscheint erst wieder, wenn alle anderen einmal dran waren.'],
    tip: 'Achte bei Grammatikfragen auf Signalwörter wie „since“, „for“, „yesterday“ oder „by the time“. Sie verraten meist die Zeitform.'
  });
})();
