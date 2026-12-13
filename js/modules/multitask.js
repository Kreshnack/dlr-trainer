/* Modul: Multitasking – Tracking, Instrumente überwachen und Zahlen hören, alles gleichzeitig. */
(() => {
  const { rnd, pick } = U;
  const norm360 = (v) => ((v % 360) + 360) % 360;
  const DIALS = [
    { n: 'Fahrt', k: 'q', tol: 20, step: 30, sg: 1, off: [28, 40], make: () => 10 * rnd(10, 28),
      svg: (d) => Instr.asi(U.clamp(d.tgt + d.cur, 15, 345), { lo: d.tgt - d.tol, hi: d.tgt + d.tol }) },
    { n: 'Kurs', k: 'w', tol: 10, step: 18, sg: -1, off: [14, 24], make: () => 5 * rnd(0, 71),
      svg: (d) => Instr.heading(norm360(d.tgt + d.cur), { bug: d.tgt, tol: d.tol }) },
    { n: 'Schub', k: 'e', tol: 8, step: 13, sg: 1, off: [11, 17], make: () => rnd(50, 82),
      svg: (d) => Instr.thrust(U.clamp(d.tgt + d.cur, 2, 98), { lo: d.tgt - d.tol, hi: d.tgt + d.tol }) }
  ];
  const LV = {
    leicht: { digitMs: 2800, alarmEvery: [9, 14] },
    mittel: { digitMs: 2300, alarmEvery: [6, 10] },
    schwer: { digitMs: 1700, alarmEvery: [3.5, 6] }
  };
  const ALARM_TIMEOUT = 5000;
  const DOUBLE_MS = 320;   // zweiter Tastendruck innerhalb dieser Zeit = Doppeldruck (Nadel nach rechts)
  const SETTLE_MS = 380;   // Nadel muss so lange im grünen Bereich bleiben, damit die Korrektur zählt
  const IN_TOL = 0.85;     // Anteil der Toleranz, der als „im grünen Bereich“ gilt

  Modules.register({
    id: 'multitask', group: 'instrumente', title: 'Instrumentenkoordination', testMinutes: 3,
    blurb: 'Mehrfachbelastung wie im Cockpit: Ziel verfolgen, Instrumente überwachen und Zahlen hören, alles gleichzeitig.',
    rules: [
      'Links: Halte das Fadenkreuz mit der Maus im beweglichen Ring.',
      'Rechts oben: Drei Instrumente (Fahrt, Kurs, Schub) mit grünem Sollbereich. Eine Nadel kann nach links oder nach rechts aus dem grünen Bereich wandern. Beim Kurskreisel muss die blaue Marke im grünen Bereich oben bleiben.',
      'Nadel steuern mit Q (Fahrt), W (Kurs) oder E (Schub): <b>Einmal drücken = Nadel nach links</b> (beim Kurs die blaue Marke). <b>Zweimal schnell hintereinander drücken = Nadel nach rechts</b>. Mit Maus oder Finger: linke Hälfte des Instruments = nach links, rechte Hälfte = nach rechts.',
      'Rechts unten: Du hörst fortlaufend Zahlen. Drei gerade Zahlen in Folge: Taste C (grün). Drei ungerade in Folge: Taste V (rot).',
      'Alle drei Aufgaben zählen. Wichtig: Keine davon ganz liegen lassen.'
    ],
    tip: 'Verteile die Aufmerksamkeit: Das Tracking läuft nebenbei, kurze Blicke auf die Instrumente, die Ohren bei den Zahlen. Mit Kopfhörern geht es leichter.',
    extra: '<div class="opt"><span class="opt-l">Ton</span><button type="button" class="btn btn-outline" id="soundtest">Ton testen</button> <span class="small" id="soundmsg"></span></div>',
    afterIntro(root) {
      const btn = root.querySelector('#soundtest'), msg = root.querySelector('#soundmsg');
      if (!btn) return;
      btn.addEventListener('click', () => {
        Sound.beep(660, 120, 0.1);
        if (Sound.speak('Eins, zwei, drei')) msg.textContent = 'Du solltest „Eins, zwei, drei“ hören. Sonst prüfe die Lautstärke.';
        else msg.textContent = 'Dein Browser kann keine Sprache ausgeben. Die Zahlen werden dann auf dem Bildschirm angezeigt.';
      });
    },
    test: { level: 'schwer', duration: 180, show: 0 },

    run(root, cfg, done) {
      const level = cfg.level || 'mittel', duration = cfg.duration || 150;
      const P = LV[level];
      const showDigits = !!cfg.show || !Sound.speechOk;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="p" class="good">0 %</b><span>Tracking</span></div><div class="m-box"><b id="a">0</b><span>Signale</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="mt-grid">
          <div class="mt-left"><canvas id="cv" class="trk"></canvas></div>
          <div class="mt-right">
            <div class="mt-title">Instrumente <small>Taste 1× = links · 2× schnell = rechts</small></div>
            <div class="dials">${DIALS.map((g, i) => `
              <button class="dial" type="button" data-i="${i}" aria-label="${g.n} steuern: linke Hälfte nach links, rechte Hälfte nach rechts"><span class="dsvg"></span><span class="dname">${g.n}<kbd>${g.k.toUpperCase()}</kbd></span></button>`).join('')}</div>
            <div class="mt-title">Audio ${showDigits ? '' : '<small>(nur Ton)</small>'}</div>
            <div class="audio"><div class="adigit" id="dg">${showDigits ? '' : '<span class="alisten">Höre auf die Zahlen</span>'}</div>
              <div class="abtns"><button class="mbtn abtn g" type="button" id="bg">Grün · 3× gerade <kbd>C</kbd></button><button class="mbtn abtn r" type="button" id="br">Rot · 3× ungerade <kbd>V</kbd></button></div></div>
          </div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const tr = Tracker.create($('#cv'), { w: 560, h: 380, level, scale: 0.95, onStart: begin });
      root._tr = tr;

      const dials = DIALS.map(g => ({ tgt: g.make(), tol: g.tol, cur: 0, goal: 0, off: g.off, alarm: null, preGoal: 0, lastT: 0, pendingSingle: false, settleSince: null }));
      const vis = { alarms: 0, hits: 0, fa: 0, miss: 0 };
      const aud = { targets: 0, hits: 0, fa: 0, miss: 0 };
      let hist = [], streakLeft = 0, streakPar = 0, openTarget = null;
      let t0 = 0, running = false, tick = null, digitTimer = null, nextAlarmAt = 0;
      const dEls = [...root.querySelectorAll('.dial')];
      const dSvg = dEls.map(e => e.querySelector('.dsvg'));
      const renderDial = (i) => { dSvg[i].innerHTML = DIALS[i].svg(dials[i]); dEls[i].classList.toggle('alarm', false); };
      DIALS.forEach((_, i) => renderDial(i));

      const maxDev = (i) => DIALS[i].off[1] + 2 * DIALS[i].step;
      function flash(i, c) { dEls[i].classList.add(c); setTimeout(() => dEls[i].classList.remove(c), 250); }
      /* Nadel um eine Position verschieben. Ohne laufende Abweichung entsteht dadurch eine eigene (Fehlbedienung). */
      function setGoal(i, g) { const d = dials[i]; d.goal = U.clamp(g, -maxDev(i), maxDev(i)); d.settleSince = null; }
      function ensureAlarm(i) {
        const d = dials[i];
        if (!d.alarm) { d.alarm = { at: performance.now(), sys: false }; d.goal = 0; vis.fa++; flash(i, 'nof'); }
      }
      /* Tastatur: ein Druck = links, zweiter Druck innerhalb von DOUBLE_MS = stattdessen rechts (vom Ausgangspunkt aus). */
      function press(i) {
        if (!running) return;
        const d = dials[i], now = performance.now(), step = DIALS[i].step;
        if (d.pendingSingle && now - d.lastT <= DOUBLE_MS) {
          d.pendingSingle = false; d.lastT = now;
          setGoal(i, d.preGoal + DIALS[i].sg * step);
        } else {
          ensureAlarm(i);
          d.preGoal = d.goal; d.pendingSingle = true; d.lastT = now;
          setGoal(i, d.goal - DIALS[i].sg * step);
        }
      }
      /* Maus/Finger: linke Hälfte = links, rechte Hälfte = rechts. */
      function nudge(i, dir) {
        if (!running) return;
        const d = dials[i]; ensureAlarm(i); d.pendingSingle = false;
        setGoal(i, d.goal + dir * DIALS[i].sg * DIALS[i].step);
      }
      dEls.forEach((el, i) => el.addEventListener('click', (e) => {
        const r = el.getBoundingClientRect();
        nudge(i, (e.clientX - r.left) < r.width / 2 ? -1 : 1);
      }));

      function parity(d) { return d % 2; }
      function runLen() { let n = 0; for (let i = hist.length - 1; i >= 0 && parity(hist[i]) === parity(hist[hist.length - 1]); i--) n++; return n; }
      /* Folgen von genau drei gleichen Paritäten entstehen nur absichtlich (Streak), nie zufällig. */
      function nextDigit() {
        let par;
        if (hist.length === 0) par = Math.random() < 0.5 ? 0 : 1;
        else if (streakLeft > 0) { par = streakPar; streakLeft--; }
        else if (runLen() >= 2) par = 1 - parity(hist[hist.length - 1]);
        else if (Math.random() < 0.22) { streakPar = 1 - parity(hist[hist.length - 1]); par = streakPar; streakLeft = 2; }
        else par = Math.random() < 0.5 ? 0 : 1;
        const d = par === 0 ? pick([0, 2, 4, 6, 8]) : pick([1, 3, 5, 7, 9]);
        hist.push(d);
        if (runLen() === 3) { aud.targets++; openTarget = { par, at: performance.now(), handled: false }; }
        return d;
      }
      function tickDigit() {
        if (!running) return;
        if (openTarget && !openTarget.handled && performance.now() - openTarget.at > P.digitMs * 1.1) { aud.miss++; openTarget.handled = true; openTarget = null; }
        const d = nextDigit();
        if (showDigits) { const el = $('#dg'); el.textContent = d; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
        Sound.speak(String(d), 1.05);
        digitTimer = setTimeout(tickDigit, P.digitMs);
      }
      function answer(par) {
        if (!running) return;
        const btn = $(par === 0 ? '#bg' : '#br');
        if (openTarget && !openTarget.handled && performance.now() - openTarget.at <= P.digitMs * 1.1 + 400) {
          if (openTarget.par === par) { aud.hits++; btn.classList.add('ok'); } else { aud.fa++; btn.classList.add('no'); }
          openTarget.handled = true; openTarget = null;
        } else { aud.fa++; btn.classList.add('no'); }
        setTimeout(() => btn.classList.remove('ok', 'no'), 250);
      }
      $('#bg').addEventListener('click', () => answer(0));
      $('#br').addEventListener('click', () => answer(1));
      const onKey = (e) => {
        const k = e.key.toLowerCase();
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const gi = DIALS.findIndex(g => g.k === k);
        if (gi >= 0) { e.preventDefault(); if (!e.repeat) press(gi); }
        else if (k === 'c') { e.preventDefault(); if (!e.repeat) answer(0); }
        else if (k === 'v') { e.preventDefault(); if (!e.repeat) answer(1); }
      };
      document.addEventListener('keydown', onKey);

      function scheduleAlarm(now) { nextAlarmAt = now + rnd(P.alarmEvery[0], P.alarmEvery[1]) * 1000; }
      function begin() {
        if (running) return;
        running = true; t0 = performance.now(); scheduleAlarm(t0);
        digitTimer = setTimeout(tickDigit, 1200);
        tick = setInterval(loop, 100);
      }
      function loop() {
        const now = performance.now(), el = (now - t0) / 1000, left = Math.max(0, duration - el);
        $('#t').textContent = U.fmtTime(left);
        $('#bar').firstElementChild.style.width = (left / duration * 100) + '%';
        $('#bar').classList.toggle('low', left < 15);
        $('#p').textContent = Math.round(tr.percent()) + ' %';
        $('#a').textContent = vis.hits + aud.hits;
        // Instrumente: leichtes Zittern um den Sollwert, bei Abweichung folgt die Nadel dem Zielwert (goal)
        dials.forEach((d, i) => {
          if (d.alarm) {
            if (now - d.alarm.at > ALARM_TIMEOUT) {              // zu spät: bei Systemwarnung ein Verpasser
              if (d.alarm.sys) vis.miss++;
              d.alarm = null; d.goal = 0; d.settleSince = null; d.pendingSingle = false;
            } else if (Math.abs(d.goal) <= d.tol * IN_TOL) {     // im grünen Bereich: erst nach kurzer Ruhezeit zählt es
              if (d.settleSince === null) d.settleSince = now;
              else if (now - d.settleSince >= SETTLE_MS) {
                if (d.alarm.sys) { vis.hits++; flash(i, 'okf'); }
                d.alarm = null; d.goal = 0; d.settleSince = null; d.pendingSingle = false;
              }
            } else d.settleSince = null;
          }
          const wobble = d.alarm ? 0 : (Math.random() - 0.5) * d.tol * 0.5;
          d.cur += ((d.alarm ? d.goal : wobble) - d.cur) * (d.alarm ? 0.25 : 0.35);
          renderDial(i);
        });
        if (now >= nextAlarmAt && left > 6) {
          const free = [0, 1, 2].filter(i => !dials[i].alarm);
          if (free.length) {
            const i = pick(free), d = dials[i], [lo, hi] = DIALS[i].off;
            d.alarm = { at: now, sys: true }; d.goal = pick([-1, 1]) * rnd(lo, hi); d.settleSince = null; d.pendingSingle = false; vis.alarms++;
          }
          scheduleAlarm(now);
        }
        if (openTarget && !openTarget.handled && now - openTarget.at > P.digitMs * 1.5) { aud.miss++; openTarget.handled = true; openTarget = null; }
        if (el >= duration) finish();
      }
      function cleanup() { clearInterval(tick); clearTimeout(digitTimer); document.removeEventListener('keydown', onKey); tr.stop(); Sound.stop(); }
      function finish() {
        cleanup();
        vis.miss += dials.filter(d => d.alarm && d.alarm.sys).length;
        const pct = tr.percent();
        const tScore = Tracker.toScore(pct, level);
        const vScore = vis.alarms ? U.clamp((vis.hits - vis.fa * 1) / vis.alarms, 0, 1) * 100 : 100;
        const aScore = aud.targets ? U.clamp((aud.hits - aud.fa * 1) / aud.targets, 0, 1) * 100 : 100;
        const score = (tScore * 0.4 + vScore * 0.3 + aScore * 0.3) * (level === 'leicht' ? 0.75 : 1);
        done({
          score,
          stats: [
            { label: 'Tracking im Ziel', value: Math.round(pct) + ' %' },
            { label: 'Warnungen korrigiert', value: `${vis.hits} von ${vis.alarms}` },
            { label: 'Audio erkannt', value: `${aud.hits} von ${aud.targets}` },
            { label: 'Fehlreaktionen', value: vis.fa + aud.fa }
          ],
          notes: `<h4>Aufteilung der Note</h4>Tracking <b>${Math.round(tScore)}</b> (40 %) · Instrumente <b>${Math.round(vScore)}</b> (30 %) · Audio <b>${Math.round(aScore)}</b> (30 %)`
        });
      }
      root._mt = { vis, aud, getHist: () => hist, gauges: () => dials.map(d => !!d.alarm), dials: () => dials, press, nudge, answer, openTarget: () => openTarget, begin, DOUBLE_MS, SETTLE_MS };
      return cleanup;
    }
  });
})();
