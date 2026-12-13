/* Modul: Fluglage – künstlichen Horizont lesen und die Lage des Flugzeugs erkennen. */
(() => {
  const { rnd, pick, shuffle } = U;
  const PITCH = ['Steigflug', 'Horizontalflug', 'Sinkflug'];
  const BANK = ['Linkskurve', 'Geradeausflug', 'Rechtskurve'];
  const pitchCat = (p) => (p >= 5 ? 0 : p <= -5 ? 2 : 1);
  const bankCat = (b) => (b >= 15 ? 2 : b <= -15 ? 0 : 1);
  const label = (pc, bc) => (pc === 1 && bc === 1 ? 'Horizontalflug geradeaus' : `${PITCH[pc]} · ${BANK[bc]}`);

  /* Art A: Lage in Worten beschreiben */
  function kindA() {
    const pitch = pick([-20, -15, -10, -10, 10, 10, 15, 20, 0]);
    const bank = pick([-45, -30, -15, -15, 15, 15, 30, 45, 0]);
    const pc = pitchCat(pitch), bc = bankCat(bank);
    const all = [];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== pc || b !== bc) all.push([a, b]);
    const near = all.filter(([a, b]) => a === pc || b === bc);       // teilweise richtig
    const picks = shuffle(near).slice(0, 3);
    const opts = shuffle([{ t: label(pc, bc), ok: true }, ...picks.map(([a, b]) => ({ t: label(a, b), ok: false }))]);
    return { key: `A:${pitch}:${bank}`, kind: 'A', svg: Instr.attitude(pitch, bank), q: 'Welche Fluglage zeigt der künstliche Horizont?', opts };
  }
  /* Art B: Querlage dem Flugzeug von hinten zuordnen */
  function kindB() {
    const bank = pick([-45, -30, -15, 15, 30, 45]);
    const pitch = pick([-15, -10, 0, 0, 10, 15]);
    const others = shuffle([-45, -30, -15, 15, 30, 45].filter(v => v !== bank && v !== -bank)).slice(0, 2);
    const set = [bank, -bank, ...others];
    const opts = shuffle(set.map(v => ({ svg: Instr.planeBack(v), ok: v === bank })));
    return { key: `B:${pitch}:${bank}`, kind: 'B', svg: Instr.attitude(pitch, bank), q: 'Welches Flugzeug (von hinten gesehen) passt zur Querlage im künstlichen Horizont?', opts };
  }
  const makeTask = () => (Math.random() < 0.55 ? kindA() : kindB());

  Modules.register({
    id: 'horizont', group: 'instrumente', title: 'Fluglage', testMinutes: 3, _make: makeTask, _kindA: kindA, _kindB: kindB,
    blurb: 'Künstlichen Horizont lesen: Steigen oder Sinken, Linksneigung oder Rechtsneigung erkennen.',
    rules: [
      'Du siehst einen künstlichen Horizont. Blau ist der Himmel, Braun der Boden. Das gelbe Flugzeug in der Mitte ist fest.',
      'Steigflug: Der Horizont liegt tief, man sieht viel Himmel. Sinkflug: Der Horizont liegt hoch, man sieht viel Boden.',
      'Bei einer Kurve kippt der Horizont. Bei Rechtsneigung dreht er sich nach links (gegen den Uhrzeigersinn), bei Linksneigung nach rechts.',
      'Wähle die passende Beschreibung oder das passende Flugzeug von hinten. Tasten 1 bis 4 oder Anklicken.'
    ],
    tip: 'Merke dir: Das Flugzeug dreht sich, der Horizont scheint sich in die Gegenrichtung zu drehen. Hängt der rechte Flügel nach unten, steigt der Horizont rechts nach oben.',
    test: { duration: 180 },

    run(root, cfg, done) {
      const duration = cfg.duration || 180;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="qtext" id="q"></div><div class="instbox" id="inst"></div><div class="m-opts qopts" id="opts"></div><div class="m-hint">Tasten 1–4 oder anklicken</div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function next() {
        st.task = Store.fresh('horizont', makeTask, t => t.key);
        $('#q').textContent = st.task.q;
        $('#inst').innerHTML = st.task.svg;
        const o = $('#opts');
        o.className = st.task.kind === 'B' ? 'cubes' : 'm-opts qopts';
        o.innerHTML = st.task.opts.map((x, i) => st.task.kind === 'B'
          ? `<button class="cubebtn" type="button" data-i="${i}"><span class="k">${i + 1}</span>${x.svg}</button>`
          : `<button class="m-opt" type="button" data-i="${i}"><span class="k">${i + 1}</span><span>${U.esc(x.t)}</span></button>`).join('');
        st.t0 = performance.now(); locked = false;
      }
      function choose(i) {
        if (locked) return; locked = true;
        const btns = root.querySelectorAll('.m-opt, .cubebtn'), ok = st.task.opts[i].ok;
        st.times.push((performance.now() - st.t0) / 1000);
        btns[i].classList.add(ok ? 'right' : 'wrong');
        if (!ok) btns[st.task.opts.findIndex(x => x.ok)].classList.add('right');
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        to = setTimeout(next, ok ? 220 : 1000);
      }
      const onClick = (e) => { const b = e.target.closest('.m-opt, .cubebtn'); if (b) choose(Number(b.dataset.i)); };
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
          const score = Math.max(0, st.correct - st.wrong * 0.33) / (duration / 11) * 100;
          done({ score, stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Aufgabe', value: U.fmtNum(avg) + ' s' }] });
        }
      }, 100);
      next();
      return cleanup;
    }
  });
})();
