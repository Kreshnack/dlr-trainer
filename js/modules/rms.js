/* Modul: Zahlengedächtnis (RMS) – Ziffern werden vorgelesen, die letzten sind rückwärts zu nennen. */
(() => {
  const { rnd } = U;
  const N = 12, GAP = 900;

  function makeTask(k) {
    const len = rnd(k, k + 7), d = [];   // zufällig viele Ziffern vorweg, auch gar keine
    for (let i = 0; i < len; i++) { let x; do { x = rnd(0, 9); } while (i && x === d[i - 1]); d.push(x); }
    return { digits: d, k, ans: d.slice(-k).reverse().join(''), key: d.join('') };
  }

  Modules.register({
    id: 'rms', group: 'zahlen', title: 'Zahlengedächtnis', testMinutes: 5, _make: makeTask,
    blurb: 'Ein Zahlenstrom wird vorgelesen. Du merkst dir immer die letzten Ziffern und nennst sie rückwärts.',
    rules: [
      `Du hörst ${N} Mal eine Folge einzelner Ziffern, etwa eine pro Sekunde. Die Länge der Folge ist zufällig: Manchmal kommen zuerst viele Ziffern, manchmal gleich nur die gefragten.`,
      'Am Ende der Folge tippst du die letzten Ziffern in umgekehrter Reihenfolge ein. Zuerst die allerletzte Ziffer, dann die davor und so weiter.',
      'In den ersten 6 Durchgängen sind es die letzten 4 Ziffern, danach die letzten 5.',
      'Du weißt nicht, wann die Folge endet. Halte also immer die jeweils letzten Ziffern bereit. Erst wenn die Folge zu Ende ist, erscheint das Eingabefeld. Kopfhörer sind hilfreich.'
    ],
    tip: 'Sprich die letzten Ziffern leise im Takt nach und lass die älteste jeweils fallen. Beim Abruf liest du dann einfach rückwärts ab.',
    extra: Sound.testHtml,
    afterIntro(root) { Sound.bindTest(root); },
    test: {},

    run(root, cfg, done) {
      const st = { i: 0, correct: 0, mistakes: [] };
      let tm = null, over = false, task = null, noSpeech = !Sound.speechOk;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="n">1 / ${N}</b><span>Durchgang</span></div><div class="m-box"><b id="c">0</b><span>Beantwortet</span></div></div>
        <div class="m-center"><div class="m-q" id="q" style="font-size:3rem">🔊</div><div class="m-ctx" id="ctx"></div>
        <form class="m-answer" id="form" autocomplete="off"><input id="ans" type="text" inputmode="numeric" aria-label="Ziffern rückwärts" autocomplete="off" disabled><button class="mbtn" type="submit">OK</button></form>
        <div class="m-hint" id="hint"></div></div>`;
      const $ = (s) => root.querySelector(s), input = $('#ans');

      let cancel = null, heardAny = false;
      function prompt() {
        if (over) return;
        $('#q').textContent = '?'; $('#ctx').textContent = `Die letzten ${task.k} Ziffern, rückwärts:`; $('#hint').textContent = 'Enter = bestätigen';
        input.disabled = false; input.focus();
      }
      /* Die Ziffern werden nacheinander gesprochen. Das Eingabefeld erscheint erst, wenn die letzte Ziffer fertig gesprochen ist. */
      function playDigits(j) {
        if (over) return;
        if (j >= task.digits.length) { tm = setTimeout(prompt, noSpeech ? 300 : 500); return; }
        const d = task.digits[j];
        if (noSpeech) {
          $('#q').textContent = d;
          tm = setTimeout(() => { $('#q').textContent = ''; tm = setTimeout(() => playDigits(j + 1), 250); }, GAP - 250);
          return;
        }
        cancel = Sound.sayThen(String(d), 1.2, (ok) => {
          if (over) return;
          if (!ok && !heardAny) { noSpeech = true; playDigits(j); return; }   // kein Ton: Ziffern stattdessen anzeigen
          heardAny = true;
          tm = setTimeout(() => playDigits(j + 1), 380);
        }, 2500);
      }
      function next() {
        if (st.i >= N) return finish();
        task = Store.fresh('rms', () => makeTask(st.i < 6 ? 4 : 5), t => t.key);
        $('#n').textContent = (st.i + 1) + ' / ' + N; input.value = ''; input.disabled = true;
        $('#q').textContent = noSpeech ? '' : '🔊'; $('#ctx').textContent = 'Zuhören …'; $('#hint').textContent = '';
        tm = setTimeout(() => playDigits(0), 1200);
      }
      $('#form').addEventListener('submit', (e) => {
        e.preventDefault(); if (input.disabled) return;
        const raw = input.value.replace(/\D/g, '');
        if (raw === task.ans) st.correct++; else st.mistakes.push({ seq: task.digits.join(' '), k: task.k, given: raw || '–', right: task.ans });
        $('#c').textContent = st.i + 1; input.disabled = true; st.i++;
        setTimeout(next, 600);
      });
      function finish() {
        over = true;
        done({
          score: st.correct / N * 100,
          stats: [{ label: 'Richtig', value: st.correct + ' / ' + N }, { label: 'Falsch', value: N - st.correct }, { label: 'Ton', value: noSpeech ? 'nur Text' : 'gesprochen' }],
          notes: st.mistakes.length ? `<h4>Das lief schief</h4><table class="m-table"><thead><tr><th>Folge</th><th>Gefragt</th><th>Deine Antwort</th><th>Richtig</th></tr></thead><tbody>${st.mistakes.slice(0, 12).map(m => `<tr><td>${m.seq}</td><td>letzte ${m.k}, rückwärts</td><td class="no nm">${U.esc(m.given)}</td><td class="ok nm">${m.right}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Alle Folgen richtig.'
        });
      }
      next();
      return () => { over = true; clearTimeout(tm); if (cancel) cancel(); Sound.stop(); };
    }
  });
})();
