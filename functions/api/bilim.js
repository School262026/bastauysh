// «Білім әлемі» сервері (Cloudflare Pages Function + D1). Барлық рұқсат осы жерде тексеріледі.
// Қызметкер паролі сайттың негізгі серверінде (Apps Script) тексеріледі; мұнда сақталмайды.
const APPS = 'https://script.google.com/macros/s/AKfycbzINkM8b7D-_gAe6NdUf9j2ZnQPzlqSBKWM_yuBeXIqD3b52ak48Lccc3csedH5y5jJ/exec';
const SUBJECTS = ['math', 'kaz', 'nat', 'lit', 'rus', 'inf', 'mus', 'art', 'pe', 'daily', 'steps', 'poem', 'eng', 'write', 'read', 'speak', 'mem', 'comp'], SIZE = {train: 8, test: 10, game: 6, quiz: 5, steps: 3, poem: 4, eng: 5, write: 1, read: 3, speak: 5, mem: 6, comp: 4};
const PRICES = {a12: 40, a13: 50, a14: 60, a15: 80, bow: 30, hat: 50, glasses: 60, crown: 100}, FREE = 12;   // дүкен
const OWN = ['steps', 'poem', 'eng', 'write', 'read', 'speak', 'mem', 'comp'];   // бұл бөлімдерде режим бөлім атымен бірдей
const AVATARS = 16, SESSION = 90 * 864e5;
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS accounts(sid TEXT PRIMARY KEY, code TEXT UNIQUE, salt TEXT, hash TEXT, name TEXT, cls TEXT, avatar INTEGER DEFAULT 0, stars INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, last_day TEXT, fails INTEGER DEFAULT 0, locked INTEGER DEFAULT 0, created INTEGER)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, sid TEXT, exp INTEGER)',
  'CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, day TEXT, subject TEXT, topic INTEGER, mode TEXT, correct INTEGER, total INTEGER, stars INTEGER, ts INTEGER)',
  'CREATE INDEX IF NOT EXISTS r_sid ON results(sid, day)',
  'CREATE TABLE IF NOT EXISTS badges(sid TEXT, code TEXT, day TEXT, PRIMARY KEY(sid, code))',
  'CREATE TABLE IF NOT EXISTS works(id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, cls TEXT, name TEXT, label TEXT, img TEXT, ts INTEGER)',
  'CREATE TABLE IF NOT EXISTS class_topics(cls TEXT, day TEXT, subject TEXT, topic INTEGER, ts INTEGER, PRIMARY KEY(cls, day, subject))',
  'CREATE TABLE IF NOT EXISTS items(sid TEXT, item TEXT, price INTEGER, worn INTEGER DEFAULT 0, PRIMARY KEY(sid, item))'
];
let ready = false;

class Fail extends Error {}
const fail = m => { throw new Fail(m); };
const dayOf = t => new Date(t + 5 * 36e5).toISOString().slice(0, 10);   // Алматы уақыты
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const hashPin = async (pin, salt) => { let h = salt + ':' + pin; for (let i = 0; i < 500; i++) h = await sha(salt + h); return h; };
// Қазақ тілді 1–4 сыныптар; қалғаны орыс сыныбы
const KK = ['1A', '1B', '2A', '2B', '3A', '4A', '4B'];
const langOf = cls => KK.includes(String(cls || '').toUpperCase().replace(/[АБВСЕ]/g, c => ({'А': 'A', 'Б': 'B', 'В': 'B', 'С': 'C', 'Е': 'E'}[c]))) ? 'kk' : 'ru';
const TOPIC_SUBJ = ['math', 'kaz', 'nat', 'lit', 'rus', 'inf', 'mus', 'art', 'pe'];
const gradeOf = cls => { const m = /^([1-4])[A-ZА-Я]$/i.exec(cls || ''); return m ? +m[1] : 0; };
// «Тегі Аты Әкесінің аты» → «Аты Т.»: толық аты-жөні бұл базада сақталмайды
const shortName = full => { const p = String(full || '').trim().split(/\s+/); return p.length > 1 ? p[1] + ' ' + p[0][0] + '.' : p[0] || ''; };

export async function onRequestPost({request, env}) {
  const reply = (o, status) => new Response(JSON.stringify(o), {status: status || 200, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}});
  try {
    if (!env.DB) fail('Дерекқор әлі қосылмаған. Әкімшіге хабарлаңыз.');
    const req = await request.json().catch(() => ({}));
    if (!ready) { await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))); ready = true; }
    const actions = {check, create, login, forgot, reset, me, result, avatar, buy, wear, logout, roster, drop, settopic, sendwork, works, delwork};
    if (!Object.hasOwn(actions, req.a)) fail('Белгісіз сұраныс');
    const fn = actions[req.a];
    return reply({ok: true, ...await fn(req, env)});
  } catch (e) {
    if (e instanceof Fail) return reply({ok: false, error: e.message});
    console.log('bilim', e && e.stack || e);
    return reply({ok: false, error: 'Сервер қатесі. Сәл кейін қайталап көр.'}, 500);
  }
}

// ---------- оқушы ----------
// Бала ата-анасының кодымен кіреді: бірінші рет өз құпиясөзін жасайды, ұмытса — ата-ана поштасына код келеді.
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
const goodPw = v => { const p = String(v || '').trim(); if (p.length < 4 || p.length > 30) fail('Құпиясөз кемінде 4 белгі болсын'); return p; };
async function child(env, req, a, extra) {
  const code = normCode(req.code);
  if (code.length < 6) fail('Кодты толық жаз');
  const j = await apps(env, {a, code, ...extra});
  if (j.cls !== undefined && !gradeOf(j.cls)) fail('«Білім әлемі» 1–4 сыныпқа арналған');
  return j;
}
const byCode = async (env, req) => env.DB.prepare('SELECT * FROM accounts WHERE code=?').bind(await sha(normCode(req.code))).first();
// Код бойынша: құпиясөзі бар ма, әлде алғаш рет пе
async function check(req, env) {
  const a = await byCode(env, req);
  if (a && a.hash) return {exists: true, name: a.name, lang: langOf(a.cls)};
  const c = await child(env, req, 'bilimChild');
  const old = await env.DB.prepare('SELECT hash FROM accounts WHERE sid=?').bind(c.sid).first();
  return {exists: !!(old && old.hash), name: shortName(c.name), hasMail: c.hasMail, lang: langOf(c.cls)};
}
async function open(env, sid) {
  const token = rand(24), now = Date.now();
  await env.DB.batch([
    env.DB.prepare('UPDATE accounts SET fails=0, locked=0 WHERE sid=?').bind(sid),
    env.DB.prepare('DELETE FROM sessions WHERE exp<?').bind(now),
    env.DB.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await sha(token), sid, now + SESSION)
  ]);
  return {token, me: await profile(env, sid)};
}
// Құпиясөзді орнату. Нәтижелер (жұлдыз, деңгей) баланың өзгермейтін нөміріне байланысты, сақталып қалады.
async function savePw(env, c, req, pw) {
  const salt = rand(8), hash = await hashPin(pw, salt), code = await sha(normCode(req.code));
  await env.DB.batch([
    env.DB.prepare('UPDATE accounts SET code=NULL WHERE code=? AND sid<>?').bind(code, c.sid),
    env.DB.prepare('INSERT INTO accounts(sid,code,salt,hash,name,cls,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(sid) DO UPDATE SET code=excluded.code, salt=excluded.salt, hash=excluded.hash, name=excluded.name, cls=excluded.cls, fails=0, locked=0')
      .bind(c.sid, code, salt, hash, shortName(c.name), c.cls, Date.now()),
    env.DB.prepare('DELETE FROM sessions WHERE sid=?').bind(c.sid)
  ]);
  return open(env, c.sid);
}
async function create(req, env) {
  const pw = goodPw(req.pw), c = await child(env, req, 'bilimChild');
  const old = await env.DB.prepare('SELECT hash FROM accounts WHERE sid=?').bind(c.sid).first();
  if (old && old.hash) fail('Құпиясөз бұрын жасалған. Ұмытсаң, «Құпиясөзді ұмыттым» батырмасын бас.');
  return savePw(env, c, req, pw);
}
async function login(req, env) {
  const pw = String(req.pw || '').trim().slice(0, 30), now = Date.now();
  let a = await byCode(env, req), c = null;
  if (!a) {   // ата-ана коды жаңартылған болуы мүмкін
    c = await child(env, req, 'bilimChild');
    a = await env.DB.prepare('SELECT * FROM accounts WHERE sid=?').bind(c.sid).first();
  }
  if (!a || !a.hash) fail('Алдымен құпиясөз жасау керек');
  if (a.locked > now) fail('Тым көп қате болды. 10 минуттан кейін қайталап көр.');
  if (await hashPin(pw, a.salt) !== a.hash) {
    const f = a.fails + 1;
    await env.DB.prepare('UPDATE accounts SET fails=?, locked=? WHERE sid=?').bind(f >= 6 ? 0 : f, f >= 6 ? now + 6e5 : 0, a.sid).run();
    fail('Құпиясөз дұрыс емес. Тағы бір рет байқап көр!');
  }
  if (c) await env.DB.prepare('UPDATE accounts SET code=?, cls=? WHERE sid=?').bind(await sha(normCode(req.code)), c.cls, a.sid).run();
  return open(env, a.sid);
}
async function forgot(req, env) {
  const email = String(req.email || '').trim().slice(0, 120);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail('Поштаны дұрыс жаз (мысалы: anna@mail.kz)');
  return {mail: (await child(env, req, 'bilimMail', {email})).mail};
}
async function reset(req, env) {
  const pw = goodPw(req.pw), c = await child(env, req, 'bilimCheck', {otp: String(req.otp || '').slice(0, 8)});
  return savePw(env, c, req, pw);
}
async function auth(req, env) {
  const s = await env.DB.prepare('SELECT sid FROM sessions WHERE token=? AND exp>?').bind(await sha(String(req.token || '')), Date.now()).first();
  if (!s) fail('relogin');
  return s.sid;
}
async function profile(env, sid) {
  const today = dayOf(Date.now()), yesterday = dayOf(Date.now() - 864e5);
  const a = await env.DB.prepare('SELECT name,cls,avatar,stars,streak,last_day FROM accounts WHERE sid=?').bind(sid).first();
  if (!a) fail('relogin');
  const best = (await env.DB.prepare('SELECT subject,topic,mode,MAX(correct*100/total) p FROM results WHERE sid=? GROUP BY subject,topic,mode').bind(sid).all()).results;
  const badges = (await env.DB.prepare('SELECT code FROM badges WHERE sid=?').bind(sid).all()).results.map(x => x.code);
  const t = await env.DB.prepare('SELECT COUNT(*) n FROM results WHERE sid=? AND day=? AND stars>0').bind(sid, today).first();
  const all = await env.DB.prepare('SELECT COUNT(*) n FROM results WHERE sid=?').bind(sid).first();
  const own = (await env.DB.prepare('SELECT item,price,worn FROM items WHERE sid=?').bind(sid).all()).results;
  const topicsToday = await topicsOf(env, a.cls, today);
  return {balance: a.stars - own.reduce((s, x) => s + x.price, 0), items: own.map(x => x.item), wear: (own.find(x => x.worn) || {}).item || '', name: a.name, cls: a.cls, lang: langOf(a.cls), grade: gradeOf(a.cls), avatar: a.avatar, stars: a.stars,
    streak: a.last_day === today || a.last_day === yesterday ? a.streak : 0, today: t.n, sets: all.n, best, badges, topicsToday};
}
async function me(req, env) { return {me: await profile(env, await auth(req, env))}; }
async function logout(req, env) { await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(await sha(String(req.token || ''))).run(); return {}; }
async function avatar(req, env) {
  const sid = await auth(req, env), n = Number(req.avatar);
  if (!Number.isInteger(n) || n < 0 || n >= AVATARS) fail('Кейіпкер табылмады');
  if (n >= FREE && !await owns(env, sid, 'a' + n)) fail('Бұл кейіпкерді алдымен дүкеннен ал');
  await env.DB.prepare('UPDATE accounts SET avatar=? WHERE sid=?').bind(n, sid).run();
  return {me: await profile(env, sid)};
}
// Дүкен: баланс = жиналған жұлдыз − сатып алынғандардың бағасы (деңгей төмендемейді)
const owns = (env, sid, item) => env.DB.prepare('SELECT 1 x FROM items WHERE sid=? AND item=?').bind(sid, item).first();
async function buy(req, env) {
  const sid = await auth(req, env), item = String(req.item || '');
  if (!Object.hasOwn(PRICES, item)) fail('Мұндай зат жоқ');
  // бір сұраныспен тексеріп жазамыз: қатар басылса да баланстан артық кетпейді
  await env.DB.prepare('INSERT OR IGNORE INTO items(sid,item,price) SELECT ?1,?2,?3 WHERE (SELECT stars FROM accounts WHERE sid=?1) - COALESCE((SELECT SUM(price) FROM items WHERE sid=?1),0) >= ?3').bind(sid, item, PRICES[item]).run();
  if (!await owns(env, sid, item)) fail('Жұлдыз жетпейді');
  return {me: await profile(env, sid)};
}
async function wear(req, env) {
  const sid = await auth(req, env), item = String(req.item || '');
  if (item && (/^a\d/.test(item) || !await owns(env, sid, item))) fail('Бұл зат сенде жоқ');
  await env.DB.prepare('UPDATE items SET worn=(item=?) WHERE sid=?').bind(item, sid).run();
  return {me: await profile(env, sid)};
}
// 1 тапсырма жинағы = 5 жұлдыз (сынақта жартысы дұрыс болуы керек), қатесіз +5, күніне 3 жинақ = +20.
// Бір тақырыпты бір күнде 3 реттен артық қайталаса, жұлдыз берілмейді.
async function result(req, env) {
  const sid = await auth(req, env);
  const {subject, mode} = req, topic = Number(req.topic), correct = Number(req.correct), total = Number(req.total);
  if (!SUBJECTS.includes(subject) || !Object.hasOwn(SIZE, mode) || (OWN.includes(subject) || OWN.includes(mode)) && subject !== mode || total !== SIZE[mode] || !Number.isInteger(topic) || topic < 1 || topic > 60 || !Number.isInteger(correct) || correct < 0 || correct > total) fail('Нәтиже қабылданбады');
  const now = Date.now(), today = dayOf(now);
  const a = await env.DB.prepare('SELECT streak,last_day FROM accounts WHERE sid=?').bind(sid).first();
  const rep = await env.DB.prepare('SELECT COUNT(*) n FROM results WHERE sid=? AND day=? AND subject=? AND topic=? AND mode=? AND stars>0').bind(sid, today, subject, topic, mode).first();
  let stars = (mode !== 'test' && mode !== 'quiz' || correct * 2 >= total) && rep.n < (subject === 'daily' || subject === 'write' ? 1 : 3) ? (correct === total ? 10 : 5) : 0;
  const done = await env.DB.prepare('SELECT COUNT(*) n FROM results WHERE sid=? AND day=? AND stars>0').bind(sid, today).first();
  const mission = stars > 0 && done.n === 2 ? 20 : 0;
  const streak = a.last_day === today ? a.streak : a.last_day === dayOf(now - 864e5) ? a.streak + 1 : 1;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO results(sid,day,subject,topic,mode,correct,total,stars,ts) VALUES(?,?,?,?,?,?,?,?,?)').bind(sid, today, subject, topic, mode, correct, total, stars, now),
    env.DB.prepare('UPDATE accounts SET stars=stars+?, streak=?, last_day=? WHERE sid=?').bind(stars + mission, streak, today, sid)
  ]);
  const before = (await env.DB.prepare('SELECT code FROM badges WHERE sid=?').bind(sid).all()).results.map(x => x.code);
  const topics = await env.DB.prepare('SELECT COUNT(DISTINCT subject||topic) n FROM results WHERE sid=? AND subject NOT IN (\'daily\',\'write\') AND correct*100>=total*80').bind(sid).first();
  const got = [['first', true], ['flawless', correct === total && subject !== 'write'], ['week', streak >= 7], ['five', topics.n >= 5], ['test', mode === 'test' && correct >= 9]]
    .filter(([c, ok]) => ok && !before.includes(c)).map(([c]) => c);
  if (got.length) await env.DB.batch(got.map(c => env.DB.prepare('INSERT OR IGNORE INTO badges VALUES(?,?,?)').bind(sid, c, today)));
  return {stars, mission, newBadges: got, me: await profile(env, sid)};
}

// ---------- қызметкер ----------
async function apps(env, body) {
  const r = await fetch(env.APPS_URL || APPS, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body), redirect: 'follow'});
  const j = await r.json().catch(() => null);
  if (!j) fail('Мектеп сервері жауап бермеді. Қайталап көріңіз.');
  if (!j.ok) {
    const e = String(j.err || j.error || '');
    if (body.a.startsWith('bilim') && e.includes('пароль қате')) fail('Жүйе әлі іске қосылып болмады. Мұғалімге айт.');   // мектеп сервері жаңартылмаған
    fail(e === 'CODE' ? 'Код дұрыс емес. Ата-анаңнан қайта сұра.' : e || 'Кіру мүмкін болмады');
  }
  return j;
}
async function staff(req, env) {
  const cred = {login: String(req.login || ''), pw: String(req.pw || '')};
  const f = await apps(env, {a: 'full', ...cred});
  const role = (f.me || {}).role;
  if (role !== 'owner' && role !== 'teacher') fail('Бұл бетке бас әкімші мен сынып жетекшісі ғана кіре алады');
  if (role === 'teacher' && !f.data) fail('Алдымен админ бетіне кіріп, өз пароліңізді орнатыңыз');
  const classes = (role === 'owner' ? ((f.data || {}).settings || {}).classes || [] : f.me.classes || []).filter(gradeOf);
  return {cred, classes};
}
async function students(req, env) {
  const s = await staff(req, env), cls = String(req.cls || '');
  if (!s.classes.includes(cls)) fail('Бұл сыныпқа рұқсатыңыз жоқ');
  const f = await apps(env, {a: 'fbList', cls, ...s.cred});
  if (!f.manage) fail('Бұл сыныптың тізімін басқару рұқсаты жоқ');
  return {cls, list: f.students || []};
}
async function roster(req, env) {
  if (!req.cls) return {classes: (await staff(req, env)).classes};
  const {cls, list} = await students(req, env);
  const rows = (await env.DB.prepare('SELECT a.sid,a.hash IS NOT NULL ok,a.stars,(SELECT COUNT(*) FROM results r WHERE r.sid=a.sid) sets,a.last_day FROM accounts a').all()).results;
  const by = Object.fromEntries(rows.map(x => [x.sid, x]));
  return {cls, lang: langOf(cls), topics: await topicsOf(env, cls, dayOf(Date.now())), students: list.map(s => { const a = by[s.id] || {}; return {sid: s.id, name: s.name, code: s.code || '', joined: !!a.ok, stars: a.stars || 0, sets: a.sets || 0, last: a.last_day || ''}; })};
}
// Сынып жетекшісі бүгінгі сабақ тақырыбын белгілейді: балалар басты бетте көреді
const topicsOf = async (env, cls, day) => (await env.DB.prepare('SELECT subject,topic FROM class_topics WHERE cls=? AND day=? ORDER BY ts').bind(String(cls || ''), day).all()).results;
async function settopic(req, env) {
  const s = await staff(req, env), cls = String(req.cls || ''), subject = String(req.subject || ''), topic = Number(req.topic), day = dayOf(Date.now());
  if (!s.classes.includes(cls)) fail('Бұл сыныпқа рұқсатыңыз жоқ');
  if (!TOPIC_SUBJ.includes(subject)) fail('Пән дұрыс емес');
  if (!topic) await env.DB.prepare('DELETE FROM class_topics WHERE cls=? AND day=? AND subject=?').bind(cls, day, subject).run();
  else {
    if (!Number.isInteger(topic) || topic < 1 || topic > 40) fail('Тақырып дұрыс емес');
    await env.DB.prepare('INSERT OR REPLACE INTO class_topics(cls,day,subject,topic,ts) VALUES(?,?,?,?,?)').bind(cls, day, subject, topic, Date.now()).run();
  }
  return {topics: await topicsOf(env, cls, day)};
}
// Баланың жазған жұмысы (әдемі жазу) тек сынып жетекшісіне көрінеді, 30 күннен кейін өшеді
const KEEP_DAYS = 30, DAY_LIMIT = 3, KEEP_LAST = 5;
async function sendwork(req, env) {
  const sid = await auth(req, env), img = String(req.img || ''), label = String(req.label || '').slice(0, 30), now = Date.now();
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > 160000) fail('Сурет қабылданбады');
  const a = await env.DB.prepare('SELECT name,cls FROM accounts WHERE sid=?').bind(sid).first();
  if (!a) fail('relogin');
  await env.DB.prepare('DELETE FROM works WHERE ts<?').bind(now - KEEP_DAYS * 864e5).run();
  const today = await env.DB.prepare('SELECT COUNT(*) n FROM works WHERE sid=? AND ts>?').bind(sid, now - 864e5).first();
  if (today.n >= DAY_LIMIT) fail('Бүгін жеткілікті жұмыс жібердің. Ертең жалғастыр!');
  await env.DB.prepare('INSERT INTO works(sid,cls,name,label,img,ts) VALUES(?,?,?,?,?,?)').bind(sid, a.cls, a.name, label, img, now).run();
  await env.DB.prepare('DELETE FROM works WHERE sid=? AND id NOT IN (SELECT id FROM works WHERE sid=? ORDER BY ts DESC LIMIT ?)').bind(sid, sid, KEEP_LAST).run();
  return {};
}
async function works(req, env) {
  const s = await staff(req, env), cls = String(req.cls || '');
  if (!s.classes.includes(cls)) fail('Бұл сыныпқа рұқсатыңыз жоқ');
  return {works: (await env.DB.prepare('SELECT id,name,label,img,ts FROM works WHERE cls=? AND ts>? ORDER BY ts DESC LIMIT 40').bind(cls, Date.now() - KEEP_DAYS * 864e5).all()).results};
}
async function delwork(req, env) {
  const s = await staff(req, env), cls = String(req.cls || '');
  if (!s.classes.includes(cls)) fail('Бұл сыныпқа рұқсатыңыз жоқ');
  await env.DB.prepare('DELETE FROM works WHERE id=? AND cls=?').bind(Number(req.id) || 0, cls).run();
  return {};
}
// Поштасы жоқ бала құпиясөзін ұмытса: сынып жетекшісі өшіреді, бала кодымен жаңасын жасайды. Жұлдыздары сақталады.
async function drop(req, env) {
  const {list} = await students(req, env), s = list.find(x => x.id === req.sid);
  if (!s) fail('Оқушы табылмады');
  await env.DB.batch([
    env.DB.prepare('UPDATE accounts SET hash=NULL, code=NULL, fails=0, locked=0 WHERE sid=?').bind(s.id),
    env.DB.prepare('DELETE FROM sessions WHERE sid=?').bind(s.id)]);
  return {};
}
