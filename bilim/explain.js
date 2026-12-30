// «🤖 Робот түсіндіреді»: ереже + шығарылған мысалдар (математика) немесе «есіңде сақта» (басқа пәндер). ИИ-сіз, барлығы алдын ала дәл есептеледі.
window.EXPLAIN = function (ctx) {
  const {app, esc} = ctx, ru = () => window.RU && window.RU.on, T = (kk, r) => ru() ? r : kk;
  const strip = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);

  // Негізгі ережелер: генератор атауы бойынша
  const RULES = {
    cnt: ['Заттарды бірінен кейін бірін санаймыз, ештеңені қалдырмаймыз.', 'Считаем предметы по одному, ничего не пропуская.'],
    cmp: ['Екі санды салыстырамыз: үлкені алдымен, кішісі соңынан. > үлкен, < кіші, = тең.', 'Сравниваем два числа: > больше, < меньше, = равно.'],
    comp: ['Санның құрамы: сан екі бөліктен тұрады. Бір бөлігін білсек, екіншісін азайту арқылы табамыз.', 'Состав числа: число состоит из двух частей. Зная одну, вторую находим вычитанием.'],
    add: ['Қосу — екі санды біріктіру. Нәтиже екі саннан да үлкен болады.', 'Сложение — соединяем два числа. Результат больше каждого из них.'],
    sub: ['Азайту — үлкен саннан кішісін алып тастау. Қалғанын табамыз.', 'Вычитание — убираем меньшее число из большего. Находим, сколько осталось.'],
    addc: ['Ондықтан аттап қосу: алдымен ондыққа дейін толықтырамыз, қалғанын кейін қосамыз.', 'Сложение с переходом через десяток: сначала дополняем до десятка, потом прибавляем остаток.'],
    subc: ['Ондықтан аттап азайту: алдымен бірліктерді алып, ондыққа жетеміз, қалғанын кейін азайтамыз.', 'Вычитание с переходом через десяток: сначала убираем единицы до десятка, потом остаток.'],
    miss: ['Белгісіз санды табу: қосудан азайту, азайтудан қосу арқылы табамыз.', 'Неизвестное число: от суммы вычитаем известное слагаемое.'],
    mul: ['Көбейту — бірдей санды бірнеше рет қосу. 3 · 4 = 3 + 3 + 3 + 3.', 'Умножение — одинаковое число складываем несколько раз. 3 · 4 = 3 + 3 + 3 + 3.'],
    div: ['Бөлу — көбейтуге кері амал. 12 : 3 = ? десек, 3 · ? = 12 екенін ойлаймыз.', 'Деление — обратное умножению. 12 : 3 = ? значит 3 · ? = 12.'],
    mulT: ['Көбейту кестесін білсек, көбейту мен бөлуді тез шығарамыз.', 'Зная таблицу умножения, быстро решаем умножение и деление.'],
    half: ['Жарты — санды екі тең бөлікке бөлу: санды 2-ге бөлеміз.', 'Половина — делим число на две равные части: делим на 2.'],
    eq: ['Теңдеу: белгісіз x-ті табу. Қосындыдан білінетін қосылғышты азайтамыз.', 'Уравнение: находим неизвестное x. Из суммы вычитаем известное слагаемое.'],
    units: ['Өлшем бірліктерін түрлендіргенде 1 үлкен бірлікте қанша кіші бірлік бар екенін еске түсіреміз.', 'Переводя единицы, вспоминаем, сколько мелких единиц в одной крупной.'],
    perim: ['Периметр — барлық қабырғалардың қосындысы.', 'Периметр — сумма длин всех сторон.'],
    area: ['Тіктөртбұрыш ауданы = ұзындығы · ені.', 'Площадь прямоугольника = длина · ширина.'],
    even: ['Жұп сан 2-ге қалдықсыз бөлінеді (0, 2, 4, 6, 8-мен аяқталады).', 'Чётное число делится на 2 без остатка (оканчивается на 0, 2, 4, 6, 8).'],
    word: ['Есепті шығару: 1) оқы, 2) белгілісін тап, 3) амалды таңда, 4) есепте, 5) жауабын жаз.', 'Решаем задачу: 1) читаем, 2) находим известное, 3) выбираем действие, 4) считаем, 5) пишем ответ.'],
    percent: ['Пайыз — санның жүзден бір бөлігі. 50% — жартысы, 25% — төрттен бір.', 'Процент — одна сотая часть. 50% — половина, 25% — четверть.'],
    fracCmp: ['Бөлімдері бірдей бөлшектерден алымы үлкені үлкен.', 'Из дробей с одинаковым знаменателем больше та, у которой числитель больше.']
  };
  const DEFAULT_RULE = ['Алдымен тапсырманы мұқият оқы. Не белгілі, не керек екенін тап.', 'Сначала внимательно прочитай задание. Найди, что известно и что нужно найти.'];

  // a ∘ b = ? үшін қадамдық шешу
  function arith(q, ans) {
    const m = strip(q).match(/(\d+)\s*([+−·:])\s*(\d+)\s*=\s*\?\s*$/);
    if (!m) return null;
    const a = +m[1], op = m[2], b = +m[3], r = +ans;
    if (!Number.isFinite(r)) return null;
    if (op === '+') {
      const need = 10 - a % 10;
      if (b < 10 && a % 10 + b >= 10 && a % 10 !== 0) {
        const next = a + need;
        if (b - need === 0) return [T(`${a} санын ондыққа дейін толықтырамыз: ${a} + ${need} = ${next}.`, `Дополняем ${a} до десятка: ${a} + ${need} = ${next}.`), T(`${b} толық пайдаланылды, артық қалмады. Жауабы ${r}.`, `Число ${b} использовано полностью. Ответ ${r}.`)];
        return [T(`${a} санын ондыққа дейін толықтырамыз: ${a} + ${need} = ${next}.`, `Дополняем ${a} до десятка: ${a} + ${need} = ${next}.`), T(`${b} санынан ${need} алдық, қалғаны ${b - need}.`, `Из ${b} мы уже взяли ${need}, осталось ${b - need}.`), T(`${next} + ${b - need} = ${r}.`, `${next} + ${b - need} = ${r}.`)];
      }
      if (a >= 10 && b >= 10) {
        const ta = a - a % 10, tb = b - b % 10;
        return [T(`Ондықтарды бөлек қосамыз: ${ta} + ${tb} = ${ta + tb}.`, `Складываем десятки: ${ta} + ${tb} = ${ta + tb}.`), T(`Бірліктерді бөлек қосамыз: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}.`, `Складываем единицы: ${a % 10} + ${b % 10} = ${a % 10 + b % 10}.`), T(`Екеуін қосамыз: ${ta + tb} + ${a % 10 + b % 10} = ${r}.`, `Складываем результаты: ${ta + tb} + ${a % 10 + b % 10} = ${r}.`)];
      }
      return [T(`${a} мен ${b} санын біріктіреміз.`, `Соединяем ${a} и ${b}.`), T(`${a} + ${b} = ${r}.`, `${a} + ${b} = ${r}.`)];
    }
    if (op === '−') {
      if (b < 10 && a % 10 < b && a >= 10) {
        const u = a % 10, ten = a - u;
        return [T(`Алдымен бірліктерді аламыз: ${a} − ${u} = ${ten}.`, `Сначала убираем единицы: ${a} − ${u} = ${ten}.`), T(`${b} санынан ${u} алдық, қалғаны ${b - u}.`, `Из ${b} уже убрали ${u}, осталось ${b - u}.`), T(`${ten} − ${b - u} = ${r}.`, `${ten} − ${b - u} = ${r}.`)];
      }
      return [T(`${a} санынан ${b} санын алып тастаймыз.`, `Из ${a} убираем ${b}.`), T(`${a} − ${b} = ${r}.`, `${a} − ${b} = ${r}.`)];
    }
    if (op === '·') {
      if (b <= 5 && a <= 20) return [T(`${a} санын ${b} рет қосамыз: ${Array(b).fill(a).join(' + ')}.`, `Складываем ${a} ровно ${b} раз: ${Array(b).fill(a).join(' + ')}.`), T(`Қосындысы ${r}. Яғни ${a} · ${b} = ${r}.`, `Сумма ${r}. Значит ${a} · ${b} = ${r}.`)];
      return [T(`Көбейту кестесін еске түсіреміз: ${a} · ${b}.`, `Вспоминаем таблицу умножения: ${a} · ${b}.`), T(`${a} · ${b} = ${r}.`, `${a} · ${b} = ${r}.`)];
    }
    return [T(`Бөлу — көбейтуге кері амал. ${a} : ${b} = ? десек, ? · ${b} = ${a} екенін ойлаймыз.`, `Деление — обратное умножению. ${a} : ${b} = ? значит ? · ${b} = ${a}.`), T(`${r} · ${b} = ${a} болғандықтан, жауабы ${r}.`, `Так как ${r} · ${b} = ${a}, ответ ${r}.`)];
  }

  // Бірінші мысал тұрақты (дыбыспен сәйкес болуы үшін): генератор түрі → [a, амал, b]
  const FIXED = {'add:5': [2, '+', 3], 'add:10': [5, '+', 4], 'add:20': [12, '+', 5], 'add:100': [34, '+', 25], 'addc:20': [18, '+', 5], 'addc:100': [47, '+', 8],
    'sub:10': [9, '−', 4], 'subc:20': [15, '−', 7], 'subc:100': [42, '−', 8], 'mul:2': [2, '·', 4], 'mul:4': [4, '·', 3], 'mul:6': [6, '·', 4], 'mul:8': [8, '·', 3], 'div:2': [12, ':', 2], 'mulT': [7, '·', 6]};
  const calc = (a, op, b) => op === '+' ? a + b : op === '−' ? a - b : op === '·' ? a * b : a / b;
  function fixedExample(gen) {
    const f = FIXED[gen]; if (!f) return null;
    const [a, op, b] = f, r = calc(a, op, b), q = `${a} ${op} ${b} = ?`;
    return {q, v: '', ans: String(r), st: arith(q, String(r)), fixed: true};
  }
  // Сөйлеуге арналған мәтін: таңбаларды сөзге айналдырамыз
  const speak = s => ru()
    ? s.replace(/ \+ /g, ' плюс ').replace(/ − /g, ' минус ').replace(/ · /g, ' умножить на ').replace(/ : /g, ' разделить на ').replace(/ = /g, ' равно ')
    : s.replace(/ \+ /g, ' қосу ').replace(/ − /g, ' алу ').replace(/ · /g, ' көбейту ').replace(/ : /g, ' бөлу ').replace(/ = /g, ' тең ');
  function narration(id, t, title) {
    const key = String(t.gens[0]).split(':')[0], rule = RULES[key] || DEFAULT_RULE, fx = fixedExample(t.gens[0]);
    const mid = fx ? T(`Мысал қарайық: ${speak(fx.q.replace(' = ?', ''))} неше болады? `, `Посмотрим пример: сколько будет ${speak(fx.q.replace(' = ?', ''))}? `) + speak(fx.st.join(' ')) + ' ' + T(`Демек, жауабы ${fx.ans}. `, `Значит, ответ ${fx.ans}. `)
      : T('Енді экрандағы мысалды қарап, қадамдарын бірге талдайық. ', 'Теперь посмотри на пример на экране и разберём его по шагам. ');
    return T(`Сәлем! Бүгін «${title}» тақырыбын үйренеміз. `, `Привет! Сегодня мы изучаем тему «${title}». `) + T(rule[0], rule[1]) + ' ' + mid + T('Түсінбесең, «Түсінбедім» батырмасын бас.', 'Если не понятно, нажми кнопку «Не понял».');
  }
  // Көрнекі түсіндіру: алма-эмодзимен (ондықтар қорапшада)
  const pile = (n, e) => { let h = ''; for (let i = 0; i < Math.floor(n / 10); i++) h += `<span class="ten">${e.repeat(10)}</span>`; if (n % 10) h += `<span class="unit">${e.repeat(n % 10)}</span>`; return h; };
  function visual(a, op, b, r) {
    if (!(Number.isInteger(r) && a <= 100 && b <= 100 && r <= 100 && r >= 0)) return null;
    if (op === '+') return a + b > 100 ? null : [`<div class="vrow"><div class="pl">${pile(a, '🍎')}</div><b>+</b><div class="pl">${pile(b, '🍊')}</div></div>`, `<div class="vrow"><div class="pl">${pile(a, '🍎')}${pile(b, '🍊')}</div></div>`, `<div class="vrow"><div class="pl">${pile(r, '⭐')}</div><b>= ${r}</b></div>`];
    if (op === '−') return [`<div class="vrow"><div class="pl">${pile(a, '🍎')}</div></div>`, `<div class="vrow"><div class="pl">${pile(r, '🍎')}<span class="unit gone">${'🍎'.repeat(b)}</span></div></div>`, `<div class="vrow"><div class="pl">${pile(r, '⭐')}</div><b>= ${r}</b></div>`];
    if (op === '·') return a * b > 100 ? null : [`<div class="vrow"><b>${b} × ${a}</b></div>`, `<div class="vrow">${Array.from({length: b}, () => `<div class="pl grp">${pile(a, '🍎')}</div>`).join('')}</div>`, `<div class="vrow"><div class="pl">${pile(r, '⭐')}</div><b>= ${r}</b></div>`];
    if (op === ':') return [`<div class="vrow"><div class="pl">${pile(a, '🍎')}</div></div>`, `<div class="vrow">${Array.from({length: r}, () => `<div class="pl grp">${pile(b, '🍎')}</div>`).join('')}</div>`, `<div class="vrow"><b>${a} : ${b} = ${r}</b></div>`];
    return null;
  }

  // Kundelik.kz (EL ARNA) видеосабақтарына тек сілтеме береміз; видеоны көшірмейміз. Орыс сыныптарына ғана.
  const KB = 'https://portal.kundelik.kz/ru/video-lessons/grades/';
  const VIDEO = {
    math: {1: '16-Matematika', 2: '22-Matematika', 3: '78-Matematika', 4: '124-Matematika'},
    kaz: {1: '15-Obuchenie-gramote', 2: '25-Russkii-yazyk', 3: '82-Russkii-yazyk', 4: '127-Russkii-yazyk'},
    lit: {1: '15-Obuchenie-gramote', 2: '24-Literaturnoe-chtenie', 3: '80-Literaturnoe-chtenie', 4: '125-Literaturnoe-chtenie'},
    nat: {1: '20-Estestvoznanie', 2: '29-Estestvoznanie', 3: '96-Estestvoznanie', 4: '131-Estestvoznanie'},
    inf: {3: '83-Tsifrovaya-gramotnost', 4: '128-Tsifrovaya-gramotnost'}
  };
  const videoLink = (id, grade) => ru() && VIDEO[id] && VIDEO[id][grade] ? `<a class="vidlink" target="_blank" rel="noopener" href="${KB}${grade}/subjects/${VIDEO[id][grade]}">🎥 Видеоуроки по этому предмету на Kundelik.kz<small>Откроется на сайте Kundelik.kz</small></a>` : '';

  // Білімбот: өз суретіміз (SVG), сөйлегенде аузы қозғалады
  const ROBOT = `<svg class="robot" viewBox="0 0 120 150" aria-hidden="true">
    <line x1="60" y1="8" x2="60" y2="22" stroke="#9fb4d8" stroke-width="4"/><circle class="ant" cx="60" cy="8" r="6" fill="#ffd34d"/>
    <rect x="34" y="96" width="52" height="40" rx="16" fill="#f4f8ff" stroke="#b9c8e6" stroke-width="3"/><rect x="48" y="106" width="24" height="14" rx="6" fill="#2f6fd0"/><circle cx="60" cy="113" r="3" fill="#7fe3ff"/>
    <rect x="14" y="100" width="18" height="30" rx="9" fill="#f4f8ff" stroke="#b9c8e6" stroke-width="3"/><rect x="88" y="100" width="18" height="30" rx="9" fill="#f4f8ff" stroke="#b9c8e6" stroke-width="3"/>
    <ellipse cx="60" cy="58" rx="46" ry="40" fill="#f4f8ff" stroke="#b9c8e6" stroke-width="3"/>
    <rect x="26" y="38" width="68" height="40" rx="18" fill="#10204a"/>
    <g class="eyes"><ellipse cx="46" cy="55" rx="7" ry="9" fill="#5ad1ff"/><ellipse cx="74" cy="55" rx="7" ry="9" fill="#5ad1ff"/></g>
    <ellipse class="mouth" cx="60" cy="70" rx="9" ry="3" fill="#5ad1ff"/>
    <circle cx="28" cy="70" r="5" fill="#ffb3c6" opacity=".8"/><circle cx="92" cy="70" r="5" fill="#ffb3c6" opacity=".8"/></svg>`;
  const SPOKEN = ['nat', 'lit', 'inf', 'mus', 'art', 'pe', 'rus'];   // дыбысы жазылған пәндер (rb-<пән>-<сынып>-<№>.mp3)
  let voice = null;
  const stopVoice = () => { if (voice) { voice.pause(); voice = null; } const r = app.querySelector('.robot'); if (r) r.classList.remove('talk'); };

  function render(id, t, grade, topicIdx, back, go, fresh) {
    stopVoice(); let ex0 = null;
    const robot = `<div class="robotbox">${ROBOT}<div class="bubble" id="bub">${T('Сәлем! Мен Білімбот. Бүгін', 'Привет! Я Білімбот. Сегодня')} <b>«${esc(t.t)}»</b> ${T('тақырыбын бірге үйренеміз.', 'мы вместе изучим тему.')}</div></div>
      <button class="listen" id="xlisten" hidden>🔊 ${T('Білімбот түсіндіреді', 'Послушать объяснение')}</button>`;
    let body = '';
    if (id === 'math' || id === 'kaz') {
      const gens = t.gens, key = String(gens[0]).split(':')[0], rule = (RULES[key] || (id === 'math' ? DEFAULT_RULE : null));
      const seen = new Set(), ex = [], fx = id === 'math' && !fresh ? fixedExample(gens[0]) : null;
      if (fx) { ex.push(fx); seen.add(fx.q); }
      for (let i = 0, tries = 0; ex.length < 3 && tries < 60; tries++) {
        const task = window.MAKE[id](gens[i % gens.length]), k = strip(task.q); i++;
        if (seen.has(k)) continue; seen.add(k);
        const ans = strip(task.o[task.a]), st = id === 'math' ? arith(task.q, ans.replace(/\s/g, '')) : null;
        ex.push({q: strip(task.q), v: task.v, ans, st});
      }
      ex0 = ex[0] || null;
      const ls = window.LESSONS && window.LESSONS[id + grade + '-' + t.n];
      if (ls) body += `<section class="rule"><b>📘 ${T('Ереже', 'Правило')}</b><p>${esc(T(ls.r[0], ls.r[1]))}</p></section>`;
      else if (rule) body += `<section class="rule"><b>📘 ${T('Ереже', 'Правило')}</b><p>${esc(T(rule[0], rule[1]))}</p></section>`;
      body += ex.map((e, i) => `<section class="example"><b>✏️ ${T('Мысал', 'Пример')} ${i + 1}</b><p class="exq">${esc(e.q)}</p>${e.v ? `<div class="vis">${e.v}</div>` : ''}
        ${e.st ? `<ol class="steps">${e.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}<p class="exa">✅ ${T('Жауабы', 'Ответ')}: <b>${esc(e.ans)}</b></p></section>`).join('');
      if (ls) body += ls.e.map((x, i) => `<section class="example lesson"><b>✏️ ${T('Қосымша мысал', 'Дополнительный пример')} ${i + 1}</b><p class="exq">${esc(T(x[0], x[1])).replace(/\n/g, '<br>')}</p></section>`).join('') + `<section class="rule tip"><b>💡 ${T('Кеңес', 'Совет')}</b><p>${esc(T(ls.t[0], ls.t[1]))}</p></section>`;
      if (id === 'math') body += `<a class="steplink" href="#steps">🧮 ${T('Мәтінді есепті қадамдап шығару', 'Решать текстовую задачу по шагам')}</a>`;
    } else {
      const bank = window.BANK && window.BANK[ru() ? 'ru' : 'kk'][id] && window.BANK[ru() ? 'ru' : 'kk'][id][grade] && window.BANK[ru() ? 'ru' : 'kk'][id][grade][topicIdx];
      const facts = bank ? bank.slice(1, 6).map(x => x.split('|')) : [];
const ls2 = window.LESSONS && window.LESSONS[id + grade + '-' + t.n];
      if (ls2) body += `<section class="rule"><b>📘 ${T('Ереже', 'Правило')}</b><p>${esc(T(ls2.r[0], ls2.r[1]))}</p></section>` + ls2.e.map((x, i) => `<section class="example lesson"><b>✏️ ${T('Мысал', 'Пример')} ${i + 1}</b><p class="exq">${esc(T(x[0], x[1]))}</p></section>`).join('') + `<section class="rule tip"><b>💡 ${T('Кеңес', 'Совет')}</b><p>${esc(T(ls2.t[0], ls2.t[1]))}</p></section>`;
      body += `<section class="rule"><b>📘 ${T('Есіңде сақта', 'Запомни')}</b></section>` + facts.map(f => `<section class="example"><p class="exq">${esc(f[0])}</p><p class="exa">✅ <b>${esc(f[1])}</b></p></section>`).join('');
    }
    app.innerHTML = `<div class="title" style="--c:#2f6fd0"><a class="back" id="xb" href="#">←</a><h2>🤖 ${T('Робот түсіндіреді', 'Робот объясняет')}</h2></div><div class="play explain">${robot}${body}
      ${videoLink(id, grade)}
      <button class="big gold" id="xgo">${T('Түсіндім, жаттығуға өтемін →', 'Понял, перехожу к тренировке →')}</button>
      <button class="link" id="xhelp">🤔 ${T('Түсінбедім', 'Не понял')}</button><button class="link" id="xmore">🔄 ${T('Басқа мысалдар', 'Другие примеры')}</button></div>`;
    const bub = app.querySelector('#bub'), rb = app.querySelector('.robot');
    app.querySelector('#xb').onclick = e => { e.preventDefault(); stopVoice(); back(); };
    // Дыбыс: алдын ала жазылған (Soniox). Файл жоқ тақырыпта батырма көрінбейді. Бет ашылысымен жүктеліп, дайын болғанда өзі басталады.
    const playClip = (name, after) => { const c = new Audio('audio/' + name + '.mp3'); stopVoice(); voice = c; c.onplay = () => rb.classList.add('talk'); c.onended = () => { rb.classList.remove('talk'); if (after) after(); }; c.play().catch(() => rb.classList.remove('talk')); };
    if (((id === 'math' && grade <= 2) || SPOKEN.includes(id)) && !fresh) {
      const btn = app.querySelector('#xlisten'), label = btn.textContent, a = new Audio(`audio/rb-${id === 'math' ? 'm' : id}-${grade}-${t.n}${ru() ? '-ru' : ''}.mp3`); let started = false;
      a.preload = 'auto'; btn.hidden = false; btn.disabled = true; btn.textContent = '⏳ ' + T('Білімбот дайындалып жатыр…', 'Білімбот готовится…');
      a.onerror = () => { btn.hidden = true; };
      a.oncanplay = () => { btn.disabled = false; btn.textContent = label; if (!started) { started = true; voice = a; a.play().catch(() => {}); } };
      a.onended = () => rb.classList.remove('talk');
      a.onplay = () => rb.classList.add('talk');
      btn.onclick = () => { stopVoice(); voice = a; a.currentTime = 0; a.play().catch(() => {}); };
      a.load();
    }
    // «Түсінбедім»: робот басқаша, көрнекі түсіндіреді (алма-эмодзимен), әр қадамда өзі сөйлейді
    app.querySelector('#xhelp').onclick = () => {
      rb.classList.remove('think'); void rb.offsetWidth; rb.classList.add('think');
      const m = ex0 && ex0.q.match(/(\d+)\s*([+−·:])\s*(\d+)/), a = m && +m[1], op = m && m[2], b = m && +m[3], r = m && calc(a, op, b);
      const stages = m ? visual(a, op, b, r) : null, st = ex0 && ex0.st;
      app.querySelectorAll('.vhelp, .stepnext').forEach(x => x.remove());
      if (!stages) {
        bub.textContent = T('Жарайды, қайта түсіндірейін. Мысалды мұқият оқы да, қадамдарын бір-бірден қара. Қиын болса, «Басқа мысалдар» бас.', 'Хорошо, объясню ещё раз. Внимательно прочитай пример и смотри шаги по одному. Если трудно, нажми «Другие примеры».');
        playClip('rb-help' + (ru() ? '-ru' : '')); const e = app.querySelector('.example'); if (e) { e.classList.add('pulse'); setTimeout(() => e.classList.remove('pulse'), 1600); }
        return;
      }
      const text = [T('Қараңдаршы: мына сандарды алмамен көрсетейін.', 'Смотри: покажу эти числа яблоками.'),
        st && st.length > 1 ? st.slice(0, st.length - 1).join(' ') : T('Енді амалды орындаймыз.', 'Теперь выполняем действие.'),
        T('Нәтиже:', 'Результат:') + ' ' + ex0.ans];
      const host = app.querySelector('.example'), box = document.createElement('div'); box.className = 'vhelp'; host.querySelector('.exq').after(box);
      let k = 0;
      const show = () => { box.innerHTML = stages[k] + (k < 2 ? `<button class="link vnext">${T('Келесі →', 'Дальше →')}</button>` : `<p class="vdone">${T('Түсінікті ме? Енді өзің жаттығып көр!', 'Понятно? Теперь потренируйся сам!')}</p>`); bub.textContent = text[k]; rb.classList.add('talk'); setTimeout(() => rb.classList.remove('talk'), 1100); const nx = box.querySelector('.vnext'); if (nx) nx.onclick = () => { k++; show(); }; };
      playClip('rb-help' + (ru() ? '-ru' : ''), null); show(); box.scrollIntoView({block: 'center', behavior: 'smooth'});
    };
    app.querySelector('#xgo').onclick = go;
    app.querySelector('#xmore').onclick = () => render(id, t, grade, topicIdx, back, go, true);
    window.scrollTo(0, 0);
  }
  return {render, RULES, DEFAULT_RULE, narration, fixedExample, arith};
};
