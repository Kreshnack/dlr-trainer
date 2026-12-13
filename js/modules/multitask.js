/* Modul: Instrumentenkoordination (MIC-artig) – drei Instrumente laufen von selbst aus dem Sollbereich, dazu eine Hör-Nebenaufgabe mit wechselnder Regel. */
(() => {
  const { rnd, pick } = U;
  const norm360 = (v) => ((v % 360) + 360) % 360;
  /* tol = halbe Breite des grünen Bereichs; sg = Richtung der Anzeige (beim Kurs dreht die Rose gegen den Wert) */
  const DIALS = [
    { n: 'Fahrt', k: 'q', tol: 20, sg: 1, make: () => 10 * rnd(10, 28),
      svg: (d) => Instr.asi(U.clamp(d.tgt + d.cur, 15, 345), { lo: d.tgt - d.tol, hi: d.tgt + d.tol }) },
    { n: 'Kurs', k: 'w', tol: 10, sg: -1, make: () => 5 * rnd(0, 71),
      svg: (d) => Instr.heading(norm360(d.tgt + d.cur), { bug: d.tgt, tol: d.tol }) },
    { n: 'Höhe', k: 'e', tol: 100, sg: 1, make: () => 100 * rnd(15, 45),
      svg: (d) => Instr.altimeter(d.tgt + d.cur, { lo: d.tgt - d.tol, hi: d.tgt + d.tol }) }
  ];
  const DOUBLE_MS = 320;       // zweiter Druck innerhalb dieser Zeit = nach rechts
  const STEP = 0.7;            // Schrittweite in Toleranzbreiten
  const DRIFT = { sigma: 0.7, damp: 1.0 };     // zufälliges Wandern der Nadel (Toleranzbreiten pro Sekunde)
  const GUST_EVERY = [9, 16], GUST = [1.1, 1.5]; // Böen: plötzlicher Sprung in Toleranzbreiten
  const GRACE = 2;             // erste Sekunden ohne Wertung
  const DIGIT_MS = 1900, RULE_S = 30, TICK = 60;
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  function makeRule(prev) {
    let a, b;
    do { a = rnd(0, 9); b = rnd(0, 9); } while (a === b || (prev && (a === prev.a || b === prev.b)));
    return { a, b };
  }

  Modules.register({
    id: 'multitask', group: 'instrumente', title: 'Instrumentenkoordination', testMinutes: 3,
    blurb: 'Wie im Cockpit: Drei Instrumente laufen von selbst aus dem grünen Bereich, du hältst sie auf Kurs und hörst nebenbei auf Zahlen mit wechselnder Regel.',
    rules: [
      'Fahrt, Kurs und Höhe wandern ständig von selbst aus dem grünen Bereich, manchmal springen sie durch eine Böe. Halte alle drei so lange wie möglich im Grünen. Beim Kurs ist die blaue Marke die „Nadel“, bei der Höhe zählt der lange weiße Zeiger.',
      'Steuern mit Q (Fahrt), W (Kurs) und E (Höhe): <b>Einmal drücken = Nadel nach links</b>, <b>zweimal schnell hintereinander = Nadel nach rechts</b>. Mit Maus oder Finger: linke Hälfte des Instruments = nach links, rechte Hälfte = nach rechts.',
      'Daneben hörst du laufend Zahlen. Unten steht die Regel, zum Beispiel „Zahl 7 → C, Zahl 2 → V“. Drücke bei genau diesen Zahlen die passende Taste. Die Regel wechselt alle 30 Sekunden.',
      'Bewertet wird, wie lange die Instrumente im Grünen sind, und wie sicher du die Zahlen erkennst. Beides zählt.'
    ],
    tip: 'Lass den Blick kreisen: Fahrt, Kurs, Höhe, dann kurz die Regel unten. Korrigiere früh und klein, bevor die Nadel den grünen Bereich verlässt. Bei einer Böe reicht meist ein einziger Schritt.',
    extra: Sound.testHtml,
    afterIntro(root) { Sound.bindTest(root, 'Sieben. Zwei. Neun. Vier'); },
    test: { duration: 180, show: 0 },

    run(root, cfg, done) {
      const duration = cfg.duration || 180;
      const showDigits = !!cfg.show || !Sound.speechOk;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="p" class="good">100 %</b><span>Im Grünen</span></div><div class="m-box"><b id="a">0</b><span>Zahlen erkannt</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="mt-title">Instrumente <small>Taste 1× = Nadel links · 2× schnell = Nadel rechts</small></div>
        <div class="dials">${DIALS.map((g, i) => `
          <button class="dial" type="button" data-i="${i}" aria-label="${g.n} steuern: linke Hälfte nach links, rechte Hälfte nach rechts"><span class="dsvg"></span><span class="dname">${g.n}<kbd>${g.k.toUpperCase()}</kbd></span></button>`).join('')}</div>
        <div class="mt-title">Audio ${showDigits ? '' : '<small>(nur Ton)</small>'}</div>
        <div class="audio"><div class="arule" id="rule"></div>
          <div class="adigit" id="dg">${showDigits ? '' : '<span class="alisten">Höre auf die Zahlen</span>'}</div>
          <div class="abtns"><button class="mbtn abtn g" type="button" id="bg">Grün <kbd>C</kbd></button><button class="mbtn abtn r" type="button" id="br">Rot <kbd>V</kbd></button></div></div>`;
      const $ = (s) => root.querySelector(s);

      const dials = DIALS.map(g => ({ tgt: g.make(), tol: g.tol, dev: 0, cur: 0, v: 0, inT: 0, pendingSingle: false, lastT: 0 }));
      const aud = { targets: 0, hits: 0, fa: 0, miss: 0 };
      const vis = { gusts: 0, presses: 0 };
      let rule = makeRule(), items = [], lastWasTarget = false, ruleAt = 0;
      let t0 = 0, last = 0, running = false, tick = null, digitTimer = null, nextGust = 0, gustDial = 0, scored = 0;
      const dEls = [...root.querySelectorAll('.dial')], dSvg = dEls.map(e => e.querySelector('.dsvg'));
      const renderDial = (i) => { dSvg[i].innerHTML = DIALS[i].svg(dials[i]); };
      DIALS.forEach((_, i) => renderDial(i));
      const maxDev = (i) => dials[i].tol * 3.5;

      function showRule(announce) {
        $('#rule').innerHTML = `Zahl <b>${rule.a}</b> → <kbd class="g">C</kbd> &nbsp;·&nbsp; Zahl <b>${rule.b}</b> → <kbd class="r">V</kbd>${announce ? ' <span class="new">Neue Regel</span>' : ''}`;
        if (announce) { Sound.beep(520, 120, 0.1); setTimeout(() => { if (running) showRule(false); }, 2500); }
      }
      showRule(false);

      /* ---- Steuerung ---- */
      function shift(i, amount) { const d = dials[i]; d.dev = U.clamp(d.dev + amount, -maxDev(i), maxDev(i)); }
      function press(i) {          // Tastatur: 1× links, 2× schnell rechts
        if (!running) return;
        const d = dials[i], now = performance.now(), step = STEP * d.tol * DIALS[i].sg;
        vis.presses++;
        if (d.pendingSingle && now - d.lastT <= DOUBLE_MS) { d.pendingSingle = false; d.lastT = now; shift(i, 2 * step); }
        else { d.pendingSingle = true; d.lastT = now; shift(i, -step); }
      }
      function nudge(i, dir) {     // Maus/Finger: dir -1 = links, +1 = rechts
        if (!running) return;
        dials[i].pendingSingle = false; vis.presses++;
        shift(i, dir * DIALS[i].sg * STEP * dials[i].tol);
      }
      dEls.forEach((el, i) => el.addEventListener('click', (e) => { const r = el.getBoundingClientRect(); nudge(i, (e.clientX - r.left) < r.width / 2 ? -1 : 1); }));

      /* ---- Audio ---- */
      function nextDigit() {
        const target = !lastWasTarget && Math.random() < 0.3;
        let d, key = null;
        if (target) { const useA = Math.random() < 0.5; d = useA ? rule.a : rule.b; key = useA ? 'c' : 'v'; }
        else { do { d = rnd(0, 9); } while (d === rule.a || d === rule.b); }
        lastWasTarget = target;
        if (target) { aud.targets++; items.push({ key, at: performance.now(), handled: false }); }
        return d;
      }
      function tickDigit() {
        if (!running) return;
        const now = performance.now();
        if (now - ruleAt >= RULE_S * 1000) { rule = makeRule(rule); ruleAt = now; showRule(true); lastWasTarget = true; }   // direkt nach Regelwechsel kein Ziel
        const d = nextDigit();
        if (showDigits) { const el = $('#dg'); el.textContent = d; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
        Sound.speak(String(d), 1.05);
        digitTimer = setTimeout(tickDigit, DIGIT_MS);
      }
      function answer(key) {
        if (!running) return;
        const btn = $(key === 'c' ? '#bg' : '#br'), now = performance.now();
        const open = items.find(it => !it.handled && now - it.at <= DIGIT_MS * 1.25);
        if (open && open.key === key) { open.handled = true; aud.hits++; btn.classList.add('ok'); }
        else { if (open) open.handled = true; aud.fa++; btn.classList.add('no'); }
        setTimeout(() => btn.classList.remove('ok', 'no'), 250);
      }
      $('#bg').addEventListener('click', () => answer('c'));
      $('#br').addEventListener('click', () => answer('v'));
      const onKey = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase(), gi = DIALS.findIndex(g => g.k === k);
        if (gi >= 0) { e.preventDefault(); if (!e.repeat) press(gi); }
        else if (k === 'c' || k === 'v') { e.preventDefault(); if (!e.repeat) answer(k); }
      };
      document.addEventListener('keydown', onKey);

      /* ---- Ablauf ---- */
      function begin() {
        if (running) return;
        running = true; t0 = last = ruleAt = performance.now();
        nextGust = GRACE + rnd(GUST_EVERY[0], GUST_EVERY[1]);
        digitTimer = setTimeout(tickDigit, 1200);
        tick = setInterval(loop, TICK);
      }
      function loop() {
        const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000), el = (now - t0) / 1000, left = Math.max(0, duration - el);
        last = now;
        $('#t').textContent = U.fmtTime(left);
        $('#bar').firstElementChild.style.width = (left / duration * 100) + '%';
        $('#bar').classList.toggle('low', left < 15);
        // Drift (Ornstein-Uhlenbeck) und Böen
        if (el > 0.5 && !cfg.still) dials.forEach((d, i) => {
          d.v += -DRIFT.damp * d.v * dt + gauss() * DRIFT.sigma * d.tol * Math.sqrt(dt);
          d.dev = U.clamp(d.dev + d.v * dt, -maxDev(i), maxDev(i));
        });
        if (el >= nextGust && left > 4 && !cfg.still) {
          gustDial = rnd(0, 2); const d = dials[gustDial];
          d.dev = U.clamp(d.dev + pick([-1, 1]) * rnd(GUST[0] * 10, GUST[1] * 10) / 10 * d.tol, -maxDev(gustDial), maxDev(gustDial)); d.v = 0; vis.gusts++;
          nextGust = el + rnd(GUST_EVERY[0], GUST_EVERY[1]);
        }
        dials.forEach((d, i) => {
          if (el > GRACE) { if (Math.abs(d.dev) <= d.tol) d.inT += dt; }
          d.cur += (d.dev - d.cur) * 0.5;
          renderDial(i);
        });
        if (el > GRACE) scored += dt;
        $('#p').textContent = scored ? Math.round(dials.reduce((s, d) => s + d.inT, 0) / (3 * scored) * 100) + ' %' : '100 %';
        $('#a').textContent = aud.hits;
        items.forEach(it => { if (!it.handled && now - it.at > DIGIT_MS * 1.25) { it.handled = true; aud.miss++; } });
        if (el >= duration) finish();
      }
      function cleanup() { clearInterval(tick); clearTimeout(digitTimer); document.removeEventListener('keydown', onKey); Sound.stop(); }
      function finish() {
        cleanup();
        items.forEach(it => { if (!it.handled) { it.handled = true; aud.miss++; } });
        const pcts = dials.map(d => scored ? d.inT / scored * 100 : 100), pct = pcts.reduce((a, b) => a + b, 0) / 3;
        const iScore = U.clamp((pct - 30) / (85 - 30), 0, 1) * 100;
        const aScore = aud.targets ? U.clamp((aud.hits - aud.fa) / aud.targets, 0, 1) * 100 : 100;
        done({
          score: iScore * 0.7 + aScore * 0.3,
          stats: [
            { label: 'Im Grünen (Ø)', value: Math.round(pct) + ' %' },
            { label: 'Zahlen erkannt', value: `${aud.hits} von ${aud.targets}` },
            { label: 'Falsch gedrückt', value: aud.fa },
            { label: 'Böen', value: vis.gusts }
          ],
          notes: `<h4>So kommt die Note zustande</h4>Instrumente <b>${Math.round(iScore)}</b> (70 %): Fahrt ${Math.round(pcts[0])} %, Kurs ${Math.round(pcts[1])} %, Höhe ${Math.round(pcts[2])} % der Zeit im Grünen. Voll gibt es ab 85 %, unter 30 % null Punkte.<br>Audio <b>${Math.round(aScore)}</b> (30 %): ${aud.hits} richtig, ${aud.miss} verpasst, ${aud.fa} falsch gedrückt.`
        });
      }
      root._mt = { dials: () => dials, press, nudge, answer, aud, vis, items: () => items, begin, rule: () => rule, STEP, DOUBLE_MS, state: () => ({ scored }) };
      if (!cfg.manual) begin();
      return cleanup;
    }
  });
})();
