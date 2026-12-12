/* Modul: Merkfähigkeit – Zahlenfolgen merken und vorwärts oder rückwärts wiedergeben. */
(() => {
  const { rnd } = U;
  const START = 3, MAX = 14, LIVES = 3, GAP = 250;

  function makeSeq(len) {
    const s = [];
    while (s.length < len) { const d = rnd(0, 9); if (s[s.length - 1] !== d) s.push(d); }
    return s;
  }

  Modules.register({
    id: 'merken', group: 'gedaechtnis', title: 'Merkfähigkeit', testMinutes: 4,
    blurb: 'Zahlenfolgen merken und vorwärts oder rückwärts wiedergeben. Die Folge wird mit jeder richtigen Antwort länger.',
    rules: [
      'Eine Zahlenfolge erscheint Zahl für Zahl auf dem Bildschirm.',
      'Danach tippst du die Folge ein, vorwärts oder rückwärts (wird dir angesagt).',
      'Bei jeder richtigen Antwort wird die Folge um eine Zahl länger.',
      `Du hast ${LIVES} Leben. Ein Fehler kostet eins. Dann ist die Runde vorbei.`
    ],
    tip: 'Bilde Gruppen (zum Beispiel 3-8-1 und 4-9) und sprich sie leise mit. Das entlastet das Gedächtnis.',
    options: [
      { id: 'mode', label: 'Wiedergabe', choices: [{ v: 'vor', label: 'Vorwärts' }, { v: 'rueck', label: 'Rückwärts' }, { v: 'mix', label: 'Gemischt', sub: 'wie im Test' }] },
      { id: 'tempo', label: 'Tempo', choices: [{ v: 1000, label: 'Langsam', sub: '1,0 s' }, { v: 800, label: 'Normal', sub: '0,8 s' }, { v: 600, label: 'Schnell', sub: '0,6 s' }] }
    ],
    defaults: { mode: 'vor', tempo: 800 },
    test: { mode: 'mix', tempo: 800 },

    run(root, cfg, done) {
      const mode = cfg.mode || 'vor', tempo = cfg.tempo || 800;
      const g = { len: START, lives: LIVES, rounds: 0, correct: 0, wrong: 0, span: 0 };
      let timers = [];
      const later = (fn, ms) => timers.push(setTimeout(fn, ms));
      const clear = () => { timers.forEach(clearTimeout); timers = []; };

      const hud = () => `<div class="m-hud">
        <div class="m-box"><b>${g.len}</b><span>Länge</span></div>
        <div class="m-box"><b class="warn">${'♥'.repeat(g.lives)}<i style="opacity:.25;font-style:normal">${'♥'.repeat(LIVES - g.lives)}</i></b><span>Leben</span></div>
        <div class="m-box"><b class="good">${g.correct}</b><span>Richtig</span></div></div>`;

      function round() {
        clear();
        const seq = Store.fresh('merken', () => makeSeq(g.len), s => s.join(''));
        const dir = mode === 'mix' ? (Math.random() < .5 ? 'vor' : 'rueck') : mode;
        root.innerHTML = `${hud()}<div class="m-center"><div class="m-ctx">Merk dir die Zahlen …</div><div class="digit" id="digit"></div></div>`;
        const el = root.querySelector('#digit'), step = tempo + GAP;
        seq.forEach((d, i) => {
          later(() => { el.textContent = d; }, 700 + i * step);
          later(() => { el.textContent = ''; }, 700 + i * step + tempo);
        });
        later(() => ask(seq, dir), 700 + seq.length * step + 150);
      }

      function ask(seq, dir) {
        root.innerHTML = `${hud()}<div class="m-center">
          <div class="m-ctx" style="font-size:1.15rem">Gib die ${seq.length} Zahlen <b style="color:var(--amber)">${dir === 'vor' ? 'vorwärts' : 'rückwärts'}</b> ein.</div>
          <form class="m-answer" id="form" autocomplete="off"><input id="ans" type="text" inputmode="numeric" maxlength="${MAX + 4}" aria-label="Zahlenfolge" autocomplete="off"><button class="mbtn" type="submit">OK</button></form>
          <div class="m-hint">Nur Ziffern, ohne Leerzeichen · Enter = bestätigen</div></div>`;
        const input = root.querySelector('#ans'); input.focus();
        root.querySelector('#form').addEventListener('submit', (e) => {
          e.preventDefault();
          const given = input.value.replace(/\s+/g, '');
          const target = (dir === 'vor' ? seq : seq.slice().reverse()).join('');
          grade(seq, dir, given, target);
        });
      }

      function grade(seq, dir, given, target) {
        const ok = given === target;
        g.rounds++;
        if (ok) { g.correct++; g.span = Math.max(g.span, g.len); } else { g.wrong++; g.lives--; }
        const over = g.lives <= 0 || (ok && g.len >= MAX);
        root.innerHTML = `${hud()}<div class="m-center">
          <div class="m-fb ${ok ? 'good' : 'bad'}">${ok ? 'Richtig' : 'Falsch'}</div>
          <div class="m-ctx" style="margin-top:10px">Gezeigt: <b style="color:#fff">${seq.join(' ')}</b>${dir === 'rueck' ? `<br>Rückwärts: <b style="color:#fff">${target.split('').join(' ')}</b>` : ''}</div>
          ${ok ? '' : `<div class="m-ctx">Deine Antwort: <b class="bad">${given ? given.split('').join(' ') : '–'}</b></div>`}
          <div style="margin-top:22px"><button class="mbtn" id="go" type="button">${over ? 'Fertig' : 'Weiter'}</button></div></div>`;
        const go = root.querySelector('#go'); go.focus();
        go.addEventListener('click', () => { if (over) return finish(); if (ok) g.len++; round(); });
      }

      function finish() {
        clear();
        const target = mode === 'rueck' ? 7 : mode === 'mix' ? 8 : 9;
        const score = g.span ? (g.span - 2) / (target - 2) * 100 : 0;
        done({
          score,
          stats: [{ label: 'Gemerkte Zahlen', value: g.span || '–' }, { label: 'Runden', value: g.rounds }, { label: 'Richtig', value: g.correct }, { label: 'Falsch', value: g.wrong }],
          notes: `<h4>Auswertung</h4>Die Note richtet sich nach der längsten Folge, die du fehlerfrei wiedergegeben hast. Für die Note A brauchst du etwa ${Math.ceil(2 + (target - 2) * .9)} Zahlen.`
        });
      }
      round();
      return clear;
    }
  });
})();
