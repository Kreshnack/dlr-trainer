'use strict';
/* Gemeinsamer Ablauf für Aufgaben mit fester Anzahl und fester Zeit pro Aufgabe.
   Jede Aufgabe hat ein eigenes Zeitlimit (Balken oben). Läuft die Zeit ab, zählt die Aufgabe als nicht beantwortet.
   Während der Aufgaben gibt es keine Rückmeldung zu richtig oder falsch. */
const Runner = (() => {
  /* spec: n, limit (ms), layout (HTML), make(i) → Aufgabe, show(task, $, i), isRight(task, idx), finish(res, sum) → Ergebnis,
     optional: read {ms, enter, leave} (Lesephase vor der Antwort), open(task, $), mark(idx, root), pick(target) → Index,
     keyIdx(e, task) → Index, optCount(task) */
  function mc(root, spec, done) {
    const N = spec.n, st = { i: -1, res: [], task: null, t0: 0, open: false, answered: 0 };
    let tm = null, to = null, to2 = null, dead = false;
    root.innerHTML = `
      <div class="m-hud"><div class="m-box"><b id="p">0/${N}</b><span>Aufgabe</span></div>
      <div class="m-box"><b id="c">0</b><span>Beantwortet</span></div></div>
      <div class="m-bar" id="bar"><i></i></div>
      <div class="m-center" id="body">${spec.layout}</div>`;
    const $ = (s) => root.querySelector(s);
    const fill = $('#bar').firstElementChild;
    function runBar(ms, cls) {
      fill.style.transition = 'none'; fill.style.width = '100%'; $('#bar').classList.toggle('read', !!cls); void fill.offsetWidth;
      fill.style.transition = `width ${ms}ms linear`; fill.style.width = '0%';
    }
    function next() {
      if (dead) return;
      st.i++;
      if (st.i >= N) return finish();
      st.task = spec.make(st.i);
      $('#p').textContent = (st.i + 1) + '/' + N;
      spec.show(st.task, $, st.i);
      if (spec.read) {
        if (spec.read.enter) spec.read.enter(st.task, $);
        if (spec.read.barFrom) { fill.style.transition = 'none'; fill.style.width = '0%'; to2 = setTimeout(() => runBar(spec.read.ms - spec.read.barFrom, true), spec.read.barFrom); } else runBar(spec.read.ms, true);
        to = setTimeout(() => { if (spec.read.leave) spec.read.leave(st.task, $); openAnswer(); }, spec.read.ms);
      } else openAnswer();
    }
    function openAnswer() {
      if (dead) return;
      st.open = true; st.t0 = performance.now();
      if (spec.open) spec.open(st.task, $);
      runBar(spec.limit, false);
      tm = setTimeout(() => choose(spec.timeoutValue ? spec.timeoutValue(st.task, $) : null), spec.limit);
    }
    /* idx = Antwortindex, oder beliebiger Wert (z. B. Text) bei eigener Auswertung; null = Zeit abgelaufen */
    function choose(idx, ok) {
      if (!st.open || dead) return;
      st.open = false; clearTimeout(tm);
      const t = (performance.now() - st.t0) / 1000, answered = idx !== null;
      const right = answered ? (ok !== undefined ? ok : spec.isRight(st.task, idx)) : false;
      st.res.push({ task: st.task, idx, ok: right, t, answered });
      if (answered) { st.answered++; $('#c').textContent = st.answered; if (spec.mark) spec.mark(idx, root); }
      if (spec.gap) {   // Countdown bis zur nächsten Aufgabe
        const b = $('#body'), ov = document.createElement('div'); let n = Math.round(spec.gap / 1000);
        b.style.position = 'relative'; ov.className = 'gapov'; b.appendChild(ov);
        const tick = () => { ov.innerHTML = `<small>Weiter in</small><b>${n}</b>`; n--; if (n >= 0) to2 = setTimeout(tick, 1000); };
        tick(); to = setTimeout(() => { ov.remove(); next(); }, spec.gap);
      } else to = setTimeout(next, answered ? 220 : 120);
    }
    const onClick = (e) => { if (!st.open || !spec.pick) return; const i = spec.pick(e.target); if (i !== undefined && i !== null && i >= 0) choose(i); };
    const onKey = (e) => {
      if (!st.open || e.ctrlKey || e.metaKey || e.altKey) return;
      let i = null;
      if (spec.keyIdx) i = spec.keyIdx(e, st.task);
      else { const n = Number(e.key); if (n >= 1 && n <= (spec.optCount ? spec.optCount(st.task) : 4)) i = n - 1; }
      if (i !== null && i !== undefined && i >= 0) { e.preventDefault(); choose(i); }
    };
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    function cleanup() { dead = true; clearTimeout(tm); clearTimeout(to); clearTimeout(to2); document.removeEventListener('keydown', onKey); root.removeEventListener('click', onClick); if (spec.cleanup) spec.cleanup(); }
    function finish() {
      cleanup();
      const c = st.res.filter(r => r.ok).length, u = st.res.filter(r => !r.answered).length, w = st.res.length - c - u;
      const times = st.res.filter(r => r.answered).map(r => r.t), avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
      done(spec.finish(st.res, { c, w, u, avg, n: N }));
    }
    root._rt = { st, choose, openNow: () => st.open };
    next();
    return cleanup;
  }
  /* Punkte: Richtige zählen voll, falsche kosten (1 / (Optionen − 1)), damit Raten nichts bringt. Nicht beantwortet = 0. */
  const score = (c, w, n, opts) => Math.max(0, c - w / (opts - 1)) / n * 100;
  const stats = (s) => [{ label: 'Richtig', value: s.c }, { label: 'Falsch', value: s.w }, { label: 'Zeit abgelaufen', value: s.u }, { label: 'Ø Antwortzeit', value: U.fmtNum(s.avg) + ' s' }];
  return { mc, score, stats };
})();
