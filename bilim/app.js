// «Білім әлемі»: кіру → қалашық → бағыт (тақырыптар жолы) → жаттығу/сынақ → нәтиже; жеке кабинет.
(function () {
  const $ = s => document.querySelector(s), app = $('#app'), top_ = $('#top');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const cap = s => { s = String(s); return s.charAt(0).toUpperCase() + s.slice(1); };
  const AVATARS = ['🦊', '🐼', '🦁', '🐯', '🐰', '🐸', '🦄', '🐧', '🐨', '🦉', '🐬', '🐲', '🚀', '🦖', '🐙', '🧚'];   // соңғы төртеуі дүкеннен алынады
  const FREE = 12, WEAR = {bow: '🎀', hat: '🎩', glasses: '🕶️', crown: '👑'};
  const face = () => AVATARS[me.avatar] + (me.wear ? `<sup>${WEAR[me.wear]}</sup>` : '');
  const ISLANDS = [
    {id: 'math', name: 'Математика әлемі', icon: '🔢', color: '#ff9f43'},
    {id: 'kaz', name: 'Қазақ тілі', icon: '🔤', color: '#2e9e6b'},
    {id: 'read', name: 'Мәнерлеп оқу', icon: '📖', color: '#4aa3df'},
    {id: 'poem', name: 'Тақпақ жаттаймын', icon: '🎤', color: '#e0699a'},
    {id: 'write', name: 'Әдемі жазу', icon: '✏️', color: '#9b7ede'},
    {id: 'comp', name: 'Түсініп оқу', icon: '📚', color: '#3bb8a8'},
    {id: 'speak', name: 'Қазақша сөйлеймін', icon: '💬', color: '#f2784b'},
    {id: 'eng', name: 'English World', icon: '🌍', color: '#5b7cfa'},
    {id: 'mem', name: 'Зерек бала', icon: '🧩', color: '#c9a227'},
    {id: 'daily', name: 'Күнделікті сынақ', icon: '🏆', color: '#d9534f'},
    {id: 'nat', name: 'Жаратылыстану', icon: '🌱', color: '#43b86b'},
    {id: 'lit', name: 'Әдебиеттік оқу', icon: '📜', color: '#c0613a'},
    {id: 'rus', name: 'Орыс тілі', icon: '🗣️', color: '#d64d5b'},
    {id: 'inf', name: 'Цифрлық сауаттылық', icon: '💻', color: '#3a7bd5'},
    {id: 'mus', name: 'Музыка', icon: '🎵', color: '#9b59d0'},
    {id: 'art', name: 'Бейнелеу өнері', icon: '🎨', color: '#e8833a'},
    {id: 'pe', name: 'Дене шынықтыру', icon: '⚽', color: '#2fa84f'}
  ];
  const BADGES = {first: ['🌱', 'Алғашқы қадам'], flawless: ['💎', 'Қатесіз'], week: ['🔥', '7 күн қатарынан'], five: ['🧭', '5 тақырып меңгерілді'], test: ['🏅', 'Сынақ шебері']};
  const PRAISE = ['Жарайсың!', 'Керемет!', 'Тамаша!', 'Дәл таптың!'], TRY = ['Тағы бір рет байқап көр!', 'Сенің қолыңнан келеді!', 'Асықпай ойлан, тағы көр!'];
  const SUBJ = ['math', 'kaz', 'nat', 'lit', 'rus', 'inf', 'mus', 'art', 'pe'];
  const vis = x => !(x.id === 'rus' && me.lang === 'ru');   // орыс тілі тек қазақ сыныптарына   // тоқсандық тақырыптары бар пәндер
  let mods = null, mods2 = null, st = null, ms = null;
  // Демо-режим (мұғалім): таңбалауыш тек осы бетте сақталады, оқушының өз кіруіне тимейді
  const dq = new URLSearchParams(location.search).get('demo');
  if (dq) { sessionStorage.setItem('bilim_dt', dq); history.replaceState(null, '', location.pathname + '#map'); }
  let token = sessionStorage.getItem('bilim_dt') || localStorage.getItem('bilim_t') || '', me = null, run = null, quarter = 0;

  // дыбыс эффектілері (Web Audio), өшіруге болады
  let ac = null, mute = localStorage.getItem('bilim_mute') === '1';
  const TUNES = {ok: [660, 880], no: [240, 200], win: [523, 659, 784, 1047]};
  function sound(kind) {
    if (mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      TUNES[kind].forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11;
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .18);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .2);
      });
    } catch (e) {}
  }
  async function api(a, body) {
    let j;
    try { const r = await fetch('/api/bilim', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({a, token, ...body})}); j = await r.json(); }
    catch (e) { throw new Error('Байланыс үзілді. Интернетті тексеріп, қайталап көр.'); }
    if (!j.ok) { if (j.error === 'relogin') { signOut(); throw new Error('Қайта кір'); } throw new Error(j.error); }
    return j;
  }
  function signOut() { sessionStorage.removeItem('bilim_dt'); token = ''; me = null; run = null; localStorage.removeItem('bilim_t'); showLogin(); }
  const topics = s => window.TOPICS_ALL[s + me.grade] || [];
  const best = (s, n, mode) => { const x = me.best.find(b => b.subject === s && b.topic === n && (!mode || b.mode === mode)); return x ? Math.max(...me.best.filter(b => b.subject === s && b.topic === n && (!mode || b.mode === mode)).map(b => b.p)) : -1; };
  const starsOf = p => p >= 100 ? 3 : p >= 80 ? 2 : p >= 50 ? 1 : 0;

  function header() {
    top_.hidden = !me;
    if (!me) return;
    top_.innerHTML = `<a class="home" href="#map">🏰 <span>Білім әлемі</span></a><div class="pills">${me.demo ? '<span class="pill demo" title="Мұғалім көріп тұр: нәтиже сақталмайды">👀 Демо</span>' : ''}<button class="pill" id="snd" aria-label="Дыбыс">${mute ? '🔇' : '🔊'}</button><span class="pill">⭐ ${me.stars}</span><span class="pill">🔥 ${me.streak}</span><a class="pill me" href="#me"><b>${face()}</b> <span data-kk>${esc(me.name)}</span></a><button class="pill" id="hexit" aria-label="Шығу" title="Шығу">🚪 <span class="hx">Шығу</span></button></div>`;
    $('#hexit').onclick = async () => { if (confirm('Жүйеден шығасың ба?')) { try { await api('logout'); } catch (e) {} signOut(); } };
    $('#snd').onclick = () => { mute = !mute; localStorage.setItem('bilim_mute', mute ? '1' : '0'); header(); };
  }

  // ---------- кіру: ата-ана коды → құпиясөз (алғаш рет жасайды) → ұмытса поштаға код ----------
  let kid = {code: '', name: ''};
  function savedCode() {
    const m = location.hash.match(/^#c=([A-Za-z0-9]+)/);
    if (m) return m[1];
    try { const l = JSON.parse(localStorage.getItem('bs_codes') || '[]'); return localStorage.getItem('bilim_c') || (l.length === 1 ? l[0].code : ''); } catch (e) { return ''; }
  }
  function panel(title, text, fields, button, submit, links) {
    header();
    app.innerHTML = `<section class="login"><div class="hero">🏰✨</div><h1>${title}</h1><p>${text}</p>
      <form id="f" autocomplete="off">${fields}<p class="err" role="alert"></p><button class="big">${button}</button></form>
      ${links || ''}<p class="small"><a href="../">← Мектеп сайтына</a> · <a href="teacher.html">Мұғалімге</a></p></section>`;
    const f = $('#f'), btn = f.querySelector('.big'), err = f.querySelector('.err');
    f.onsubmit = async e => {
      e.preventDefault(); btn.disabled = true; err.textContent = 'Күте тұр…';
      try { await submit(f); } catch (x) { err.textContent = x.message; btn.disabled = false; }
    };
    const first = f.querySelector('input'); if (first && !first.value) first.focus();
  }
  const pwField = (name, label) => `<label>${label}<input name="${name}" type="password" minlength="4" maxlength="30" required></label>`;
  const twice = f => { if (f.pw.value.trim() !== f.pw2.value.trim()) throw new Error('Екі құпиясөз бірдей емес. Қайта жаз.'); return f.pw.value; };
  function enter(j) { token = j.token; me = j.me; localStorage.setItem('bilim_t', token); localStorage.setItem('bilim_c', (me && me.login) || kid.code); location.hash = '#map'; route(); }
  // Бірінші құпиясөзден кейін бала өз логинін көреді: келесіде ата-ана коды қажет емес
  function showNewLogin(j) {
    token = j.token; me = j.me; localStorage.setItem('bilim_t', token); localStorage.setItem('bilim_c', me.login || kid.code); header();
    app.innerHTML = `<section class="login"><div class="hero">🔑✨</div><h1>Сенің жеке логиның</h1><p>Келесі жолы осы логинді және өз құпиясөзіңді жаз. Ата-анаңның коды енді қажет емес.</p><div class="mylogin">${esc(me.login)}</div><p>Дәптеріңе жазып ал немесе суретке түсіріп ал!</p><button class="big" id="ok">Түсінікті, әрі қарай →</button></section>`;
    $('#ok').onclick = () => { location.hash = '#map'; route(); };
  }

  function showLogin() {
    panel('Білім әлемі', 'Ата-анаң берген кодты немесе өз логиныңды жаз<br><span data-kk>Введи код от родителей или свой логин</span>', `<label>Код немесе логин<input name="code" maxlength="16" value="${esc(savedCode())}" autocapitalize="characters" required></label>`, 'Әрі қарай →', async f => {
      kid.code = f.code.value.trim(); const j = await api('check', {code: kid.code}); kid.name = j.name; kid.hasMail = j.hasMail;
      if (j.lang === 'ru') window.RU.start();
      else if (window.RU.on) { localStorage.removeItem('bilim_lang'); location.reload(); return; }
      j.exists ? askPassword() : newPassword();
    });
  }
  function askPassword() {
    panel('Сәлем, <span data-kk>' + esc(kid.name) + '</span>!', 'Құпиясөзіңді жаз', pwField('pw', 'Құпиясөз'), 'Саяхатқа шығу 🚀',
      async f => enter(await api('login', {code: kid.code, pw: f.pw.value})),
      '<button class="link" id="forgot">Құпиясөзді ұмыттым</button><button class="link" id="other">Бұл мен емеспін</button>');
    $('#forgot').onclick = forgot; $('#other').onclick = other;
  }
  function other() { localStorage.removeItem('bilim_c'); history.replaceState(null, '', location.pathname); showLogin(); const i = $('#f input'); i.value = ''; i.focus(); }
  function newPassword() {
    panel('Сәлем, <span data-kk>' + esc(kid.name) + '</span>!', 'Өзіңе құпиясөз ойлап тап. Оны есіңде сақта!' + (kid.hasMail === false ? '<br><small>Ата-анаң мектеп сайтында поштасымен тіркелсе, ұмытқанда өзің қалпына келтіре аласың.</small>' : ''),
      pwField('pw', 'Жаңа құпиясөз (кемінде 4 белгі)') + pwField('pw2', 'Тағы бір рет жаз'), 'Дайын ✓',
      async f => showNewLogin(await api('create', {code: kid.code, pw: twice(f)})), '<button class="link" id="other">Бұл мен емеспін</button>');
    $('#other').onclick = other;
  }
  function forgot() {
    panel('Құпиясөзді ұмыттым', 'Өзің байлаған не ата-анаң мектеп сайтына жазған поштаны жаз. Сол поштаға код жібереміз.', '<label>Электрондық пошта<input name="email" type="email" maxlength="120" required></label>', 'Код жіберу ✉️',
      async f => { const j = await api('forgot', {code: kid.code, email: f.email.value}); resetPassword(j.mail); },
      '<button class="link" id="back">← Артқа</button>');
    $('#back').onclick = askPassword;
  }
  function resetPassword(mail) {
    panel('Поштаны қара ✉️', `<b>${esc(mail)}</b> поштасына 6 санды код жібердік. Келмесе, «Спам» бумасын да қара.`,
      '<label>Поштадағы код<input name="otp" inputmode="numeric" maxlength="6" required></label>' + pwField('pw', 'Жаңа құпиясөз') + pwField('pw2', 'Тағы бір рет жаз'), 'Сақтау ✓',
      async f => enter(await api('reset', {code: kid.code, otp: f.otp.value, pw: twice(f)})), '<button class="link" id="back">← Артқа</button>');
    $('#back').onclick = forgot;
  }

  // мұғалім бүгінге белгілеген тақырыптар
  const todayTopics = () => (me.topicsToday || []).map(x => { const t = topics(x.subject).find(y => y.n === x.topic); return t && {id: x.subject, t}; }).filter(Boolean);
  function teacherBar() {
    const l = todayTopics();
    return l.length ? `<section class="teachbar"><b>👩‍🏫 Мұғалім бүгінге белгіледі:</b><div>${l.map((x, i) => `<button data-tt="${i}">${ISLANDS.find(s => s.id === x.id).icon} ${esc(x.t.t)}</button>`).join('')}</div></section>` : '';
  }
  const bindTeacherBar = () => app.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => { const x = todayTopics()[+b.dataset.tt]; lesson(x.id, x.t); });

  function showMap() {
    const left = Math.max(0, 3 - me.today);
    app.innerHTML = `<div class="mission ${left ? '' : 'done'}">${left ? `🎯 Күннің миссиясы: тағы <b>${left}</b> тапсырма орында — <b>+20 ⭐</b>` : '🎉 Бүгінгі миссия орындалды! Жарайсың!'}<div class="bar"><i style="width:${Math.min(3, me.today) * 100 / 3}%"></i></div></div>
      ${teacherBar()}
      <div class="homebtns"><a href="#plan">📅 Менің бүгінгі оқу күнім</a><a href="#card">🗺️ Менің даму картам</a><a href="#master" class="mbtn">🏆 Білім шебері</a></div>
      <a class="storyban" href="#stories"><div><small>ЖАҢА · ТЕГІН</small><b>Ойын-ертегілер</b><span>Көр, дикторды тыңда, сұрақтарға жауап бер: жол ережесі, Наурыз, табиғат, қауіпсіздік.</span><em>Ойнау →</em></div><div class="stems">🚦 🌷 🐦 🏠 🤝 💧</div></a>
      <div class="space"><div class="sky"><img src="space.jpg" alt="Ғарыш: білім планеталары" width="977" height="548">
        <a class="spot rocket shop" href="#shop" style="--x:412;--y:400"><span>🛍️ Сиқырлы дүкен</span></a>
        <a class="spot rocket" href="#today" style="--x:533;--y:252"><span>💡 Бүгін мен не үйрендім?</span></a>
        ${ISLANDS.slice(0, 10).map((x, i) => spot(x, i, 'spot')).join('')}</div>
      <div class="more-row">${ISLANDS.slice(10).filter(vis).map(x => `<a href="#${x.id}">${window.ICONS[x.id]}<b>${x.name}</b></a>`).join('')}</div>
      <a class="today" href="#today"><b>💡 Бүгін мен не үйрендім?</b><span>Сабақта өткен тақырыпты таңда: ойын, жаттығу, 5 сұрақ</span></a>
      <a class="today shop-m" href="#shop"><b>🛍️ Сиқырлы дүкен</b><span>Жұлдызыңа жаңа кейіпкер мен киім ал</span></a>
      <div class="planets">${ISLANDS.map((x, i) => vis(x) ? spot(x, i, 'card-p') : '').join('')}</div></div>`;
    decorateMap();
  }
  // Суреттегі планеталардың орталықтары (977×548), ISLANDS ретімен
  const PLANETS = [[84, 155], [204, 108], [345, 117], [464, 143], [578, 153], [705, 142], [827, 170], [914, 233], [875, 328], [766, 377]];
  function spot(x, i, kind) {
    const open = !!x.id, [px, py] = PLANETS[i] || [0, 0];
    let label = 'жақында';
    if (open) label = SUBJ.includes(x.id) ? topics(x.id).filter(t => best(x.id, t.n) >= 50).length + '/' + topics(x.id).length : '▶ Бастау';
    const tag = open ? 'a href="#' + x.id + '"' : 'div';
    return `<${tag} class="${kind} place ${open ? 'open' : 'soon'} ${[3, 6, 7].includes(i) ? 'up' : ''}" style="--x:${px};--y:${py}">${kind === 'card-p' ? '<i>' + (window.ICONS[x.id] || '') + '</i>' : window.ICONS[x.id] || ''}<span><b>${x.name}</b><small>${open ? label : '🔒 ' + label}</small></span></${open ? 'a' : 'div'}>`;
  }

  // ---------- басты беттің екі көрінісі: карточкалар немесе ғарыш ----------
  let view = localStorage.getItem('bilim_view') || 'cards';
  const TOTAL = {stories: 6, read: 3, poem: 2, eng: 8, write: 11, speak: 7, mem: 2, daily: 1, comp: 3};
  const REWARD = {daily: 10, math: 10, kaz: 10};
  function card(x) {
    const all = SUBJ.includes(x.id) ? topics(x.id).length : TOTAL[x.id];
    const done = SUBJ.includes(x.id) ? topics(x.id).filter(t => best(x.id, t.n) >= 50).length : new Set(me.best.filter(b => b.subject === x.id && b.p >= 50).map(b => b.topic)).size;
    return `<a class="mcard" href="#${x.id}" style="--c:${x.color}"><div class="mpic"><img class="mimg" src="img/${x.id}.jpg" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{innerHTML:window.ICONS['${x.id}']||''}).firstChild||'')"></div><b>${x.name}</b><div class="mfoot"><div class="bar"><i style="width:${Math.min(100, done * 100 / all)}%"></i></div><small>+${REWARD[x.id] || 10} ⭐</small></div></a>`;
  }
  function decorateMap() {
    bindTeacherBar();
    const space = app.querySelector('.space');
    space.insertAdjacentHTML('beforebegin', `<div class="views"><button data-view="cards" class="${view === 'cards' ? 'on' : ''}">🗂️ Бөлімдер</button><button data-view="space" class="${view === 'space' ? 'on' : ''}">🚀 Ғарыш</button></div>`);
    app.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; localStorage.setItem('bilim_view', view); showMap(); });
    if (view !== 'cards') return;
    const q = quarterNow(), opts = SUBJ.filter(id => vis({id})).map(id => `<optgroup label="${ISLANDS.find(x => x.id === id).name}">${(topics(id).filter(t => t.q === q).length ? topics(id).filter(t => t.q === q) : topics(id)).map(t => `<option value="${id}:${t.n}">${esc(t.t)}</option>`).join('')}</optgroup>`).join('');
    space.outerHTML = `<div class="home-cards">
      <div class="hero-space"><img src="space.jpg" alt="" width="977" height="548"><div class="hero-t"><b>Білім әлемі</b><span>Планеталарды бағындыр да, жұлдыз жина!</span></div></div>
      <section class="todaybox"><div><h3>💡 Бүгін мен не үйрендім?</h3><select id="tsel" aria-label="Бүгінгі сабақ тақырыбы">${opts}</select><a class="other" href="#today">Басқа тоқсанның тақырыбы →</a></div><button class="big" id="tgo">👉 Сабақты бастау</button></section>
      <div class="level">⚡ ${1 + Math.floor(me.stars / 100)}-деңгей<div class="bar"><i style="width:${me.stars % 100}%"></i></div><small>${me.stars % 100}/100</small></div>
      <div class="mgrid">${['math', 'kaz', 'nat', 'lit', 'rus', 'inf', 'mus', 'art', 'pe', 'read', 'poem', 'write', 'comp', 'speak', 'eng', 'mem', 'daily'].map(id => ISLANDS.find(x => x.id === id)).filter(vis).map(card).join('')}</div>
      <div class="extra"><a href="#shop">🛍️ Сиқырлы дүкен</a><a href="#me">🏅 Марапаттарым</a><a href="#certs">📜 Сертификаттар</a><a href="teacher.html">👩‍🏫 Мұғалімге</a></div></div>`;
    $('#tgo').onclick = () => { const [id, n] = $('#tsel').value.split(':'); lesson(id, topics(id).find(t => t.n === +n)); };
  }

  function showIsland(id) {
    const x = ISLANDS.find(i => i.id === id), list = topics(id);
    const next = list.find(t => best(id, t.n) < 50);
    if (!quarter) quarter = next ? next.q : 1;
    app.innerHTML = `<div class="title" style="--c:${x.color}"><a class="back" href="#map">←</a><h2>${x.icon} ${x.name}</h2><span>${me.grade}-сынып</span></div>
      <div class="ihero"><img src="img/${id}.jpg" alt="" onerror="this.remove()"><div class="itext"><b>${x.icon} ${x.name}</b><span>${list.length} тақырып · ${list.filter(t => best(id, t.n) >= 50).length} меңгерілді</span><div class="bar"><i style="width:${list.length ? list.filter(t => best(id, t.n) >= 50).length * 100 / list.length : 0}%"></i></div></div></div>
      <div class="tabs">${[1, 2, 3, 4].map(q => `<button data-q="${q}" class="${q === quarter ? 'on' : ''}">${q}-тоқсан</button>`).join('')}</div>
      ${id === 'math' ? '<a class="today steps-link" href="#steps"><b>🧮 Есепті қадамдап шығар</b><span>Белгілісі → бірінші амал → екінші амал</span></a>' : ''}
      <div class="path" style="--c:${x.color}">${list.filter(t => t.q === quarter).map((t, i) => {
        const p = best(id, t.n), s = starsOf(p);
        return `<button class="node ${p >= 50 ? 'done' : ''} ${next && next.n === t.n ? 'next' : ''}" style="--x:${[0, 1, 2, 1][i % 4]}" data-n="${t.n}">
          <span class="dot">${p >= 100 ? '👑' : p >= 50 ? '✓' : t.n}</span><span class="lbl"><b>${esc(t.t)}</b><small>${'★'.repeat(s)}<em>${'★'.repeat(3 - s)}</em></small></span></button>`;
      }).join('')}</div>`;
    app.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { quarter = +b.dataset.q; showIsland(id); });
    app.querySelectorAll('.node').forEach(b => b.onclick = () => choose(id, list.find(t => t.n === +b.dataset.n)));
  }

  const EX = window.EXPLAIN({app, esc});
  function explain(id, t, back) { localStorage.setItem('bilim_ex_' + id + '_' + t.n, '1'); EX.render(id, t, me.grade, t.n - 1, back, () => start(id, t, 'train', back)); }
  function choose(id, t) {
    const d = document.createElement('div'); d.className = 'sheet';
    d.innerHTML = `<div class="box"><h3>${esc(t.t)}</h3>
      <button class="big" data-m="explain">🤖 Робот түсіндіреді <small>ереже және мысалдар</small></button>
      <button class="big" data-m="train">🎮 Жаттығу <small>8 тапсырма, қателессең қайта көресің</small></button>
      <button class="big gold" data-m="test">📝 Сынақ <small>10 сұрақ, әрқайсысына бір мүмкіндік</small></button>
      <button class="link">Жабу</button></div>`;
    document.body.append(d);
    d.onclick = e => { const b = e.target.closest('button'); if (e.target === d || (b && b.className === 'link')) d.remove(); else if (b) { d.remove(); b.dataset.m === 'explain' ? explain(id, t, () => showIsland(id)) : start(id, t, b.dataset.m); } };
  }

  // ---------- «Бүгін мен не үйрендім?» ----------
  const quarterNow = () => { const m = new Date().getMonth() + 1; return m >= 9 && m <= 10 ? 1 : m >= 11 ? 2 : m <= 3 ? 3 : 4; };
  let pick = {id: 'math', q: quarterNow()};
  function showToday() {
    app.innerHTML = `<div class="title"><a class="back" href="#map">←</a><h2>💡 Бүгін мен не үйрендім?</h2><span>${me.grade}-сынып</span></div>
      <div class="tabs">${ISLANDS.filter(x => SUBJ.includes(x.id) && vis(x)).map(x => `<button data-id="${x.id}" class="${x.id === pick.id ? 'on' : ''}">${x.icon} ${x.name}</button>`).join('')}</div>
      <div class="tabs">${[1, 2, 3, 4].map(q => `<button data-q="${q}" class="${q === pick.q ? 'on' : ''}">${q}-тоқсан</button>`).join('')}</div>
      ${teacherBar()}
      <p class="hint">Бүгін сабақта қай тақырыпты өттіңдер?</p>
      <div class="list">${(topics(pick.id).filter(t => t.q === pick.q).length ? topics(pick.id).filter(t => t.q === pick.q) : topics(pick.id)).map(t => `<button data-n="${t.n}"><b>${esc(t.t)}</b><span>${'★'.repeat(starsOf(best(pick.id, t.n)))}</span></button>`).join('')}</div>`;
    bindTeacherBar();
    app.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { pick.id = b.dataset.id; showToday(); });
    app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { pick.q = +b.dataset.q; showToday(); });
    app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => lesson(pick.id, topics(pick.id).find(t => t.n === +b.dataset.n)));
  }

  // ---------- «Менің бүгінгі оқу күнім»: 3–4 қысқа қадамнан тұратын жеке жоспар ----------
  function showPlan() {
    const q = quarterNow(), day = Math.floor(Date.now() / 864e5), rot = ['nat', 'lit', 'inf', 'mus', 'art', 'pe'].filter(id => topics(id).length);
    const nextOf = id => { const l = topics(id), cur = l.filter(t => t.q <= q), u = (cur.length ? cur : l).find(t => best(id, t.n) < 0); return u && {id, t: u}; };
    const steps = todayTopics().slice(0, 2);
    ['math', 'kaz'].forEach(id => { if (steps.length < 3 && !steps.some(x => x.id === id)) { const x = nextOf(id); if (x) steps.push(x); } });
    for (let k = 0; steps.length < 4 && k < rot.length; k++) { const x = nextOf(rot[(day + k) % rot.length]); if (x && !steps.some(y => y.id === x.id)) steps.push(x); }
    const fin = steps.filter(x => best(x.id, x.t.n) >= 0).length, I = id => ISLANDS.find(s => s.id === id) || {icon: '📘', name: id};
    app.innerHTML = `<div class="title"><a class="back" href="#map">←</a><h2>📅 Менің бүгінгі оқу күнім</h2><span>${me.grade}-сынып</span></div>
      <div class="plan"><div class="pbot">🤖</div><div class="pbub">${fin >= steps.length && steps.length ? 'Керемет! Бүгінгі жоспар толық орындалды. Енді ертегі тыңдап демал.' : 'Сәлем! Бүгін қысқа жоспар жасадым. Қадамдарды ретімен орында, әр қадам бірнеше минут қана алады.'}</div></div>
      <div class="bar" title="Жоспар"><i style="width:${steps.length ? fin * 100 / steps.length : 0}%"></i></div>
      <div class="list">${steps.map((x, i) => `<button data-p="${i}"><b>${best(x.id, x.t.n) >= 0 ? '✅' : i + 1 + '.'} ${I(x.id).icon} ${esc(x.t.t)}</b><span>${I(x.id).name}</span></button>`).join('') || '<p class="hint">Жоспар үшін тақырып табылмады.</p>'}</div>
      <a class="storyban" href="#stories"><div><b>🌙 Соңында: ертегі</b><span>Бір ертегіні тыңдап, сұрақтарға жауап бер.</span></div></a>`;
    app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const x = steps[+b.dataset.p]; lesson(x.id, x.t); });
  }

  // ---------- Даму картасы: пән → тоқсан → тақырып бойынша меңгеру ----------
  let cardSub = null;
  function showCard() {
    const subs = ISLANDS.filter(x => SUBJ.includes(x.id) && vis(x) && topics(x.id).length);
    const lvl = p => p < 0 ? 'n' : p >= 80 ? 'g' : p >= 50 ? 'y' : 'r';
    const info = x => { const l = topics(x.id), m = l.filter(t => best(x.id, t.n) >= 80).length; return {l, m, pct: l.length ? Math.round(m * 100 / l.length) : 0}; };
    const weak = [];
    subs.forEach(x => topics(x.id).forEach(t => { const p = best(x.id, t.n); if (p >= 0 && p < 80) weak.push({id: x.id, t, p}); }));
    weak.sort((a, b) => a.p - b.p);
    let detail = '';
    if (cardSub) {
      const x = subs.find(s => s.id === cardSub);
      if (x) detail = `<h3>${x.icon} ${x.name}</h3>` + [1, 2, 3, 4].map(q => { const l = topics(x.id).filter(t => t.q === q); return l.length ? `<h4>${q}-тоқсан</h4><div class="dots">${l.map(t => { const p = best(x.id, t.n); return `<button class="dot ${lvl(p)}" data-s="${x.id}" data-n="${t.n}" title="${esc(t.t)}"><b>${esc(t.t)}</b><i>${p < 0 ? 'әлі басталмады' : p + '%'}</i></button>`; }).join('')}</div>` : ''; }).join('');
    }
    app.innerHTML = `<div class="title"><a class="back" href="#map">←</a><h2>🗺️ Менің даму картам</h2><span>${me.grade}-сынып</span></div>
      <p class="hint">Әр пән бойынша тақырыптарды қаншалықты меңгергенің. 🟢 жақсы (80%+) · 🟡 орташа · 🔴 қайталау керек · ⚪ әлі басталмады</p>
      <div class="subs">${subs.map(x => { const i = info(x); return `<button data-sub="${x.id}" class="${x.id === cardSub ? 'on' : ''}"><b>${x.icon} ${x.name}</b><div class="bar"><i style="width:${i.pct}%"></i></div><span>${i.m} / ${i.l.length}</span></button>`; }).join('')}</div>
      ${detail ? `<section class="cdetail">${detail}</section>` : ''}
      ${weak.length ? `<section class="cweak"><h3>🔁 Қайталау керек</h3>${weak.slice(0, 5).map((w, i) => `<button data-w="${i}">${(ISLANDS.find(s => s.id === w.id) || {}).icon} ${esc(w.t.t)} <small>${w.p}%</small></button>`).join('')}</section>` : '<p class="hint">Әзірше қайталауға тақырып жоқ. Жарайсың!</p>'}`;
    app.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => { cardSub = cardSub === b.dataset.sub ? null : b.dataset.sub; showCard(); });
    app.querySelectorAll('.dot').forEach(b => b.onclick = () => lesson(b.dataset.s, topics(b.dataset.s).find(t => t.n === +b.dataset.n)));
    app.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const w = weak[+b.dataset.w]; lesson(w.id, w.t); });
  }
  function lesson(id, t) {
    run = null; window.scrollTo(0, 0);
    const done = m => m === 'explain' ? !!localStorage.getItem('bilim_ex_' + id + '_' + t.n) : best(id, t.n, m) >= 0, mk = m => done(m) ? ' ✅' : '';
    const doneN = ['explain', 'game', 'train', 'quiz'].filter(done).length;
    app.innerHTML = `<div class="play"><div class="card end"><div class="hero">💡</div><h3>${esc(t.t)}</h3><div class="bar" title="Тақырып прогресі"><i style="width:${doneN * 25}%"></i></div><p>Тақырып прогресі: ${doneN}/4. Алдымен тыңда, сосын бекітіп ал:</p>
      <button class="big" data-m="explain">🤖 Робот түсіндіреді${mk('explain')} <small>ереже және мысалдар</small></button>
      <button class="big" data-m="game">1. 🎈 Ойын${mk('game')} <small>дұрыс шарды жар, 6 сұрақ</small></button>
      <button class="big" data-m="train">2. 🎮 Жаттығу${mk('train')} <small>8 тапсырма</small></button>
      <button class="big gold" data-m="quiz">3. 📝 Тест${mk('quiz')} <small>5 сұрақ</small></button>
      <button class="link" id="out">Басқа тақырып</button></div></div>`;
    app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => b.dataset.m === 'explain' ? explain(id, t, () => lesson(id, t)) : start(id, t, b.dataset.m, () => lesson(id, t)));
    $('#out').onclick = showToday;
  }

  // ---------- күнделікті сынақ: осы тоқсанның екі пәннен аралас 10 сұрағы ----------
  function startDaily() {
    const q = quarterNow(), list = [];
    for (const id of ['math', 'kaz']) {
      const pool = topics(id).filter(t => t.q <= q).sort(() => Math.random() - .5);
      const now = pool.filter(t => t.q === q), use = (now.length >= 5 ? now : pool).slice(0, 5);
      use.forEach(t => list.push(...tasks(id, t, 1)));
    }
    const extra = mods.extra(me.grade); list.splice(0, extra.length, ...extra);
    run = {id: 'daily', t: {n: 1, t: 'Күнделікті сынақ'}, mode: 'test', list, i: 0, ok: 0, missed: [], back: () => { location.hash = '#map'; }};
    question();
  }

  // Бір жинақта сұрақтар қайталанбауы үшін
  function tasks(id, t, n) {
    const out = [], seen = new Set();
    for (let i = 0, tries = 0; out.length < n && tries < n * 20; tries++) {
      const task = window.MAKE[id](t.gens[i % t.gens.length]), key = task.q + task.v + task.o.join();
      if (!seen.has(key) || tries > n * 8) { seen.add(key); out.push(task); i++; }
    }
    return out;
  }
  const COUNT = {train: 8, test: 10, game: 6, quiz: 5};
  function start(id, t, mode, back) {
    try { run = {id, t, mode, list: tasks(id, t, COUNT[mode]), i: 0, ok: 0, missed: [], back: back || (() => showIsland(id))}; }
    catch (e) { console.error(e); alert('Бұл тапсырма ашылмады. Басқа тақырыпты таңда.'); return; }
    question();
  }
  function question() {
    const r = run, q = r.list[r.i]; let first = true, locked = false;
    const soft = r.mode !== 'test' && r.mode !== 'quiz';   // қате болса қайта таңдауға болады
    const ansNum = String(q.o[q.a]).replace(/<[^>]*>/g, '').replace(/\s/g, '');
    const typed = r.mode === 'train' && r.id === 'math' && /^\d{1,7}$/.test(ansNum);   // математикада санды өзі теру
    app.innerHTML = `<div class="play"><div class="ptop"><button class="back" aria-label="Шығу">✕</button><div class="bar"><i style="width:${r.i * 100 / r.list.length}%"></i></div><span>${r.i + 1}/${r.list.length}</span></div>
      <div class="card"><h3>${esc(cap(q.q))}</h3><div class="vis">${q.v || ''}</div>${typed
        ? '<form class="typed" autocomplete="off"><input class="num" name="n" inputmode="numeric" maxlength="7" aria-label="Жауап" placeholder="?"><button class="big">Тексеру ✓</button></form>'
        : `<div class="opts ${r.mode === 'game' ? 'balloons' : ''}">${q.o.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>`}
      <p class="say" role="status"></p><button class="big next" hidden>Келесі →</button></div></div>`;
    app.querySelector('.ptop .back').onclick = () => { if (confirm('Тапсырмадан шығасың ба? Нәтиже сақталмайды.')) { const back = r.back; run = null; back(); } };
    const say = app.querySelector('.say'), next = app.querySelector('.next');
    function judge(ok, mark) {
      if (locked) return;
      if (soft) sound(ok ? 'ok' : 'no');
      if (ok) { locked = true; if (mark) mark.classList.add('ok'); if (first) r.ok++; say.textContent = '🌟 ' + PRAISE[r.i % PRAISE.length]; next.hidden = false; }
      else if (soft) { first = false; if (mark) { mark.classList.add('no'); mark.disabled = true; } say.textContent = '💪 ' + TRY[r.i % TRY.length] + (q.hint ? ' Кеңес: ' + q.hint : ''); if (!r.slips) r.slips = []; if (!r.slips.includes(q)) r.slips.push(q); }
      else { locked = true; if (mark) mark.classList.add('pick'); r.missed.push(q); say.textContent = 'Жауабың қабылданды'; next.hidden = false; }
      if (!soft && ok) { if (mark) { mark.classList.remove('ok'); mark.classList.add('pick'); } say.textContent = 'Жауабың қабылданды'; }
    }
    if (typed) {
      if (localStorage.getItem('bilim_test')) window.__ans = ansNum;   // тек автоматты тексеру үшін
      const f = app.querySelector('.typed'); f.n.focus();
      f.onsubmit = e => {
        e.preventDefault(); if (locked) return;
        const v = f.n.value.replace(/\s/g, ''); if (!v) return;
        const ok = v === ansNum; judge(ok, null);
        if (ok) { f.n.disabled = true; f.querySelector('button').disabled = true; } else { f.n.select(); }
      };
    } else app.querySelectorAll('.opt').forEach(b => b.onclick = () => judge(+b.dataset.i === q.a, b));
    next.onclick = () => { if (++r.i < r.list.length) question(); else finish(); };
  }
  const selfGet = (id, n) => { const v = localStorage.getItem('bilim_self_' + id + '_' + n); return v === null ? -1 : +v; };
  const SELF = ['😕 Білмеймін', '🙂 Білемін', '😃 Түсінемін', '🤝 Көмектесе аламын', '🎓 Үйрете аламын'];
  async function finish() {
    const r = run;
    if (r.local) {   // қателерді қайталау: нәтиже сақталмайды
      app.innerHTML = `<div class="play"><div class="card end"><div class="hero">${r.ok === r.list.length ? '🎉' : '💪'}</div><h2>Қателермен жұмыс аяқталды</h2><p>Бірден дұрыс шешілді: <b>${r.ok}</b> / ${r.list.length}</p><button class="big" id="out">Артқа қайту</button></div></div>`;
      $('#out').onclick = () => { run = null; r.back(); };
      return;
    }
    app.innerHTML = '<p class="wait">Нәтиже сақталуда…</p>';
    let j = null, err = '';
    try { j = await api('result', {subject: r.id, topic: r.t.n, mode: r.mode, correct: r.ok, total: r.list.length}); me = j.me; }
    catch (e) { err = e.message; if (!token) return; }
    header(); if (j && j.stars) sound('win');
    const p = Math.round(r.ok * 100 / r.list.length);
    const redo = [...new Set([...(r.missed || []), ...(r.slips || [])])];
    app.innerHTML = `<div class="play"><div class="card end">
      <div class="hero">${p >= 80 ? '🎉' : p >= 50 ? '👏' : '💪'}</div>
      <h2>${p >= 80 ? 'Керемет!' : p >= 50 ? 'Жарайсың!' : 'Тағы бір рет байқап көр!'}</h2>
      <p>${r.note || `${r.list.length} сұрақтан <b>${r.ok}</b> дұрыс (${p}%)`}</p>
      ${j ? `<p class="won">+${j.stars + j.mission} ⭐${j.mission ? ' <small>күннің миссиясы орындалды!</small>' : ''}</p>${j.newBadges.map(c => `<p class="badge-new">${BADGES[c][0]} Жаңа марапат: ${BADGES[c][1]}</p>`).join('')}`
        : `<p class="err">${esc(err)}</p><button class="big gold" id="retry">Қайта сақтау</button>`}
      ${r.missed.length ? `<details open><summary>Қатемен жұмыс (${r.missed.length})</summary>${r.missed.map(q => `<div class="miss"><b>${esc(cap(q.q))}</b><div class="vis">${q.v || ''}</div><div>Дұрыс жауабы: <span class="ans">${q.o[q.a]}</span></div></div>`).join('')}</details>` : ''}
      ${redo.length ? '<button class="big gold" id="redo">🔁 Тек қателерді қайталау</button>' : ''}
      ${r.t && r.t.n && r.id !== 'daily' && SUBJ.includes(r.id) ? `<div class="self"><b>Өзіңді бағала:</b><div>${SELF.map((s, i) => `<button data-s="${i}" class="${selfGet(r.id, r.t.n) === i ? 'on' : ''}">${s}</button>`).join('')}</div></div>` : ''}
      <button class="big" id="again">Тағы ойнау</button><button class="link" id="out">Артқа қайту</button></div></div>`;
    if ($('#redo')) $('#redo').onclick = () => { run = {id: r.id, t: r.t, mode: 'train', list: redo.slice(), i: 0, ok: 0, missed: [], back: r.back, local: true}; question(); };
    app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { localStorage.setItem('bilim_self_' + r.id + '_' + r.t.n, b.dataset.s); app.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); sound('ok'); });
    $('#again').onclick = () => r.again ? r.again() : r.id === 'daily' ? startDaily() : start(r.id, r.t, r.mode, r.back);
    $('#out').onclick = () => { run = null; r.back(); };
    if ($('#retry')) $('#retry').onclick = finish;
  }

  // ---------- тоқсандық сертификаттар ----------
  const LVN = {gold: ['Алтын сертификат', 'Золотой сертификат'], silver: ['Күміс сертификат', 'Серебряный сертификат'], thanks: ['Алғыс хат', 'Благодарственное письмо']};
  const lvName = l => LVN[l][window.RU.on ? 1 : 0];
  let certData = null;
  async function showCerts() {
    app.innerHTML = '<p class="wait">Жүктелуде…</p>';
    certData = await api('cert');
    const L = certData.levels;
    app.innerHTML = `<div class="title" style="--c:#c9a227"><a class="back" href="#map">←</a><h2>📜 Сертификаттарым</h2><span>${certData.year}–${certData.year + 1}</span></div>
      <p class="hint">Әр тоқсан соңында көп жұлдыз жинап, тақырыптарды жақсы меңгерген оқушы сертификат алады.</p>
      <div class="certs">${certData.quarters.map(c => {
        const nx = c.next;
        return `<section class="card cq ${c.level || ''}"><h3>${c.q}-тоқсан ${c.current ? '<small>қазір</small>' : ''}</h3>
          <p>⭐ ${c.stars} · ✅ ${c.topics} тақырып</p>
          ${c.level ? `<p class="cl">🏅 ${lvName(c.level)}</p><button class="big gold" data-q="${c.q}">Сертификатты ашу</button>`
            : nx ? `<div class="bar"><i style="width:${Math.min(100, Math.round(100 * Math.min(c.stars / nx.stars, 1)))}%"></i></div><p class="small">«${lvName(nx.level)}» үшін: ⭐ ${Math.max(0, nx.stars - c.stars)} және ✅ ${Math.max(0, nx.topics - c.topics)} тақырып қалды</p>` : ''}
          ${!c.level && c.ended ? '<p class="small">Бұл тоқсанда сертификат берілмеді. Келесіде міндетті түрде!</p>' : ''}</section>`;
      }).join('')}</div>
      <p class="small" style="color:#fff;text-align:center">Деңгейлер: Алғыс хат — ⭐ ${L[2][1]} және ${L[2][2]} тақырып; Күміс — ⭐ ${L[1][1]} және ${L[1][2]}; Алтын — ⭐ ${L[0][1]} және ${L[0][2]}.</p>`;
    app.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { location.hash = '#cert-' + b.dataset.q; });
  }
  async function printCert(q) {
    if (!certData) certData = await api('cert');
    const c = certData.quarters.find(x => x.q === q);
    if (!c || !c.level) { location.hash = '#certs'; return; }
    const ru = window.RU.on, url = 'bastauysh.pages.dev/bilim/verify.html';
    app.innerHTML = `<div class="cert"><div class="cert-in"><div class="cert-body">
        <div class="cert-top">${ru ? 'МИР ЗНАНИЙ · Начальная школа Baiterek ST' : 'БІЛІМ ӘЛЕМІ · Baiterek ST бастауыш мектебі'}</div>
        <h1>СЕРТИФИКАТ</h1>
        <p class="cs">${ru ? 'награждается' : 'марапатталады'}</p>
        <h2 data-kk>${esc(certData.name)}</h2><p class="cc" data-kk>${esc(certData.cls)} ${ru ? 'класс' : 'сынып'}</p>
        <p class="cfull">${ru ? 'Фамилия, имя:' : 'Аты-жөні:'} <i></i></p>
        <p class="cs">${ru ? `за ${c.q} четверть: собрано ⭐ ${c.stars}, освоено ${c.topics} тем` : `${c.q}-тоқсанда ⭐ ${c.stars} жинап, ${c.topics} тақырыпты меңгергені үшін`}</p>
        <h3>${lvName(c.level)}</h3>
        <div class="cert-code">${ru ? 'Код' : 'Код'}: <b>${esc(c.code)}</b> · ${ru ? 'проверка' : 'тексеру'}: ${url}</div>
      </div></div></div>
      <div class="noprint"><button class="big" id="pr">🖨️ ${ru ? 'Распечатать' : 'Басып шығару'}</button><a class="link" href="#certs" style="display:block;text-align:center;color:#fff;margin-top:8px">${ru ? '← Назад' : '← Артқа'}</a></div>`;
    $('#pr').onclick = () => window.print();
  }

  function showMe() {
    const level = 1 + Math.floor(me.stars / 100), into = me.stars % 100;
    app.innerHTML = `<div class="title"><a class="back" href="#map">←</a><h2>Менің кабинетім</h2><span>${esc(me.cls)} сыныбы</span></div>
      <div class="cab"><section class="card who"><div class="ava">${face()}</div><h3 data-kk>${esc(me.name)}</h3><p>${level}-деңгей</p><div class="bar"><i style="width:${into}%"></i></div><small>келесі деңгейге ${100 - into} ⭐</small></section>
      <section class="nums"><div><b>⭐ ${me.stars}</b>жұлдыз</div><div><b>✅ ${me.sets}</b>тапсырма</div><div><b>🔥 ${me.streak}</b>күн қатарынан</div></section>
      <section class="card"><h3>Менің дамуым</h3>${ISLANDS.filter(x => SUBJ.includes(x.id) && vis(x)).map(x => { const all = topics(x.id), d = all.filter(t => best(x.id, t.n) >= 50).length; return `<div class="row"><span>${x.icon} ${x.name}</span><div class="bar" style="--c:${x.color}"><i style="width:${all.length ? d * 100 / all.length : 0}%"></i></div><small>${d}/${all.length}</small></div>`; }).join('')}</section>
      <section class="card"><h3>Марапаттарым</h3><div class="badges">${Object.entries(BADGES).map(([c, [i, n]]) => `<div class="${me.badges.includes(c) ? '' : 'off'}"><b>${i}</b>${n}</div>`).join('')}</div></section>
      <section class="card"><h3>🔑 Менің кіруім</h3><p>Логин: <b class="mylogin-s">${esc(me.login)}</b></p>
        ${me.email ? `<p>📧 Поштам: <b>${esc(me.email)}</b></p><button class="link" id="mailchg">Басқа пошта байлау</button>` : '<p>📧 Пошта әлі байланбаған. Құпиясөзді ұмытсаң, код сол поштаға келеді. Өз поштаңды немесе ата-анаңның поштасын жаз.</p>'}
        <div id="mailbox" ${me.email ? 'hidden' : ''}><input id="mail" type="email" maxlength="120" placeholder="пошта (anna@mail.kz)"><button class="big" id="mailsend">Код жіберу ✉️</button>
        <div id="mailcode" hidden><input id="mailotp" inputmode="numeric" maxlength="6" placeholder="Поштадағы 6 санды код"><button class="big gold" id="mailok">Растау ✓</button></div><p class="err" id="mailerr" role="alert"></p></div></section>
      <section class="card"><h3>Кейіпкерімді таңдаймын</h3><div class="avas">${AVATARS.map((a, i) => i < FREE || me.items.includes('a' + i) ? `<button class="${i === me.avatar ? 'on' : ''}" data-i="${i}">${a}</button>` : '').join('')}</div><a class="link" href="#shop">🛍️ Сиқырлы дүкен</a></section>
      <button class="link" id="exit">Шығу</button></div>`;
    app.querySelectorAll('.avas button').forEach(b => b.onclick = async () => { try { me = (await api('avatar', {avatar: +b.dataset.i})).me; header(); showMe(); } catch (e) { alert(e.message); } });
    const merr = t => { $('#mailerr').textContent = t || ''; };
    if ($('#mailchg')) $('#mailchg').onclick = () => { $('#mailbox').hidden = false; $('#mailchg').hidden = true; };
    $('#mailsend').onclick = async () => { merr('Күте тұр…'); try { const j = await api('emailstart', {email: $('#mail').value}); merr('Код ' + j.mail + ' поштасына жіберілді. Келмесе, «Спам» бумасын қара.'); $('#mailcode').hidden = false; } catch (e) { merr(e.message); } };
    $('#mailok').onclick = async () => { merr('Күте тұр…'); try { me = (await api('emailconfirm', {otp: $('#mailotp').value})).me; showMe(); } catch (e) { merr(e.message); } };
    $('#exit').onclick = async () => { try { await api('logout'); } catch (e) {} signOut(); };
  }

  function route() {
    if (!me) return showLogin();
    if (me.lang === 'ru') window.RU.start();
    else if (window.RU.on) { localStorage.removeItem('bilim_lang'); return location.reload(); }
    document.querySelectorAll('.sheet').forEach(x => x.remove());
    header(); run = null; window.scrollTo(0, 0);
    const h = location.hash.slice(1);
    mods = mods || window.MODS({app, esc, me: () => me, api,
      play: o => { run = {...o, t: {n: o.topic}, i: 0, ok: 0, missed: []}; question(); },
      done: o => { run = {...o, t: {n: o.topic}, list: Array(o.total), missed: []}; finish(); }});
    mods2 = mods2 || window.MODS2({app, esc, order: mods.order, me: () => me, title: mods.title, ear: mods.ear, shuffle: mods.shuffle, sound,
      save: async (a, body) => { me = (await api(a, body)).me; header(); },
      play: o => { run = {...o, t: {n: o.topic}, i: 0, ok: 0, missed: []}; question(); },
      done: o => { run = {...o, t: {n: o.topic}, list: Array(o.total), missed: []}; finish(); }});
    ms = ms || window.MASTER({app, esc, title: mods.title, sound, me: () => me, quarter: quarterNow, subjects: () => SUBJ.filter(id => vis({id})), topics, island: id => ISLANDS.find(x => x.id === id)});
    st = st || window.STORIES({app, esc, me: () => me, play: o => { run = {...o, t: {n: o.topic}, i: 0, ok: 0, missed: []}; question(); }});
    if (st) st.stop();
    ms.stop();
    const own = {stories: st.list, steps: mods.steps, poem: mods.poem, eng: mods.english, write: mods.writing, read: mods2.read, speak: mods2.speak, mem: mods2.mem, shop: mods2.shop, comp: mods2.comp, plan: showPlan, card: showCard, master: ms.home};
    if (/^story-[a-z]+$/.test(h)) st.open(h.slice(6)); else if (Object.hasOwn(own, h)) own[h](); else if (SUBJ.includes(h)) showIsland(h); else if (h === 'me') showMe(); else if (h === 'certs') showCerts(); else if (/^cert-[1-4]$/.test(h)) printCert(+h.slice(5)); else if (h === 'today') showToday(); else if (h === 'daily') startDaily(); else { quarter = 0; showMap(); }
  }
  window.addEventListener('hashchange', route);

  (async () => {
    if (localStorage.getItem('bilim_lang') === 'ru') window.RU.start();
    if (!token) return showLogin();
    try { me = (await api('me')).me; route(); }
    catch (e) { if (token) { app.innerHTML = `<div class="play"><div class="card end"><p>${esc(e.message)}</p><button class="big" onclick="location.reload()">Қайталау</button></div></div>`; } }
  })();
})();
