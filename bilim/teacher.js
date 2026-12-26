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

  async function load() {
    const cls = $('#cls').value, j = await api('roster', {cls}), n = j.students.filter(s => s.joined).length;
    out.innerHTML = `<div class="card"><p>${j.students.length} оқушының <b>${n}</b>-і кірді. <button class="link noprint" id="print">🖨️ Басып шығару</button></p>
      <table class="tbl"><tr><th>Оқушы</th><th>Кірген бе</th><th>⭐</th><th>Тапсырма</th><th>Соңғы кірген күні</th><th class="noprint"></th></tr>
      ${j.students.map(s => `<tr><td>${esc(s.name)}</td><td>${s.joined ? '✓' : '—'}</td><td>${s.stars}</td><td>${s.sets}</td><td>${esc(s.last) || '—'}</td><td class="noprint">${s.joined ? `<button class="link" data-s="${esc(s.sid)}" data-n="${esc(s.name)}">паролін өшіру</button>` : ''}</td></tr>`).join('')}</table></div>`;
    $('#print').onclick = () => window.print();
    out.querySelectorAll('[data-s]').forEach(b => b.onclick = guard(async () => { if (confirm(b.dataset.n + ': құпиясөзі өшірілсін бе? Бала кодымен кіріп, жаңасын жасайды. Жұлдыздары сақталады.')) { await api('drop', {cls, sid: b.dataset.s}); await load(); } }));
  }
})();
