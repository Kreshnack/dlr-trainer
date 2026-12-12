/* Modul: Tracking – ein bewegliches Ziel mit dem Mauszeiger (oder Finger) im Ring halten. */
(() => {
  Modules.register({
    id: 'tracking', group: 'psychomotorik', title: 'Tracking', testMinutes: 2, _tr: null,
    blurb: 'Auge-Hand-Koordination: Halte das Fadenkreuz möglichst lange im beweglichen Ring.',
    rules: [
      'Ein Ring wandert in weichen Bewegungen über das Feld.',
      'Steuere das Fadenkreuz mit der Maus (am Handy mit dem Finger) und halte es im Ring.',
      'Der Ring wird grün, solange du im Ziel bist. Gewertet wird der Anteil der Zeit im Ziel.',
      'Die Zeit beginnt erst, wenn du den Zeiger zum ersten Mal ins Feld bewegst.'
    ],
    tip: 'Steuere sanft und vorausschauend. Wer hektisch korrigiert, verliert das Ziel eher. Schau auf die Bewegungsrichtung des Rings, nicht nur auf seine aktuelle Position.',
    options: [
      { id: 'level', label: 'Schwierigkeit', choices: [{ v: 'leicht', label: 'Leicht', sub: 'max. Note C' }, { v: 'mittel', label: 'Mittel' }, { v: 'schwer', label: 'Schwer' }] },
      { id: 'duration', label: 'Dauer', choices: [{ v: 45, label: '45 s' }, { v: 90, label: '90 s' }, { v: 120, label: '2 Min.' }] }
    ],
    defaults: { level: 'mittel', duration: 90 },
    test: { level: 'mittel', duration: 90 },

    run(root, cfg, done) {
      const level = cfg.level || 'mittel', duration = cfg.duration || 90;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${duration}</b><span>Sekunden</span></div>
        <div class="m-box"><b id="p" class="good">0 %</b><span>Im Ziel</span></div><div class="m-box"><b id="s">0,0 s</b><span>Längste Serie</span></div></div>
        <div class="m-bar" id="bar"><i></i></div><canvas id="cv" class="trk"></canvas>`;
      const $ = (s) => root.querySelector(s);
      let tr = null, timer = null;
      tr = Tracker.create($('#cv'), { w: 720, h: 420, level });
      root._tr = tr;
      timer = setInterval(() => {
        const left = Math.max(0, duration - tr.state.t);
        if (tr.state.started) {
          $('#t').textContent = Math.ceil(left);
          $('#bar').firstElementChild.style.width = (left / duration * 100) + '%';
          $('#bar').classList.toggle('low', left < 10);
        }
        $('#p').textContent = Math.round(tr.percent()) + ' %';
        $('#s').textContent = U.fmtNum(tr.state.streak, 1) + ' s';
        if (left <= 0) finish();
      }, 100);
      function cleanup() { clearInterval(timer); tr.stop(); }
      function finish() {
        cleanup();
        const pct = tr.percent();
        done({
          score: Tracker.toScore(pct, level),
          stats: [{ label: 'Zeit im Ziel', value: Math.round(pct) + ' %' }, { label: 'Ø Abstand', value: Math.round(tr.avgDist()) + ' px' }, { label: 'Längste Serie', value: U.fmtNum(tr.state.best, 1) + ' s' }, { label: 'Schwierigkeit', value: { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' }[level] }]
        });
      }
      return cleanup;
    }
  });
})();
