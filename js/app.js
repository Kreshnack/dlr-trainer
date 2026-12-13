'use strict';
/* Router: #/  #/test  #/modul/<id>  #/komplett  #/ergebnisse */
(function () {
  App.root = document.getElementById('app');

  function route() {
    if (App.cleanup) { App.cleanup(); App.cleanup = null; }
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    const page = parts[0] || 'home';
    document.body.dataset.page = page === 'home' ? 'home' : 'inner';
    document.querySelectorAll('.nav a').forEach(a => {
      const n = a.dataset.nav;
      a.classList.toggle('active', n === page || (n === 'test' && (page === 'modul' || page === 'komplett')));
    });
    App.root.classList.remove('page-in'); void App.root.offsetWidth; App.root.classList.add('page-in');
    let c = null;
    switch (page) {
      case 'home': c = pageHome(); break;
      case 'test': pageTest(); break;
      case 'modul': c = pageModule(parts[1]); break;
      case 'komplett': c = pageComplete(); break;
      case 'ergebnisse': pageResults(); break;
      default: location.hash = '#/'; return;
    }
    const mod = page === 'modul' ? Modules.get(parts[1]) : null;
    document.title = ({ home: 'Pilotentest Training – Eignungstest üben', test: 'Test auswählen – Pilotentest Training', komplett: 'Kompletter Test – Pilotentest Training', ergebnisse: 'Ergebnisse – Pilotentest Training' }[page]) || (mod ? mod.title + ' – Pilotentest Training' : 'Pilotentest Training');
    App.cleanup = c || null;
    window.scrollTo(0, 0);
  }

  const hdr = document.getElementById('siteHeader');
  const onScroll = () => hdr.classList.toggle('scrolled', window.scrollY > 6);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  window.addEventListener('hashchange', route);
  route();
})();
