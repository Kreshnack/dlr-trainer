/* Modul: Uhren lesen (angelehnt an den DLR-Test „OWT“, optischer Wahrnehmungstest):
   Ein 3×3-Feld aus acht-teiligen Uhren (Skala 1–8) wird kurz gezeigt. Vorher steht, welche Uhren „kritisch“ sind
   (rund, eckig, schwarz oder weiß). Genau vier Uhren sind kritisch. Ihre Werte tippt man in Lesereihenfolge ein. */
(() => {
  const { rnd, pick, shuffle } = U;
  const N_TASKS = 12, SHOW_MS = 2800, BRIEF_MS = 2200, LIMIT = 10000;
  const CRITS = [
    { id: 'round', txt: 'Runde Instrumente', f: c => c.shape === 'round' },
    { id: 'square', txt: 'Eckige Instrumente', f: c => c.shape === 'square' },
    { id: 'dark', txt: 'Schwarze Instrumente', f: c => c.face === 'dark' },
    { id: 'light', txt: 'Weiße Instrumente', f: c => c.face === 'light' }
  ];

  function makeTask() {
    const crit = pick(CRITS), start = rnd(0, 7) * 45 + pick([0, 0, 22, -22]) * 0;    // eine Ausrichtung für alle neun Uhren des Bildes
    const hot = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4);
    // Beschriftung: nur einige Positionen tragen eine Zahl (mindestens drei, damit sich die Ausrichtung erkennen lässt)
    const labels = new Set(shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, rnd(3, 5)));
    const clocks = [];
    for (let i = 0; i < 9; i++) {
      const want = hot.includes(i);
      let c;
      do { c = { shape: Math.random() < 0.5 ? 'round' : 'square', face: Math.random() < 0.5 ? 'dark' : 'light' }; } while (crit.f(c) !== want);
      // Der Zeiger zeigt meist auf eine Position ohne Zahl (Versatz), seltener direkt auf eine Zahl
      const free = [1, 2, 3, 4, 5, 6, 7, 8].filter(p => !labels.has(p));
      c.pos = Math.random() < 0.75 && free.length ? pick(free) : rnd(1, 8);
      c.hot = want; clocks.push(c);
    }
    const ans = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => clocks[i].hot).map(i => clocks[i].pos);
    return { crit, start, labels, clocks, ans, key: crit.id + start + [...labels].join('') + clocks.map(c => c.shape[0] + c.face[0] + c.pos).join('') };
  }
  const gridHtml = (t) => t.clocks.map(c => Instr.owtClock({ shape: c.shape, face: c.face, start: t.start, labels: t.labels, pos: c.pos })).join('');

  Modules.register({
    id: 'panel', group: 'instrumente', title: 'Uhren lesen', testMinutes: 3, _make: makeTask,
    blurb: 'Neun Uhren erscheinen nur kurz. Du liest die vier „kritischen“ Uhren ab und tippst ihre Werte der Reihe nach ein.',
    rules: [
      'Zuerst steht, welche Uhren kritisch sind: runde, eckige, schwarze oder weiße. Es sind immer genau vier von neun.',
      'Dann erscheint für 2,8 Sekunden ein Feld mit 3 × 3 Uhren. Jede Uhr hat acht Positionen (1 bis 8, im Uhrzeigersinn). Nicht jede Position ist beschriftet, und der Zeiger zeigt oft zwischen zwei Zahlen oder auf eine Position ohne Zahl.',
      'Alle neun Uhren eines Bildes sind gleich ausgerichtet. Die Ausrichtung ändert sich aber von Bild zu Bild.',
      'Nach dem Verschwinden tippst du die vier Werte der kritischen Uhren ein: von links nach rechts, Reihe für Reihe, direkt hintereinander und ohne Leerzeichen (zum Beispiel 3718). Die Eingabe geht nach der vierten Zahl automatisch ab, Korrigieren ist nicht möglich. Mit 0 meldest du „nicht gesehen“: Das kostet keine Punkte. Du hast dafür 10 Sekunden. Es sind 12 Bilder.'
    ],
    tip: 'Such zuerst eine beschriftete Zahl und merk dir, wo sie liegt: Damit kennst du die Ausrichtung für alle Uhren. Dann prägst du dir von jeder kritischen Uhr nur die Zeigerrichtung ein und rechnest sie nach dem Verschwinden in Positionen um. Wenn du etwas weiter vom Bildschirm weg sitzt, siehst du mehr Uhren auf einmal.',
    test: {},

    run(root, cfg, done) {
      let timers = [];
      const onInput = (e) => {
        if (e.target.id !== 'ans') return;
        const el = e.target; el.value = el.value.replace(/[^0-9]/g, '').slice(0, 4);
        root.querySelectorAll('#dots i').forEach((d, i) => d.classList.toggle('f', i < el.value.length));
        if (el.value.length === 4 && root._rt) root._rt.choose(el.value);
      };
      root.addEventListener('input', onInput);
      return Runner.mc(root, {
        n: N_TASKS, limit: LIMIT, read: { ms: BRIEF_MS + SHOW_MS },
        layout: `<div class="owt-crit" id="crit"></div><div class="owt" id="grid" style="visibility:hidden"></div>
          <div class="owt-in" id="inp" hidden><div class="owt-dots" id="dots"><i></i><i></i><i></i><i></i></div>
          <input id="ans" type="text" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Vier Werte"></div><div class="m-hint" id="hint"></div>`,
        make: () => Store.fresh('panel', makeTask, t => t.key),
        show(t, $) {
          $('#crit').innerHTML = 'Kritisch: ' + t.crit.txt;
          $('#grid').style.visibility = 'hidden'; $('#inp').hidden = true; $('#hint').textContent = '';
          timers.push(setTimeout(() => { $('#grid').innerHTML = gridHtml(t); $('#grid').style.visibility = 'visible'; }, BRIEF_MS));
        },
        read: { ms: BRIEF_MS + SHOW_MS, barFrom: BRIEF_MS, leave(t, $) { $('#grid').style.visibility = 'hidden'; $('#grid').innerHTML = ''; } },
        open(t, $) {
          $('#crit').innerHTML = 'Gib die Werte ein: ' + t.crit.txt;
          $('#inp').hidden = false; $('#hint').textContent = 'Vier Zahlen: links nach rechts, Reihe für Reihe. 0 = nicht gesehen';
          const inp = $('#ans'); inp.value = ''; inp.focus();
          $('#dots').querySelectorAll('i').forEach(d => d.classList.remove('f'));
        },
        keyIdx() { return null; },
        cleanup() { timers.forEach(clearTimeout); root.removeEventListener('input', onInput); },
        timeoutValue: (t, $) => { const v = $('#ans') ? $('#ans').value : ''; return v ? v : null; },
        isRight: (t, v) => v === t.ans.join(''),
        finish(res, s) {
          let good = 0, bad = 0, unseen = 0;
          res.forEach(r => r.task.ans.forEach((a, i) => { const typed = r.idx === null || r.idx === undefined ? '' : String(r.idx), g = typed[i]; if (g === String(a)) good++; else if (g === undefined || g === '0') unseen++; else bad++; }));
          const total = N_TASKS * 4, score = Math.max(0, good - bad / 7) / total * 100;
          const wrongRows = res.filter(r => !r.ok);
          return { score, stats: [{ label: 'Werte richtig', value: good }, { label: 'Werte falsch', value: bad }, { label: 'Nicht gesehen / Zeit', value: unseen }, { label: 'Bilder komplett richtig', value: `${res.filter(r => r.ok).length} von ${N_TASKS}` }],
            notes: wrongRows.length ? `<h4>Das lief schief</h4><table class="m-table"><thead><tr><th>Kritisch</th><th>Richtig wäre</th><th>Deine Eingabe</th></tr></thead><tbody>${wrongRows.slice(0, 15).map(r => `<tr><td>${r.task.crit.txt}</td><td class="ok nm">${r.task.ans.join('')}</td><td class="no nm">${r.answered ? (r.idx || '–') : 'Zeit abgelaufen'}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Alle Werte waren richtig.' };
        }
      }, done);
    }
  });
})();
