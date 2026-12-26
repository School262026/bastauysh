// «Білім әлемі»: мәнерлеп оқу, қазақша сөйлеймін, зерек бала, сиқырлы дүкен.
window.MODS2 = function (ctx) {
  const {app, esc, title, ear, shuffle, order} = ctx, $ = s => app.querySelector(s);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const qa = (q, right, wrong, v, hint) => { const o = shuffle([right, ...wrong]); return {q, v: v || '', o, a: o.indexOf(right), hint}; };

  // ---------- мәнерлеп оқу ----------
  const TEXTS = [
    {t: 'Менің досым', body: 'Менің досымның аты Әлия. Біз бір сыныпта оқимыз. Әлия өте мейірімді қыз. Ол кітап оқығанды жақсы көреді. Сабақтан кейін екеуміз аулада ойнаймыз. Кешке үй тапсырмасын орындаймыз.',
      q: [['Досының аты кім?', 'Әлия', ['Айнұр', 'Мадина', 'Аружан']], ['Әлия нені жақсы көреді?', 'Кітап оқуды', ['Ән салуды', 'Сурет салуды', 'Жүгіруді']], ['Сабақтан кейін олар қайда ойнайды?', 'Аулада', ['Саябақта', 'Мектепте', 'Дүкенде']]]},
    {t: 'Ақылды қарлығаш', body: 'Көктем келді. Қарлығаштар жылы жақтан ұшып келді. Олар мектеп ауласындағы ескі ағаштың бұтағына ұя сала бастады. Балалар оларды қызықтап қарап тұрды. Айнұр мен Марат ұяға тиіспеу керек екенін айтты. Қарлығаш — адамның досы. Ол егін мен бау-бақшаны зиянды жәндіктерден қорғайды.',
      q: [['Қарлығаштар қай мезгілде ұшып келді?', 'Көктемде', ['Қыста', 'Күзде', 'Жазда']], ['Олар ұяны қайда сала бастады?', 'Ағаштың бұтағына', ['Үйдің төбесіне', 'Терезе алдына', 'Жердің үстіне']], ['Қарлығаш адамға қандай пайда әкеледі?', 'Зиянды жәндіктерден қорғайды', ['Ән салады', 'Жеміс әкеледі', 'Үй күзетеді']]]},
    {t: 'Су — тіршілік көзі', body: 'Су — тіршіліктің көзі. Адам, жануар және өсімдік сусыз өмір сүре алмайды. Біз суды ішеміз, онымен жуынамыз, тамақ пісіреміз. Жер бетінде су көп болғанымен, ішуге жарамды тұщы су аз. Сондықтан әр тамшы суды үнемдеу керек. Тіс жуғанда шүмекті жауып қой. Өзен мен көлге қоқыс тастама.',
      q: [['Жер бетінде қандай су аз?', 'Тұщы су', ['Тұзды су', 'Жылы су', 'Теңіз суы']], ['Тіс жуғанда не істеу керек?', 'Шүмекті жауып қою', ['Суды ағызып қою', 'Ыстық су ашу', 'Шелек толтыру']], ['Мәтіннің негізгі ойы қандай?', 'Суды үнемдеп, таза сақтау керек', ['Суда ойнау қызық', 'Су өте көп', 'Өзенде балық бар']]]}
  ];
  const pic = (k, c) => `<img class="${c}" src="img/t/${k}.jpg" alt="" loading="lazy" onerror="this.remove()">`;
  const texts = () => window.RU.on ? window.RU.data.texts : TEXTS;
  const stories = () => window.RU.on ? window.RU.data.stories : STORIES;
  function read() {
    app.innerHTML = title('📖 Мәнерлеп оқы') + `<p class="hint">Мәтінді таңда. «Бастау» басылғанда уақыт жүреді, дауыстап әрі мәнерлеп оқы.</p>
      <div class="list">${texts().map((x, i) => `<button data-n="${i}">${pic('read-' + (i + 1), 'lthumb')}<b>${x.t}</b><span>${x.body.match(/[^\s—]+/g).length} сөз</span></button>`).join('')}</div>`;
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => reading(+b.dataset.n));
  }
  function reading(n) {
    const x = texts()[n], words = x.body.match(/[^\s—]+/g).length;
    app.innerHTML = title('📖 Мәнерлеп оқы') + `<div class="play"><div class="card end"><h3>«${x.t}»</h3>${pic('read-' + (n + 1), 'bigimg')}<div class="clock">00:00</div>
      <div class="text" hidden>${x.body}</div><button class="big" id="go">▶ Оқуды бастау</button></div></div>`;
    let from = 0, timer = 0;
    $('#go').onclick = () => {
      const clock = $('.clock');
      if (!from) {
        from = Date.now(); $('.text').hidden = false; $('#go').textContent = '⏹ Оқып болдым!';
        timer = setInterval(() => { if (!clock.isConnected) return clearInterval(timer); const s = Math.floor((Date.now() - from) / 1000); clock.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500);
        return;
      }
      clearInterval(timer);
      const sec = Math.max(1, Math.round((Date.now() - from) / 1000)), wpm = Math.round(words * 60 / sec);
      const speed = wpm > 220 ? 'Өте жылдам! Әр сөзді анық оқып шыққаныңды тексер.' : `Жылдамдығың: <b>${wpm}</b> сөз/мин.`;
      app.innerHTML = title('📖 Мәнерлеп оқы') + `<div class="play"><div class="card end"><div class="hero">⏱️</div><h3>${speed}</h3><p>${words} сөз, ${sec} секунд</p><button class="big gold" id="ask">Түсінгенімді тексеру →</button></div></div>`;
      $('#ask').onclick = () => ctx.play({id: 'read', topic: n + 1, mode: 'read', list: x.q.map(q => qa(q[0], q[1], q[2], '', 'Мәтінді еске түсір.')), again: () => reading(n), back: read});
    };
  }

  // ---------- түсініп оқу: мәтінді оқы, жауып, оқиғаны ретімен жина ----------
  const STORIES = [
    {t: 'Көшет', s: ['Дана атасымен бақшаға барды.', 'Олар жерден шұңқыр қазды.', 'Шұңқырға алма көшетін отырғызды.', 'Соңында көшетке су құйды.']},
    {t: 'Мысықтың баласы', s: ['Арман аулада мысықтың баласын көрді.', 'Мысық баласы тоңып, мияулап тұрды.', 'Арман оны үйге алып келді.', 'Анасы екеуі оған жылы сүт берді.']},
    {t: 'Кітапханада', s: ['Сабақтан кейін Мадина кітапханаға кірді.', 'Ол сөреден ертегі кітабын таңдады.', 'Кітапханашы кітапты оның атына жазып берді.', 'Мадина кітапты үйде сіңлісіне оқып берді.']}
  ];
  function comp() {
    app.innerHTML = title('📚 Түсініп оқу') + `<p class="hint">Мәтінді зейін қойып оқы. Кейін оқиғаны ретімен жинайсың.</p><div class="list">${stories().map((x, i) => `<button data-n="${i}">${pic('comp-' + (i + 1), 'lthumb')}<b>${x.t}</b><span>4 сөйлем</span></button>`).join('')}</div>`;
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => story(+b.dataset.n));
  }
  function story(n) {
    const x = stories()[n];
    app.innerHTML = title('📚 Түсініп оқу') + `<div class="play"><div class="card end"><h3>«${x.t}»</h3>${pic('comp-' + (n + 1), 'bigimg')}<div class="text">${x.s.join(' ')}</div><button class="big gold" id="go">Оқып болдым →</button></div></div>`;
    $('#go').onclick = () => {
      app.innerHTML = title('📚 Ретімен жина') + `<div class="play"><div class="card end"><h3>Алдымен не болды?</h3><div id="order"></div></div></div>`;
      const box = $('#order');
      order(box, x.s, good => setTimeout(() => { if (box.isConnected) ctx.done({id: 'comp', topic: n + 1, mode: 'comp', ok: good, total: 4, again: () => story(n), back: comp, note: `Оқиғаны дұрыс жинадың! 4 сөйлемнің <b>${good}</b> бірден таптың.`}); }, 800));
    };
  }

  // ---------- қазақша сөйлеймін ----------
  const TASKS = [
    ['Мақалды жалғастыр: «Отан — оттан да ...»', 'ыстық', ['жылы', 'жақсы', 'биік'], 'Оттың ең күшті қасиеті қандай?'],
    ['Жұмбақ: «Қабат-қабат қаттама, ақылың болса аттама». Ол не?', 'Кітап', ['Қырыққабат', 'Көрпе', 'Сөмке'], 'Одан білім аламыз!'],
    ['«Қарлығаш» сөзінде неше буын бар?', '3 буын', ['2 буын', '4 буын', '1 буын'], 'Дауысты дыбыстарды сана.'],
    ['Жалғастыр: «Еңбек етсең ерінбей, тояды қарның ...»', 'тіленбей', ['ойнамай', 'жүгірмей', 'күлмей'], 'Ешкімнен сұрамай тойсаң, қалай айтасың?'],
    ['Мақалды жалғастыр: «Білекті бірді жығады, білімді ... жығады».', 'мыңды', ['екіні', 'онды', 'бесті'], 'Білім өте күшті!'],
    ['«Мектеп» сөзінде неше буын бар?', '2 буын', ['1 буын', '3 буын', '4 буын'], 'Дауысты дыбыстарды сана.'],
    ['Жұмбақ: «Қолы жоқ, қыламы жоқ, терезеге сурет салады». Ол не?', 'Аяз', ['Жел', 'Күн', 'Жаңбыр'], 'Қыста болады.'],
    ['Мақалды жалғастыр: «Оқу — білім ...»', 'бұлағы', ['тауы', 'үйі', 'досы'], 'Су қайдан ағады?']
  ];
  let tab = 'words', set = 0;
  function speak() {
    const sets = window.KZ_SETS, x = sets[set];
    app.innerHTML = title('💬 Қазақша сөйлеймін') + `<div class="tabs"><button data-tab="words" class="${tab === 'words' ? 'on' : ''}">📚 Сөздерді үйрену</button><button data-tab="games" class="${tab === 'games' ? 'on' : ''}">🎯 Мақал мен жұмбақ</button></div>`
      + (tab === 'words'
        ? `<div class="tabs sets">${sets.map((y, i) => `<button data-set="${i}" class="${i === set ? 'on' : ''}">${window.RU.on ? y.ru : y.name}</button>`).join('')}</div>
          <div class="words">${x.words.map((w, i) => `<div class="word"><div class="pic">${w[2]}</div><h3 data-kk>${w[0]}</h3><small>Буын: <span data-kk>${w[1]}</span></small>${window.RU.on ? `<b data-kk>${w[3]}</b>` : ''}${ear(`kz-${set + 1}-${i + 1}`, 'Сөз')}<p data-kk>${w[4]}</p>${ear(`kz-${set + 1}-${i + 1}-s`, 'Сөйлем')}</div>`).join('')}</div>
          <button class="big gold" id="check">🎯 Өзіңді тексер (5 сұрақ)</button>`
        : `<div class="play"><div class="card end"><div class="hero">🎯</div><p>Мақал, жұмбақ, буын — 5 тапсырма</p><button class="big gold" id="go">Бастау →</button></div></div>`);
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; speak(); });
    app.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { set = +b.dataset.set; speak(); });
    if ($('#go')) $('#go').onclick = game;
    if ($('#check')) $('#check').onclick = quiz;
  }
  // орыс сыныбында мақалдың орнына сөз аудармасы
  function game() {
    const all = window.KZ_SETS.flatMap(x => x.words);
    const list = window.RU.on
      ? shuffle(all).slice(0, 5).map(w => qa('Как это слово по-казахски?', kz(w[0]), shuffle(all.filter(y => y !== w)).slice(0, 3).map(y => kz(y[0])), `<div class="verse one">${w[3]}</div>`))
      : shuffle(TASKS).slice(0, 5).map(t => qa(t[0], t[1], t[2], '', t[3]));
    ctx.play({id: 'speak', topic: 1, mode: 'speak', list, again: game, back: speak});
  }
  const kz = t => `<span data-kk>${t}</span>`;
  // сурет → сөз, дыбыс → сурет, буын саны
  function quiz() {
    const words = window.KZ_SETS[set].words, n = set + 1;
    const list = shuffle(words).slice(0, 5).map((w, i) => {
      const others = shuffle(words.filter(y => y !== w)).slice(0, 3);
      if (i === 4) { const c = w[1].split('-').length; return qa('Бұл сөзде неше буын бар?', c + ' буын', [1, 2, 3, 4].filter(k => k !== c).map(k => k + ' буын'), `<div class="verse one">${kz(w[0])}</div>`, 'Дауысты дыбыстарды сана.'); }
      return i % 2 ? qa('Тыңда да, суретін тап', `<span class="pic">${w[2]}</span>`, others.map(y => `<span class="pic">${y[2]}</span>`), ear(`kz-${n}-${words.indexOf(w) + 1}`))
        : qa('Бұл не?', kz(w[0]), others.map(y => kz(y[0])), `<div class="pic big-pic">${w[2]}</div>`);
    });
    ctx.play({id: 'speak', topic: n + 1, mode: 'speak', list, again: quiz, back: speak});
  }

  // ---------- зерек бала ----------
  function mem() {
    app.innerHTML = title('🧩 Зерек бала') + `<div class="play"><div class="card end"><button class="big" id="pairs">🃏 Жұптарды тап <small>есте сақтау</small></button><button class="big gold" id="logic">🧠 Ойлан тап <small>артық зат және сандар қатары, 6 сұрақ</small></button></div></div>`;
    $('#pairs').onclick = pairs; $('#logic').onclick = logic;
  }
  function pairs() {
    const pics = shuffle(['🍎', '🚀', '🐼', '⭐', '📚', '🎨', '⚽', '🐬', '🌷', '🎈']).slice(0, 6), cards = shuffle([...pics, ...pics]);
    let open = [], found = 0, moves = 0;
    app.innerHTML = title('🃏 Жұптарды тап') + `<p class="hint">Бірдей екі суретті тап. <b id="score">0 / 6</b></p><div class="memory">${cards.map((_, i) => `<button data-i="${i}" aria-label="Карточка ${i + 1}">?</button>`).join('')}</div>`;
    app.querySelectorAll('.memory button').forEach(b => b.onclick = () => {
      if (open.length === 2 || b.classList.contains('open')) return;
      b.classList.add('open'); b.textContent = cards[+b.dataset.i]; open.push(b);
      if (open.length < 2) return;
      moves++;
      const [x, y] = open;
      if (x.textContent === y.textContent) {
        open = []; x.classList.add('got'); y.classList.add('got'); ctx.sound('ok'); $('#score').textContent = ++found + ' / 6';
        if (found === 6) setTimeout(() => { if (x.isConnected) ctx.done({id: 'mem', topic: 1, mode: 'mem', ok: moves <= 10 ? 6 : 5, total: 6, again: pairs, back: mem, note: `Барлық жұпты <b>${moves}</b> жүрісте таптың!`}); }, 700);
      } else setTimeout(() => { x.classList.remove('open'); y.classList.remove('open'); x.textContent = y.textContent = '?'; open = []; }, 800);
    });
  }
  const ODD = [[['🍎', '🍌', '🍐'], '🚗'], [['🐶', '🐱', '🐮'], '🌳'], [['✏️', '📏', '📘'], '🍩'], [['🚌', '🚲', '✈️'], '🛏️'], [['🌹', '🌷', '🌻'], '🐟'], [['👕', '👖', '🧦'], '🥄'], [['⚽', '🏀', '🎾'], '🎻']];
  function logic() {
    const list = shuffle(ODD).slice(0, 3).map(([same, other]) => qa('Қайсысы артық?', other, same, '', 'Үшеуі бір топқа жатады.'));
    for (let i = 0; i < 3; i++) {
      const d = rnd(2, 5), s = rnd(1, 10), r = s + d * 4;
      list.push(qa('Сандар қатарын жалғастыр', String(r), [String(r + 1), String(r - 1), String(r + d)], `<div class="verse one">${[0, 1, 2, 3].map(k => s + d * k).join(', ')}, …</div>`, 'Әр сан қаншаға өсіп жатыр?'));
    }
    ctx.play({id: 'mem', topic: 2, mode: 'mem', list: shuffle(list), again: logic, back: mem});
  }

  // ---------- сиқырлы дүкен ----------
  const GOODS = [['a12', 'Зымыран', '🚀', 40], ['a13', 'Динозавр', '🦖', 50], ['a14', 'Сегізаяқ', '🐙', 60], ['a15', 'Пері қыз', '🧚', 80], ['bow', 'Бантик', '🎀', 30], ['hat', 'Қалпақ', '🎩', 50], ['glasses', 'Көзілдірік', '🕶️', 60], ['crown', 'Тәж', '👑', 100]];
  function shop() {
    const me = ctx.me();
    app.innerHTML = title('🛍️ Сиқырлы дүкен') + `<p class="hint">Жұмсауға болатын жұлдыз: <b>⭐ ${me.balance}</b>. Сатып алу деңгейіңді төмендетпейді.</p>
      <div class="words">${GOODS.map(([id, name, pic, price]) => {
        const has = me.items.includes(id), av = id[0] === 'a' && id.length === 3, on = av ? me.avatar === +id.slice(1) : me.wear === id;
        return `<div class="word"><div class="pic">${pic}</div><h3>${name}</h3><button class="ear" data-id="${id}" ${!has && me.balance < price ? 'disabled' : ''}>${has ? (on ? (av ? '✓ Таңдалды' : 'Шешу') : 'Кию') : '⭐ ' + price}</button></div>`;
      }).join('')}</div>`;
    app.querySelectorAll('[data-id]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id, me = ctx.me(), av = id[0] === 'a' && id.length === 3;
      if (!me.items.includes(id) && !confirm(`Сатып аласың ба? Бағасы ⭐ ${GOODS.find(g => g[0] === id)[3]}`)) return;
      b.disabled = true;
      try {
        if (!me.items.includes(id)) { await ctx.save('buy', {item: id}); ctx.sound('win'); }
        else if (av) await ctx.save('avatar', {avatar: +id.slice(1)});
        else await ctx.save('wear', {item: me.wear === id ? '' : id});
        shop();
      } catch (e) { alert(e.message); b.disabled = false; }
    });
  }

  return {read, comp, speak, mem, shop};
};
