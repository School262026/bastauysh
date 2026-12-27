// Жаратылыстану (nat) және Әдебиеттік оқу (lit): дайын сұрақ банктерінен тақырыптар мен тапсырмалар жасайды.
(function () {
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // more.js: қосымша сұрақтарды банкке бір рет қосады
  if (window.MORE && !window.MORE.done) {
    window.MORE.done = true;
    for (const L of ['kk', 'ru']) for (const s of Object.keys(window.MORE[L] || {})) for (const g of Object.keys(window.MORE[L][s])) for (const e of window.MORE[L][s][g]) {
      const t = window.BANK[L][s] && window.BANK[L][s][g] && window.BANK[L][s][g][e[0] - 1];
      if (t) t.push(...e.slice(1));
    }
  }
  const decks = {};
  let lang = 'kk';
  function make(subject) {
    return p => {
      const [g, i] = String(p).split(':').map(Number), key = lang + subject + p;
      const bank = window.BANK[lang][subject][g][i - 1].slice(1);
      if (!decks[key] || !decks[key].length) decks[key] = shuf(bank);
      const [q, right, ...wrong] = decks[key].pop().split('|');
      const o = shuf([right, ...wrong]);
      return {q, v: '', o: o.map(x => `<b>${x}</b>`), a: o.indexOf(right)};
    };
  }
  function build(l) {
    lang = l;
    for (const s of ['nat', 'lit', 'rus', 'inf', 'mus', 'art', 'pe']) {
      if (!window.BANK[l][s]) { for (const g of [1, 2, 3, 4]) delete window.TOPICS_ALL[s + g]; continue; }
      for (const g of [1, 2, 3, 4]) {
        const list = window.BANK[l][s][g];
        window.TOPICS_ALL[s + g] = list.map((t, i) => ({n: i + 1, q: (window.BANKQ && window.BANKQ[s] && window.BANKQ[s][g] && window.BANKQ[s][g][i]) || Math.min(4, Math.floor(i * 4 / list.length) + 1), t: t[0], s: '', gens: [g + ':' + (i + 1), g + ':' + (i + 1), g + ':' + (((i + 1) % list.length) + 1)]}));
      }
      window.MAKE[s] = make(s);
    }
  }
  window.BANKJS = {build};
  build('kk');
})();
