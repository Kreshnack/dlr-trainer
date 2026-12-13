'use strict';
/* Seiten: Startseite, Test-Auswahl, Modulseite, kompletter Test, Ergebnisse. */

const App = { root: null, cleanup: null };

/* ---------- Gemeinsame Bausteine ---------- */
const CHECK = '<svg class="chk" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="currentColor" opacity=".14"/><path d="M5.5 10.4l3 3 6-6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function modCard(m) {
  const best = Store.best(m.id), g = best ? Grade.of(best.score) : null;
  const grp = GROUPS.find(x => x.id === m.group).title;
  return `<a class="mod-card" href="#/modul/${m.id}" data-group="${m.group}" data-reveal>
    ${Thumbs.html(m.id)}
    <div class="mod-body">
      <span class="mod-grp">${grp}</span>
      <h3>${m.title}</h3>
      <p>${m.blurb}</p>
    </div>
    <div class="mod-foot"><span class="mod-min">${icon(m.id, 16)} ca. ${m.testMinutes} Min.</span>
      ${g ? `<em class="badge" style="--c:${Grade.color(g)}" title="Deine beste Note">${g}</em>` : '<span class="mod-go">Üben ' + ARROW + '</span>'}</div>
  </a>`;
}

/* Filter-Chips nach Kategorie + Kartenraster */
function modGrid(mods) {
  const groups = GROUPS.filter(g => mods.some(m => m.group === g.id));
  return `<div class="filter" role="group" aria-label="Nach Kategorie filtern">
      <button type="button" class="chip on" data-g="all">Alle <i>${mods.length}</i></button>
      ${groups.map(g => `<button type="button" class="chip" data-g="${g.id}">${g.title} <i>${mods.filter(m => m.group === g.id).length}</i></button>`).join('')}
    </div>
    <div class="mod-grid">${mods.map(modCard).join('')}</div>`;
}
function bindFilter(root) {
  const bar = root.querySelector('.filter'); if (!bar) return;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    bar.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
    root.querySelectorAll('.mod-card').forEach(c => { c.hidden = b.dataset.g !== 'all' && c.dataset.group !== b.dataset.g; });
  });
}

function setupReveal(root) {
  const els = root.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || U.reduced) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.1 });
  els.forEach((e, i) => { e.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(e); });
}

/* ---------- Startseite ---------- */
function pageHome() {
  const mods = Modules.inTestOrder();
  const totalMin = Math.round((mods.reduce((a, m) => a + m.testMinutes, 0) + 10) / 5) * 5;
  const FEAT = [
    ['Auf jedem Gerät', 'Am PC, Tablet oder Handy. Nur die Instrumentenkoordination geht mit Maus am besten.', '<rect x="3" y="4" width="14" height="10" rx="1.5"/><path d="M7 18h6M10 14v4"/><rect x="16" y="9" width="5" height="9" rx="1.2"/>'],
    ['Neue Aufgaben jede Runde', 'Was du schon gesehen hast, kommt nicht noch einmal vor. So übst du, statt auswendig zu lernen.', '<path d="M20 12a8 8 0 11-2.7-6M20 4v5h-5"/>'],
    ['Ohne Konto', 'Du brauchst keine Anmeldung. Deine Ergebnisse bleiben nur in deinem Browser.', '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>'],
    ['Auswertung mit Tipps', 'Nach jeder Runde siehst du Note, Fehler und einen Tipp, was du besser machen kannst.', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    ['Kompletter Testmodus', `Alle Module hintereinander, ohne Zwischenergebnisse, etwa ${totalMin} Minuten mit Pause.`, '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 3h6"/>'],
    ['Echte Aufgabentypen', 'Zeigerinstrumente, Kopfrechnen, Zahlengedächtnis, Dreieckstest, Würfel, Kurvenzählen, Instrumentenkoordination, Technik und Englisch.', '<path d="M4 6h16M4 12h16M4 18h10"/>']
  ];
  const FAQ = [
    ['Sind das die echten Aufgaben des DLR?', 'Nein. Die echten Testaufgaben sind nicht öffentlich. Hier übst du die bekannten Aufgabentypen mit eigenen, selbst erstellten Aufgaben. Das ersetzt keine offizielle Vorbereitung.'],
    ['Muss ich mich anmelden?', 'Nein. Es gibt kein Konto. Deine Ergebnisse werden nur im Browser auf deinem Gerät gespeichert und nirgends hochgeladen.'],
    ['Wie streng wird bewertet?', 'Bewusst streng. Jedes Modul bekommt Punkte von 0 bis 100 und daraus eine Note von A bis F. Falsche Antworten kosten Punkte, und die Aufgaben sind so schwer wie im Test. Eine Gesamtnote im kompletten Test zählt auch deine schwächsten Module stärker. Bei einigen Fluggesellschaften reicht in den Kernbereichen nur A oder B.'],
    ['Wiederholen sich die Aufgaben?', 'Zufällig erzeugte Aufgaben werden mit einer Liste der schon gesehenen abgeglichen. Fragen in Physik und Englisch kommen erst wieder, wenn alle einmal dran waren.'],
    ['Funktioniert das am Handy?', 'Ja. Die meisten Module laufen gut am Handy. Die Instrumentenkoordination geht am besten mit einer Maus. Für Kopfrechnen, Zahlengedächtnis und die Instrumentenkoordination brauchst du Ton, am besten mit Kopfhörern.'],
    ['Wie lange dauert der komplette Test?', `Etwa ${totalMin} Minuten mit Erklärungen und einer kurzen Pause in der Mitte. Du kannst jederzeit abbrechen.`]
  ];
  App.root.innerHTML = `
    <section class="hero-s">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <span class="pill">Eignungstest für angehende Piloten</span>
          <h1>Dein erster Schritt ins Cockpit</h1>
          <ul class="checks">
            <li>${CHECK}<span><b>${mods.length} Übungsmodule</b> aus den bekannten Testbereichen</span></li>
            <li>${CHECK}<span><b>Kompletter Testdurchlauf</b> von etwa ${totalMin} Minuten mit Gesamtnote</span></li>
            <li>${CHECK}<span><b>Bewertung von A bis F</b> nach jeder Runde, mit Tipps</span></li>
          </ul>
          <div class="hero-cta">
            <a class="btn btn-cta btn-lg" href="#/test">Hier gleich starten${ARROW}</a>
            <a class="btn btn-outline btn-lg" href="#/ergebnisse">Ergebnisse</a>
          </div>
        </div>
        <div class="hero-visual">
          <figure class="hero-photo"><img src="img/cockpit-1400.jpg" srcset="img/cockpit-800.jpg 800w, img/cockpit-1400.jpg 1400w" sizes="(max-width: 900px) 100vw, 560px" width="1400" height="933" alt="Blick aus dem Cockpit auf die Startbahn, zwei Piloten mit Kopfhörern am Steuer" fetchpriority="high"></figure>
          <div class="float-card" aria-hidden="true"><span class="fc-l">Beispiel-Auswertung</span><div class="fc-r"><em class="badge xl" style="--c:${Grade.color('B')}">B</em><div><b>Kopfrechnen</b><span>82 von 100 Punkten</span></div></div><div class="mbar"><i style="width:82%;background:${Grade.color('B')}"></i></div></div>
        </div>
      </div>
    </section>

    <section class="section wrap" id="module">
      <div class="sec-head" data-reveal><h2 class="h2">Alle Module im Überblick</h2><p>Wähle ein Modul, um es gezielt zu üben. Nach jeder Runde bekommst du eine Note.</p></div>
      ${modGrid(mods)}
    </section>

    <section class="band">
      <div class="wrap">
        <h2 class="h2 on-dark" data-reveal>So läuft dein Training</h2>
        <div class="steps-n">
          <div class="sn" data-reveal><span>1</span><h3>Test wählen</h3><p>Ein einzelnes Modul gezielt üben oder den kompletten Testdurchlauf absolvieren, wie am Testtag.</p></div>
          <div class="sn" data-reveal><span>2</span><h3>Aufgaben lösen</h3><p>Jede Runde erzeugt neue Aufgaben unter Zeitdruck. Du siehst sofort, was richtig war.</p></div>
          <div class="sn" data-reveal><span>3</span><h3>Auswertung ansehen</h3><p>Note, Fehler, Vergleich mit deiner Bestleistung und ein Tipp, wie du dich verbesserst.</p></div>
        </div>
        <div class="center"><a class="btn btn-cta btn-lg" href="#/test">Jetzt starten${ARROW}</a></div>
      </div>
    </section>

    <section class="section wrap">
      <div class="sec-head" data-reveal><h2 class="h2">Das bekommst du</h2></div>
      <div class="feat-grid">${FEAT.map(f => `<div class="feat" data-reveal><span class="feat-i"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${f[2]}</svg></span><h3>${f[0]}</h3><p>${f[1]}</p></div>`).join('')}</div>
    </section>

    <section class="section wrap">
      <div class="sec-head" data-reveal><h2 class="h2">Bewertung von A bis F</h2></div>
      <div class="scale">${[['A', '92–100', 'Sehr gut', 'Sehr sicher und schnell. Das braucht es für die Auswahl.'], ['B', '82–91', 'Gut', 'Solide, noch mit kleinen Lücken. Reicht oft knapp.'], ['C', '70–81', 'Befriedigend', 'Mittelfeld. Für die Auswahl meist zu wenig.'], ['D', '55–69', 'Ausreichend', 'Deutlicher Übungsbedarf.'], ['E', '40–54', 'Mangelhaft', 'Grundlagen noch nicht sicher.'], ['F', '0–39', 'Ungenügend', 'Hier fehlt noch viel Übung.']].map(g => `
        <div class="scale-item" data-reveal style="--c:${Grade.color(g[0])}"><b>${g[0]}</b><i>${g[1]} Punkte</i><strong>${g[2]}</strong><span>${g[3]}</span></div>`).join('')}</div>
    </section>

    <section class="section wrap narrow-s">
      <div class="sec-head" data-reveal><h2 class="h2">Häufige Fragen</h2></div>
      <div class="faq" data-reveal>${FAQ.map(f => `<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div>
    </section>`;
  bindFilter(App.root);
  setupReveal(App.root);
}

/* ---------- Test-Auswahl ---------- */
function pageTest() {
  const order = Modules.inTestOrder();
  const total = order.reduce((s, m) => s + m.testMinutes, 0);
  const lastTest = Store.all().filter(r => r.mod === '__test').pop();
  App.root.innerHTML = `
    <div class="page-head photo" style="--img:url(../img/airport-1400.jpg)"><div class="wrap">
      <p class="crumbs"><a href="#/">Start</a> <span>›</span> Test</p>
      <h1 class="h1">Was möchtest du tun?</h1>
      <p class="page-lead">Mach den kompletten Test mit allen Modulen oder übe ein einzelnes Modul.</p>
    </div></div>
    <div class="wrap page-body">
      <a class="bigcard" href="#/komplett" data-reveal>
        <div class="bigcard-main">
          <span class="pill">Wie am Testtag</span>
          <h2>Kompletter Test</h2>
          <p>Alle ${order.length} Module hintereinander, ohne Zwischenergebnisse. Am Ende bekommst du eine Gesamtnote und eine Auswertung je Modul.</p>
          <ul class="chips"><li>ca. ${total + 10} Minuten</li><li>${order.length} Module</li><li>Gesamtnote A–F</li></ul>
        </div>
        <div class="bigcard-side">
          ${lastTest ? `<span class="small">Letzter Test · ${U.fmtDate(lastTest.t)}</span><em class="badge xl" style="--c:${Grade.color(lastTest.grade)}">${lastTest.grade}</em>` : `<span class="small">Noch kein Test abgeschlossen</span>`}
          <span class="btn btn-cta">Test beginnen${ARROW}</span>
        </div>
      </a>
      <div class="sec-head" data-reveal><h2 class="h2">Einzelne Module</h2><p>Wähle ein Modul, um es einzeln zu üben. Du bekommst nach jeder Runde eine Note.</p></div>
      ${modGrid(order)}
    </div>`;
  bindFilter(App.root);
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
  const opts = Object.assign({}, mod.test || {});   // keine Auswahl: jedes Modul läuft wie im Test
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
          <p class="small"><b>Dauer:</b> ca. ${mod.testMinutes} Minuten. Die Übung läuft genauso wie im kompletten Test.</p>
          <button class="btn btn-cta btn-lg" id="go" type="button">Modul starten</button>
        </div>
        <aside class="panel side">
          <div class="side-thumb">${Thumbs.html(mod.id)}</div>
          <h2 class="h3">Dein Stand</h2>
          ${best ? `<div class="side-grade"><em class="badge xl" style="--c:${Grade.color(Grade.of(best.score))}">${Grade.of(best.score)}</em><div><b>Bestnote</b><span>${Math.round(best.score)} Punkte</span></div></div>
            <p class="small">Letzte Runde: ${Math.round(last.score)} Punkte (${Grade.of(last.score)}) am ${U.fmtDate(last.t)}</p>
            <p class="small">Runden insgesamt: ${Store.forModule(mod.id).length}</p>` : `<p class="small">Du hast dieses Modul noch nicht geübt.</p>`}
          <hr>
          <p class="small"><b>Tipp:</b> ${mod.tip}</p>
          <p class="small muted">Gesehene Aufgaben: ${Store.seenCount(mod.id)}. Sie kommen nicht noch einmal vor.</p>
        </aside>
      </div>`;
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
          <button class="btn btn-cta" id="again" type="button">Nochmal</button>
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
          <button class="btn btn-cta btn-lg block" id="begin" type="button">Test beginnen</button>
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
          <button class="btn btn-cta btn-lg" id="go" type="button">Modul starten</button>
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
        <button class="btn btn-cta btn-lg" id="next" type="button">Weiter</button>
      </div>`;
    App.root.querySelector('#next').addEventListener('click', modIntro);
    window.scrollTo(0, 0);
  }

  function report() {
    const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
    const avg0 = mean(results.map(r => r.score));
    const low4 = mean(results.map(r => r.score).sort((a, b) => a - b).slice(0, 4));
    const avg = 0.65 * avg0 + 0.35 * low4;           // streng: die schwächsten Module zählen stärker
    const grade = Grade.of(avg);
    // Orientierung an den Mindestanforderungen von Flugschulen (zum Beispiel EFA): in den Kernbereichen A oder B
    const SECT = [
      { name: 'Denkfähigkeit', info: 'Kopfrechnen, Zahlengedächtnis, N-Back, Dreieckstest, Würfel, Kurvenzählen, Zeigerinstrumente, Technik', ids: ['krn', 'rms', 'nback', 'skt', 'wuerfel', 'wfg', 'panel', 'physik'] },
      { name: 'Praxis im Cockpit', info: 'Englisch, Instrumentenkoordination', ids: ['englisch', 'multitask'] }
    ].map(sec => { const sc = mean(results.filter(r => sec.ids.includes(r.mod)).map(r => r.score)); return Object.assign(sec, { score: sc, grade: Grade.of(sc), ok: ['A', 'B'].includes(Grade.of(sc)) }); });
    const passed = SECT.every(s => s.ok);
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
              <p class="eyebrow dark">Gesamtauswertung · streng bewertet</p>
              <h1 class="h1">Gesamtnote ${grade} <span class="muted">· ${Grade.label(grade)}</span></h1>
              <p class="big-score"><b data-count="${Math.round(avg)}">0</b> von 100 Punkten</p>
              <p class="cmp">Durchschnitt aller Module: ${Math.round(avg0)} Punkte. Deine vier schwächsten Module zählen für die Gesamtnote stärker.<br>Stärkste Module: ${strong.map(s => `<b>${s.title}</b>`).join(', ')}.<br>Hier lohnt sich mehr Übung: ${weak.map(s => `<b>${s.title}</b>`).join(', ')}.</p>
            </div>
          </div>
          <div class="verdict ${passed ? 'ok' : 'no'}">
            <b>${passed ? 'Kriterium erreicht' : 'Kriterium noch nicht erreicht'}</b>
            <p>Flugschulen wie die European Flight Academy verlangen in den Kernbereichen mindestens A oder B. ${passed ? 'Das hast du in diesem Test geschafft.' : 'Das hast du in diesem Test noch nicht in beiden Bereichen erreicht.'}</p>
            <div class="vsec">${SECT.map(s => `<div><span>${s.name}</span><em class="badge" style="--c:${Grade.color(s.grade)}">${s.grade}</em><small>${Math.round(s.score)} Punkte</small></div>`).join('')}</div>
            <p class="vnote">Nur eine Orientierung: Persönlichkeit und Teamfähigkeit werden hier nicht geprüft, und die echte Bewertung des DLR ist nicht öffentlich.</p>
          </div>
          <div class="table-wrap"><table class="rtable"><thead><tr><th>Modul</th><th>Punkte</th><th>Note</th><th class="barcol"></th></tr></thead><tbody>
            ${results.map(r => `<tr><td>${icon(r.mod, 18)} ${r.title}</td><td>${Math.round(r.score)}</td><td><em class="badge" style="--c:${Grade.color(r.grade)}">${r.grade}</em></td>
              <td class="barcol"><div class="mbar"><i style="width:${Math.round(r.score)}%;background:${Grade.color(r.grade)}"></i></div></td></tr>`).join('')}
          </tbody></table></div>
        </div>
        <div class="row">
          <a class="btn btn-cta" href="#/komplett" id="retry">Neuen Test starten</a>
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
