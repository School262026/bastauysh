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
  let voice = null;
  const stopVoice = () => { if (voice) { voice.pause(); voice = null; } const r = app.querySelector('.robot'); if (r) r.classList.remove('talk'); };

  function render(id, t, grade, topicIdx, back, go) {
    stopVoice();
    const robot = `<div class="robotbox">${ROBOT}<div class="bubble" id="bub">${T('Сәлем! Мен Білімбот. Бүгін', 'Привет! Я Белимбот. Сегодня')} <b>«${esc(t.t)}»</b> ${T('тақырыбын бірге үйренеміз.', 'мы вместе изучим тему.')}</div></div>
      <button class="listen" id="xlisten" hidden>🔊 ${T('Білімбот түсіндіреді', 'Послушать объяснение')}</button>`;
    let body = '';
    if (id === 'math' || id === 'kaz') {
      const gens = t.gens, key = String(gens[0]).split(':')[0], rule = (RULES[key] || (id === 'math' ? DEFAULT_RULE : null));
      const seen = new Set(), ex = [];
      for (let i = 0, tries = 0; ex.length < 3 && tries < 60; tries++) {
        const task = window.MAKE[id](gens[i % gens.length]), k = strip(task.q); i++;
        if (seen.has(k)) continue; seen.add(k);
        const ans = strip(task.o[task.a]), st = id === 'math' ? arith(task.q, ans.replace(/\s/g, '')) : null;
        ex.push({q: strip(task.q), v: task.v, ans, st});
      }
      if (rule) body += `<section class="rule"><b>📘 ${T('Ереже', 'Правило')}</b><p>${esc(T(rule[0], rule[1]))}</p></section>`;
      body += ex.map((e, i) => `<section class="example"><b>✏️ ${T('Мысал', 'Пример')} ${i + 1}</b><p class="exq">${esc(e.q)}</p>${e.v ? `<div class="vis">${e.v}</div>` : ''}
        ${e.st ? `<ol class="steps">${e.st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}<p class="exa">✅ ${T('Жауабы', 'Ответ')}: <b>${esc(e.ans)}</b></p></section>`).join('');
      if (id === 'math') body += `<a class="steplink" href="#steps">🧮 ${T('Мәтінді есепті қадамдап шығару', 'Решать текстовую задачу по шагам')}</a>`;
    } else {
      const bank = window.BANK && window.BANK[ru() ? 'ru' : 'kk'][id] && window.BANK[ru() ? 'ru' : 'kk'][id][grade] && window.BANK[ru() ? 'ru' : 'kk'][id][grade][topicIdx];
      const facts = bank ? shuffle(bank.slice(1)).slice(0, 6).map(x => x.split('|')) : [];
      body += `<section class="rule"><b>📘 ${T('Есіңде сақта', 'Запомни')}</b></section>` + facts.map(f => `<section class="example"><p class="exq">${esc(f[0])}</p><p class="exa">✅ <b>${esc(f[1])}</b></p></section>`).join('');
    }
    app.innerHTML = `<div class="title" style="--c:#2f6fd0"><a class="back" id="xb" href="#">←</a><h2>🤖 ${T('Робот түсіндіреді', 'Робот объясняет')}</h2></div><div class="play explain">${robot}${body}
      ${videoLink(id, grade)}
      <button class="big gold" id="xgo">${T('Түсіндім, жаттығуға өтемін →', 'Понял, перехожу к тренировке →')}</button>
      <button class="link" id="xhelp">🤔 ${T('Түсінбедім', 'Не понял')}</button><button class="link" id="xmore">🔄 ${T('Басқа мысалдар', 'Другие примеры')}</button></div>`;
    const bub = app.querySelector('#bub'), rb = app.querySelector('.robot');
    app.querySelector('#xb').onclick = e => { e.preventDefault(); stopVoice(); back(); };
    // Дыбыс: алдын ала жазылған (Soniox). Файл жоқ тақырыпта батырма көрінбейді.
    if (id === 'math' && grade <= 2) {
      const btn = app.querySelector('#xlisten'), a = new Audio(`audio/rb-m-${grade}-${t.n}${ru() ? '-ru' : ''}.mp3`);
      a.onerror = () => { btn.hidden = true; };
      a.oncanplaythrough = () => { btn.hidden = false; };
      a.onended = () => rb.classList.remove('talk');
      a.onplay = () => rb.classList.add('talk');
      btn.onclick = () => { stopVoice(); voice = a; a.currentTime = 0; a.play().catch(() => {}); };
      a.load(); voice = a; a.play().catch(() => {});
    }
    // «Түсінбедім»: бірінші мысалды қадам-қадаммен көрсетеді
    app.querySelector('#xhelp').onclick = () => {
      stopVoice();
      const ol = app.querySelector('.steps'); if (!ol) { bub.textContent = T('Мысалды мұқият оқып көр, содан кейін жаттығуға өт. Қиын болса, «Басқа мысалдар» бас.', 'Внимательно прочитай пример и переходи к тренировке. Если трудно, нажми «Другие примеры».'); return; }
      const li = [...ol.children]; let k = 0; li.forEach((x, i) => x.hidden = i > 0);
      ol.scrollIntoView({block: 'center'}); rb.classList.add('talk'); setTimeout(() => rb.classList.remove('talk'), 900);
      bub.textContent = T('Қадамдап көрейік. 1-қадам:', 'Посмотрим по шагам. Шаг 1:') + ' ' + li[0].textContent;
      let nx = ol.nextElementSibling; if (!nx || !nx.classList.contains('stepnext')) { nx = document.createElement('button'); nx.className = 'link stepnext'; ol.after(nx); }
      nx.textContent = T('Келесі қадам →', 'Следующий шаг →');
      nx.onclick = () => {
        if (++k < li.length) { li[k].hidden = false; bub.textContent = (T('Ал енді ', 'Теперь шаг ')) + (k + 1) + (T('-қадам: ', ': ')) + li[k].textContent; }
        if (k >= li.length - 1) { nx.textContent = T('Дайын! Енді өзің жаттығып көр ✓', 'Готово! Теперь потренируйся ✓'); nx.onclick = () => app.querySelector('#xgo').scrollIntoView({behavior: 'smooth'}); }
        rb.classList.add('talk'); setTimeout(() => rb.classList.remove('talk'), 900);
      };
    };
    app.querySelector('#xgo').onclick = go;
    app.querySelector('#xmore').onclick = () => render(id, t, grade, topicIdx, back, go);
    window.scrollTo(0, 0);
  }
  return {render, RULES, DEFAULT_RULE};
};
