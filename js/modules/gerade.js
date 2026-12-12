/* Modul: Konzentration (Gerade/Ungerade) – Daueraufmerksamkeit bei monotonen Reizen. */
(() => {
  const { rnd } = U;
  const PACE = { langsam: 1800, normal: 1400, schnell: 1100 };

  function makePair() {
    const target = Math.random() < 0.28;
    const ev = () => rnd(1, 49) * 2, od = () => rnd(0, 49) * 2 + 1;
    if (target) return [ev(), ev()];
    const kind = rnd(0, 2);
    return kind === 0 ? [od(), od()] : kind === 1 ? [ev(), od()] : [od(), ev()];
  }

  Modules.register({
    id: 'gerade', group: 'konzentration', title: 'Konzentration: Gerade/Ungerade', testMinutes: 2,
    blurb: 'Daueraufmerksamkeit: Zahlenpaare laufen durch, du reagierst nur auf eine bestimmte Regel.',
    rules: [
      'Es erscheint immer ein Zahlenpaar.',
      'Drücke „Beide gerade“ (oder die Leertaste), wenn beide Zahlen gerade sind.',
      'Bei allen anderen Paaren drückst du nichts.',
      'Die Aufgabe ist absichtlich eintönig. Es geht darum, über die ganze Zeit konzentriert zu bleiben.'
    ],
    tip: 'Schau nur auf die letzte Ziffer jeder Zahl. Gerade Ziffern sind 0, 2, 4, 6, 8.',
    options: [
      { id: 'pace', label: 'Tempo', choices: [{ v: 'langsam', label: 'Langsam' }, { v: 'normal', label: 'Normal' }, { v: 'schnell', label: 'Schnell' }] },
      { id: 'duration', label: 'Dauer', choices: [{ v: 60, label: '1 Min.' }, { v: 90, label: '1,5 Min.' }, { v: 120, label: '2 Min.' }] }
    ],
    defaults: { pace: 'normal', duration: 90 },
    test: { pace: 'normal', duration: 120 },

    run(root, cfg, done) {
      const step = PACE[cfg.pace || 'normal'], duration = cfg.duration || 90;
      const total = Math.floor(duration * 1000 / step);
      const st = { i: -1, hits: 0, fa: 0, targets: 0, responded: false, rts: [], shownAt: 0, cur: null };
      let timers = [];
      const later = (f, ms) => timers.push(setTimeout(f, ms));
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="p">0/${total}</b><span>Paare</span></div><div class="m-box"><b id="h" class="good">0</b><span>Treffer</span></div></div>
        <div class="m-bar"><i id="bar" style="width:0;background:var(--amber)"></i></div>
        <div class="m-center"><div class="m-ctx">Beide Zahlen gerade?</div><div class="pair" id="pair"></div>
        <button class="mbtn big" id="hit" type="button">Beide gerade</button><div class="m-hint">Leertaste = Beide gerade</div></div>`;
      const $ = (s) => root.querySelector(s);
      const pair = $('#pair'), btn = $('#hit');

      function respond() {
        if (st.responded || !st.cur) return;
        st.responded = true;
        const isT = st.cur[0] % 2 === 0 && st.cur[1] % 2 === 0;
        if (isT) { st.hits++; st.rts.push(performance.now() - st.shownAt); btn.classList.add('ok'); $('#h').textContent = st.hits; } else { st.fa++; btn.classList.add('no'); }
        setTimeout(() => btn.classList.remove('ok', 'no'), 220);
      }
      const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); respond(); } };
      document.addEventListener('keydown', onKey); btn.addEventListener('click', respond);

      function show(i) {
        if (i >= total) return finish();
        st.i = i; st.responded = false;
        st.cur = Store.fresh('gerade', makePair, p => p.join(','));
        if (st.cur[0] % 2 === 0 && st.cur[1] % 2 === 0) st.targets++;
        pair.innerHTML = `<span>${st.cur[0]}</span><i>·</i><span>${st.cur[1]}</span>`;
        pair.classList.remove('in'); void pair.offsetWidth; pair.classList.add('in');
        st.shownAt = performance.now();
        $('#p').textContent = (i + 1) + '/' + total;
        $('#bar').style.width = ((i + 1) / total * 100) + '%';
        later(() => show(i + 1), step);
      }
      function clear() { timers.forEach(clearTimeout); timers = []; document.removeEventListener('keydown', onKey); }
      function finish() {
        clear();
        const miss = st.targets - st.hits;
        const avgRt = st.rts.length ? st.rts.reduce((a, b) => a + b, 0) / st.rts.length : 0;
        const score = Math.max(0, (st.hits - st.fa * 0.8) / Math.max(1, st.targets) * 100);
        done({ score, stats: [{ label: 'Treffer', value: `${st.hits} von ${st.targets}` }, { label: 'Verpasst', value: miss }, { label: 'Fehlalarme', value: st.fa }, { label: 'Ø Reaktion', value: avgRt ? U.fmtNum(avgRt / 1000, 2) + ' s' : '–' }] });
      }
      later(() => show(0), 700);
      return clear;
    }
  });
})();
