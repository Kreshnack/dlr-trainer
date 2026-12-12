/* Startseite und einfaches Routing (#/ und #/übungsname). */
(() => {
  const app = document.getElementById('app');

  const EXERCISES = [
    { id: 'kopfrechnen', title: 'Kopfrechnen', tag: 'Mathematik', desc: 'Rechnen unter Zeitdruck: Grundrechenarten, Prozent, Dreisatz, Flug- und Treibstoffaufgaben.', module: Kopfrechnen },
    { id: 'merkfaehigkeit', title: 'Merkfähigkeit', tag: 'Gedächtnis', desc: 'Zahlenfolgen merken und vorwärts oder rückwärts wiedergeben. Die Folge wird immer länger.', module: Merkfaehigkeit },
    { id: 'konzentration', title: 'Konzentration', tag: 'Aufmerksamkeit', desc: 'Lange, eintönige Aufgaben ohne Fehler durchhalten.' },
    { id: 'tracking', title: 'Tracking', tag: 'Psychomotorik', desc: 'Ein bewegliches Ziel mit der Maus im Fadenkreuz halten.' },
    { id: 'multitasking', title: 'Multitasking', tag: 'Mehrfachaufgaben', desc: 'Tracking, Rechnen und Signale gleichzeitig bewältigen.' },
    { id: 'raumlich', title: 'Räumliches Denken', tag: 'Raumvorstellung', desc: 'Würfelnetze falten und Figuren im Kopf drehen.' },
    { id: 'physik', title: 'Physik & Technik', tag: 'Wissen', desc: 'Kräfte, Hebel, Druck, Auftrieb, Navigation.' },
    { id: 'englisch', title: 'Englisch', tag: 'Sprache', desc: 'Aviation English: Vokabeln, Lesen und Hören.' }
  ];

  let cleanup = null;

  function renderHome() {
    app.innerHTML = `
      <h1>Willkommen an Bord</h1>
      <p class="lead">Übe die typischen Bereiche des DLR-Eignungstests mit selbst erstellten Aufgaben. Wähle eine Übung.</p>
      <div class="grid">
        ${EXERCISES.map(ex => ex.module ? `
          <a class="card" href="#/${ex.id}">
            <span class="tag">${ex.tag}</span><h3>${ex.title}</h3><p>${ex.desc}</p>
            <span class="stat">${ex.module.summary()}</span>
          </a>` : `
          <div class="card soon">
            <span class="tag">${ex.tag}</span><h3>${ex.title}</h3><p>${ex.desc}</p>
            <span class="stat">Kommt bald</span>
          </div>`).join('')}
      </div>`;
  }

  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const id = location.hash.replace(/^#\/?/, '');
    const ex = EXERCISES.find(e => e.id === id && e.module);
    if (ex) cleanup = ex.module.mount(app);
    else renderHome();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  route();
})();
