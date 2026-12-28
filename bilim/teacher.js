// Қызметкер беті: сынып тізімі, балалардың жетістігі, құпиясөзді өшіру. Пароль тек бет ашық тұрғанда жадта сақталады.
(function () {
  const $ = s => document.querySelector(s), out = $('#out'), msg = $('#msg');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let cred = null, busy = false;
  async function api(a, body) {
    if (busy) throw new Error('Күте тұрыңыз…');
    busy = true; msg.textContent = 'Күте тұрыңыз…';
    try {
      const r = await fetch('/api/bilim', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({a, ...cred, ...body})}), j = await r.json();
      if (!j.ok) throw new Error(j.error);
      msg.textContent = ''; return j;
    } finally { busy = false; }
  }
  const guard = fn => async (...x) => { try { await fn(...x); } catch (e) { msg.textContent = e.message || 'Байланыс үзілді'; } };

  const enter = guard(async creds => {
    cred = creds;
    const j = await api('roster');
    if (!j.classes.length) throw new Error('Сізге 1–4 сынып бекітілмеген');
    $('#cls').innerHTML = '<option value="">Сыныпты таңдаңыз</option>' + j.classes.map(c => `<option>${esc(c)}</option>`).join('');
    $('#pick').hidden = false; $('#f').hidden = true;
  });
  $('#f').onsubmit = e => { e.preventDefault(); enter({login: e.target.login.value.trim(), pw: e.target.pw.value}); };
  // Админ панелінен келсе, қайта пароль сұралмайды
  try { const a = JSON.parse(sessionStorage.getItem('adm_auth') || localStorage.getItem('adm_auth') || 'null'); if (a && a.pw) enter({login: a.login || 'admin', pw: a.pw}); } catch (e) {}
  $('#cls').onchange = guard(async () => { out.innerHTML = ''; if ($('#cls').value) await load(); });

  // Бүгінгі сабақ тақырыбы
  function topicPanel(cls, j) {
    const ru = j.lang === 'ru', T = ru ? window.TOPICS_RU : window.TOPICS_KK, grade = parseInt(cls, 10);
    const NAMES = {math: ru ? 'Математика (рус.)' : 'Математика', kaz: ru ? 'Русский язык' : 'Қазақ тілі', nat: 'Жаратылыстану', lit: ru ? 'Литературное чтение' : 'Әдебиеттік оқу', inf: ru ? 'Цифровая грамотность' : 'Цифрлық сауаттылық', mus: ru ? 'Музыка' : 'Музыка', art: ru ? 'Изобразительное искусство' : 'Бейнелеу өнері', pe: ru ? 'Физическая культура' : 'Дене шынықтыру'};
    if (!ru) NAMES.rus = 'Орыс тілі (қазақ сыныбы)';
    const title = (s, n) => { const t = (T[s + grade] || []).find(x => x.n === n); return t ? t.t : '#' + n; };
    const box = document.createElement('div'); box.className = 'card noprint';
    box.innerHTML = `<h3>📌 Бүгінгі тақырып — ${esc(cls)}</h3><p>Белгілеген тақырып бүгін балалардың басты бетінде көрінеді.</p>
      <div id="tt">${j.topics.length ? j.topics.map(x => `<p>${esc(NAMES[x.subject])}: <b>${esc(title(x.subject, x.topic))}</b> <button class="link" data-del="${esc(x.subject)}">алып тастау</button></p>`).join('') : '<p>Әлі белгіленген жоқ.</p>'}</div>
      <select id="ts">${Object.keys(NAMES).map(s => `<option value="${s}">${esc(NAMES[s])}</option>`).join('')}</select>
      <select id="tn"></select> <button class="link" id="tset">Белгілеу</button>`;
    out.prepend(box);
    const fill = () => { $('#tn').innerHTML = (T[$('#ts').value + grade] || []).map(x => `<option value="${x.n}">${x.q}-тоқсан · ${esc(x.t)}</option>`).join(''); };
    $('#ts').onchange = fill; fill();
    $('#tset').onclick = guard(async () => { await api('settopic', {cls, subject: $('#ts').value, topic: +$('#tn').value}); await load(); });
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = guard(async () => { await api('settopic', {cls, subject: b.dataset.del, topic: 0}); await load(); }));
  }

  // Балалардың жіберген жұмыстары (30 күн сақталады)
  const worksPanel = guard(async cls => {
    const j = await api('works', {cls}), box = document.createElement('div'); box.className = 'card noprint';
    box.innerHTML = `<h3>✍️ Балалардың жұмыстары — ${esc(cls)}</h3><p>Бала «Әдемі жазу» бөлімінен жіберген жұмыстар. 30 күннен кейін автоматты түрде өшеді.</p>` + (j.works.length
      ? `<div class="works">${j.works.map(w => `<figure><img src="${esc(w.img)}" alt=""><figcaption><b>${esc(w.name)}</b> · ${esc(w.label)}<br><small>${new Date(w.ts).toLocaleString('kk-KZ')}</small> <button class="link" data-wdel="${w.id}">өшіру</button></figcaption></figure>`).join('')}</div>` : '<p>Әзірге жұмыс жоқ.</p>');
    out.append(box);
    box.querySelectorAll('[data-wdel]').forEach(b => b.onclick = guard(async () => { await api('delwork', {cls, id: +b.dataset.wdel}); await load(); }));
  });

  // Тоқсандық сертификаттар: нәтижені көру, қолмен беру, толық аты-жөнімен басып шығару
  const LV = {gold: ['Алтын сертификат', 'Золотой сертификат'], silver: ['Күміс сертификат', 'Серебряный сертификат'], thanks: ['Алғыс хат', 'Благодарственное письмо']};
  const nowQ = () => { const m = new Date().getMonth() + 1; return m >= 9 && m <= 10 ? 1 : m >= 11 ? 2 : m <= 3 ? 3 : 4; };
  function certPanel(cls, lang) {
    const ru = lang === 'ru', box = document.createElement('div'); box.className = 'card noprint';
    box.innerHTML = `<h3>🏅 Тоқсандық сертификаттар — ${esc(cls)}</h3><p>Көп жұлдыз жинап, тақырыптарды жақсы меңгерген оқушылар. «Беру» басқанда балалар өз кабинетінде сертификатын көреді (тоқсан біткенде автоматты шығады).</p>
      <select id="cq">${[1, 2, 3, 4].map(q => `<option value="${q}" ${q === nowQ() ? 'selected' : ''}>${q}-тоқсан</option>`).join('')}</select>
      <button class="link" id="cshow">Нәтижені көру</button> <button class="link" id="cgive">Сертификат беру</button> <button class="link" id="cprint">🖨️ Басып шығару</button><div id="cres"></div>`;
    out.append(box);
    let last = null;
    const run = guard(async issue => {
      const j = await api('certs', {cls, q: +$('#cq').value, issue: !!issue}); last = j;
      $('#cres').innerHTML = `<table class="tbl"><tr><th>Оқушы</th><th>⭐</th><th>Тақырып</th><th>Деңгей</th><th>Код</th></tr>${j.rows.map(r => `<tr><td>${esc(r.name)}</td><td>${r.stars}</td><td>${r.topics}</td><td>${r.level ? esc(LV[r.level][0]) : '—'}</td><td>${esc(r.code) || ''}</td></tr>`).join('')}</table>`;
    });
    $('#cshow').onclick = () => run(false);
    $('#cgive').onclick = guard(async () => { if (confirm('Талапқа жеткен оқушыларға сертификат берілсін бе?')) await run(true); });
    $('#cprint').onclick = guard(async () => {
      if (!last || last.q !== +$('#cq').value) await run(true);
      const rows = last.rows.filter(r => r.level && r.code); if (!rows.length) { msg.textContent = 'Сертификатқа жеткен оқушы жоқ. Алдымен «Сертификат беру» басыңыз.'; return; }
      const ru2 = last.lang === 'ru', i = ru2 ? 1 : 0, y = last.year;
      const w = window.open('', '_blank');
      w.document.write(`<!doctype html><meta charset="utf-8"><title>Сертификаттар</title><style>body{margin:0;font-family:Nunito,Arial,sans-serif}.p{page-break-after:always;height:98vh;display:flex;align-items:center;justify-content:center}.c{width:88%;border:12px double #c9a227;padding:28px;text-align:center;background:#fffdf5;color:#2a2108}h1{font-size:48px;letter-spacing:.1em;color:#b78a0f;margin:8px}h2{font-size:36px;border-bottom:2px solid #c9a227;display:inline-block;padding:0 24px;margin:8px}h3{font-size:28px;color:#2f6fd0;margin:14px}small{display:block;margin-top:16px;color:#6b5a21}</style>` + rows.map(r => `<div class="p"><div class="c"><div style="letter-spacing:.12em;font-weight:700;color:#7a5c0a">${i ? 'МИР ЗНАНИЙ · Начальная школа Baiterek ST' : 'БІЛІМ ӘЛЕМІ · Baiterek ST бастауыш мектебі'}</div><h1>СЕРТИФИКАТ</h1><p>${i ? 'награждается' : 'марапатталады'}</p><h2>${esc(r.name)}</h2><p>${esc(cls)} ${i ? 'класс' : 'сынып'}</p><p>${i ? `за ${last.q} четверть: собрано ⭐ ${r.stars}, освоено ${r.topics} тем` : `${last.q}-тоқсанда ⭐ ${r.stars} жинап, ${r.topics} тақырыпты меңгергені үшін`}</p><h3>${esc(LV[r.level][i])}</h3><small>${i ? 'Код' : 'Код'}: <b>${esc(r.code)}</b> · ${i ? 'проверка' : 'тексеру'}: bastauysh.pages.dev/bilim/verify.html · ${y}–${y + 1}</small></div></div>`).join(''));
      w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
    });
  }

  // Оқушы ретінде көру (демо): нәтиже сақталмайды
  function demoPanel() {
    const box = document.createElement('div'); box.className = 'card noprint';
    box.innerHTML = `<h3>👀 Оқушы ретінде көру</h3><p>Демо-режим: бала қалай көретінін өзіңіз көресіз. Орыс сыныбын көру үшін тізімнен «орыс сыныбы» таңдаңыз. Нәтиже сақталмайды, нақты оқушылардың деректері көрінбейді.</p>
      <select id="dg">${[1, 2, 3, 4].map(g => `<option value="${g}">${g}-сынып</option>`).join('')}</select> <select id="dl"><option value="kk">қазақ сыныбы (қазақша)</option><option value="ru">орыс сыныбы (русский)</option></select> <button class="link" id="dgo">Ашу</button>`;
    out.append(box);
    $('#dgo').onclick = guard(async () => {
      const w = window.open('', '_blank');   // батырма басылған сәтте ашылады (блокталмауы үшін)
      try { const j = await api('demo', {grade: +$('#dg').value, lang: $('#dl').value}); w.location = 'index.html?demo=' + encodeURIComponent(j.token); } catch (e) { w.close(); throw e; }
    });
  }

  async function load() {
    const cls = $('#cls').value, j = await api('roster', {cls}), n = j.students.filter(s => s.joined).length;
    out.innerHTML = `<div class="card"><p>${j.students.length} оқушының <b>${n}</b>-і кірді. <button class="link noprint" id="print">🖨️ Басып шығару</button></p>
      <table class="tbl"><tr><th>Оқушы</th><th>Кірген бе</th><th>⭐</th><th>Тапсырма</th><th>Соңғы кірген күні</th><th class="noprint"></th></tr>
      ${j.students.map(s => `<tr><td>${esc(s.name)}</td><td>${s.joined ? '✓' : '—'}</td><td>${s.stars}</td><td>${s.sets}</td><td>${esc(s.last) || '—'}</td><td class="noprint">${s.joined ? `<button class="link" data-s="${esc(s.sid)}" data-n="${esc(s.name)}">паролін өшіру</button>` : ''}</td></tr>`).join('')}</table></div>`;
    $('#print').onclick = () => window.print();
    topicPanel(cls, j);
    worksPanel(cls);
    certPanel(cls, j.lang);
    demoPanel();
    $('#print').onclick = () => window.print();
    out.querySelectorAll('[data-s]').forEach(b => b.onclick = guard(async () => { if (confirm(b.dataset.n + ': құпиясөзі өшірілсін бе? Бала кодымен кіріп, жаңасын жасайды. Жұлдыздары сақталады.')) { await api('drop', {cls, sid: b.dataset.s}); await load(); } }));
  }
})();
