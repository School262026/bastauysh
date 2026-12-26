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

  async function load() {
    const cls = $('#cls').value, j = await api('roster', {cls}), n = j.students.filter(s => s.joined).length;
    out.innerHTML = `<div class="card"><p>${j.students.length} оқушының <b>${n}</b>-і кірді. <button class="link noprint" id="print">🖨️ Басып шығару</button></p>
      <table class="tbl"><tr><th>Оқушы</th><th>Кірген бе</th><th>⭐</th><th>Тапсырма</th><th>Соңғы кірген күні</th><th class="noprint"></th></tr>
      ${j.students.map(s => `<tr><td>${esc(s.name)}</td><td>${s.joined ? '✓' : '—'}</td><td>${s.stars}</td><td>${s.sets}</td><td>${esc(s.last) || '—'}</td><td class="noprint">${s.joined ? `<button class="link" data-s="${esc(s.sid)}" data-n="${esc(s.name)}">паролін өшіру</button>` : ''}</td></tr>`).join('')}</table></div>`;
    $('#print').onclick = () => window.print();
    topicPanel(cls, j);
    worksPanel(cls);
    $('#print').onclick = () => window.print();
    out.querySelectorAll('[data-s]').forEach(b => b.onclick = guard(async () => { if (confirm(b.dataset.n + ': құпиясөзі өшірілсін бе? Бала кодымен кіріп, жаңасын жасайды. Жұлдыздары сақталады.')) { await api('drop', {cls, sid: b.dataset.s}); await load(); } }));
  }
})();
