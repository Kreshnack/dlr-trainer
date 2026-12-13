/* Modul: Multitasking – Tracking, Instrumente überwachen und Zahlen hören, alles gleichzeitig. */
(() => {
  const { rnd, pick } = U;
  const norm360 = (v) => ((v % 360) + 360) % 360;
  const DIALS = [
    { n: 'Fahrt', k: 'q', tol: 20, off: [28, 40], make: () => 10 * rnd(10, 28),
      svg: (d) => Instr.asi(U.clamp(d.tgt + d.cur, 15, 345), { lo: d.tgt - d.tol, hi: d.tgt + d.tol }) },
    { n: 'Kurs', k: 'w', tol: 10, off: [14, 24], make: () => 5 * rnd(0, 71),
      svg: (d) => Instr.heading(norm360(d.tgt + d.cur), { bug: d.tgt, tol: d.tol }) },
    { n: 'Schub', k: 'e', tol: 8, off: [11, 17], make: () => rnd(50, 82),
      svg: (d) => Instr.thrust(U.clamp(d.tgt + d.cur, 2, 98), { lo: d.tgt - d.tol, hi: d.tgt + d.tol }) }
  ];
  const LV = {
    leicht: { digitMs: 2800, alarmEvery: [9, 14] },
    mittel: { digitMs: 2300, alarmEvery: [6, 10] },
    schwer: { digitMs: 1700, alarmEvery: [3.5, 6] }
  };
  const ALARM_TIMEOUT = 4000;

  Modules.register({
    id: 'multitask', group: 'instrumente', title: 'Instrumentenkoordination', testMinutes: 3,
    blurb: 'Mehrfachbelastung wie im Cockpit: Ziel verfolgen, Instrumente überwachen und Zahlen hören, alles gleichzeitig.',
    rules: [
      'Links: Halte das Fadenkreuz mit der Maus im beweglichen Ring.',
      'Rechts oben: Drei Instrumente (Fahrt, Kurs, Schub) mit grünem Sollbereich. Wandert eine Nadel aus dem grünen Bereich, korrigiere sie mit der Taste Q, W oder E (oder durch Anklicken). Beim Kurskreisel muss die blaue Marke im grünen Bereich oben bleiben.',
      'Rechts unten: Du hörst fortlaufend Zahlen. Drei gerade Zahlen in Folge: Taste 1 (grün). Drei ungerade in Folge: Taste 2 (rot).',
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
            <div class="mt-title">Instrumente</div>
            <div class="dials">${DIALS.map((g, i) => `
              <button class="dial" type="button" data-i="${i}" aria-label="${g.n} korrigieren"><span class="dsvg"></span><span class="dname">${g.n}<kbd>${g.k.toUpperCase()}</kbd></span></button>`).join('')}</div>
            <div class="mt-title">Audio ${showDigits ? '' : '<small>(nur Ton)</small>'}</div>
            <div class="audio"><div class="adigit" id="dg">${showDigits ? '' : '<span class="alisten">Höre auf die Zahlen</span>'}</div>
              <div class="abtns"><button class="mbtn abtn g" type="button" id="bg">Grün · 3× gerade <kbd>1</kbd></button><button class="mbtn abtn r" type="button" id="br">Rot · 3× ungerade <kbd>2</kbd></button></div></div>
          </div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const tr = Tracker.create($('#cv'), { w: 560, h: 380, level, scale: 0.95, onStart: begin });
      root._tr = tr;

      const dials = DIALS.map(g => ({ tgt: g.make(), tol: g.tol, cur: 0, goal: 0, off: g.off, alarm: null }));
      const alarm = dials.map(() => null);
      const vis = { alarms: 0, hits: 0, fa: 0, miss: 0 };
      const aud = { targets: 0, hits: 0, fa: 0, miss: 0 };
      let hist = [], streakLeft = 0, streakPar = 0, openTarget = null;
      let t0 = 0, running = false, tick = null, digitTimer = null, nextAlarmAt = 0;
      const dEls = [...root.querySelectorAll('.dial')];
      const dSvg = dEls.map(e => e.querySelector('.dsvg'));
      const renderDial = (i) => { dSvg[i].innerHTML = DIALS[i].svg(dials[i]); dEls[i].classList.toggle('alarm', false); };
      DIALS.forEach((_, i) => renderDial(i));

      function correct(i) {
        if (!running) return;
        const d = dials[i];
        if (d.alarm) { vis.hits++; d.alarm = null; alarm[i] = null; d.goal = 0; dEls[i].classList.add('okf'); setTimeout(() => dEls[i].classList.remove('okf'), 250); }
        else { vis.fa++; dEls[i].classList.add('nof'); setTimeout(() => dEls[i].classList.remove('nof'), 250); }
      }
      dEls.forEach((el, i) => el.addEventListener('click', () => correct(i)));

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
        const gi = DIALS.findIndex(g => g.k === k);
        if (gi >= 0) { e.preventDefault(); correct(gi); }
        else if (k === '1') { e.preventDefault(); answer(0); }
        else if (k === '2') { e.preventDefault(); answer(1); }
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
        // Instrumente: leichtes Zittern um den Sollwert, bei Alarm wandert die Nadel aus dem Sollbereich
        dials.forEach((d, i) => {
          if (d.alarm && now - d.alarm.at > ALARM_TIMEOUT) { vis.miss++; d.alarm = null; alarm[i] = null; d.goal = 0; }
          const wobble = d.alarm ? 0 : (Math.random() - 0.5) * d.tol * 0.5;
          d.cur += ((d.alarm ? d.goal : wobble) - d.cur) * (d.alarm ? 0.12 : 0.35);
          renderDial(i);
        });
        if (now >= nextAlarmAt && left > 6) {
          const free = [0, 1, 2].filter(i => !dials[i].alarm);
          if (free.length) {
            const i = pick(free), d = dials[i], [lo, hi] = DIALS[i].off;
            d.alarm = { at: now }; alarm[i] = true; d.goal = pick([-1, 1]) * rnd(lo, hi); vis.alarms++;
          }
          scheduleAlarm(now);
        }
        if (openTarget && !openTarget.handled && now - openTarget.at > P.digitMs * 1.5) { aud.miss++; openTarget.handled = true; openTarget = null; }
        if (el >= duration) finish();
      }
      function cleanup() { clearInterval(tick); clearTimeout(digitTimer); document.removeEventListener('keydown', onKey); tr.stop(); Sound.stop(); }
      function finish() {
        cleanup();
        vis.miss += alarm.filter(Boolean).length;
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
      root._mt = { vis, aud, getHist: () => hist, gauges: () => dials.map(d => !!d.alarm), correct, answer, openTarget: () => openTarget };
      return cleanup;
    }
  });
})();
