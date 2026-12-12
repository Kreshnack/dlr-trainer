'use strict';
/* Seiten: Startseite, Test-Auswahl, Modulseite, kompletter Test, Ergebnisse. */

const App = { root: null, cleanup: null };

/* ---------- Flugzeug (Seitenansicht, nach rechts fliegend) ---------- */
function planeSvg() {
  const windows = [];
  for (let x = 150; x <= 510; x += 24) windows.push(`<rect x="${x}" y="112" width="9" height="12" rx="4.5"/>`);
  return `<svg class="plane-svg" viewBox="0 0 690 250" aria-hidden="true">
    <defs>
      <linearGradient id="gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e6edf4"/><stop offset="1" stop-color="#a9bacd"/></linearGradient>
      <linearGradient id="gWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe7ef"/><stop offset="1" stop-color="#9fb1c5"/></linearGradient>
    </defs>
    <path d="M352 120 L292 64 L324 62 L424 116Z" fill="#8497ad"/>
    <path d="M124 112 L84 82 L108 80 L164 108Z" fill="#8497ad"/>
    <path d="M44 114 L28 22 L80 22 L172 108Z" fill="url(#gBody)"/>
    <path d="M28 22 L80 22 L87 36 L35 36Z" fill="#f2a900"/>
    <path d="M12 124 C14 106 56 98 118 98 L486 98 C566 98 630 114 662 132 C630 152 566 164 486 164 L132 164 C62 164 12 150 12 124Z" fill="url(#gBody)"/>
    <path d="M26 138 C200 140 460 140 646 142 L647 148 C460 147 200 147 28 145Z" fill="#f2a900"/>
    <g fill="#243b57">${windows.join('')}</g>
    <path d="M588 112 L630 121 L622 130 L580 128Z" fill="#243b57"/>
    <path d="M140 152 L62 192 L104 194 L196 158Z" fill="url(#gWing)"/>
    <path d="M398 154 L252 218 L300 224 L462 160Z" fill="url(#gWing)"/>
    <path d="M252 218 L246 196 L262 212Z" fill="#9fb1c5"/>
    <path d="M374 168 L406 168 L404 180 L376 180Z" fill="#8497ad"/>
    <ellipse cx="392" cy="190" rx="40" ry="14" fill="#e3eaf2" stroke="#9fb1c5" stroke-width="1.5"/>
    <ellipse cx="354" cy="190" rx="6" ry="11" fill="#33485f"/>
  </svg>`;
}

function cloudSvg(w, o) {
  return `<svg class="cloud" style="width:${w}px;opacity:${o}" viewBox="0 0 200 70" aria-hidden="true"><g fill="#fff"><ellipse cx="60" cy="48" rx="46" ry="18"/><ellipse cx="108" cy="40" rx="50" ry="24"/><ellipse cx="150" cy="50" rx="40" ry="16"/><ellipse cx="90" cy="30" rx="30" ry="18"/></g></svg>`;
}

/* ---------- Gemeinsame Bausteine ---------- */
function moduleCard(m) {
  const best = Store.best(m.id);
  const g = best ? Grade.of(best.score) : null;
  return `<a class="mcard" href="#/modul/${m.id}" data-reveal>
    <span class="mcard-ico">${icon(m.id, 26)}</span>
    <span class="mcard-body"><b>${m.title}</b><small>${m.blurb}</small></span>
    <span class="mcard-meta"><i>ca. ${m.testMinutes} Min.</i>${g ? `<em class="badge" style="--c:${Grade.color(g)}" title="Bestnote">${g}</em>` : '<em class="badge empty" title="Noch nicht geübt">–</em>'}</span>
  </a>`;
}

function setupReveal(root) {
  const els = root.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || U.reduced) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach((e, i) => { e.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(e); });
}

/* ---------- Startseite ---------- */
function pageHome() {
  const n = Modules.list.length;
  const totalMin = Math.round((Modules.inTestOrder().reduce((a, m) => a + m.testMinutes, 0) + 10) / 5) * 5;
  App.root.innerHTML = `
    <section class="hero" id="hero">
      <div class="hero-sky"></div>
      <div class="hero-sun"></div>
      <div class="hero-stars"></div>
      <div class="hero-scale" aria-hidden="true">${[40, 35, 30, 25, 20, 15].map(v => `<span>FL${v * 10}</span>`).join('')}</div>
      <div class="layer l1">${cloudSvg(380, .55)}</div>
      <div class="layer l2">${cloudSvg(260, .35)}</div>
      <div class="layer l3">${cloudSvg(520, .22)}</div>
      <div class="hero-plane"><div class="plane-bob">${planeSvg()}<div class="contrail"></div></div></div>
      <div class="hero-copy wrap">
        <p class="eyebrow">Eignungstest-Training · Piloten</p>
        <h1>Gut vorbereitet<br>in den Testtag.</h1>
        <p class="hero-lead">Zwölf Übungsmodule, ein vollständiger Testdurchlauf und eine Bewertung von A bis F. Alle Aufgaben sind selbst erstellt und wiederholen sich nicht.</p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="#/test">Test starten<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
          <a class="btn btn-ghost-light btn-lg" href="#/ergebnisse">Meine Ergebnisse</a>
        </div>
      </div>
      <div class="hero-strip wrap">
        <div><b data-count="${n}">0</b><span>Übungsmodule</span></div>
        <div><b>A–F</b><span>Bewertung je Modul</span></div>
        <div><b data-count="${totalMin}">0</b><span>Minuten Komplett-Test</span></div>
        <div><b>0</b><span>Wiederholte Aufgaben</span></div>
      </div>
    </section>

    <section class="section wrap" id="ablauf">
      <p class="eyebrow dark" data-reveal>So funktioniert es</p>
      <h2 class="h2" data-reveal>In drei Schritten zum Überblick</h2>
      <div class="steps">
        <div class="step" data-reveal><span class="step-n">01</span><h3>Test wählen</h3><p>Entweder ein einzelnes Modul gezielt üben oder den kompletten Testdurchlauf wie am echten Testtag absolvieren.</p></div>
        <div class="step" data-reveal><span class="step-n">02</span><h3>Aufgaben lösen</h3><p>Jede Runde erzeugt neue Aufgaben. Was du schon gesehen hast, kommt nicht noch einmal vor.</p></div>
        <div class="step" data-reveal><span class="step-n">03</span><h3>Bewertung ansehen</h3><p>Du bekommst je Modul eine Note von A bis F und im Komplett-Test eine Gesamtnote mit Stärken und Schwächen.</p></div>
      </div>
    </section>

    <section class="section wrap" id="bewertung">
      <p class="eyebrow dark" data-reveal>Bewertung</p>
      <h2 class="h2" data-reveal>Von A bis F</h2>
      <div class="scale">${[['A', '90–100', 'Sehr gut', 'Sehr sicher, auch unter Zeitdruck.'], ['B', '78–89', 'Gut', 'Solide Leistung mit kleinen Lücken.'], ['C', '65–77', 'Befriedigend', 'Mittelfeld. Gezieltes Training lohnt sich.'], ['D', '50–64', 'Ausreichend', 'Knapp. Deutlicher Übungsbedarf.'], ['E', '35–49', 'Mangelhaft', 'Grundlagen noch nicht sicher.'], ['F', '0–34', 'Ungenügend', 'Hier fehlt noch viel Übung.']].map(g => `
        <div class="scale-item" data-reveal style="--c:${Grade.color(g[0])}"><b>${g[0]}</b><i>${g[1]} Punkte</i><strong>${g[2]}</strong><span>${g[3]}</span></div>`).join('')}
      </div>
    </section>

    <section class="section tinted">
      <div class="wrap">
        <p class="eyebrow dark" data-reveal>Module</p>
        <h2 class="h2" data-reveal>Das wird geübt</h2>
        <div class="mgrid">${Modules.inTestOrder().map(m => `
          <a class="mtile" href="#/modul/${m.id}" data-reveal>${icon(m.id, 28)}<b>${m.title}</b><small>${GROUPS.find(g => g.id === m.group).title}</small></a>`).join('')}
        </div>
        <div class="center" data-reveal><a class="btn btn-dark btn-lg" href="#/test">Zur Test-Auswahl</a></div>
      </div>
    </section>

    <section class="section wrap">
      <div class="notice" data-reveal>
        <b>Wichtiger Hinweis</b>
        <p>Dieses Projekt ist ein privates Übungsangebot und nicht mit dem DLR oder einer Fluggesellschaft verbunden. Die echten Testaufgaben sind nicht öffentlich. Hier üben wir die bekannten Aufgabentypen mit eigenen Aufgaben. Das ersetzt keine offizielle Vorbereitung.</p>
      </div>
    </section>`;

  const hero = App.root.querySelector('#hero');
  const onMove = (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  };
  if (!U.reduced) hero.addEventListener('pointermove', onMove);
  UI.animateRings(App.root);
  setupReveal(App.root);
  return () => hero.removeEventListener('pointermove', onMove);
}

/* ---------- Test-Auswahl ---------- */
function pageTest() {
  const order = Modules.inTestOrder();
  const total = order.reduce((s, m) => s + m.testMinutes, 0);
  const lastTest = Store.all().filter(r => r.mod === '__test').pop();
  App.root.innerHTML = `
    <div class="page-head"><div class="wrap">
      <p class="eyebrow">Test</p>
      <h1 class="h1">Was möchtest du tun?</h1>
      <p class="page-lead">Mach den kompletten Test mit allen Modulen oder übe ein einzelnes Modul.</p>
    </div></div>
    <div class="wrap page-body">
      <a class="bigcard" href="#/komplett" data-reveal>
        <div class="bigcard-main">
          <span class="tag">Wie am Testtag</span>
          <h2>Kompletter Test</h2>
          <p>Alle ${order.length} Module hintereinander, ohne Zwischenergebnisse. Am Ende bekommst du eine Gesamtnote und eine Auswertung je Modul.</p>
          <ul class="chips"><li>ca. ${total + 10} Minuten</li><li>${order.length} Module</li><li>Gesamtnote A–F</li></ul>
        </div>
        <div class="bigcard-side">
          ${lastTest ? `<span class="small">Letzter Test</span><em class="badge xl" style="--c:${Grade.color(lastTest.grade)}">${lastTest.grade}</em><span class="small">${U.fmtDate(lastTest.t)}</span>` : `<span class="small">Noch kein Test abgeschlossen</span>`}
          <span class="btn btn-primary">Test beginnen</span>
        </div>
      </a>

      <h2 class="h2 sec-title" data-reveal>Einzelne Module</h2>
      <p class="page-lead small-lead" data-reveal>Wähle ein Modul, um es einzeln zu üben. Du bekommst nach jeder Runde eine Note.</p>
      ${GROUPS.map(g => {
        const ms = Modules.byGroup(g.id);
        return ms.length ? `<div class="group"><h3 class="group-title" data-reveal>${g.title}</h3><div class="mlist">${ms.map(moduleCard).join('')}</div></div>` : '';
      }).join('')}
    </div>`;
  setupReveal(App.root);
}

/* ---------- Ergebnis-Ansicht (Modul) ---------- */
function resultHtml(mod, res, grade, before, mode) {
  let cmp;
  if (!before) cmp = 'Das ist dein erstes Ergebnis in diesem Modul. Ab jetzt hast du einen Vergleichswert.';
  else if (res.score > before.score) cmp = `Neue Bestleistung: vorher ${Math.round(before.score)} Punkte (Note ${Grade.of(before.score)}).`;
  else cmp = `Deine Bestleistung: ${Math.round(before.score)} Punkte (Note ${Grade.of(before.score)}).`;
  return `
    <div class="result">
      <div class="result-top">
        <div class="result-ring">${UI.ring(res.score, grade, 170)}</div>
        <div class="result-text">
          <p class="eyebrow dark">${mod.title}${mode === 'test' ? ' · Test' : ''}</p>
          <h1 class="h1">Note ${grade} <span class="muted">· ${Grade.label(grade)}</span></h1>
          <p class="big-score"><b data-count="${Math.round(res.score)}">0</b> von 100 Punkten</p>
          <p class="cmp">${cmp}</p>
        </div>
      </div>
      ${UI.stats(res.stats || [])}
      ${res.notes ? `<div class="card-note">${res.notes}</div>` : ''}
      ${mod.tip ? `<div class="tipbox"><b>Tipp zum Verbessern</b><p>${mod.tip}</p></div>` : ''}
    </div>`;
}

/* ---------- Modulseite ---------- */
function pageModule(id) {
  const mod = Modules.get(id);
  if (!mod) { location.hash = '#/test'; return; }
  const opts = Object.assign({}, mod.defaults || {});
  let stop = null, cancelCd = null;

  function cleanup() { if (cancelCd) cancelCd(); if (stop) stop(); stop = null; cancelCd = null; Sound.stop(); }

  function intro() {
    cleanup();
    const best = Store.best(mod.id), last = Store.last(mod.id);
    App.root.innerHTML = `
      <div class="page-head"><div class="wrap">
        <p class="crumbs"><a href="#/test">Test</a> <span>›</span> ${GROUPS.find(g => g.id === mod.group).title}</p>
        <h1 class="h1">${mod.title}</h1>
        <p class="page-lead">${mod.blurb}</p>
      </div></div>
      <div class="wrap page-body two-col">
        <div class="panel">
          <h2 class="h3">So läuft es ab</h2>
          <ul class="rules">${mod.rules.map(r => `<li>${r}</li>`).join('')}</ul>
          ${mod.extra || ''}
          ${(mod.options || []).map(o => `
            <div class="opt"><span class="opt-l">${o.label}</span>
              <div class="seg" data-opt="${o.id}">${o.choices.map(c => `<button type="button" data-v="${c.v}" aria-pressed="${String(c.v) === String(opts[o.id])}">${c.label}${c.sub ? `<small>${c.sub}</small>` : ''}</button>`).join('')}</div>
            </div>`).join('')}
          <button class="btn btn-primary btn-lg" id="go" type="button">Modul starten</button>
        </div>
        <aside class="panel side">
          <h2 class="h3">Dein Stand</h2>
          ${best ? `<div class="side-grade"><em class="badge xl" style="--c:${Grade.color(Grade.of(best.score))}">${Grade.of(best.score)}</em><div><b>Bestnote</b><span>${Math.round(best.score)} Punkte</span></div></div>
            <p class="small">Letzte Runde: ${Math.round(last.score)} Punkte (${Grade.of(last.score)}) am ${U.fmtDate(last.t)}</p>
            <p class="small">Runden insgesamt: ${Store.forModule(mod.id).length}</p>` : `<p class="small">Du hast dieses Modul noch nicht geübt.</p>`}
          <hr>
          <p class="small"><b>Tipp:</b> ${mod.tip}</p>
          <p class="small muted">Gesehene Aufgaben: ${Store.seenCount(mod.id)}. Sie kommen nicht noch einmal vor.</p>
        </aside>
      </div>`;
    App.root.querySelectorAll('.seg[data-opt]').forEach(seg => bindSeg(seg, (v) => {
      const o = mod.options.find(x => x.id === seg.dataset.opt);
      opts[o.id] = typeof o.choices[0].v === 'number' ? Number(v) : v;
    }));
    if (mod.afterIntro) mod.afterIntro(App.root);
    App.root.querySelector('#go').addEventListener('click', start);
  }

  function start() {
    cleanup();
    App.root.innerHTML = `<div class="runwrap wrap"><div class="runbar"><b>${mod.title}</b><a href="#/modul/${mod.id}" id="abort">Abbrechen</a></div><div class="stage" id="stage"></div></div>`;
    const stage = App.root.querySelector('#stage');
    App.root.querySelector('#abort').addEventListener('click', (e) => { e.preventDefault(); intro(); });
    cancelCd = UI.countdown(stage, 3, () => {
      cancelCd = null;
      stop = mod.run(stage, Object.assign({ mode: 'single' }, opts), finish) || null;
    });
  }

  function finish(res) {
    stop = null;
    res.score = U.clamp(res.score, 0, 100);
    const grade = Grade.of(res.score);
    const before = Store.best(mod.id);
    Store.add({ t: Date.now(), mod: mod.id, mode: 'single', score: Math.round(res.score * 10) / 10, grade });
    App.root.innerHTML = `
      <div class="page-head slim"><div class="wrap"><p class="crumbs"><a href="#/test">Test</a> <span>›</span> <a href="#/modul/${mod.id}">${mod.title}</a> <span>›</span> Ergebnis</p></div></div>
      <div class="wrap page-body">
        ${resultHtml(mod, res, grade, before, 'single')}
        <div class="row">
          <button class="btn btn-primary" id="again" type="button">Nochmal</button>
          <a class="btn btn-outline" href="#/modul/${mod.id}">Einstellungen ändern</a>
          <a class="btn btn-outline" href="#/test">Anderes Modul</a>
        </div>
      </div>`;
    UI.animateRings(App.root);
    App.root.querySelector('#again').addEventListener('click', start);
    window.scrollTo(0, 0);
  }

  intro();
  return cleanup;
}

/* ---------- Kompletter Test ---------- */
function pageComplete() {
  const order = Modules.inTestOrder();
  const results = [];
  let idx = 0, stop = null, cancelCd = null;

  function cleanup() { if (cancelCd) cancelCd(); if (stop) stop(); stop = null; cancelCd = null; Sound.stop(); }

  function progress() {
    return `<div class="tprog" aria-label="Fortschritt">${order.map((m, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}" title="${m.title}"></i>`).join('')}</div>`;
  }

  function intro() {
    const total = order.reduce((s, m) => s + m.testMinutes, 0);
    App.root.innerHTML = `
      <div class="page-head"><div class="wrap">
        <p class="crumbs"><a href="#/test">Test</a> <span>›</span> Kompletter Test</p>
        <h1 class="h1">Kompletter Test</h1>
        <p class="page-lead">So ähnlich läuft ein Testtag ab: ein Modul nach dem anderen, ohne Zwischenergebnisse. Die Auswertung bekommst du am Ende.</p>
      </div></div>
      <div class="wrap page-body two-col">
        <div class="panel">
          <h2 class="h3">Ablauf</h2>
          <ol class="order">${order.map((m, i) => `<li><span class="n">${i + 1}</span>${icon(m.id, 20)}<b>${m.title}</b><i>${m.testMinutes} Min.</i></li>`).join('')}</ol>
        </div>
        <aside class="panel side">
          <h2 class="h3">Gut zu wissen</h2>
          <p class="small">Dauer: etwa <b>${total + 10} Minuten</b> mit Erklärungen und kurzen Pausen.</p>
          <p class="small">Plane einen ruhigen Zeitraum ein, nimm dir Kopfhörer und eine Maus, wenn du hast. Bei Multitasking wird Ton abgespielt.</p>
          <p class="small">Abbrechen ist jederzeit möglich. Dann wird der Test nicht gewertet.</p>
          <button class="btn btn-primary btn-lg block" id="begin" type="button">Test beginnen</button>
        </aside>
      </div>`;
    App.root.querySelector('#begin').addEventListener('click', () => { Sound.beep(660, 60, 0.02); modIntro(); });
  }

  function modIntro() {
    cleanup();
    const m = order[idx];
    App.root.innerHTML = `
      <div class="wrap page-body narrow">
        ${progress()}
        <p class="eyebrow dark">Modul ${idx + 1} von ${order.length}</p>
        <h1 class="h1">${icon(m.id, 34)} ${m.title}</h1>
        <p class="page-lead">${m.blurb}</p>
        <div class="panel"><h2 class="h3">So läuft es ab</h2><ul class="rules">${m.rules.map(r => `<li>${r}</li>`).join('')}</ul>${m.extra || ''}</div>
        <div class="row">
          <button class="btn btn-primary btn-lg" id="go" type="button">Modul starten</button>
          <a class="btn btn-outline" href="#/test" id="quit">Test abbrechen</a>
        </div>
      </div>`;
    if (m.afterIntro) m.afterIntro(App.root);
    App.root.querySelector('#go').addEventListener('click', run);
    App.root.querySelector('#quit').addEventListener('click', (e) => {
      if (!confirm('Test wirklich abbrechen? Er wird dann nicht gewertet.')) e.preventDefault();
    });
    window.scrollTo(0, 0);
  }

  function run() {
    cleanup();
    const m = order[idx];
    App.root.innerHTML = `<div class="runwrap wrap">${progress()}<div class="runbar"><b>${m.title}</b><span class="small-l">Modul ${idx + 1} von ${order.length}</span></div><div class="stage" id="stage"></div></div>`;
    const stage = App.root.querySelector('#stage');
    cancelCd = UI.countdown(stage, 3, () => {
      cancelCd = null;
      stop = m.run(stage, Object.assign({ mode: 'test' }, m.test || {}), (res) => {
        stop = null;
        res.score = U.clamp(res.score, 0, 100);
        const grade = Grade.of(res.score);
        results.push({ mod: m.id, title: m.title, score: res.score, grade });
        Store.add({ t: Date.now(), mod: m.id, mode: 'test', score: Math.round(res.score * 10) / 10, grade });
        idx++;
        if (idx >= order.length) return report();
        between();
      }) || null;
    });
  }

  function between() {
    const next = order[idx];
    const pause = idx === Math.ceil(order.length / 2);
    App.root.innerHTML = `
      <div class="wrap page-body narrow center-col">
        ${progress()}
        <p class="eyebrow dark">${idx} von ${order.length} Modulen geschafft</p>
        <h1 class="h1">${pause ? 'Kurze Pause' : 'Gut gemacht'}</h1>
        <p class="page-lead">${pause ? 'Du bist ungefähr bei der Hälfte. Trink etwas, atme durch und mach weiter, wenn du bereit bist.' : 'Das nächste Modul beginnt, wenn du bereit bist.'}</p>
        <p class="small">Als Nächstes: <b>${next.title}</b></p>
        <button class="btn btn-primary btn-lg" id="next" type="button">Weiter</button>
      </div>`;
    App.root.querySelector('#next').addEventListener('click', modIntro);
    window.scrollTo(0, 0);
  }

  function report() {
    const avg = results.reduce((s, r) => s + r.score, 0) / results.length;
    const grade = Grade.of(avg);
    Store.add({ t: Date.now(), mod: '__test', mode: 'komplett', score: Math.round(avg * 10) / 10, grade, parts: results.map(r => ({ mod: r.mod, score: Math.round(r.score), grade: r.grade })) });
    const sorted = results.slice().sort((a, b) => b.score - a.score);
    const strong = sorted.slice(0, 2), weak = sorted.slice(-2).reverse();
    App.root.innerHTML = `
      <div class="page-head slim"><div class="wrap"><p class="crumbs"><a href="#/test">Test</a> <span>›</span> Kompletter Test <span>›</span> Auswertung</p></div></div>
      <div class="wrap page-body">
        <div class="result">
          <div class="result-top">
            <div class="result-ring">${UI.ring(avg, grade, 190)}</div>
            <div class="result-text">
              <p class="eyebrow dark">Gesamtauswertung</p>
              <h1 class="h1">Gesamtnote ${grade} <span class="muted">· ${Grade.label(grade)}</span></h1>
              <p class="big-score"><b data-count="${Math.round(avg)}">0</b> von 100 Punkten</p>
              <p class="cmp">Stärkste Module: ${strong.map(s => `<b>${s.title}</b>`).join(', ')}.<br>Hier lohnt sich mehr Übung: ${weak.map(s => `<b>${s.title}</b>`).join(', ')}.</p>
            </div>
          </div>
          <div class="table-wrap"><table class="rtable"><thead><tr><th>Modul</th><th>Punkte</th><th>Note</th><th class="barcol"></th></tr></thead><tbody>
            ${results.map(r => `<tr><td>${icon(r.mod, 18)} ${r.title}</td><td>${Math.round(r.score)}</td><td><em class="badge" style="--c:${Grade.color(r.grade)}">${r.grade}</em></td>
              <td class="barcol"><div class="mbar"><i style="width:${Math.round(r.score)}%;background:${Grade.color(r.grade)}"></i></div></td></tr>`).join('')}
          </tbody></table></div>
        </div>
        <div class="row">
          <a class="btn btn-primary" href="#/komplett" id="retry">Neuen Test starten</a>
          <a class="btn btn-outline" href="#/test">Einzelne Module üben</a>
          <a class="btn btn-outline" href="#/ergebnisse">Alle Ergebnisse</a>
        </div>
      </div>`;
    UI.animateRings(App.root);
    window.scrollTo(0, 0);
    App.root.querySelector('#retry').addEventListener('click', (e) => { e.preventDefault(); location.hash = '#/test'; setTimeout(() => { location.hash = '#/komplett'; }, 0); });
  }

  intro();
  return cleanup;
}

/* ---------- Ergebnisse ---------- */
function pageResults() {
  const all = Store.all();
  const tests = all.filter(r => r.mod === '__test');
  const modRows = Modules.inTestOrder().map(m => {
    const list = all.filter(r => r.mod === m.id);
    const best = Store.best(m.id), last = list[list.length - 1];
    return { m, n: list.length, best, last };
  });
  App.root.innerHTML = `
    <div class="page-head"><div class="wrap">
      <p class="eyebrow">Ergebnisse</p>
      <h1 class="h1">Dein Fortschritt</h1>
      <p class="page-lead">Alles wird nur in deinem Browser auf diesem Gerät gespeichert.</p>
    </div></div>
    <div class="wrap page-body">
      <h2 class="h2 sec-title">Module</h2>
      <div class="table-wrap"><table class="rtable"><thead><tr><th>Modul</th><th>Runden</th><th>Beste Note</th><th>Letzte Note</th><th class="barcol">Bestwert</th></tr></thead><tbody>
        ${modRows.map(r => `<tr><td><a href="#/modul/${r.m.id}">${icon(r.m.id, 18)} ${r.m.title}</a></td><td>${r.n}</td>
          <td>${r.best ? `<em class="badge" style="--c:${Grade.color(Grade.of(r.best.score))}">${Grade.of(r.best.score)}</em>` : '–'}</td>
          <td>${r.last ? `<em class="badge" style="--c:${Grade.color(Grade.of(r.last.score))}">${Grade.of(r.last.score)}</em>` : '–'}</td>
          <td class="barcol">${r.best ? `<div class="mbar"><i style="width:${Math.round(r.best.score)}%;background:${Grade.color(Grade.of(r.best.score))}"></i></div>` : ''}</td></tr>`).join('')}
      </tbody></table></div>

      <h2 class="h2 sec-title">Komplette Tests</h2>
      ${tests.length ? `<div class="table-wrap"><table class="rtable"><thead><tr><th>Datum</th><th>Gesamtpunkte</th><th>Note</th></tr></thead><tbody>
        ${tests.slice().reverse().slice(0, 15).map(t => `<tr><td>${U.fmtDate(t.t)}</td><td>${Math.round(t.score)}</td><td><em class="badge" style="--c:${Grade.color(t.grade)}">${t.grade}</em></td></tr>`).join('')}
      </tbody></table></div>` : `<p class="small">Noch kein kompletter Test abgeschlossen. <a href="#/komplett">Jetzt starten</a></p>`}

      <div class="row spaced"><button class="btn btn-outline" id="clear" type="button">Alle Ergebnisse löschen</button></div>
    </div>`;
  App.root.querySelector('#clear').addEventListener('click', () => {
    if (confirm('Wirklich alle Ergebnisse löschen? Das kann nicht rückgängig gemacht werden.')) { Store.clearAll(); pageResults(); }
  });
}
