/* Modul: Instrumente lesen – Höhenmesser, Fahrtmesser, Kurskreisel, Steig-/Sinkrate und Rechnen mit den Werten. */
(() => {
  const { rnd, pick, shuffle } = U;
  const ftF = (v) => U.fmtNum(v, 0) + ' ft';

  /* Vier verschiedene Antworten: die richtige plus typische Ablesefehler */
  function optionsOf(correct, cands, fmt, valid = () => true) {
    const set = new Set([correct]);
    for (const v of shuffle(cands)) { if (set.size >= 4) break; if (v !== correct && valid(v)) set.add(v); }
    for (let n = 1; set.size < 4 && n < 400; n++) { const v = correct + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 10; if (valid(v)) set.add(v); }
    return shuffle([...set]).map(v => ({ t: fmt(v), ok: v === correct }));
  }

  const TYPES = {
    alt() {
      const alt = 20 * rnd(5, 499);
      const th = Math.floor(alt / 1000), h = Math.floor((alt % 1000) / 100), rest = alt % 100;
      const swapped = h * 1000 + th * 100 + rest;
      return { key: 'alt:' + alt, svg: Instr.altimeter(alt), hint: 'Dicker Zeiger = Tausender, langer dünner Zeiger = Hunderter.', q: 'Welche Höhe zeigt der Höhenmesser?',
        opts: optionsOf(alt, [alt + 1000, alt - 1000, alt + 100, alt - 100, alt + 200, alt - 200, swapped, alt + 20, alt - 20], ftF, v => v >= 0 && v <= 9980) };
    },
    asi() {
      const kt = 10 * rnd(6, 34);
      return { key: 'asi:' + kt, svg: Instr.asi(kt), hint: '', q: 'Welche Geschwindigkeit zeigt der Fahrtmesser?',
        opts: optionsOf(kt, [kt + 10, kt - 10, kt + 20, kt - 20, kt + 30, kt - 30, kt + 50, kt - 50, kt + 100, kt - 100], v => v + ' kt', v => v >= 10 && v <= 350) };
    },
    hdg() {
      const h = 5 * rnd(0, 71), m = (v) => ((v % 360) + 360) % 360;
      return { key: 'hdg:' + h, svg: Instr.heading(h), hint: 'Maßgeblich ist die Zahl unter der oberen Marke.', q: 'Welchen Kurs zeigt der Kurskreisel?',
        opts: optionsOf(h, [m(h + 180), m(360 - h), m(h + 10), m(h - 10), m(h + 30), m(h - 30), m(h + 90), m(h - 90)], v => String(v).padStart(3, '0') + '°', v => v >= 0 && v < 360 && v % 5 === 0) };
    },
    vsi() {
      const v = 100 * pick([-1, 1]) * rnd(3, 18);
      const fmt = (x) => (x > 0 ? '+' : '−') + U.fmtNum(Math.abs(x), 0) + ' ft/min';
      return { key: 'vsi:' + v, svg: Instr.vsi(v), hint: 'Die Skala ist in Hundert ft/min beschriftet. Oben = Steigen.', q: 'Wie groß ist die Steig- oder Sinkrate?',
        opts: optionsOf(v, [-v, v + 300, v - 300, v + 500, v - 500, v + 100, v - 100, v + 200, v - 200], fmt, x => x !== 0 && Math.abs(x) <= 2000) };
    },
    prog() {
      let alt, v, mins, target;
      do { alt = 100 * rnd(10, 50); v = 100 * pick([-1, 1]) * rnd(3, 15); mins = pick([2, 3, 4, 5, 6, 7]); target = alt + v * mins; } while (target < 500 || target > 9800);
      return { key: `prog:${alt}:${v}:${mins}`, svg: `<div class="instrow">${Instr.altimeter(alt)}${Instr.vsi(v)}</div>`,
        hint: 'Lies beide Instrumente ab und rechne.', q: `Das Flugzeug behält die Steig- bzw. Sinkrate bei. Welche Höhe hat es in ${mins} ${mins === 1 ? 'Minute' : 'Minuten'}?`,
        opts: optionsOf(target, [alt - v * mins, alt + v * (mins + 1), alt + v * Math.max(1, mins - 1), target + 1000, target - 1000, target + 100, target - 100, alt + v], ftF, x => x >= 0 && x <= 9980 && x % 100 === 0) };
    },
    dist() {
      const kt = 10 * rnd(10, 30), mins = 6 * rnd(1, 9), d = kt * mins / 60;
      const cands = [d * 2, d + kt / 10, d - kt / 10, Math.round(kt * mins / 100), d + 5, d - 5, d * 3, d + 10, d - 10].filter(Number.isInteger);
      return { key: `dist:${kt}:${mins}`, svg: Instr.asi(kt), hint: 'Ohne Wind entspricht die Geschwindigkeit über Grund dem Fahrtmesser.', q: `Wie viele nautische Meilen legt das Flugzeug in ${mins} Minuten zurück?`,
        opts: optionsOf(d, cands, v => v + ' nm', x => Number.isInteger(x) && x > 0) };
    }
  };
  const ORDER = ['alt', 'asi', 'hdg', 'vsi', 'prog', 'dist', 'prog', 'dist', 'alt', 'hdg'];

  const makeTask = () => TYPES[pick(ORDER)]();

  Modules.register({
    id: 'instrumente', group: 'instrumente', title: 'Instrumente lesen', testMinutes: 4, _make: makeTask, _types: TYPES,
    blurb: 'Höhenmesser, Fahrtmesser, Kurskreisel und Steigrate ablesen und mit den Werten rechnen, wie im Cockpit.',
    rules: [
      'Du siehst ein oder zwei Flugzeug-Instrumente und eine Frage dazu.',
      'Wähle aus vier Antworten die richtige. Tasten 1 bis 4 oder Anklicken.',
      'Höhenmesser: Der dicke kurze Zeiger zeigt die Tausender, der lange dünne die Hunderter. Ein Umlauf des langen Zeigers sind 1000 ft.',
      'Dazu kommen Rechenaufgaben, zum Beispiel: Welche Höhe hat das Flugzeug in 3 Minuten bei dieser Steigrate?',
      'Falsche Antworten kosten Punkte. Typische Ablesefehler sind als falsche Antworten dabei.'
    ],
    tip: 'Beim Höhenmesser zuerst den dicken Zeiger lesen (grobe Höhe), dann den langen Zeiger (genaue Hunderter). Beim Kurskreisel zählt nur die Zahl unter der oberen Marke, nicht der Pfeil im Flugzeug.',
    test: { duration: 240 },

    run(root, cfg, done) {
      const duration = cfg.duration || 240;
      const st = { correct: 0, wrong: 0, task: null, t0: 0, times: [], mistakes: [] };
      let timer = null, locked = false, to = null;
      root.innerHTML = `
        <div class="m-hud"><div class="m-box"><b id="t">${U.fmtTime(duration)}</b><span>Zeit</span></div>
        <div class="m-box"><b id="c" class="good">0</b><span>Richtig</span></div><div class="m-box"><b id="w" class="bad">0</b><span>Falsch</span></div></div>
        <div class="m-bar" id="bar"><i></i></div>
        <div class="m-center"><div class="qtext" id="q"></div><div class="instbox" id="inst"></div><div class="m-opts qopts" id="opts"></div><div class="m-hint" id="hint"></div></div>`;
      const $ = (s) => root.querySelector(s);
      const endAt = performance.now() + duration * 1000;

      function next() {
        st.task = Store.fresh('instrumente', makeTask, t => t.key);
        $('#q').textContent = st.task.q;
        $('#inst').innerHTML = st.task.svg;
        $('#hint').textContent = st.task.hint || 'Tasten 1–4 oder anklicken';
        $('#opts').innerHTML = st.task.opts.map((o, i) => `<button class="m-opt" type="button" data-i="${i}"><span class="k">${i + 1}</span><span>${U.esc(o.t)}</span></button>`).join('');
        st.t0 = performance.now(); locked = false;
      }
      function choose(i) {
        if (locked) return; locked = true;
        const btns = root.querySelectorAll('.m-opt'), ok = st.task.opts[i].ok;
        st.times.push((performance.now() - st.t0) / 1000);
        btns[i].classList.add(ok ? 'right' : 'wrong');
        if (!ok) { btns[st.task.opts.findIndex(o => o.ok)].classList.add('right'); }
        ok ? st.correct++ : st.wrong++;
        $('#c').textContent = st.correct; $('#w').textContent = st.wrong;
        to = setTimeout(next, ok ? 220 : 1000);
      }
      const onClick = (e) => { const b = e.target.closest('.m-opt'); if (b) choose(Number(b.dataset.i)); };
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
          const score = Math.max(0, st.correct - st.wrong * 1) / (duration / 12) * 100;
          done({ score, stats: [{ label: 'Richtig', value: st.correct }, { label: 'Falsch', value: st.wrong }, { label: 'Genauigkeit', value: (total ? Math.round(st.correct / total * 100) : 0) + ' %' }, { label: 'Ø pro Aufgabe', value: U.fmtNum(avg) + ' s' }] });
        }
      }, 100);
      next();
      return cleanup;
    }
  });
})();
