// «Білім шебері»: 15 сұрақ, баспалдақ, 3 көмек (50:50, залдың дауысы, досқа қоңырау).
// Сұрақтар сабақтағы бар банктен (window.MAKE) алынады. Нәтиже серверге жазылмайды (ойын-сайыс).
window.MASTER = function (ctx) {
  const {app, esc, title, sound} = ctx, $ = s => app.querySelector(s);
  const LADDER = [100, 250, 500, 800, 1500, 2500, 4000, 6000, 9000, 15000, 25000, 40000, 65000, 100000, 200000];
  const SAFE = [4, 9];   // 5-ші және 10-шы деңгейлер: ұтыс жанбайды
  const TIME = 40;
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const rnd = n => Math.floor(Math.random() * n);
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plain = s => String(s).replace(/<[^>]*>/g, '');
  let g = null, timer = 0;

  function pool(id) {
    const me = ctx.me(), q = ctx.quarter();
    const ids = id === 'mix' ? ctx.subjects().filter(x => x !== 'math' || true) : [id];
    const list = [];
    for (const s of ids) {
      const all = ctx.topics(s); if (!all.length) continue;
      const cur = all.filter(t => t.q <= q);
      (cur.length ? cur : all).forEach(t => list.push({s, t}));
    }
    return list;
  }
  function makeQuestions(id) {
    const p = pool(id), out = [], seen = new Set();
    let tries = 0;
    while (out.length < 15 && tries++ < 400 && p.length) {
      // жеңіл тақырыптардан басталады, соңында кез келген
      const {s, t} = p[rnd(p.length)];
      let task; try { task = window.MAKE[s](t.gens[rnd(t.gens.length)]); } catch (e) { continue; }
      if (!task || !task.o || task.o.length < 3) continue;
      const key = task.q + task.v + task.o.join('|');
      if (seen.has(key)) continue; seen.add(key);
      out.push(task);
    }
    return out.length >= 15 ? out : null;
  }

  function home() {
    clearInterval(timer);
    const subs = ctx.subjects().filter(x => ctx.topics(x).length).map(x => ctx.island(x));
    app.innerHTML = title('🏆 Білім шебері') + `<div class="mst"><div class="mst-hero"><div class="mst-logo">БІЛІМ<br>ШЕБЕРІ</div><p>15 сұраққа дұрыс жауап бер, баспалдақпен көтеріл! 3 көмек бар: <b>50:50</b>, <b>залдың дауысы</b>, <b>досқа қоңырау</b>.</p></div>
      <div class="mst-pick"><button class="big gold" data-s="mix">🎲 Аралас сұрақтар</button>
      ${subs.map(x => `<button data-s="${x.id}" style="--c:${x.color}">${x.icon} ${x.name}</button>`).join('')}</div>
      <p class="hint">Сұрақтар соңғы тоқсанның тақырыптарынан алынады. 5-ші және 10-шы сатыда ұтысың сақталады.</p></div>`;
    app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => start(b.dataset.s));
  }

  function start(id) {
    const qs = makeQuestions(id);
    if (!qs) { alert('Бұл пәннен сұрақ жеткіліксіз. Басқа пәнді таңда.'); return; }
    g = {id, qs, i: 0, help: {fifty: 1, hall: 1, phone: 1}, hidden: [], lockd: false, cleared: -1};
    ask();
  }

  function ladderHtml() {
    return `<div class="mst-ladder">${LADDER.map((v, i) => `<i class="${i === g.i ? 'now' : i < g.i ? 'ok' : ''} ${SAFE.includes(i) ? 'safe' : ''}"><b>${i + 1}</b>${fmt(v)}</i>`).reverse().join('')}</div>`;
  }

  function ask() {
    clearInterval(timer);
    const q = g.qs[g.i]; g.hidden = []; g.lockd = false;
    g.left = TIME;
    const L = 'ABCD';
    app.innerHTML = title('🏆 Білім шебері') + `<div class="mst mst-play">
      <div class="mst-top"><span class="mst-time">⏱ <b id="mt">${g.left}</b></span><span class="mst-prize">💰 ${fmt(LADDER[g.i])}</span><span>${g.i + 1} / 15</span></div>
      <div class="mst-help">
        <button id="h-fifty" ${g.help.fifty ? '' : 'disabled'}>50:50</button>
        <button id="h-hall" ${g.help.hall ? '' : 'disabled'}>👥 Зал</button>
        <button id="h-phone" ${g.help.phone ? '' : 'disabled'}>☎ Дос</button>
        <button id="h-quit">🚪 Ұтысты алу</button>
      </div>
      <div class="mst-q"><h3>${esc(q.q)}</h3><div class="vis">${q.v || ''}</div></div>
      <div class="mst-opts">${q.o.map((o, i) => `<button class="mo" data-i="${i}"><b>${L[i]}</b>${o}</button>`).join('')}</div>
      <div class="mst-say" id="say" role="status"></div>
      <details class="mst-lad"><summary>🪜 Баспалдақ</summary>${ladderHtml()}</details></div>`;
    app.querySelectorAll('.mo').forEach(b => b.onclick = () => pick(+b.dataset.i, b));
    $('#h-fifty').onclick = fifty; $('#h-hall').onclick = hall; $('#h-phone').onclick = phone; $('#h-quit').onclick = quit;
    timer = setInterval(() => {
      if (!$('#mt')) return clearInterval(timer);
      $('#mt').textContent = --g.left;
      if (g.left <= 0) { clearInterval(timer); lose(true); }
    }, 1000);
  }

  function wrongs() { const q = g.qs[g.i]; return q.o.map((_, i) => i).filter(i => i !== q.a && !g.hidden.includes(i)); }

  function fifty() {
    if (!g.help.fifty || g.lockd) return; g.help.fifty = 0;
    shuf(wrongs()).slice(0, Math.min(2, wrongs().length - 1)).forEach(i => { g.hidden.push(i); const b = app.querySelector(`.mo[data-i="${i}"]`); b.disabled = true; b.classList.add('gone'); });
    $('#h-fifty').disabled = true; sound('ok');
  }
  function hall() {
    if (!g.help.hall || g.lockd) return; g.help.hall = 0; $('#h-hall').disabled = true;
    const q = g.qs[g.i], alive = q.o.map((_, i) => i).filter(i => !g.hidden.includes(i));
    // виртуалды зал: дұрыс жауапқа көбірек дауыс (бірақ кейде қателеседі)
    const strong = Math.random() < 0.82 ? q.a : shuf(alive.filter(i => i !== q.a))[0];
    let rest = 100 - (45 + rnd(30)); const share = {};
    alive.forEach(i => share[i] = 0); share[strong] = 100 - rest;
    const others = alive.filter(i => i !== strong);
    others.forEach((i, k) => { const v = k === others.length - 1 ? rest : rnd(rest + 1); share[i] = v; rest -= v; });
    const L = 'ABCD';
    openDlg(`<h3>👥 Залдың дауысы</h3><p>Виртуалды залдың имитациялық нәтижесі</p>${alive.map(i => `<div class="vrow"><b>${L[i]}</b><div class="vbar"><i style="width:${share[i]}%"></i></div><span>${share[i]}%</span></div>`).join('')}`);
  }
  function phone() {
    if (!g.help.phone || g.lockd) return; g.help.phone = 0; $('#h-phone').disabled = true;
    const q = g.qs[g.i], alive = q.o.map((_, i) => i).filter(i => !g.hidden.includes(i));
    const L = 'ABCD', guess = Math.random() < 0.8 ? q.a : shuf(alive.filter(i => i !== q.a))[0];
    const sure = guess === q.a ? ['Мен сенімдімін: ', 'Менің ойымша, '][rnd(2)] : 'Күмәнім бар, бірақ мүмкін ';
    openDlg(`<h3>☎ Досқа қоңырау</h3><p>Виртуалды дос:</p><p class="friend">«${sure}<b>${L[guess]}</b> болуы керек.»</p>`);
  }
  function openDlg(html) {
    clearInterval(timer);   // көмек кезінде таймер тоқтайды
    const d = document.createElement('div'); d.className = 'mst-dlg';
    d.innerHTML = `<div class="mst-dbox">${html}<button class="big gold" id="dok">Ойынға оралу</button></div>`;
    app.appendChild(d);
    d.querySelector('#dok').onclick = () => {
      d.remove();
      timer = setInterval(() => { if (!$('#mt')) return clearInterval(timer); $('#mt').textContent = --g.left; if (g.left <= 0) { clearInterval(timer); lose(true); } }, 1000);
    };
  }

  function pick(i, b) {
    if (g.lockd) return; g.lockd = true; clearInterval(timer);
    const q = g.qs[g.i];
    b.classList.add('sel');
    setTimeout(() => {
      if (!b.isConnected) return;
      if (i === q.a) {
        b.classList.remove('sel'); b.classList.add('ok'); sound('ok');
        g.cleared = g.i;
        if (g.i === 14) return setTimeout(() => end(LADDER[14], true), 900);
        $('#say').textContent = '🌟 Дұрыс! ' + ['Жарайсың!', 'Тамаша!', 'Керемет!', 'Дәл солай!'][rnd(4)];
        setTimeout(() => { if (!b.isConnected) return; g.i++; ask(); }, 1100);
      } else {
        b.classList.remove('sel'); b.classList.add('no'); sound('no');
        app.querySelector(`.mo[data-i="${q.a}"]`).classList.add('ok');
        setTimeout(() => lose(false), 1600);
      }
    }, 800);
  }

  const safePrize = () => { let p = 0; for (const s of SAFE) if (g.cleared >= s) p = LADDER[s]; return p; };
  function lose(timeout) { end(safePrize(), false, timeout); }
  function quit() {
    if (g.lockd) return;
    if (!confirm('Ойынды тоқтатып, қазіргі ұтысыңды аласың ба?')) return;
    clearInterval(timer); end(g.cleared >= 0 ? LADDER[g.cleared] : 0, false, false, true);
  }

  function end(prize, win, timeout, quitted) {
    clearInterval(timer);
    const best = +localStorage.getItem('bilim_master_best') || 0;
    if (prize > best) localStorage.setItem('bilim_master_best', prize);
    if (win || quitted) sound('win');
    const q = g.qs[g.i];
    app.innerHTML = title('🏆 Білім шебері') + `<div class="mst"><div class="mst-end ${win ? 'win' : ''}">
      <div class="hero">${win ? '🏆' : quitted ? '💰' : '💪'}</div>
      <h2>${win ? 'Білім шебері атандың!' : quitted ? 'Ұтысыңды алдың!' : timeout ? 'Уақыт бітті' : 'Қателестің, бірақ жарайсың!'}</h2>
      <p class="mst-big">💰 ${fmt(prize)}</p>
      ${win || quitted ? '' : `<p>Дұрыс жауап: <b>${q.o[q.a]}</b></p>`}
      <p>${g.cleared + 1} / 15 сұраққа дұрыс жауап бердің. Ең жақсы нәтижең: <b>${fmt(Math.max(best, prize))}</b></p>
      <button class="big gold" id="again">🔁 Қайта ойнау</button><button class="big" id="back">⬅ Пәнді таңдау</button></div></div>`;
    const id = g.id;
    $('#again').onclick = () => start(id); $('#back').onclick = home;
  }

  return {home, stop: () => clearInterval(timer)};
};
