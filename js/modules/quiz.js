/* Module: Physik & Technik und Englisch – Wissensfragen. Jede Frage kommt erst wieder, wenn alle anderen einmal dran waren. */
(() => {
  function quiz(def) {
    Modules.register({
      id: def.id, group: 'wissen', title: def.title, testMinutes: def.testMinutes, blurb: def.blurb, _visual: def.visual,
      rules: def.rules, tip: def.tip, _bank: def.bank,
      test: {},

      run(root, cfg, done) {
        return Runner.mc(root, {
          n: def.n, limit: def.limit * 1000,
          layout: `<div class="qtext" id="q"></div><div class="qfig" id="fig" hidden></div><div class="m-opts qopts" id="opts"></div><div class="m-hint">Tasten 1–4 oder anklicken</div>`,
          make(i) {
            const vis = def.visual && i % 3 === 2;
            const q = vis ? Store.fresh(def.id + '-v', def.visual, x => x.id) : Store.fromBank(def.id, def.bank);
            return { q, vis, opts: U.shuffle([{ t: q.a, ok: true }, ...q.w.map(t => ({ t, ok: false }))]) };
          },
          show(t, $) {
            $('#q').textContent = t.q.q;
            const fig = $('#fig'); fig.hidden = !t.q.svg; fig.innerHTML = t.q.svg || '';
            $('#opts').innerHTML = t.opts.map((o, i) => `<button class="m-opt" type="button" data-i="${i}"><span class="k">${i + 1}</span><span>${U.esc(o.t)}</span></button>`).join('');
          },
          pick: (el) => { const b = el.closest('.m-opt'); return b ? Number(b.dataset.i) : -1; },
          isRight: (t, i) => t.opts[i].ok,
          mark: (i, r) => r.querySelectorAll('.m-opt')[i].classList.add('picked'),
          finish(res, s) {
            const bad = res.filter(r => !r.ok);
            return {
              score: Runner.score(s.c, s.w, s.n, 4), stats: Runner.stats(s),
              notes: bad.length ? `<h4>Das solltest du nachschlagen</h4><table class="m-table"><thead><tr><th>Frage</th><th>Deine Antwort</th><th>Richtig</th></tr></thead><tbody>${bad.slice(0, 20).map(r => `<tr><td>${U.esc(r.task.q.q)}${r.task.q.svg ? ' <i>(Bildaufgabe)</i>' : ''}</td><td class="no">${r.answered ? U.esc(r.task.opts[r.idx].t) : 'Zeit abgelaufen'}</td><td class="ok">${U.esc(r.task.q.a)}</td></tr>`).join('')}</tbody></table>` : '<h4>Fehlerfrei</h4>Keine falsche Antwort in dieser Runde.'
            };
          }
        }, done);
      }
    });
  }

  quiz({
    id: 'physik', title: 'Physik & Technik', testMinutes: 6, n: 15, limit: 25, visual: VISUAL.make, bank: BANK_PHYSIK,
    blurb: `Physikalisches und technisches Grundwissen: Mechanik, Druck, Strömung, Wärme, Elektrik und Navigation, dazu Bildaufgaben mit Zahnrädern und Wippe (${BANK_PHYSIK.length} Fragen).`,
    rules: ['Du bekommst Fragen mit vier Antworten, genau eine ist richtig.', 'Es sind 15 Fragen mit je 25 Sekunden Zeit. Danach geht es von selbst weiter, ohne Antwort gibt es keine Punkte.', 'Jede dritte Aufgabe ist eine Bildaufgabe, zum Beispiel mit Zahnrädern oder einer Wippe.', 'Falsche Antworten kosten etwas Punkte. Rate nur, wenn du eine Antwort ausschließen kannst. Eine Frage kommt erst wieder, wenn alle anderen einmal dran waren. Rechnen ist ohne Taschenrechner gedacht.'],
    tip: 'Schreibe bei Rechenfragen kurz die Formel hin und achte auf die Einheiten. Oft lässt sich schon durch Abschätzen eine Antwort ausschließen.'
  });
  quiz({
    id: 'englisch', title: 'Englisch', testMinutes: 4, n: 15, limit: 15, bank: BANK_ENGLISCH,
    blurb: `Aviation English und Grundlagen: Begriffe, Abkürzungen, Funkphraseologie, Grammatik und Leseverständnis (${BANK_ENGLISCH.length} Fragen).`,
    rules: ['Du bekommst Fragen auf Englisch mit vier Antworten, genau eine ist richtig.', 'Es sind 15 Fragen mit je 15 Sekunden Zeit. Danach geht es von selbst weiter, ohne Antwort gibt es keine Punkte.', 'Falsche Antworten kosten etwas Punkte.', 'Eine Frage erscheint erst wieder, wenn alle anderen einmal dran waren.'],
    tip: 'Achte bei Grammatikfragen auf Signalwörter wie „since“, „for“, „yesterday“ oder „by the time“. Sie verraten meist die Zeitform.'
  });
})();
