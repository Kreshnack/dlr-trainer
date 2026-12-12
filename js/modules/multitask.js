/* Modul: Multitasking – Tracking, Instrumente überwachen und Zahlen hören, alles gleichzeitig. */
(() => {
  const { rnd, pick } = U;
  const GAUGES = [{ n: 'Höhe', k: 'q' }, { n: 'Kurs', k: 'w' }, { n: 'Tempo', k: 'e' }];
  const LV = {
    leicht: { digitMs: 2800, alarmEvery: [9, 14] },
    mittel: { digitMs: 2300, alarmEvery: [6, 10] },
    schwer: { digitMs: 1900, alarmEvery: [4, 7] }
  };
  const ALARM_TIMEOUT = 5000;

  Modules.register({
    id: 'multitask', group: 'psychomotorik', title: 'Multitasking', testMinutes: 3,
    blurb: 'Mehrfachbelastung wie im Cockpit: Ziel verfolgen, Instrumente überwachen und Zahlen hören, alles gleichzeitig.',
    rules: [
      'Links: Halte das Fadenkreuz mit der Maus im beweglichen Ring.',
      'Rechts oben: Wenn bei Höhe, Kurs oder Tempo die Warnung aufleuchtet, korrigiere sie mit den Tasten Q, W oder E (oder durch Anklicken).',
      'Rechts unten: Du hörst fortlaufend Zahlen. Drei gerade Zahlen in Folge: Taste 1 (grün). Drei ungerade in Folge: Taste 2 (rot).',
      'Alle drei Aufgaben zählen. Wichtig: Keine davon ganz liegen lassen.'
    ],
    tip: 'Verteile die Aufmerksamkeit: Das Tracking läuft nebenbei, kurze Blicke auf die Instrumente, die Ohren bei den Zahlen. Mit Kopfhörern geht es leichter.',
    options: [
      { id: 'level', label: 'Schwierigkeit', choices: [{ v: 'leicht', label: 'Leicht', sub: 'max. Note C' }, { v: 'mittel', label: 'Mittel' }, { v: 'schwer', label: 'Schwer' }] },
      { id: 'duration', label: 'Dauer', choices: [{ v: 90, label: '1,5 Min.' }, { v: 150, label: '2,5 Min.' }, { v: 180, label: '3 Min.' }] },
      { id: 'show', label: 'Zahlen auch anzeigen', choices: [{ v: 0, label: 'Nur Ton' }, { v: 1, label: 'Ton und Anzeige' }] }
    ],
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
    defaults: { level: 'mittel', duration: 150, show: 0 },
    test: { level: 'mittel', duration: 180, show: 0 },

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
            <div class="gauges">${GAUGES.map((g, i) => `
              <button class="gauge" type="button" data-i="${i}"><span class="g-name">${g.n}<kbd>${g.k.toUpperCase()}</kbd></span>
              <span class="g-track"><i class="g-safe"></i><i class="g-needle"></i></span><span class="g-lamp">Warnung</span></button>`).join('')}</div>
            <div class="mt-title">Audio ${showDigits ? '' : '<small>(nur Ton)</small>'}</div>
            <div class="audio"><div class="adigit" id="dg">${showDigits ? '' : '🔊'}</div>
              <div class="abtns"><button class="mbtn abtn g" type="button" id="bg">Grün · 3× gerade <kbd>1</kbd></button><button class="mbtn abtn r" type="button" id="br">Rot · 3× ungerade <kbd>2</kbd></button></div></div>
          </div>
        </div>`;
      const $ = (s) => root.querySelector(s);
      const tr = Tracker.create($('#cv'), { w: 560, h: 380, level, scale: 0.95, onStart: begin });
      root._tr = tr;

      const gv = [0, 0, 0], alarm = [null, null, null];   // alarm[i] = { at } solange aktiv
      const vis = { alarms: 0, hits: 0, fa: 0, miss: 0 };
      const aud = { targets: 0, hits: 0, fa: 0, miss: 0 };
      let hist = [], streakLeft = 0, streakPar = 0, openTarget = null;
      let t0 = 0, running = false, tick = null, digitTimer = null, nextAlarmAt = 0;
      const gEls = [...root.querySelectorAll('.gauge')];

      function renderGauge(i) {
        gEls[i].querySelector('.g-needle').style.left = (50 + U.clamp(gv[i], -1, 1) * 46) + '%';
        gEls[i].classList.toggle('alarm', !!alarm[i]);
      }
      function correct(i) {
        if (!running) return;
        if (alarm[i]) { vis.hits++; alarm[i] = null; gv[i] = 0; gEls[i].classList.add('okf'); setTimeout(() => gEls[i].classList.remove('okf'), 250); }
        else { vis.fa++; gEls[i].classList.add('nof'); setTimeout(() => gEls[i].classList.remove('nof'), 250); }
        renderGauge(i);
      }
      gEls.forEach((el, i) => el.addEventListener('click', () => correct(i)));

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
        const gi = GAUGES.findIndex(g => g.k === k);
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
        // Instrumente: leichtes Zittern, bei Alarm Ausschlag
        for (let i = 0; i < 3; i++) {
          if (alarm[i]) {
            gv[i] += (Math.sign(gv[i] || 1) * 0.9 - gv[i]) * 0.2;
            if (now - alarm[i].at > ALARM_TIMEOUT) { vis.miss++; alarm[i] = null; gv[i] = 0; }
          } else gv[i] = U.clamp(gv[i] * 0.9 + (Math.random() - 0.5) * 0.22, -0.3, 0.3);
          renderGauge(i);
        }
        if (now >= nextAlarmAt && left > 6) {
          const free = [0, 1, 2].filter(i => !alarm[i]);
          if (free.length) { const i = pick(free); alarm[i] = { at: now }; gv[i] = pick([-1, 1]) * 0.55; vis.alarms++; }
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
        const vScore = vis.alarms ? U.clamp((vis.hits - vis.fa * 0.3) / vis.alarms, 0, 1) * 100 : 100;
        const aScore = aud.targets ? U.clamp((aud.hits - aud.fa * 0.5) / aud.targets, 0, 1) * 100 : 100;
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
      root._mt = { vis, aud, getHist: () => hist, gauges: () => alarm.map(Boolean), correct, answer, openTarget: () => openTarget };
      return cleanup;
    }
  });
})();
