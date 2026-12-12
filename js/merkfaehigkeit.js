/* Übung: Merkfähigkeit – Zahlenfolgen merken und vorwärts oder rückwärts wiedergeben. */
const Merkfaehigkeit = (() => {
  const ID = 'merkfaehigkeit';
  const START_LEN = 3, MAX_LEN = 14, LIVES = 3, GAP = 250;

  const MODES = [
    { id: 'vor', label: 'Vorwärts', sub: 'in der gezeigten Reihenfolge' },
    { id: 'rueck', label: 'Rückwärts', sub: 'von hinten nach vorn' }
  ];
  const TEMPOS = [
    { ms: 1000, label: 'Langsam', sub: '1,0 s pro Zahl' },
    { ms: 800, label: 'Normal', sub: '0,8 s pro Zahl' },
    { ms: 600, label: 'Schnell', sub: '0,6 s pro Zahl' }
  ];

  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

  /* Ziffernfolge ohne zwei gleiche Ziffern direkt hintereinander (sonst sieht man den Wechsel nicht). */
  function makeSequence(len) {
    const seq = [];
    while (seq.length < len) {
      const d = rnd(0, 9);
      if (seq[seq.length - 1] !== d) seq.push(d);
    }
    return seq;
  }

  function summary() {
    const list = Store.results(ID);
    if (!list.length) return 'Noch keine Runde gespielt';
    const best = list.reduce((m, r) => Math.max(m, r.span), 0);
    return `${list.length} Runde${list.length === 1 ? '' : 'n'} · Bestwert: ${best} Zahlen`;
  }

  function mount(root) {
    let mode = 'vor';
    let tempo = 800;
    let timers = [];

    function cleanup() { timers.forEach(clearTimeout); timers = []; }
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };

    function showSetup() {
      cleanup();
      root.innerHTML = `
        <a class="back" href="#/">← Zurück zur Übersicht</a>
        <h1>Merkfähigkeit</h1>
        <p class="lead">Eine Zahlenfolge erscheint Zahl für Zahl. Danach tippst du sie ein. Bei jeder richtigen Antwort wird die Folge um eine Zahl länger. Du hast ${LIVES} Leben.</p>
        <div class="panel">
          <div class="field"><span class="lbl">Wiedergabe</span>
            <div class="seg" id="md">${MODES.map(m => `<button type="button" data-v="${m.id}" aria-pressed="${m.id === mode}">${m.label}<small>${m.sub}</small></button>`).join('')}</div>
          </div>
          <div class="field"><span class="lbl">Tempo</span>
            <div class="seg" id="tp">${TEMPOS.map(t => `<button type="button" data-v="${t.ms}" aria-pressed="${t.ms === tempo}">${t.label}<small>${t.sub}</small></button>`).join('')}</div>
          </div>
          <button class="btn block" id="start" type="button">Starten</button>
        </div>
        <p class="note">Tipp: Sprich dir die Zahlen leise vor oder bilde Gruppen (zum Beispiel 3–4–7 und 1–9). Das hilft dem Gedächtnis.</p>`;
      root.querySelector('#md').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        mode = b.dataset.v;
        root.querySelectorAll('#md button').forEach(x => x.setAttribute('aria-pressed', x === b));
      });
      root.querySelector('#tp').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        tempo = Number(b.dataset.v);
        root.querySelectorAll('#tp button').forEach(x => x.setAttribute('aria-pressed', x === b));
      });
      root.querySelector('#start').addEventListener('click', startGame);
    }

    function startGame() {
      cleanup();
      const g = { len: START_LEN, lives: LIVES, rounds: 0, correct: 0, wrong: 0, span: 0 };
      nextRound(g);
    }

    function hud(g) {
      return `
        <div class="hud">
          <div class="box"><b>${g.len}</b><span>Länge</span></div>
          <div class="box"><b class="warn">${'♥'.repeat(g.lives)}${'<i style="opacity:.25;font-style:normal">♥</i>'.repeat(LIVES - g.lives)}</b><span>Leben</span></div>
          <div class="box"><b class="good">${g.correct}</b><span>Richtig</span></div>
        </div>`;
    }

    function nextRound(g) {
      cleanup();
      const seq = makeSequence(g.len);
      root.innerHTML = `
        ${hud(g)}
        <div class="panel">
          <div class="task"><div class="ctx" id="msg">Merk dir die Zahlen …</div><div class="digit" id="digit" aria-live="off"></div></div>
        </div>
        <div class="row"><button class="btn ghost" id="abort" type="button">Abbrechen</button></div>`;
      root.querySelector('#abort').addEventListener('click', showSetup);
      const el = root.querySelector('#digit');
      const step = tempo + GAP;
      seq.forEach((d, i) => {
        later(() => { el.textContent = d; }, 600 + i * step);
        later(() => { el.textContent = ''; }, 600 + i * step + tempo);
      });
      later(() => askAnswer(g, seq), 600 + seq.length * step + 150);
    }

    function askAnswer(g, seq) {
      const dir = mode === 'vor' ? 'vorwärts' : 'rückwärts';
      root.innerHTML = `
        ${hud(g)}
        <div class="panel">
          <div class="task"><div class="ctx">Gib die ${seq.length} Zahlen <b>${dir}</b> ein.</div></div>
          <form class="answer-row" id="form" autocomplete="off">
            <input id="ans" type="text" inputmode="numeric" pattern="[0-9 ]*" maxlength="${MAX_LEN + 4}" aria-label="Deine Zahlenfolge" autocomplete="off">
            <button class="btn" type="submit">OK</button>
          </form>
          <div class="hint">Nur Ziffern, ohne Leerzeichen · Enter = bestätigen</div>
        </div>
        <div class="row"><button class="btn ghost" id="abort" type="button">Abbrechen</button></div>`;
      const input = root.querySelector('#ans');
      input.focus();
      root.querySelector('#abort').addEventListener('click', showSetup);
      root.querySelector('#form').addEventListener('submit', (e) => {
        e.preventDefault();
        const given = input.value.replace(/\s+/g, '');
        const target = (mode === 'vor' ? seq : seq.slice().reverse()).join('');
        grade(g, seq, given, target);
      });
    }

    function grade(g, seq, given, target) {
      const ok = given === target;
      g.rounds++;
      if (ok) { g.correct++; g.span = Math.max(g.span, g.len); }
      else { g.wrong++; g.lives--; }

      const gameOver = g.lives <= 0 || (ok && g.len >= MAX_LEN);
      root.innerHTML = `
        ${hud(g)}
        <div class="panel">
          <div class="task">
            <div class="q ${ok ? 'good' : 'bad'}">${ok ? 'Richtig!' : 'Leider falsch'}</div>
            <div class="ctx">Gezeigt: <b>${seq.join(' ')}</b>${mode === 'rueck' ? `<br>Richtig rückwärts: <b>${target.split('').join(' ')}</b>` : ''}</div>
            ${ok ? '' : `<div class="ctx">Deine Antwort: <b class="bad">${given ? given.split('').join(' ') : '–'}</b></div>`}
          </div>
          <div class="row" style="justify-content:center;margin-top:16px">
            <button class="btn" id="go" type="button">${gameOver ? 'Ergebnis ansehen' : 'Weiter'}</button>
          </div>
        </div>`;
      const go = root.querySelector('#go');
      go.focus();
      go.addEventListener('click', () => {
        if (gameOver) return finish(g);
        if (ok) g.len++;
        nextRound(g);
      });
    }

    function finish(g) {
      cleanup();
      const before = Store.results(ID).filter(r => r.mode === mode);
      const bestBefore = before.reduce((m, r) => Math.max(m, r.span), 0);
      Store.addResult(ID, { t: Date.now(), mode, tempo, span: g.span, rounds: g.rounds, correct: g.correct, wrong: g.wrong });

      let cmp;
      if (!before.length) cmp = 'Das ist deine erste Runde in diesem Modus – ab jetzt hast du einen Vergleichswert.';
      else if (g.span > bestBefore) cmp = `🏆 Neuer Bestwert! Bisher: ${bestBefore} Zahlen.`;
      else cmp = `Dein Bestwert in diesem Modus: ${bestBefore} Zahlen.`;
      const modeLabel = MODES.find(m => m.id === mode).label;
      const tempoLabel = TEMPOS.find(t => t.ms === tempo).label;

      root.innerHTML = `
        <h1>Ergebnis</h1>
        <p class="lead">${modeLabel} · ${tempoLabel}</p>
        <div class="result-grid">
          <div class="box"><b class="good">${g.span || '–'}</b><span>Gemerkte Zahlen</span></div>
          <div class="box"><b>${g.rounds}</b><span>Runden</span></div>
          <div class="box"><b class="good">${g.correct}</b><span>Richtig</span></div>
          <div class="box"><b class="bad">${g.wrong}</b><span>Falsch</span></div>
        </div>
        <div class="panel"><p style="margin:0">${cmp}</p></div>
        <div class="row">
          <button class="btn" id="again" type="button">Nochmal</button>
          <button class="btn ghost" id="setup" type="button">Einstellungen ändern</button>
          <a class="btn ghost" href="#/" style="text-decoration:none">Übersicht</a>
        </div>`;
      root.querySelector('#again').addEventListener('click', startGame);
      root.querySelector('#setup').addEventListener('click', showSetup);
    }

    showSetup();
    return cleanup;
  }

  return { id: ID, mount, summary };
})();
