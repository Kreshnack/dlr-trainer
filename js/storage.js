/* Speichert Ergebnisse im Browser (localStorage). Kein Konto, keine Server. */
const Store = (() => {
  const KEY = 'dlr-trainer-v1';

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      return data && typeof data === 'object' ? data : { results: {} };
    } catch (e) {
      return { results: {} };
    }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* z. B. privater Modus */ }
  }

  return {
    results(exerciseId) {
      return load().results[exerciseId] || [];
    },
    addResult(exerciseId, result) {
      const data = load();
      const list = data.results[exerciseId] || [];
      list.push(result);
      data.results[exerciseId] = list.slice(-200);
      save(data);
    },
    clear() { save({ results: {} }); }
  };
})();
