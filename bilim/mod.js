// «Білім әлемі»: қадамдап есеп, тақпақ, English World, әдемі жазу.
// app.js береді: app, esc, me(), play (сұрақтар тізбегі), done (нәтижені сақтау).
window.MODS = function (ctx) {
  const {app, esc} = ctx, $ = s => app.querySelector(s);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const title = (name, back) => `<div class="title"><a class="back" href="${back || '#map'}">←</a><h2>${name}</h2><span>${ctx.me().grade}-сынып</span></div>`;

  // ---------- дыбыс (Soniox, дайын файлдар) ----------
  let audio = null;
  function say(names) {
    if (audio) audio.pause();
    let i = 0;
    const next = () => { if (i >= names.length) return; audio = new Audio('audio/' + names[i++] + '.mp3'); audio.onended = next; audio.play().catch(() => {}); };
    next();
  }
  app.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say.split(' ')); });
  const ear = (names, label) => `<button type="button" class="ear" data-say="${names}">🔊 ${label || 'Тыңдау'}</button>`;

  // ---------- есепті қадамдап шығару ----------
  // Әр есеп: мәтін және 3 қадам [сұрақ, жауап, көмек]
  const ASK = ['1-қадам: белгілісін тап', '2-қадам: бірінші амал', '3-қадам: екінші амал'];
  function problem(g) {
    if (g === 1) {
      const a = rnd(5, 9), b = rnd(2, 5), c = rnd(2, 4);
      return {u: 'алма', t: `Себетте ${a} алма болды. Анам тағы ${b} алма салды. Содан кейін балалар ${c} алма жеді. Себетте неше алма қалды?`,
        s: [['Басында себетте неше алма болды?', a, 'Басында қанша болғанын есептің бірінші сөйлемінен тап.'], ['Анам салғаннан кейін неше алма болды?', a + b, `${a} + ${b}`], ['Себетте неше алма қалды?', a + b - c, `${a + b} − ${c}`]]};
    }
    if (g === 2) {
      const [a, b, c] = Math.random() < .5 ? [25, 10, 7] : [rnd(4, 9) * 10, rnd(12, 19), rnd(5, 11)];
      return {u: 'кг', t: `Дүкенде ${a} кг алма болды. Түске дейін ${b} кг, ал түстен кейін ${c} кг алма сатылды. Дүкенде неше килограмм алма қалды?`,
        s: [['Басында дүкенде неше кг алма болды?', a, 'Басында қанша болғанын есептің бірінші сөйлемінен тап.'], ['Барлығы неше кг алма сатылды?', b + c, `${b} + ${c}`], ['Дүкенде неше кг алма қалды?', a - b - c, `${a} − ${b + c}`]]};
    }
    if (g === 3) {
      const a = rnd(3, 9), b = rnd(4, 8), c = rnd(5, a * b - 3);
      return {u: 'дәптер', t: `Мектепке ${a} қорап дәптер әкелді, әр қорапта ${b} дәптерден. Оқушыларға ${c} дәптер таратылды. Неше дәптер қалды?`,
        s: [['Бір қорапта неше дәптер бар?', b, '«Әр қорапта» деген жерін оқы.'], ['Барлығы неше дәптер әкелінді?', a * b, `${a} × ${b}`], ['Неше дәптер қалды?', a * b - c, `${a * b} − ${c}`]]};
    }
    const v = rnd(5, 9) * 10, h = rnd(2, 5), rest = rnd(2, 9) * 10;
    return {u: 'км', t: `Ауылдан қалаға дейін ${v * h + rest} км. Көлік сағатына ${v} км жылдамдықпен ${h} сағат жүрді. Қалаға дейін неше километр қалды?`,
      s: [['Ауылдан қалаға дейін неше км?', v * h + rest, 'Қашықтықты есептің бірінші сөйлемінен тап.'], [`Көлік ${h} сағатта неше км жүрді?`, v * h, `${v} × ${h}`], ['Қалаға дейін неше км қалды?', rest, `${v * h + rest} − ${v * h}`]]};
  }
  function steps() {
    const p = window.RU.on ? window.RU.data.problem(ctx.me().grade, rnd) : problem(ctx.me().grade); let i = 0, good = 0, first = true;
    function step() {
      const [q, a, hint] = p.s[i];
      app.innerHTML = title('🧮 Есепті қадамдап шығар', '#math') + `<div class="play"><div class="card"><div class="problem">${p.t}</div>
        <ol class="done-steps">${p.s.slice(0, i).map(s => `<li>✓ ${s[0]} <b>${s[1]} ${p.u}</b></li>`).join('')}</ol>
        <small class="stepno">${ASK[i]}</small><h3>${q}</h3>
        <form id="sf" autocomplete="off"><input class="num" name="n" inputmode="numeric" maxlength="5" aria-label="Жауап"><span>${p.u}</span><button class="big">Тексеру</button></form>
        <p class="say" role="status"></p></div></div>`;
      const f = $('#sf'); f.n.focus();
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.n.value.trim(); if (!v) return;
        if (+v === a) { if (first) good++; first = true; if (++i < p.s.length) step(); else ctx.done({id: 'steps', topic: 1, mode: 'steps', ok: good, total: 3, again: steps, back: () => { location.hash = '#math'; }, note: `Жауабы: <b>${a} ${p.u}</b>. 3 қадамның <b>${good}</b> бірден дұрыс.`}); }
        else if (i < p.s.length - 1 && +v === p.s[p.s.length - 1][1]) { first = false; $('.say').textContent = '💡 ' + v + ' — бұл есептің соңғы жауабы, оны ең соңында жазасың. Қазір тек бұл қадамды орында: ' + hint; f.n.select(); }
        else { first = false; $('.say').textContent = '💪 Қайта есептеп көр! Көмек: ' + hint; f.n.select(); }
      };
    }
    step();
  }

  // ---------- жолдарды дұрыс ретімен жинау (тақпақ, түсініп оқу) ----------
  // done(бірден дұрыс басылған жолдар саны)
  function order(box, lines, done) {
    let at = 0, good = 0, miss = false;
    let mix = shuffle(lines.map((_, i) => i));
    if (mix.every((v, i) => v === i)) mix = mix.reverse();
    box.innerHTML = `<div class="picked"></div><div class="verse pool">${mix.map(i => `<button type="button" data-i="${i}">${lines[i]}</button>`).join('')}</div><p class="say" role="status">Бірінші жолды бас</p>`;
    box.querySelectorAll('.pool button').forEach(btn => btn.onclick = () => {
      if (+btn.dataset.i !== at) { miss = true; box.querySelector('.say').textContent = '💪 Бұл емес. Келесі жолды ойлап тап.'; return; }
      if (!miss) good++;
      miss = false; at++; btn.remove();
      box.querySelector('.picked').insertAdjacentHTML('beforeend', `<p>${lines[+btn.dataset.i]}</p>`);
      box.querySelector('.say').textContent = at < lines.length ? '🌟 Дұрыс! Келесісі?' : '🎉 Керемет!';
      if (at === lines.length) done(good);
    });
  }

  // ---------- тақпақ ----------
  const POEMS = [
    {t: 'Отан', audio: 'poem-', lines: [
      ['Мен оның түнін сүйем, күнін сүйем,', 'түнін', ['айын', 'көлін', 'тауын']],
      ['Ағынды өзен, асқар тау, гүлін сүйем.', 'өзен', ['бұлақ', 'теңіз', 'дала']],
      ['Мен оның қасиетті тілін сүйем,', 'тілін', ['жырын', 'әнін', 'сөзін']],
      ['Мен оның құдіретті үнін сүйем.', 'үнін', ['көзін', 'сәнін', 'бағын']]]},
    {t: 'Отан — менің ата-анам', audio: 'poem2-', lines: [
      ['Отан — менің ата-анам,', 'ата-анам', ['досым', 'ұстазым', 'сыныбым']],
      ['Отан — досым, бауырым.', 'бауырым', ['көршім', 'қалам', 'үйім']],
      ['Отан — туған айналам,', 'айналам', ['ауылым', 'мектебім', 'бақшам']],
      ['Отан — өскен ауылым.', 'ауылым', ['қалам', 'ауламыз', 'тауым']]]}
  ];
  const pic = (k, c) => `<img class="${c}" src="img/t/${k}.jpg" alt="" loading="lazy" onerror="this.remove()">`;
  const poems = () => window.RU.on ? window.RU.data.poems : POEMS;
  function poem() {
    app.innerHTML = title('🎤 Тақпақ жаттаймын') + `<div class="list">${poems().map((p, i) => `<button data-n="${i}">${pic('poem-' + (window.RU.on ? 'ru-' : '') + (i + 1), 'lthumb')}<b>«${p.t}»</b><span>4 жол</span></button>`).join('')}</div>`;
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => learn(+b.dataset.n));
  }
  function learn(n) {
    const p = poems()[n], file = i => p.audio + (i + 1);
    app.innerHTML = title('🎤 Тақпақ жаттаймын') + `<div class="play"><div class="card end"><h3>«${p.t}»</h3>${pic('poem-' + (window.RU.on ? 'ru-' : '') + (n + 1), 'bigimg')}
      <p>1-кезең: тыңда және әр жолды қайтала.</p>${ear(p.lines.map((_, i) => file(i)).join(' '), 'Түгел тыңдау')}
      <div class="verse">${p.lines.map((l, i) => `<button type="button" data-say="${file(i)}">🔊 ${l[0]}</button>`).join('')}</div>
      <button class="big gold" id="go">2-кезең: жолдарды реттеу →</button></div></div>`;
    $('#go').onclick = () => {
      app.innerHTML = title('🎤 Жолдарды реттеу') + `<div class="play"><div class="card end"><h3>«${p.t}»</h3><div id="order"></div><button class="big gold" id="next" hidden>3-кезең: жасырын сөздер →</button></div></div>`;
      order($('#order'), p.lines.map(l => l[0]), () => { $('#next').hidden = false; });
      $('#next').onclick = () => {
        const list = p.lines.map((l, i) => {
          const o = shuffle([l[1], ...l[2]]);
          return {q: 'Түсіп қалған сөзді тап', v: `<div class="verse one">${l[0].replace(l[1], '______')}</div>${ear(file(i))}`, o, a: o.indexOf(l[1])};
        });
        ctx.play({id: 'poem', topic: n + 1, mode: 'poem', list, again: () => learn(n), back: poem});
      };
    };
  }

  // ---------- English World ----------
  const SETS = [
    {name: 'Animals — Жануарлар', words: [['cat', '[kæt]', 'Мысық', '🐱', 'The cat is white.'], ['dog', '[dɒɡ]', 'Ит', '🐶', 'I have a big dog.'], ['rabbit', '[ˈræbɪt]', 'Қоян', '🐰', 'The rabbit likes carrots.'], ['cow', '[kaʊ]', 'Сиыр', '🐮', 'The cow gives milk.'], ['horse', '[hɔːs]', 'Жылқы', '🐴', 'The horse can run.'], ['bird', '[bɜːd]', 'Құс', '🐦', 'The bird can fly.'], ['fish', '[fɪʃ]', 'Балық', '🐟', 'The fish can swim.']]},
    {name: 'Colors — Түстер', words: [['red', '[red]', 'Қызыл', '🔴', 'This apple is red.'], ['blue', '[bluː]', 'Көк', '🔵', 'The sky is blue.'], ['green', '[ɡriːn]', 'Жасыл', '🟢', 'The grass is green.'], ['yellow', '[ˈjeləʊ]', 'Сары', '🟡', 'The sun is yellow.'], ['black', '[blæk]', 'Қара', '⚫', 'My bag is black.'], ['white', '[waɪt]', 'Ақ', '⚪', 'The snow is white.']]},
    {name: "Numbers — Сандар", words: [["one", "[wʌn]", "Бір", "1️⃣", "I have one nose."], ["two", "[tuː]", "Екі", "2️⃣", "I have two eyes."], ["three", "[θriː]", "Үш", "3️⃣", "I see three birds."], ["four", "[fɔː]", "Төрт", "4️⃣", "A cat has four legs."], ["five", "[faɪv]", "Бес", "5️⃣", "I have five fingers."], ["six", "[sɪks]", "Алты", "6️⃣", "I am six."], ["seven", "[ˈsevn]", "Жеті", "7️⃣", "A week has seven days."], ["ten", "[ten]", "Он", "🔟", "I can count to ten."]]},
    {name: "Family — Отбасы", words: [["mother", "[ˈmʌðə]", "Ана", "👩", "This is my mother."], ["father", "[ˈfɑːðə]", "Әке", "👨", "My father is tall."], ["sister", "[ˈsɪstə]", "Әпке, сіңлі", "👧", "I have a sister."], ["brother", "[ˈbrʌðə]", "Аға, іні", "👦", "My brother can swim."], ["grandma", "[ˈɡrænmɑː]", "Әже", "👵", "My grandma is kind."], ["grandpa", "[ˈɡrænpɑː]", "Ата", "👴", "My grandpa reads books."], ["baby", "[ˈbeɪbi]", "Бөбек", "👶", "The baby is sleeping."]]},
    {name: "School — Мектеп", words: [["book", "[bʊk]", "Кітап", "📘", "This is my book."], ["pen", "[pen]", "Қалам", "🖊️", "I have a blue pen."], ["pencil", "[ˈpensl]", "Қарындаш", "✏️", "My pencil is long."], ["bag", "[bæɡ]", "Сөмке", "🎒", "The bag is big."], ["ruler", "[ˈruːlə]", "Сызғыш", "📏", "Give me a ruler, please."], ["school", "[skuːl]", "Мектеп", "🏫", "I go to school."], ["teacher", "[ˈtiːtʃə]", "Мұғалім", "🧑‍🏫", "Our teacher is nice."]]},
    {name: "Food — Тағам", words: [["apple", "[ˈæpl]", "Алма", "🍎", "I like apples."], ["banana", "[bəˈnɑːnə]", "Банан", "🍌", "The banana is yellow."], ["bread", "[bred]", "Нан", "🍞", "I eat bread."], ["milk", "[mɪlk]", "Сүт", "🥛", "I drink milk."], ["egg", "[eɡ]", "Жұмыртқа", "🥚", "I have an egg."], ["carrot", "[ˈkærət]", "Сәбіз", "🥕", "Rabbits like carrots."], ["water", "[ˈwɔːtə]", "Су", "💧", "I drink water."]]},
    {name: "Body — Дене", words: [["head", "[hed]", "Бас", "🙂", "Touch your head."], ["eye", "[aɪ]", "Көз", "👁️", "I close one eye."], ["ear", "[ɪə]", "Құлақ", "👂", "This is my ear."], ["nose", "[nəʊz]", "Мұрын", "👃", "My nose is small."], ["mouth", "[maʊθ]", "Ауыз", "👄", "Open your mouth."], ["hand", "[hænd]", "Қол", "✋", "Raise your hand."], ["foot", "[fʊt]", "Аяқ", "🦶", "This is my foot."]]},
    {name: "Clothes — Киім", words: [["hat", "[hæt]", "Қалпақ", "🎩", "I have a new hat."], ["shirt", "[ʃɜːt]", "Жейде", "👕", "My shirt is white."], ["dress", "[dres]", "Көйлек", "👗", "She has a red dress."], ["shoes", "[ʃuːz]", "Аяқ киім", "👟", "My shoes are black."], ["socks", "[sɒks]", "Шұлық", "🧦", "I wear warm socks."], ["coat", "[kəʊt]", "Пальто", "🧥", "Put on your coat."]]}
  ];
  let set = 0;
  const Word = w => w.charAt(0).toUpperCase() + w.slice(1);
  function english() {
    const R = window.RU, s = !R.on ? SETS[set] : {words: SETS[set].words.map(w => [w[0], w[1], R.data.en[w[0]] || w[2], w[3], w[4]])};
    const label = x => R.on ? x.name.split(' ')[0] + ' — ' + R.data.enSets[x.name.split(' ')[0]] : x.name;
    app.innerHTML = title('🌍 English World') + `<div class="tabs sets">${SETS.map((x, i) => `<button data-set="${i}" class="${i === set ? 'on' : ''}">${label(x)}</button>`).join('')}</div>
      <p class="hint">Картадағы 🔊 батырмасын басып тыңда, қайтала. Содан кейін өзіңді тексер.</p>
      <div class="words">${s.words.map(([w, tr, kk, pic, ex]) => `<div class="word"><div class="pic">${pic}</div><h3>${Word(w)}</h3><small>${tr}</small><b>${kk}</b>${ear('en-' + w, 'Сөз')}<p>${ex}</p>${ear(`en-${w}-s`, 'Сөйлем')}</div>`).join('')}</div>
      <button class="big gold" id="go">🎯 Өзіңді тексер (5 сұрақ)</button>`;
    app.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { set = +b.dataset.set; english(); });
    $('#go').onclick = () => {
      const list = shuffle(s.words).slice(0, 5).map((w, i) => {
        const opts = shuffle([w, ...shuffle(s.words.filter(x => x !== w)).slice(0, 3)]), a = opts.indexOf(w);
        return i % 2 ? {q: 'Тыңда да, суретін тап', v: ear('en-' + w[0]), o: opts.map(x => `<span class="pic">${x[3]}</span> ${x[2]}`), a}
          : {q: 'Бұл ағылшынша қалай?', v: `<div class="pic big-pic">${w[3]}</div><b>${w[2]}</b>`, o: opts.map(x => Word(x[0])), a};
      });
      ctx.play({id: 'eng', topic: set + 1, mode: 'eng', list, again: english, back: english});
    };
  }

  // ---------- әдемі жазу ----------
  const KZ_TEMPLATES = ['А а', 'Ә ә', 'Ғ ғ', 'Қ қ', 'Ң ң', 'Ө ө', 'Ұ ұ', 'Ү ү', 'Отан', 'Ана', 'Мектеп'];
  const INKS = ['#0284c7', '#16a34a', '#e11d48', '#1e293b'];
  let tpl = 0, ink = INKS[0];
  function writing() {
    const TEMPLATES = window.RU.on ? window.RU.data.write : KZ_TEMPLATES;
    app.innerHTML = title('✏️ Әдемі жазу') + `<div class="tabs">${TEMPLATES.map((t, i) => `<button data-t="${i}" class="${i === tpl ? 'on' : ''}">${t}</button>`).join('')}</div>
      <p class="hint">Бозғылт әріптің үстінен саусағыңмен немесе тышқанмен жазып шық.</p>
      <div class="board"><canvas aria-label="Жазу тақтасы"></canvas></div>
      <div class="inks">${INKS.map(c => `<button data-ink="${c}" class="${c === ink ? 'on' : ''}" style="background:${c}" aria-label="Қалам түсі"></button>`).join('')}</div>
      <p class="say" role="status"></p>
      <div class="row-btns"><button class="big" id="clear">🧹 Тазалау</button><button class="big" id="save">💾 Сақтау</button><button class="big gold" id="ready">Дайын ✓</button></div>`;
    const c = $('canvas'), g = c.getContext('2d'), k = window.devicePixelRatio || 1;
    let w = 0, h = 0, last = null, length = 0;
    function paper() {
      w = c.clientWidth; h = c.clientHeight; c.width = w * k; c.height = h * k; g.setTransform(k, 0, 0, k, 0, 0); length = 0;
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#bae6fd'; g.lineWidth = 2;
      [.25, .5, .75].forEach((y, i) => { g.setLineDash(i === 1 ? [8, 8] : []); g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); });
      g.setLineDash([]); g.fillStyle = 'rgba(100,116,139,.25)'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let size = h * .55;
      g.font = `700 ${size}px system-ui, sans-serif`;
      size = Math.min(size, size * w * .85 / g.measureText(TEMPLATES[tpl]).width);
      g.font = `700 ${size}px system-ui, sans-serif`;
      g.fillText(TEMPLATES[tpl], w / 2, h / 2);
    }
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); last = at(e); };
    c.onpointermove = e => {
      if (!last) return;
      const p = at(e); g.strokeStyle = ink; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke();
      length += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p;
    };
    c.onpointerup = c.onpointercancel = () => { last = null; };
    paper();
    app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tpl = +b.dataset.t; writing(); });
    app.querySelectorAll('[data-ink]').forEach(b => b.onclick = () => { ink = b.dataset.ink; app.querySelectorAll('[data-ink]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#clear').onclick = () => { paper(); $('.say').textContent = ''; };
    $('#save').onclick = () => { const l = document.createElement('a'); l.download = `jazu-${tpl + 1}.png`; l.href = c.toDataURL('image/png'); l.click(); };
    $('#ready').onclick = async () => {
      if (length < h) { $('.say').textContent = '✏️ Алдымен әріпті толық жазып шық.'; return; }
      let sent = '';
      if (confirm('Жазғаныңды сынып жетекшіңе жібересің бе? Оны тек сынып жетекшісі көреді, 30 күннен кейін өшеді.')) {
        try {
          const t = document.createElement('canvas'); t.width = 480; t.height = Math.round(480 * h / w);
          t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
          await ctx.api('sendwork', {img: t.toDataURL('image/jpeg', .6), label: TEMPLATES[tpl]});
          sent = ' Жұмыс мұғалімге жіберілді.';
        } catch (e) { alert(e.message); }
      }
      ctx.done({id: 'write', topic: tpl + 1, mode: 'write', ok: 1, total: 1, again: () => { tpl = (tpl + 1) % TEMPLATES.length; writing(); }, back: writing, note: `«${esc(TEMPLATES[tpl])}» жазылды.${sent || ' Ата-анаңа не мұғаліміңе көрсет!'}`});
    };
  }

  // ---------- күнделікті сынаққа қосылатын дайын сұрақтар ----------
  const ready = (q, o, right) => ({q, v: '', o, a: o.indexOf(right)});
  const EXTRA = {
    1: [ready('Айдос 4 алма жеді, ал Марат одан 2 алма артық жеді. Марат неше алма жеді?', ['2', '5', '6', '7'], '6'), ready('Қай сан 8-ден 3-ке кем?', ['4', '5', '6', '11'], '5')],
    2: [ready('Қай сөз «Кім?» деген сұраққа жауап береді?', ['Кітап', 'Қоян', 'Дәрігер', 'Ағаш'], 'Дәрігер'), ready('Анам дүкеннен жаңа ... сатып алды. «Не?» сұрағына жауап беретін сөзді қой.', ['көйлек', 'ұстаз', 'оқушы', 'ата'], 'көйлек')]
  };
  return {order, steps, poem, english, writing, title, ear, shuffle, extra: g => shuffle(window.RU.on ? (window.RU.data.extra[g] || []).map(x => ready(...x)) : EXTRA[g] || []).slice(0, 1)};
};
