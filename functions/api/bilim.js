// «Білім әлемі» сервері (Cloudflare Pages Function + D1). Барлық рұқсат осы жерде тексеріледі.
// Қызметкер паролі сайттың негізгі серверінде (Apps Script) тексеріледі; мұнда сақталмайды.
const APPS = 'https://script.google.com/macros/s/AKfycbzINkM8b7D-_gAe6NdUf9j2ZnQPzlqSBKWM_yuBeXIqD3b52ak48Lccc3csedH5y5jJ/exec';
const SUBJECTS = ['math', 'kaz', 'nat', 'lit', 'rus', 'inf', 'mus', 'art', 'pe', 'daily', 'steps', 'poem', 'eng', 'write', 'read', 'speak', 'mem', 'comp', 'story'], SIZE = {train: 8, test: 10, game: 6, quiz: 5, steps: 3, poem: 4, eng: 5, write: 1, read: 3, speak: 5, mem: 6, comp: 4, story: 3};
const PRICES = {a12: 40, a13: 50, a14: 60, a15: 80, bow: 30, hat: 50, glasses: 60, crown: 100}, FREE = 12;   // дүкен
const OWN = ['steps', 'poem', 'eng', 'write', 'read', 'speak', 'mem', 'comp', 'story'];   // бұл бөлімдерде режим бөлім атымен бірдей
const AVATARS = 16, SESSION = 90 * 864e5;
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS accounts(sid TEXT PRIMARY KEY, code TEXT UNIQUE, salt TEXT, hash TEXT, name TEXT, cls TEXT, avatar INTEGER DEFAULT 0, stars INTEGER DEFAULT 0, streak INTEGER DEFAULT 0, last_day TEXT, fails INTEGER DEFAULT 0, locked INTEGER DEFAULT 0, created INTEGER)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, sid TEXT, exp INTEGER)',
  'CREATE TABLE IF NOT EXISTS results(id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, day TEXT, subject TEXT, topic INTEGER, mode TEXT, correct INTEGER, total INTEGER, stars INTEGER, ts INTEGER)',
  'CREATE INDEX IF NOT EXISTS r_sid ON results(sid, day)',
  'CREATE TABLE IF NOT EXISTS badges(sid TEXT, code TEXT, day TEXT, PRIMARY KEY(sid, code))',
  'CREATE TABLE IF NOT EXISTS works(id INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, cls TEXT, name TEXT, label TEXT, img TEXT, ts INTEGER)',
  'CREATE TABLE IF NOT EXISTS certs(code TEXT PRIMARY KEY, sid TEXT, y INTEGER, q INTEGER, level TEXT, name TEXT, cls TEXT, stars INTEGER, topics INTEGER, ts INTEGER)',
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
    if (!ready) {
      await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
      for (const s of ['login TEXT', 'email TEXT', 'email_ok INTEGER DEFAULT 0', 'pend_email TEXT', 'otp_hash TEXT', 'otp_kind TEXT', 'otp_exp INTEGER DEFAULT 0', 'otp_tries INTEGER DEFAULT 0', 'otp_sent INTEGER DEFAULT 0', 'otp_win INTEGER DEFAULT 0']) { try { await env.DB.prepare('ALTER TABLE accounts ADD COLUMN ' + s).run(); } catch (e) {} }
      await env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS acc_login ON accounts(login)').run();
      ready = true;
    }
    const actions = {check, create, login, forgot, reset, me, result, avatar, buy, wear, logout, roster, drop, settopic, sendwork, works, delwork, cert, certs, verify, emailstart, emailconfirm, demo};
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
// Бала ата-ана коды немесе өз логині (6 таңба) бойынша кіреді
const byCode = async (env, req) => {
  const raw = normCode(req.code);
  let a = await env.DB.prepare('SELECT * FROM accounts WHERE code=?').bind(await sha(raw)).first();
  if (!a && raw.length === 6) { a = await env.DB.prepare('SELECT * FROM accounts WHERE login=?').bind(raw).first(); if (a) a = {...a, viaLogin: true}; }
  return a;
};
const LOGIN_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
async function ensureLogin(env, sid) {
  const a = await env.DB.prepare('SELECT login FROM accounts WHERE sid=?').bind(sid).first();
  if (!a || a.login) return;
  for (let i = 0; i < 20; i++) {
    const login = [...crypto.getRandomValues(new Uint8Array(6))].map(b => LOGIN_CHARS[b % LOGIN_CHARS.length]).join('');
    try { await env.DB.prepare('UPDATE accounts SET login=? WHERE sid=? AND login IS NULL').bind(login, sid).run(); return; } catch (e) { /* қайталанса, басқа логин */ }
  }
}
// ---------- пошта коды: D1-де сақталады, хатты Apps Script тек жібереді ----------
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/, OTP_TTL = 10 * 60e3;
const maskMail = m => String(m).replace(/^(.{1,2}).*@/, '$1***@');
async function sendOtp(env, a, email, kind) {
  const now = Date.now(); let win = a.otp_win || 0, sent = a.otp_sent || 0;
  if (now - win > 36e5) { win = now; sent = 0; }
  if (sent >= 5) fail('Тым көп код сұралды. 1 сағаттан кейін қайталап көр.');
  const otp = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  await apps(env, {a: 'bilimSend', to: email, otp, secret: env.BILIM_SECRET || ''});
  await env.DB.prepare('UPDATE accounts SET otp_hash=?, otp_kind=?, otp_exp=?, otp_tries=0, otp_sent=?, otp_win=?, pend_email=? WHERE sid=?').bind(await sha(otp + a.sid), kind, now + OTP_TTL, sent + 1, win, email, a.sid).run();
}
async function checkOtp(env, a, otp, kind) {
  if (!a.otp_hash || a.otp_kind !== kind || a.otp_exp < Date.now()) fail('Кодтың мерзімі өтті. Жаңа код сұра.');
  if ((a.otp_tries || 0) >= 5) fail('Тым көп қате болды. Жаңа код сұра.');
  if (await sha(String(otp || '').trim() + a.sid) !== a.otp_hash) { await env.DB.prepare('UPDATE accounts SET otp_tries=otp_tries+1 WHERE sid=?').bind(a.sid).run(); fail('Код дұрыс емес. Тағы бір рет байқап көр.'); }
  await env.DB.prepare('UPDATE accounts SET otp_hash=NULL, otp_exp=0 WHERE sid=?').bind(a.sid).run();
}
// Мұғалім оқушы ретінде көру (демо): нәтиже сақталмайды, нақты оқушы деректері көрінбейді
const isDemo = sid => String(sid).startsWith('demo-');
const noDemo = sid => { if (isDemo(sid)) fail('Демо-режимде бұл әрекет жұмыс істемейді.'); };
async function demo(req, env) {
  await staff(req, env);
  const grade = Number(req.grade), lang = req.lang === 'ru' ? 'ru' : 'kk';
  if (![1, 2, 3, 4].includes(grade)) fail('Сынып дұрыс емес');
  const sid = 'demo-' + grade + '-' + lang, cls = grade + (lang === 'ru' ? 'Z' : 'A'), now = Date.now();
  await env.DB.prepare('INSERT OR IGNORE INTO accounts(sid,name,cls,created) VALUES(?,?,?,?)').bind(sid, 'Демо', cls, now).run();
  await env.DB.prepare('UPDATE accounts SET cls=? WHERE sid=?').bind(cls, sid).run();
  const token = rand(24);
  await env.DB.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await sha(token), sid, now + 4 * 36e5).run();
  return {token};
}
// Бала кабинетінде өз (немесе ата-анасының) поштасын байлайды
async function emailstart(req, env) {
  const sid = await auth(req, env); noDemo(sid); const email = String(req.email || '').trim().toLowerCase().slice(0, 120);
  if (!EMAIL_RE.test(email)) fail('Поштаны дұрыс жаз (мысалы: anna@mail.kz)');
  const a = await env.DB.prepare('SELECT * FROM accounts WHERE sid=?').bind(sid).first();
  await sendOtp(env, a, email, 'bind');
  return {mail: maskMail(email)};
}
async function emailconfirm(req, env) {
  const sid = await auth(req, env); noDemo(sid); const a = await env.DB.prepare('SELECT * FROM accounts WHERE sid=?').bind(sid).first();
  await checkOtp(env, a, req.otp, 'bind');
  await env.DB.prepare('UPDATE accounts SET email=pend_email, email_ok=1, pend_email=NULL WHERE sid=?').bind(sid).run();
  return {me: await profile(env, sid)};
}
async function savePwAcc(env, a, pw) {
  const salt = rand(8), hash = await hashPin(pw, salt);
  await env.DB.batch([env.DB.prepare('UPDATE accounts SET salt=?, hash=?, fails=0, locked=0 WHERE sid=?').bind(salt, hash, a.sid), env.DB.prepare('DELETE FROM sessions WHERE sid=?').bind(a.sid)]);
  return open(env, a.sid);
}
// Код бойынша: құпиясөзі бар ма, әлде алғаш рет пе
async function check(req, env) {
  const a = await byCode(env, req);
  if (a && a.hash) return {exists: true, name: a.name, lang: langOf(a.cls)};
  const c = await child(env, req, 'bilimChild');
  const old = await env.DB.prepare('SELECT hash FROM accounts WHERE sid=?').bind(c.sid).first();
  return {exists: !!(old && old.hash), name: shortName(c.name), hasMail: c.hasMail, lang: langOf(c.cls)};
}
async function open(env, sid) {
  await ensureLogin(env, sid);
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
  if (!EMAIL_RE.test(email)) fail('Поштаны дұрыс жаз (мысалы: anna@mail.kz)');
  const a = await byCode(env, req);
  if (a && a.email_ok && String(a.email).toLowerCase() === email.toLowerCase()) {   // бала өзі байлаған пошта
    await sendOtp(env, a, a.email, 'reset');
    return {mail: maskMail(a.email), own: true};
  }
  if (a && a.viaLogin) fail('Бұл поштаны сен байлаған жоқсың. Ата-анаңның кодын жаз: «Бұл мен емеспін» басып, кодты енгіз.');
  return {mail: (await child(env, req, 'bilimMail', {email})).mail};   // ата-ана мектеп сайтына жазған пошта
}
async function reset(req, env) {
  const pw = goodPw(req.pw), a = await byCode(env, req);
  if (a && a.email_ok && a.otp_hash && a.otp_kind === 'reset' && a.otp_exp > Date.now()) {
    await checkOtp(env, a, req.otp, 'reset');
    return savePwAcc(env, a, pw);
  }
  if (a && a.viaLogin) fail('Ата-анаңның кодын жаз («Бұл мен емеспін» басып, кодты енгіз).');
  const c = await child(env, req, 'bilimCheck', {otp: String(req.otp || '').slice(0, 8)});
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
  const topicsToday = isDemo(sid) ? [] : await topicsOf(env, a.cls, today);
  let ex = await env.DB.prepare('SELECT login,email,email_ok FROM accounts WHERE sid=?').bind(sid).first();
  if (!ex.login) { await ensureLogin(env, sid); ex = await env.DB.prepare('SELECT login,email,email_ok FROM accounts WHERE sid=?').bind(sid).first(); }   // бұрын тіркелген балаларға да логин беріледі
  return {demo: isDemo(sid), login: ex.login || '', email: ex.email_ok ? maskMail(ex.email) : '', balance: a.stars - own.reduce((s, x) => s + x.price, 0), items: own.map(x => x.item), wear: (own.find(x => x.worn) || {}).item || '', name: a.name, cls: a.cls, lang: langOf(a.cls), grade: gradeOf(a.cls), avatar: a.avatar, stars: a.stars,
    streak: a.last_day === today || a.last_day === yesterday ? a.streak : 0, today: t.n, sets: all.n, best, badges, topicsToday};
}
async function me(req, env) { return {me: await profile(env, await auth(req, env))}; }
async function logout(req, env) { await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(await sha(String(req.token || ''))).run(); return {}; }
async function avatar(req, env) {
  const sid = await auth(req, env); noDemo(sid); const n = Number(req.avatar);
  if (!Number.isInteger(n) || n < 0 || n >= AVATARS) fail('Кейіпкер табылмады');
  if (n >= FREE && !await owns(env, sid, 'a' + n)) fail('Бұл кейіпкерді алдымен дүкеннен ал');
  await env.DB.prepare('UPDATE accounts SET avatar=? WHERE sid=?').bind(n, sid).run();
  return {me: await profile(env, sid)};
}
// Дүкен: баланс = жиналған жұлдыз − сатып алынғандардың бағасы (деңгей төмендемейді)
const owns = (env, sid, item) => env.DB.prepare('SELECT 1 x FROM items WHERE sid=? AND item=?').bind(sid, item).first();
async function buy(req, env) {
  const sid = await auth(req, env); noDemo(sid); const item = String(req.item || '');
  if (!Object.hasOwn(PRICES, item)) fail('Мұндай зат жоқ');
  // бір сұраныспен тексеріп жазамыз: қатар басылса да баланстан артық кетпейді
  await env.DB.prepare('INSERT OR IGNORE INTO items(sid,item,price) SELECT ?1,?2,?3 WHERE (SELECT stars FROM accounts WHERE sid=?1) - COALESCE((SELECT SUM(price) FROM items WHERE sid=?1),0) >= ?3').bind(sid, item, PRICES[item]).run();
  if (!await owns(env, sid, item)) fail('Жұлдыз жетпейді');
  return {me: await profile(env, sid)};
}
async function wear(req, env) {
  const sid = await auth(req, env); noDemo(sid); const item = String(req.item || '');
  if (item && (/^a\d/.test(item) || !await owns(env, sid, item))) fail('Бұл зат сенде жоқ');
  await env.DB.prepare('UPDATE items SET worn=(item=?) WHERE sid=?').bind(item, sid).run();
  return {me: await profile(env, sid)};
}
// 1 тапсырма жинағы = 5 жұлдыз (сынақта жартысы дұрыс болуы керек), қатесіз +5, күніне 3 жинақ = +20.
// Бір тақырыпты бір күнде 3 реттен артық қайталаса, жұлдыз берілмейді.
async function result(req, env) {
  const sid = await auth(req, env);
  if (isDemo(sid)) return {stars: 0, mission: 0, newBadges: [], demo: true, me: await profile(env, sid)};   // демо: ештеңе сақталмайды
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
    if (body.a === 'bilimSend' && (e === 'CODE' || e.includes('пароль қате'))) fail('Пошта қызметі әлі қосылмаған. Мұғалімге айт.');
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
// ---------- тоқсандық сертификат: жұлдыз бен меңгерілген тақырып санына қарай ----------
const QR = {1: ['09-01', '10-31'], 2: ['11-01', '12-31'], 3: ['01-01', '03-31'], 4: ['04-01', '08-31']};
const LEVELS = [['gold', 600, 20], ['silver', 400, 12], ['thanks', 200, 6]];   // деңгей, ең аз жұлдыз, ең аз меңгерілген тақырып
const TOPIC_SUBJECTS = "('math','kaz','nat','lit','rus','inf','mus','art','pe')";
// Деңгей шектерін Cloudflare-дегі CERT_LEVELS айнымалысымен өзгертуге болады: [["gold",600,20],["silver",400,12],["thanks",200,6]]
const levelsOf = env => { try { const v = env.CERT_LEVELS && JSON.parse(env.CERT_LEVELS); return Array.isArray(v) && v.length === 3 ? v : LEVELS; } catch (e) { return LEVELS; } };
const schoolYear = day => { const y = +day.slice(0, 4); return +day.slice(5, 7) >= 9 ? y : y - 1; };
const qBounds = (q, y) => [(q >= 3 ? y + 1 : y) + '-' + QR[q][0], (q >= 3 ? y + 1 : y) + '-' + QR[q][1]];
async function qStats(env, sid, q, y) {
  const [from, to] = qBounds(q, y);
  const s = await env.DB.prepare('SELECT COALESCE(SUM(stars),0) n FROM results WHERE sid=? AND day>=? AND day<=?').bind(sid, from, to).first();
  const t = await env.DB.prepare(`SELECT COUNT(DISTINCT subject||':'||topic) n FROM results WHERE sid=? AND day>=? AND day<=? AND subject IN ${TOPIC_SUBJECTS} AND correct*100>=total*80`).bind(sid, from, to).first();
  const lv = levelsOf(env), level = (lv.find(l => s.n >= l[1] && t.n >= l[2]) || [''])[0];
  const next = [...lv].reverse().find(l => !(s.n >= l[1] && t.n >= l[2]));
  return {stars: s.n, topics: t.n, level, next: next ? {level: next[0], stars: next[1], topics: next[2]} : null, from, to};
}
const certCode = async (sid, y, q) => (await sha('cert|' + sid + '|' + y + '|' + q)).slice(0, 10).toUpperCase();
async function record(env, sid, y, q, st, name, cls) {
  const code = await certCode(sid, y, q);
  await env.DB.prepare('INSERT OR REPLACE INTO certs(code,sid,y,q,level,name,cls,stars,topics,ts) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(code, sid, y, q, st.level, name, cls, st.stars, st.topics, Date.now()).run();
  return code;
}
// Бала өз прогресін және берілген сертификаттарын көреді. Тоқсан біткен соң (немесе мұғалім берген соң) сертификат ашылады.
async function cert(req, env) {
  const sid = await auth(req, env), today = dayOf(Date.now()), y = schoolYear(today);
  const a = await env.DB.prepare('SELECT name,cls FROM accounts WHERE sid=?').bind(sid).first();
  const out = [];
  for (const q of [1, 2, 3, 4]) {
    const st = await qStats(env, sid, q, y), ended = today > st.to;
    let rec = await env.DB.prepare('SELECT code,level FROM certs WHERE sid=? AND y=? AND q=?').bind(sid, y, q).first();
    if (!rec && ended && st.level) rec = {code: await record(env, sid, y, q, st, a.name, a.cls), level: st.level};
    out.push({q, stars: st.stars, topics: st.topics, next: st.next, ended, level: rec ? rec.level : '', code: rec ? rec.code : '', current: !ended && today >= st.from});
  }
  return {year: y, quarters: out, name: a.name, cls: a.cls, levels: levelsOf(env)};
}
// Мұғалім сыныптың тоқсандық нәтижесін көреді; issue=true болса, қолмен сертификат береді (тоқсан біткенше күтпей)
async function certs(req, env) {
  const {cls, list} = await students(req, env), q = Number(req.q), y = Number(req.year) || schoolYear(dayOf(Date.now()));
  if (![1, 2, 3, 4].includes(q)) fail('Тоқсан дұрыс емес');
  const rows = [];
  for (const s of list) {
    const st = await qStats(env, s.id, q, y);
    let code = '';
    if (st.level) {
      const acc = await env.DB.prepare('SELECT name FROM accounts WHERE sid=?').bind(s.id).first();
      if (req.issue && acc) code = await record(env, s.id, y, q, st, acc.name, cls);
      else { const rec = await env.DB.prepare('SELECT code FROM certs WHERE sid=? AND y=? AND q=?').bind(s.id, y, q).first(); code = rec ? rec.code : ''; }
    }
    rows.push({name: s.name, stars: st.stars, topics: st.topics, level: st.level, code});
  }
  return {cls, lang: langOf(cls), q, year: y, rows};
}
// Сертификатты кез келген адам код бойынша тексереді (тек қысқа аты көрсетіледі)
async function verify(req, env) {
  const code = String(req.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const r = code.length >= 8 ? await env.DB.prepare('SELECT name,cls,y,q,level,stars,topics,ts FROM certs WHERE code=?').bind(code).first() : null;
  if (!r) fail('Мұндай сертификат табылмады');
  return {cert: r};
}

// Баланың жазған жұмысы (әдемі жазу) тек сынып жетекшісіне көрінеді, 30 күннен кейін өшеді
const KEEP_DAYS = 30, DAY_LIMIT = 3, KEEP_LAST = 5;
async function sendwork(req, env) {
  const sid = await auth(req, env); noDemo(sid); const img = String(req.img || ''), label = String(req.label || '').slice(0, 30), now = Date.now();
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
